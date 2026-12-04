/**
 * OVERPIXEL! 64 — Supabase Realtime v2 事件驅動多人連線管理器
 * 支援模式：
 *  - 'solo': 單人闖關
 *  - 'coop': Supabase 雙人合作同廚
 *  - 'versus': 1v1 分邊對戰（紅藍對稱廚房，支援 Supabase 連線或單機 AI 對手）
 *
 * 連線優化（點擊移動優勢）：
 *  - 僅在點擊尋路目標變更時廣播 { playerId, targetTileX, targetTileY, heldItem }
 *  - 工作台互動採 Host-Authoritative 統一裁決並廣播 STATION_STATE_SYNC，杜絕競態複製/消失 Bug
 */
class MultiplayerManager {
  constructor() {
    this.client = null;
    this.channel = null;
    this.connected = false;
    this.playMode = 'solo'; // 'solo' | 'coop' | '2v2'
    this.levelId = 'level1';
    this.characterId = localStorage.getItem('op64_char') || 'chef_male';
    this.playerId = 'chef_' + Math.random().toString(36).slice(2, 9);
    this.nickname = localStorage.getItem('op64_nick') || 'Chef_Master';
    this.roomCode = localStorage.getItem('op64_room') || '8824';
    this.team = 'red';
    this.ready = false;
    this.joinedAt = Date.now();
    this.isHost = true;
    this.roster = {};
    this.scene = null;
    this.lastMoveBroadcast = 0;

    this.onRosterChanged = null;
    this.onStartMatch = null;
    this.onStatusChanged = null;
  }

  saveCredentials(url, anonKey, nickname, roomCode) {
    try {
      if (url !== undefined) localStorage.setItem('op64_sb_url', url.trim());
      if (anonKey !== undefined) localStorage.setItem('op64_sb_key', anonKey.trim());
      if (nickname !== undefined) localStorage.setItem('op64_nick', nickname.trim() || 'Chef');
      if (roomCode !== undefined) localStorage.setItem('op64_room', roomCode.trim() || '8824');
    } catch (_) {}
  }

  loadSavedCredentials() {
    return {
      url: localStorage.getItem('op64_sb_url') || '',
      key: localStorage.getItem('op64_sb_key') || '',
      nickname: localStorage.getItem('op64_nick') || 'Chef_Master',
      roomCode: localStorage.getItem('op64_room') || '8824'
    };
  }

  async connect(url, anonKey, nickname, roomCode, team, playMode, levelId) {
    this.disconnect();
    this.nickname = (nickname || 'Chef').trim().slice(0, 14);
    this.roomCode = (roomCode || '8824').trim().slice(0, 4);
    this.team = team || 'red';
    this.playMode = playMode || 'coop';
    this.levelId = levelId || 'level1';
    this.joinedAt = Date.now();
    this.saveCredentials(url, anonKey, this.nickname, this.roomCode);

    if (!url || !anonKey || !window.supabase) {
      this.connected = false;
      this.isHost = true;
      return {
        ok: false,
        reason: '未填寫 Supabase 憑證，可直接使用單人闖關或 1v1 單機 AI 對戰模式！'
      };
    }

    try {
      this.client = window.supabase.createClient(url.trim(), anonKey.trim(), {
        realtime: { params: { eventsPerSecond: 30 } }
      });

      this.channel = this.client.channel(`overpixel64_room_${this.roomCode}`, {
        config: {
          broadcast: { self: false },
          presence: { key: this.playerId }
        }
      });

      this.channel
        .on('presence', { event: 'sync' }, () => {
          const state = this.channel.presenceState();
          this.roster = {};
          let earliest = Infinity;
          let hostId = this.playerId;

          Object.keys(state).forEach((k) => {
            const entry = state[k][0];
            if (entry) {
              this.roster[k] = entry;
              if (entry.joinedAt < earliest) {
                earliest = entry.joinedAt;
                hostId = k;
              }
            }
          });
          this.isHost = hostId === this.playerId;
          if (this.onRosterChanged) this.onRosterChanged();
        })
        .on('broadcast', { event: 'MOVE_TARGET' }, ({ payload }) => {
          if (this.scene && payload && payload.playerId !== this.playerId) {
            this.scene.onRemoteMoveTarget(payload);
          }
        })
        .on('broadcast', { event: 'STATION_ACTION_REQ' }, ({ payload }) => {
          if (this.isHost && this.scene && payload) {
            this.scene.handleHostStationRequest(payload);
          }
        })
        .on('broadcast', { event: 'STATION_STATE_SYNC' }, ({ payload }) => {
          if (!this.isHost && this.scene && payload) {
            this.scene.applyStationStateSync(payload);
          }
        })
        .on('broadcast', { event: 'START_MATCH' }, ({ payload }) => {
          if (this.onStartMatch && payload) {
            this.onStartMatch(payload);
          }
        });

      const status = await new Promise((resolve) => {
        const timeout = setTimeout(() => resolve('TIMED_OUT'), 9000);
        this.channel.subscribe(async (st) => {
          if (st === 'SUBSCRIBED') {
            clearTimeout(timeout);
            await this.trackPresence();
            resolve('SUBSCRIBED');
          } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') {
            clearTimeout(timeout);
            resolve(st);
          }
        });
      });

      if (status === 'SUBSCRIBED') {
        this.connected = true;
        if (this.onStatusChanged) this.onStatusChanged(true);
        return { ok: true };
      }

      this.disconnect();
      return { ok: false, reason: `連線逾時或失敗 (${status})` };
    } catch (err) {
      this.disconnect();
      return { ok: false, reason: err.message || 'Supabase 連線異常' };
    }
  }

  async trackPresence() {
    if (!this.channel) return;
    await this.channel.track({
      id: this.playerId,
      nickname: this.nickname,
      team: this.team,
      characterId: this.characterId,
      ready: this.ready,
      playMode: this.playMode,
      levelId: this.levelId,
      joinedAt: this.joinedAt
    });
  }

  sendMoveTarget(payload, force = false) {
    if (!this.connected || !this.channel) return;
    const now = performance.now();
    if (!force && now - this.lastMoveBroadcast < 75) return;
    this.lastMoveBroadcast = now;
    this.channel.send({
      type: 'broadcast',
      event: 'MOVE_TARGET',
      payload: { playerId: this.playerId, ...payload }
    });
  }

  sendStationRequest(stationIdx, heldItem, actionKind = 'interact') {
    if (!this.connected || !this.channel) return;
    this.channel.send({
      type: 'broadcast',
      event: 'STATION_ACTION_REQ',
      payload: {
        playerId: this.playerId,
        team: this.team,
        stationIdx,
        heldItem,
        actionKind
      }
    });
  }

  broadcastStationSync(snapshot) {
    if (!this.connected || !this.channel || !this.isHost) return;
    this.channel.send({
      type: 'broadcast',
      event: 'STATION_STATE_SYNC',
      payload: snapshot
    });
  }

  broadcastStartMatch(config) {
    if (!this.connected || !this.channel) return;
    this.channel.send({
      type: 'broadcast',
      event: 'START_MATCH',
      payload: config
    });
  }

  disconnect() {
    if (this.channel && this.client) {
      try {
        this.client.removeChannel(this.channel);
      } catch (_) {}
    }
    this.channel = null;
    this.client = null;
    this.connected = false;
    this.isHost = true;
    this.roster = {};
    if (this.onStatusChanged) this.onStatusChanged(false);
  }
}

window.NET = new MultiplayerManager();
