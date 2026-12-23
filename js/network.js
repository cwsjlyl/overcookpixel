/**
 * OVERPIXEL! 64 — 課堂多人連線（Supabase Realtime Broadcast + Presence）
 * 頻道：overpixel64_room_ + 4 位房號。不讀寫資料表、不呼叫 RPC。
 * 工作台由房主裁決。短暫斷線約 10 秒內重試；逾時該座位改由 AI 接手，房間不解散。
 */
class MultiplayerManager {
  constructor() {
    this.client = null;
    this.channel = null;
    this._clientKey = '';
    this._subGen = 0;
    this._closing = false;
    this._sessionLive = false;
    this._presenceWaiters = [];
    this._pingTimer = 0;
    this._reconnecting = false;

    this.connected = false;
    this.playMode = 'solo';
    this.levelId = 'level1';
    this.characterId = this._loadLocal('op64_char') || 'chef_male';
    this.playerId = this._loadPlayerId();
    this.nickname = this._loadLocal('op64_nick') || 'Chef_Master';
    this.roomCode = '';
    this.team = 'red';
    this.ready = false;
    this.joinedAt = 0;
    this.phase = 'lobby';
    this.simulating = false;
    this._resuming = false;
    this.isHost = true;
    this._pinnedHostId = '';
    this.roster = {};
    this.scene = null;
    this.lastMoveBroadcast = 0;
    this.peerSeen = {};
    this.peerAbsentSince = {};
    this._knownPeers = {};
    this.pendingSnapshot = null;
    this._triedCodes = [];

    this.onRosterChanged = null;
    this.onStartMatch = null;
    this.onMatchEnded = null;
    this.onRematchRequest = null;
    this.onStatusChanged = null;
    this.onSeatAiTakeover = null;
    this.onSeatReclaimed = null;
    this.onSnapshot = null;
    this.onReconnectStatus = null;
    this.onRoomChanged = null;
    this.onQuickPing = null;
    this.onCoopAchievement = null;

    var self = this;
    this._reconnectBudget = window.OP64_NET.createReconnectBudget({
      bufferMs: window.OP64_NET.RECONNECT_BUDGET_MS,
      intervalMs: 500,
      onRetrying: function (info) {
        self._reconnecting = true;
        if (self.onReconnectStatus) self.onReconnectStatus({ state: 'retrying', remain: info.remain, tries: info.tries });
      },
      onRecovered: function () {
        self._reconnecting = false;
        self.connected = true;
        self.simulating = false;
        self._resuming = self.phase === 'playing';
        self.trackPresence();
        if (self.phase === 'playing') self.requestSnapshot();
        if (self.onReconnectStatus) self.onReconnectStatus({ state: 'restored' });
        if (self.onStatusChanged) self.onStatusChanged(true);
        setTimeout(function () {
          if (!self._resuming || !self.connected || self._closing) return;
          self._resuming = false;
          self._electHost();
        }, 1500);
      },
      onFormalDisconnect: function () {
        self._failReconnect();
      },
      retry: function () {
        if (self._closing || !self.roomCode) return;
        self._subscribe(self.roomCode).then(function (res) {
          if (res.ok) self._reconnectBudget.noteSuccess();
          else self._reconnectBudget.noteFailure();
        }).catch(function () {
          self._reconnectBudget.noteFailure();
        });
      }
    });
  }

  isReconnecting() {
    return !!this._reconnecting;
  }

  _loadLocal(key) {
    try { return localStorage.getItem(key) || ''; } catch (err) { return ''; }
  }

  _loadPlayerId() {
    var saved = this._readSession();
    if (saved && saved.playerId) return saved.playerId;
    return 'chef_' + Math.random().toString(36).slice(2, 10);
  }

  _readSession() {
    try {
      var raw = sessionStorage.getItem('op64_mp_session');
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  _saveSession() {
    if (!this.roomCode || !this.playerId) return;
    var payload = {
      playerId: this.playerId,
      joinedAt: this.joinedAt,
      roomCode: this.roomCode,
      team: this.team,
      nickname: this.nickname,
      playMode: this.playMode,
      levelId: this.levelId,
      characterId: this.characterId,
      phase: this.phase,
      savedAt: Date.now()
    };
    try {
      sessionStorage.setItem('op64_mp_session', JSON.stringify(payload));
    } catch (err) { /* 略過 */ }
    try {
      localStorage.setItem('op64_last_mp_seat', JSON.stringify(payload));
    } catch (err) { /* 略過 */ }
  }

  _readLastSeat() {
    try {
      var raw = JSON.parse(localStorage.getItem('op64_last_mp_seat') || 'null');
      if (!raw || !raw.roomCode || !raw.playerId) return null;
      if (Date.now() - Number(raw.savedAt || 0) > 30 * 60 * 1000) return null;
      return raw;
    } catch (err) {
      return null;
    }
  }

  _clearSession() {
    try {
      sessionStorage.removeItem('op64_mp_session');
      sessionStorage.removeItem('op64_mp_snap');
    } catch (err) { /* 略過 */ }
  }

  loadSavedCredentials() {
    var saved = this._readSession();
    return {
      nickname: this._loadLocal('op64_nick') || 'Chef_Master',
      roomCode: '',
      team: (saved && saved.team) || 'red'
    };
  }

  rememberSnapshot(snapshot) {
    if (!snapshot || !this.roomCode) return;
    try {
      sessionStorage.setItem('op64_mp_snap', JSON.stringify({
        roomCode: this.roomCode,
        savedAt: Date.now(),
        snap: snapshot
      }));
    } catch (err) { /* 略過 */ }
  }

  _readSnap() {
    try {
      var raw = JSON.parse(sessionStorage.getItem('op64_mp_snap') || 'null');
      if (!raw || raw.roomCode !== this.roomCode || !raw.snap) return null;
      if (Date.now() - Number(raw.savedAt || 0) > 30000) return null;
      return raw.snap;
    } catch (err) {
      return null;
    }
  }

  consumePendingSnapshot() {
    var snap = this.pendingSnapshot;
    this.pendingSnapshot = null;
    return snap;
  }

  notePeerSeen(id, now) {
    if (!id || id === this.playerId) return;
    this.peerSeen[id] = now || Date.now();
    if (this.peerAbsentSince[id]) delete this.peerAbsentSince[id];
  }

  peerAbsentFor(id, now) {
    var since = this.peerAbsentSince[id];
    if (!since) return null;
    return (now || Date.now()) - since;
  }

  peerSilentFor(id, now) {
    var seen = this.peerSeen[id];
    if (!seen) return null;
    return (now || Date.now()) - seen;
  }

  resetPeerTimers() {
    var now = Date.now();
    var self = this;
    this.peerAbsentSince = {};
    Object.keys(this.roster).forEach(function (id) {
      if (id !== self.playerId) self.peerSeen[id] = now;
    });
  }

  _ensureClient() {
    var creds = window.OP64_NET.resolveCredentials();
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error('NO_SDK');
    }
    var key = creds.url + '|' + creds.key;
    if (!this.client || this._clientKey !== key) {
      if (this.client && this.channel) {
        try { this.client.removeChannel(this.channel); } catch (err) { /* 舊頻道 */ }
        this.channel = null;
      }
      this.client = window.supabase.createClient(creds.url, creds.key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        realtime: { params: { eventsPerSecond: 30 } }
      });
      this._clientKey = key;
    }
    return creds;
  }

  _otherMembers() {
    var self = this;
    return Object.keys(this.roster).filter(function (id) { return id !== self.playerId; })
      .map(function (id) { return self.roster[id]; });
  }

  _electHost() {
    var poolSource = {};
    var self = this;
    Object.keys(this.roster || {}).forEach(function (id) { poolSource[id] = self.roster[id]; });
    (this._probeReplies || []).forEach(function (reply) {
      if (reply && reply.playerId && !poolSource[reply.playerId]) poolSource[reply.playerId] = reply;
    });
    // 永遠以本機最新狀態覆寫自己，避免 Presence 還沒回傳前把已開局的房主誤判回 lobby！
    poolSource[this.playerId] = Object.assign({}, poolSource[this.playerId] || {}, {
      id: this.playerId,
      joinedAt: this.joinedAt,
      phase: this.phase,
      simulating: this.simulating
    });

    if (this.phase === 'playing' && this._pinnedHostId && poolSource[this._pinnedHostId]) {
      this.isHost = this._pinnedHostId === this.playerId;
      if (this.isHost && !this.simulating && !this._resuming) {
        this.simulating = true;
        this._saveSession();
        Promise.resolve().then(function () { self.trackPresence(); });
      }
      return;
    }

    var entries = Object.keys(poolSource).map(function (id) {
      return { id: id, meta: poolSource[id] };
    });
    if (!entries.length) {
      this.isHost = true;
      return;
    }
    var playing = entries.filter(function (entry) { return entry.meta && entry.meta.phase === 'playing'; });
    var simulating = playing.filter(function (entry) { return entry.meta && entry.meta.simulating; });
    var pool = simulating.length ? simulating : (playing.length ? playing : entries);
    var earliest = Infinity;
    var hostId = this.playerId;
    pool.forEach(function (entry) {
      var stamp = Number(entry.meta && entry.meta.joinedAt) || 0;
      if (stamp < earliest || (stamp === earliest && String(entry.id) < String(hostId))) {
        earliest = stamp;
        hostId = entry.id;
      }
    });
    this.isHost = hostId === this.playerId;
    if (this.isHost && this.phase === 'playing' && !this.simulating && !this._resuming) {
      this.simulating = true;
      this._saveSession();
      Promise.resolve().then(function () { self.trackPresence(); });
    }
  }

  _ingestPresence() {
    if (!this.channel) return;
    var state = this.channel.presenceState() || {};
    var next = {};
    var present = {};
    var self = this;
    Object.keys(state).forEach(function (key) {
      var entry = state[key] && state[key][0];
      if (!entry || String(key).indexOf('probe_') === 0) return;
      if (!entry.id) entry.id = key;
      next[key] = entry;
      present[key] = true;
      if (!self._knownPeers[key]) {
        self._knownPeers[key] = true;
        self.notePeerSeen(key);
      }
    });
    Object.keys(this._knownPeers).forEach(function (key) {
      if (key === self.playerId) return;
      if (!present[key]) {
        if (!self.peerAbsentSince[key]) self.peerAbsentSince[key] = Date.now();
      } else if (self.peerAbsentSince[key]) {
        delete self.peerAbsentSince[key];
        self.notePeerSeen(key);
      }
    });
    this.roster = next;
    this._electHost();
    this._enforceCaps();
    if (this.onRosterChanged) this.onRosterChanged();
    var waiters = this._presenceWaiters.splice(0);
    waiters.forEach(function (fn) { fn(); });
  }

  _onBroadcast(event, payload) {
    if (!payload) return;
    if (payload.playerId && payload.playerId !== this.playerId) this.notePeerSeen(payload.playerId);
    if (event === 'MOVE_TARGET') {
      if (this.scene && payload.playerId !== this.playerId) this.scene.onRemoteMoveTarget(payload);
    } else if (event === 'STATION_ACTION_REQ') {
      if (this.isHost && this.scene) this.scene.handleHostStationRequest(payload);
    } else if (event === 'BOAT_ACTION_REQ') {
      if (this.isHost && this.scene && this.scene.handleHostBoatRequest) this.scene.handleHostBoatRequest(payload);
    } else if (event === 'STATION_STATE_SYNC') {
      if (!this.isHost && this.scene) this.scene.applyStationStateSync(payload);
      if (!this.isHost) this.rememberSnapshot(payload);
    } else if (event === 'START_MATCH') {
      if (this.onStartMatch) this.onStartMatch(payload);
    } else if (event === 'MATCH_ENDED') {
      this.phase = 'lobby';
      this.simulating = false;
      this._pinnedHostId = '';
      this._saveSession();
      this.trackPresence();
      if (this.onMatchEnded) this.onMatchEnded(payload);
    } else if (event === 'REMATCH_REQUEST') {
      if (this.onRematchRequest) this.onRematchRequest(payload);
    } else if (event === 'QUICK_PING') {
      if (this.onQuickPing) this.onQuickPing(payload);
    } else if (event === 'COOP_ACHIEVEMENT') {
      if (this.onCoopAchievement) this.onCoopAchievement(payload);
    } else if (event === 'MATCH_SNAPSHOT') {
      this.rememberSnapshot(payload);
      this._resuming = false;
      if (this.onSnapshot) this.onSnapshot(payload);
      this._electHost();
    } else if (event === 'REQUEST_SNAPSHOT') {
      if (!this.isHost || !this.scene || !this.scene.matchActive) return;
      if (this.scene.takenOverIds && this.scene.takenOverIds.has(payload.playerId)) {
        // 允許原玩家重連時直接接回被 AI 暫代的座位！
        if (this.scene.reclaimAISeat) {
          this.scene.reclaimAISeat(payload);
          this._send('SEAT_RECLAIMED', { playerId: payload.playerId, nickname: payload.nickname || '同學' });
        }
      }
      this._send('MATCH_SNAPSHOT', this.scene.exportMatchSnapshot());
    } else if (event === 'RECLAIM_SEAT') {
      if (!this.isHost || !this.scene || !this.scene.matchActive) return;
      if (this.scene.reclaimAISeat) {
        this.scene.reclaimAISeat(payload);
        this._send('SEAT_RECLAIMED', { playerId: payload.playerId, nickname: payload.nickname || '同學' });
      }
      this._send('MATCH_SNAPSHOT', this.scene.exportMatchSnapshot());
    } else if (event === 'SEAT_AI_TAKEOVER') {
      if (this.onSeatAiTakeover) this.onSeatAiTakeover(payload);
    } else if (event === 'SEAT_RECLAIMED') {
      if (this.onSeatReclaimed) this.onSeatReclaimed(payload);
    } else if (event === 'PLAYER_TO_LOBBY') {
      if (payload.playerId !== this.playerId && this.scene && this.scene.matchActive) {
        this.scene.convertHumanSeatToAI(payload.playerId, payload.nickname, { reason: 'leave' });
      }
    } else if (event === 'ROOM_PROBE') {
      if (this._sessionLive && payload.playerId !== this.playerId) {
        var reclaimable = (this.scene && this.scene.matchActive && this.scene.getReclaimableSeats)
          ? this.scene.getReclaimableSeats()
          : [];
        this._send('ROOM_HERE', {
          playerId: this.playerId,
          id: this.playerId,
          nickname: this.nickname,
          team: this.team,
          playMode: this.playMode,
          levelId: this.levelId,
          phase: this.phase,
          joinedAt: this.joinedAt,
          characterId: this.characterId,
          simulating: !!this.simulating,
          reclaimableSeats: reclaimable
        });
      }
    } else if (event === 'ROOM_HERE') {
      if (!payload.playerId || payload.playerId === this.playerId) return;
      if (!payload.id) payload.id = payload.playerId;
      this._probeReplies = this._probeReplies || [];
      if (!this._probeReplies.some(function (reply) { return reply.playerId === payload.playerId; })) {
        this._probeReplies.push(payload);
      }
    }
  }

  _bindChannel(gen) {
    var self = this;
    var channel = this.channel;
    channel.on('presence', { event: 'sync' }, function () {
      if (gen !== self._subGen) return;
      self._ingestPresence();
    });
    ['MOVE_TARGET', 'STATION_ACTION_REQ', 'BOAT_ACTION_REQ', 'STATION_STATE_SYNC', 'START_MATCH', 'MATCH_ENDED', 'REMATCH_REQUEST', 'QUICK_PING', 'COOP_ACHIEVEMENT', 'PING', 'REQUEST_SNAPSHOT', 'MATCH_SNAPSHOT', 'RECLAIM_SEAT', 'SEAT_AI_TAKEOVER', 'SEAT_RECLAIMED', 'PLAYER_TO_LOBBY', 'ROOM_PROBE', 'ROOM_HERE']
      .forEach(function (event) {
        channel.on('broadcast', { event: event }, function (msg) {
          if (gen !== self._subGen) return;
          self._onBroadcast(event, msg && msg.payload);
        });
      });
  }

  _noteTransportDrop(reason) {
    if (this._closing || !this._sessionLive || !this.roomCode) return;
    this.connected = false;
    this.simulating = false;
    this._resuming = this.phase === 'playing';
    this._reconnecting = true;
    if (this.onStatusChanged) this.onStatusChanged(false);
    this._reconnectBudget.noteFailure();
    if (reason) { /* 保留原因供狀態列；重試由 budget 排程 */ }
  }

  _bindConnectivity() {
    if (this._offlineHandler || typeof window === 'undefined') return;
    var self = this;
    this._offlineHandler = function () {
      if (self._closing || !self._sessionLive || !self.roomCode) return;
      self._noteTransportDrop('OFFLINE');
    };
    this._onlineHandler = function () {
      if (self._reconnecting) self._reconnectBudget.retryNow();
    };
    window.addEventListener('offline', this._offlineHandler);
    window.addEventListener('online', this._onlineHandler);
  }

  async _subscribe(code) {
    var creds;
    try {
      creds = this._ensureClient();
    } catch (err) {
      return { ok: false, reason: '連線元件尚未載入。單人、離線 AI 與每日挑戰仍可直接開始。' };
    }
    if (!creds.url || !creds.key) {
      return { ok: false, reason: '課堂連線設定不完整。單人與 AI 仍可遊玩。' };
    }
    this._subGen += 1;
    var gen = this._subGen;
    if (this.channel) {
      try { await this.client.removeChannel(this.channel); } catch (err) { /* 舊頻道 */ }
      this.channel = null;
    }
    this.channel = this.client.channel(window.OP64_NET.channelName(code), {
      config: {
        private: false,
        broadcast: { self: false, ack: false },
        presence: { key: this.playerId }
      }
    });
    this._bindChannel(gen);
    var self = this;
    var timeoutMs = this._reconnecting ? 2000 : 9000;
    var status = await new Promise(function (resolve) {
      var settled = false;
      var timer = setTimeout(function () { if (!settled) { settled = true; resolve('TIMED_OUT'); } }, timeoutMs);
      self.channel.subscribe(function (st) {
        if (gen !== self._subGen) return;
        if (!settled && (st === 'SUBSCRIBED' || st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED')) {
          settled = true;
          clearTimeout(timer);
          resolve(st);
          return;
        }
        if (settled && st === 'SUBSCRIBED' && !self._closing && self.roomCode) {
          self.connected = true;
          if (self._reconnecting) self._reconnectBudget.noteSuccess();
          return;
        }
        if (settled && !self._closing && self._sessionLive && (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED')) {
          self._noteTransportDrop(st);
        }
      });
    });
    if (gen !== this._subGen) return { ok: false, reason: '連線已取消。' };
    if (status !== 'SUBSCRIBED') {
      return { ok: false, reason: '暫時連不上課堂房間（' + status + '）。單人、AI 與每日挑戰仍可離線遊玩。' };
    }
    this.connected = true;
    this._bindConnectivity();
    this._startPing();
    return { ok: true };
  }

  _waitPresence(ms) {
    var self = this;
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(finish, ms);
      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve();
      }
      self._presenceWaiters.push(finish);
    });
  }

  async _dropChannel() {
    this._subGen += 1;
    this._stopPing();
    var channel = this.channel;
    var client = this.client;
    this.channel = null;
    if (channel && client) {
      try { await client.removeChannel(channel); } catch (err) { /* 已關閉 */ }
    }
  }

  _applyProfile(profile) {
    var src = profile || {};
    if (src.nickname) this.nickname = String(src.nickname).trim().slice(0, 14) || '主廚';
    if (src.characterId) this.characterId = src.characterId;
    if (src.levelId) this.levelId = src.levelId;
    if (src.team === 'blue' || src.team === 'red') this.team = src.team;
    if (src.playMode === '2v2' || src.playMode === 'coop') this.playMode = src.playMode;
    try { localStorage.setItem('op64_nick', this.nickname); } catch (err) { /* 略過 */ }
  }

  _delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  _rosterFromProbes() {
    var roster = {};
    var self = this;
    Object.keys(this.roster || {}).forEach(function (id) {
      if (id !== self.playerId) roster[id] = self.roster[id];
    });
    (this._probeReplies || []).forEach(function (reply) {
      if (!reply || !reply.playerId || reply.playerId === self.playerId) return;
      roster[reply.playerId] = reply;
    });
    return roster;
  }

  async _askWhoIsHere(ms) {
    this._probeReplies = [];
    this._send('ROOM_PROBE', { playerId: this.playerId });
    await this._delay(ms || 1200);
    return this._rosterFromProbes();
  }

  _enforceCaps() {
    if (!this._sessionLive || this._closing || this._kicking || this._resuming || this.phase === 'playing') return;
    // 已在房間大廳就座的成員只需檢查人數／隊伍上限，不可因房主剛按下「開始對局」就被踢出房間！
    var decision = window.OP64_NET.evaluateJoin(this.roster, this.playerId, this.team, this.playMode, { resuming: true });
    if (decision.ok) return;
    this._kicking = true;
    this.pendingNotice = decision.reason;
    var self = this;
    this.leaveRoom().then(function () { self._kicking = false; });
  }

  _pickRoomCode() {
    var code = '';
    var guard = 0;
    do {
      code = window.OP64_NET.randomRoomCode();
      guard += 1;
    } while (this._triedCodes.indexOf(code) !== -1 && guard < 20);
    this._triedCodes.push(code);
    return code;
  }

  async createRoom(profile) {
    await this._dropChannel();
    this._closing = false;
    this._reconnecting = false;
    this._reconnectBudget.reset();
    this._sessionLive = false;
    this._resuming = false;
    this.simulating = false;
    this.phase = 'lobby';
    this.ready = false;
    this.roster = {};
    this._knownPeers = {};
    this.peerSeen = {};
    this.peerAbsentSince = {};
    this._triedCodes = [];
    this._claiming = true;
    this._applyProfile(profile);
    this.playMode = profile && profile.playMode === '2v2' ? '2v2' : 'coop';

    var lastReason = '暫時找不到空的房號，請再按一次建立房間。';
    for (var attempt = 0; attempt < 5; attempt += 1) {
      var code = this._pickRoomCode();
      var opened = await this._subscribe(code);
      if (!opened.ok) {
        this._claiming = false;
        return opened;
      }
      this.roomCode = code;
      this.joinedAt = Date.now();
      this.isHost = true;
      var seen = await this._askWhoIsHere(1200);
      if (Object.keys(seen).length === 0) {
        this._claiming = false;
        this._sessionLive = true;
        this._electHost();
        this._saveSession();
        if (this.onStatusChanged) this.onStatusChanged(true);
        await this.trackPresence();
        if (this.onRoomChanged) this.onRoomChanged();
        return { ok: true, roomCode: code, isHost: true, playMode: this.playMode };
      }
      lastReason = '房號 ' + code + ' 已有人，正在換一組…';
      await this._dropChannel();
      this.connected = false;
      this.roomCode = '';
    }
    this._claiming = false;
    return { ok: false, reason: lastReason };
  }

  async joinRoom(code, profile) {
    var clean = String(code || '').replace(/\D/g, '').slice(0, 4);
    if (!window.OP64_NET.isValidRoomCode(clean)) {
      return { ok: false, reason: '請輸入 4 位數字房號。' };
    }
    await this._dropChannel();
    this._closing = false;
    this._claiming = false;
    this._reconnecting = false;
    this._reconnectBudget.reset();
    this._sessionLive = false;
    this._resuming = !!(profile && profile.resuming);
    this.simulating = false;
    this.phase = 'lobby';
    this.ready = false;
    this.roster = {};
    this._applyProfile(profile);

    var opened = await this._subscribe(clean);
    if (!opened.ok) return opened;
    this.roomCode = clean;
    var seen = await this._askWhoIsHere(1200);
    var saved = this._readSession();
    var lastSeat = this._readLastSeat();

    // 檢查房間是否正在進行中，且有屬於同一位玩家的「AI 接管座位」可立即接回！
    var matchedSeat = null;
    var playingHost = null;
    var selfNick = String(this.nickname || '').trim().toLowerCase();
    (this._probeReplies || []).forEach(function (reply) {
      if (!reply || reply.phase !== 'playing') return;
      if (!playingHost || reply.simulating) playingHost = reply;
      var seats = reply.reclaimableSeats || [];
      for (var i = 0; i < seats.length; i++) {
        var s = seats[i];
        if (!s || !s.playerId) continue;
        var idMatch = s.playerId === this.playerId || (lastSeat && lastSeat.roomCode === clean && s.playerId === lastSeat.playerId);
        var nickMatch = selfNick && s.nickname && String(s.nickname).trim().toLowerCase() === selfNick;
        if (idMatch || nickMatch) {
          matchedSeat = s;
          break;
        }
      }
    }, this);

    var canReclaim = !!matchedSeat;
    if (canReclaim) {
      this._resuming = true;
      var prevPid = this.playerId;
      this.playerId = matchedSeat.playerId;
      if (matchedSeat.team === 'blue' || matchedSeat.team === 'red') this.team = matchedSeat.team;
      if (playingHost && playingHost.levelId) this.levelId = playingHost.levelId;
      if (prevPid !== this.playerId) {
        // 用原本的 playerId 重新綁定 Presence key，讓房主精準識別為同一位玩家
        var reopened = await this._subscribe(clean);
        if (!reopened.ok) return reopened;
      }
    }

    var decision = window.OP64_NET.evaluateJoin(
      seen,
      this.playerId,
      this.team,
      this.playMode,
      { resuming: this._resuming }
    );
    if (!decision.ok) {
      await this.leaveRoom();
      return decision;
    }
    this.playMode = decision.playMode;
    this.team = canReclaim && matchedSeat.team ? matchedSeat.team : decision.team;
    if (saved && saved.roomCode === clean && saved.playerId === this.playerId && saved.joinedAt) {
      this.joinedAt = saved.joinedAt;
    } else if (lastSeat && lastSeat.roomCode === clean && lastSeat.playerId === this.playerId && lastSeat.joinedAt) {
      this.joinedAt = lastSeat.joinedAt;
    } else {
      this.joinedAt = Date.now();
    }
    if (canReclaim || (saved && saved.phase === 'playing' && this._resuming)) this.phase = 'playing';
    await this.trackPresence();
    await this._waitPresence(400);
    this._electHost();
    this._sessionLive = true;
    this._resuming = false;
    this._saveSession();
    if (canReclaim) {
      this.sendReclaimSeat();
    }
    if (this.onStatusChanged) this.onStatusChanged(true);
    if (this.onRoomChanged) this.onRoomChanged();
    return {
      ok: true,
      roomCode: clean,
      isHost: this.isHost,
      playMode: this.playMode,
      levelId: this.levelId,
      team: this.team,
      switched: !!decision.switched,
      reclaimed: canReclaim,
      empty: Object.keys(seen).length === 0
    };
  }

  async resumeIfNeeded() {
    var saved = this._readSession();
    if (!saved || !window.OP64_NET.isValidRoomCode(saved.roomCode) || !saved.playerId) {
      return { ok: false, skipped: true };
    }
    this.playerId = saved.playerId;
    this.joinedAt = saved.joinedAt || Date.now();
    this.nickname = saved.nickname || this.nickname;
    this.team = saved.team === 'blue' ? 'blue' : 'red';
    this.playMode = saved.playMode === '2v2' ? '2v2' : 'coop';
    this.levelId = saved.levelId || 'level1';
    this.characterId = saved.characterId || this.characterId;
    this.phase = saved.phase === 'playing' ? 'playing' : 'lobby';
    this._resuming = this.phase === 'playing';
    this.simulating = false;
    this._closing = false;
    var opened = await this._subscribe(saved.roomCode);
    if (!opened.ok) {
      this._resuming = false;
      return opened;
    }
    this.roomCode = saved.roomCode;
    await this.trackPresence();
    var seen = await this._askWhoIsHere(1200);
    this._electHost();
    var othersSimulating = Object.keys(seen).some(function (id) {
      return id !== this.playerId && seen[id] && seen[id].simulating;
    }, this);
    var preferLocalSnap = false;
    if (this._resuming && !othersSimulating) {
      this.simulating = true;
      this.isHost = true;
      preferLocalSnap = true;
      await this.trackPresence();
    }
    this._sessionLive = true;
    this._saveSession();
    if (this.onStatusChanged) this.onStatusChanged(true);
    if (this.onRoomChanged) this.onRoomChanged();
    return {
      ok: true,
      phase: this.phase,
      levelId: this.levelId,
      playMode: this.playMode,
      roomCode: this.roomCode,
      preferLocalSnap: preferLocalSnap,
      localSnap: preferLocalSnap ? this._readSnap() : null
    };
  }

  async trackPresence() {
    if (!this.channel || !this.connected) return;
    try {
      await this.channel.track({
        id: this.playerId,
        nickname: this.nickname,
        team: this.team,
        characterId: this.characterId,
        ready: this.ready,
        playMode: this.playMode,
        levelId: this.levelId,
        joinedAt: this.joinedAt,
        phase: this.phase,
        simulating: !!this.simulating
      });
    } catch (err) { /* 下一次 presence 會再送 */ }
  }

  markMatchStarted(levelId, playMode, opts) {
    this.phase = 'playing';
    this.levelId = levelId || this.levelId;
    if (playMode === 'coop' || playMode === '2v2') this.playMode = playMode;
    if (opts && opts.hostId) {
      this._pinnedHostId = opts.hostId;
      this.isHost = opts.hostId === this.playerId;
    } else if (this.isHost) {
      this._pinnedHostId = this.playerId;
    }
    this.simulating = !!this.isHost && !this._resuming;
    this.resetPeerTimers();
    this._saveSession();
    this._startPing();
    if (this.connected && this.phase === 'playing') {
      this._send('PING', { playerId: this.playerId, t: Date.now() });
    }
    this.trackPresence();
  }

  markMatchEnded() {
    if (!this.connected) return;
    var nickname = this.nickname;
    var playerId = this.playerId;
    this.phase = 'lobby';
    this.simulating = false;
    this._pinnedHostId = '';
    this._saveSession();
    this._send('PLAYER_TO_LOBBY', { playerId: playerId, nickname: nickname });
    this.trackPresence();
  }

  _send(event, payload) {
    if (!this.channel || !this.connected) return;
    try {
      this.channel.send({ type: 'broadcast', event: event, payload: payload });
    } catch (err) { /* 斷線時由重連處理 */ }
  }

  _startPing() {
    this._stopPing();
    var self = this;
    this._pingTimer = setInterval(function () {
      if (self.connected && self.phase === 'playing') {
        self._send('PING', { playerId: self.playerId, t: Date.now() });
      }
    }, 2000);
  }

  _stopPing() {
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = 0;
    }
  }

  sendMoveTarget(payload, force) {
    if (!this.connected || !this.channel) return;
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (!force && now - this.lastMoveBroadcast < 75) return;
    this.lastMoveBroadcast = now;
    this._send('MOVE_TARGET', Object.assign({ playerId: this.playerId }, payload || {}));
  }

  sendStationRequest(stationIdx, heldItem, actionKind, reqSeq) {
    if (!this.connected || !this.channel) return;
    this._send('STATION_ACTION_REQ', {
      playerId: this.playerId,
      team: this.team,
      stationIdx: stationIdx,
      actionKind: actionKind || 'interact',
      reqSeq: reqSeq || 0
    });
  }

  sendBoatRequest(boatId, opts) {
    if (!this.connected || !this.channel) return;
    var extra = (opts && typeof opts === 'object' && !opts.kind) ? opts : {};
    this._send('BOAT_ACTION_REQ', {
      playerId: this.playerId,
      team: this.team,
      boatId: boatId,
      riverCol: extra.riverCol,
      bankRow: extra.bankRow,
      actionKind: extra.actionKind || 'boat_interact',
      reqSeq: extra.reqSeq || 0
    });
  }

  broadcastStationSync(snapshot) {
    if (!this.connected || !this.isHost) return;
    this.rememberSnapshot(snapshot);
    this._send('STATION_STATE_SYNC', snapshot);
  }

  broadcastStartMatch(config) {
    if (!this.connected || !this.channel) return;
    this._send('START_MATCH', Object.assign({ hostId: this.playerId }, config || {}));
  }

  broadcastMatchEnded(resultPayload) {
    if (!this.connected || !this.channel) return;
    this.phase = 'lobby';
    this.simulating = false;
    this._pinnedHostId = '';
    this._saveSession();
    this._send('MATCH_ENDED', resultPayload || {});
    this.trackPresence();
  }

  sendRematchRequest(payload) {
    if (!this.connected || !this.channel) return;
    this._send('REMATCH_REQUEST', Object.assign({
      playerId: this.playerId,
      nickname: this.nickname
    }, payload || {}));
  }

  sendReclaimSeat() {
    if (!this.connected || !this.channel) return;
    this._send('RECLAIM_SEAT', {
      playerId: this.playerId,
      nickname: this.nickname,
      characterId: this.characterId,
      team: this.team
    });
  }

  sendQuickPing(kind, label) {
    if (!this.connected || !this.channel) return;
    this._send('QUICK_PING', {
      playerId: this.playerId,
      nickname: this.nickname,
      kind: kind,
      label: label
    });
  }

  broadcastCoopAchievement(achId) {
    if (!this.connected || !this.channel || !achId) return;
    this._send('COOP_ACHIEVEMENT', {
      playerId: this.playerId,
      nickname: this.nickname,
      achId: achId
    });
  }

  broadcastSeatAi(payload) {
    this._send('SEAT_AI_TAKEOVER', payload || {});
  }

  requestSnapshot() {
    this._send('REQUEST_SNAPSHOT', { playerId: this.playerId, nickname: this.nickname });
  }

  async _failReconnect() {
    var wasPlaying = this.phase === 'playing';
    this._claiming = false;
    this._reconnecting = false;
    this._sessionLive = false;
    this._reconnectBudget.reset();
    this._clearSession();
    await this._dropChannel();
    this.connected = false;
    this.roomCode = '';
    this.phase = 'lobby';
    this.simulating = false;
    this._pinnedHostId = '';
    this.roster = {};
    this.isHost = true;
    if (this.onReconnectStatus) this.onReconnectStatus({ state: 'failed', wasPlaying: wasPlaying });
    if (this.onStatusChanged) this.onStatusChanged(false);
    if (this.onRoomChanged) this.onRoomChanged();
  }

  async leaveRoom() {
    this._closing = true;
    this._claiming = false;
    this._reconnecting = false;
    this._sessionLive = false;
    this._reconnectBudget.reset();
    this._clearSession();
    await this._dropChannel();
    this.connected = false;
    this.roomCode = '';
    this.phase = 'lobby';
    this.simulating = false;
    this.isHost = true;
    this._pinnedHostId = '';
    this.roster = {};
    this._closing = false;
    if (this.onStatusChanged) this.onStatusChanged(false);
    if (this.onRoomChanged) this.onRoomChanged();
  }

  disconnect() {
    return this.leaveRoom();
  }
}

window.NET = new MultiplayerManager();
