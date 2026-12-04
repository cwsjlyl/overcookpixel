/**
 * OVERPIXEL! 64 課堂連線設定。
 * 只使用 Multiple Kart 同一個免費 Supabase 專案的 Realtime（Broadcast + Presence）。
 * 頻道前綴是 overpixel64_room_，與 cwsj-mk8- 賽車房分開。
 * 這裡只放前端可用的 anon public key。不要加入 service_role。
 */
(function (root) {
  var BAKED_URL = 'https://qzrnsiocsdgfqbtvrzhc.supabase.co';
  var BAKED_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6cm5zaW9jc2RnZnFidHZyemhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3MjA2NjksImV4cCI6MjExMDI5NjY2OX0.915w31kqlh7sAAWivQHO20nLSK1GES8mZaJR5tyVgWE';
  var URL_KEY = 'op64_sb_url_override';
  var KEY_KEY = 'op64_sb_key_override';
  var CHANNEL_PREFIX = 'overpixel64_room_';
  var RECONNECT_BUDGET_MS = 10000;

  function storage() {
    try {
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (err) { /* 私密模式可能擋下 */ }
    return null;
  }

  function looksLikeServiceRole(key) {
    var text = String(key || '');
    if (/service_role/i.test(text) || /^sb_secret_/i.test(text.trim())) return true;
    var parts = text.split('.');
    if (parts.length < 2) return false;
    try {
      var padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      while (padded.length % 4) padded += '=';
      var json = JSON.parse(atob(padded));
      return json.role === 'service_role';
    } catch (err) {
      return false;
    }
  }

  function readOverride() {
    var store = storage();
    if (!store) return { url: '', key: '' };
    return {
      url: String(store.getItem(URL_KEY) || '').trim(),
      key: String(store.getItem(KEY_KEY) || '').trim()
    };
  }

  function resolveCredentials() {
    var saved = readOverride();
    if (saved.url && saved.key && !looksLikeServiceRole(saved.key) && /^https:\/\//i.test(saved.url)) {
      return { url: saved.url.replace(/\/$/, ''), key: saved.key, usingOverride: true };
    }
    return { url: BAKED_URL, key: BAKED_ANON_KEY, usingOverride: false };
  }

  function saveOverride(url, key) {
    var cleanUrl = String(url || '').trim().replace(/\/$/, '');
    var cleanKey = String(key || '').trim();
    if (!cleanUrl && !cleanKey) {
      return clearOverride();
    }
    if (!/^https:\/\//i.test(cleanUrl)) {
      return { ok: false, reason: '網址要以 https:// 開頭。' };
    }
    if (!cleanKey) {
      return { ok: false, reason: '請一併填上 anon public key，或按回復課堂預設。' };
    }
    if (looksLikeServiceRole(cleanKey)) {
      return { ok: false, reason: '不可以貼上 service_role。請用 anon public key。' };
    }
    if (cleanUrl === BAKED_URL && cleanKey === BAKED_ANON_KEY) {
      return clearOverride();
    }
    var store = storage();
    if (!store) return { ok: false, reason: '這個瀏覽器不能儲存覆寫設定。' };
    store.setItem(URL_KEY, cleanUrl);
    store.setItem(KEY_KEY, cleanKey);
    return { ok: true, usingOverride: true };
  }

  function clearOverride() {
    var store = storage();
    if (store) {
      store.removeItem(URL_KEY);
      store.removeItem(KEY_KEY);
    }
    return { ok: true, usingOverride: false, cleared: true };
  }

  function channelName(code) {
    return CHANNEL_PREFIX + String(code || '').trim();
  }

  function isValidRoomCode(code) {
    return /^\d{4}$/.test(String(code || '').trim());
  }

  function randomRoomCode(rng) {
    var roll = typeof rng === 'function' ? rng : Math.random;
    return String(Math.floor(1000 + roll() * 9000));
  }

  function evaluateJoin(roster, selfId, preferredTeam, announcedMode, opts) {
    var others = [];
    var source = roster || {};
    Object.keys(source).forEach(function (key) {
      var member = source[key];
      if (!member || member.id === selfId || key === selfId) return;
      others.push(member);
    });
    var playing = others.some(function (member) { return member.phase === 'playing'; });
    if (playing && !(opts && opts.resuming)) {
      return {
        ok: false,
        reason: '這間房正在對局。請等這一局結束；剛斷線的同學可以在 10 秒內重新整理，回到原來的位置。'
      };
    }
    var host = others.slice().sort(function (a, b) {
      return (Number(a.joinedAt) || 0) - (Number(b.joinedAt) || 0);
    })[0];
    var playMode = host && (host.playMode === 'coop' || host.playMode === '2v2')
      ? host.playMode
      : (announcedMode === '2v2' ? '2v2' : 'coop');

    if (playMode === 'coop') {
      if (others.length >= 2) {
        return { ok: false, reason: '合作房間已滿（最多 2 位真人）。空位會由 AI 補上。' };
      }
      return { ok: true, playMode: 'coop', team: 'red', switched: false };
    }

    if (others.length >= 4) {
      return { ok: false, reason: '2v2 房間已滿（最多 4 位真人，紅隊 2 人、藍隊 2 人）。' };
    }
    var red = others.filter(function (member) { return (member.team || 'red') !== 'blue'; }).length;
    var blue = others.filter(function (member) { return member.team === 'blue'; }).length;
    var wanted = preferredTeam === 'blue' ? 'blue' : 'red';
    var team = wanted;
    if (team === 'red' && red >= 2 && blue < 2) team = 'blue';
    else if (team === 'blue' && blue >= 2 && red < 2) team = 'red';
    if ((team === 'red' && red >= 2) || (team === 'blue' && blue >= 2)) {
      return { ok: false, reason: '紅隊與藍隊都已有 2 位真人。' };
    }
    return { ok: true, playMode: '2v2', team: team, switched: team !== wanted };
  }

  function createReconnectBudget(options) {
    var opts = options || {};
    var bufferMs = opts.bufferMs != null ? opts.bufferMs : RECONNECT_BUDGET_MS;
    var intervalMs = opts.intervalMs != null ? opts.intervalMs : 500;
    var downSince = 0;
    var formal = false;
    var tries = 0;
    var timer = 0;
    var nowFn = opts.now || function () { return Date.now(); };
    var clearFn = opts.clearTimeoutFn || clearTimeout;
    var setFn = opts.setTimeoutFn || setTimeout;

    function state() {
      return { downSince: downSince, formal: formal, tries: tries, retrying: !!(downSince && !formal) };
    }
    function clearTimer() {
      if (timer) {
        clearFn(timer);
        timer = 0;
      }
    }
    return {
      state: state,
      noteSuccess: function () {
        var wasDown = !!downSince;
        downSince = 0;
        formal = false;
        tries = 0;
        clearTimer();
        if (wasDown && opts.onRecovered) opts.onRecovered();
      },
      noteFailure: function (now) {
        var stamp = now != null ? now : nowFn();
        if (formal) return state();
        if (!downSince) downSince = stamp;
        tries += 1;
        var elapsed = stamp - downSince;
        if (elapsed >= bufferMs) {
          formal = true;
          clearTimer();
          if (opts.onFormalDisconnect) opts.onFormalDisconnect({ elapsed: elapsed, tries: tries });
          return state();
        }
        if (opts.onRetrying) opts.onRetrying({ elapsed: elapsed, tries: tries, remain: bufferMs - elapsed });
        clearTimer();
        var wait = Math.max(200, Math.min(intervalMs, bufferMs - elapsed));
        timer = setFn(function () {
          timer = 0;
          if (opts.retry) opts.retry();
        }, wait);
        return state();
      },
      retryNow: function () {
        if (!downSince || formal) return state();
        clearTimer();
        if (opts.retry) opts.retry();
        return state();
      },
      reset: function () {
        downSince = 0;
        formal = false;
        tries = 0;
        clearTimer();
      }
    };
  }

  root.OP64_NET = {
    BAKED_URL: BAKED_URL,
    BAKED_ANON_KEY: BAKED_ANON_KEY,
    CHANNEL_PREFIX: CHANNEL_PREFIX,
    RECONNECT_BUDGET_MS: RECONNECT_BUDGET_MS,
    looksLikeServiceRole: looksLikeServiceRole,
    resolveCredentials: resolveCredentials,
    saveOverride: saveOverride,
    clearOverride: clearOverride,
    channelName: channelName,
    isValidRoomCode: isValidRoomCode,
    randomRoomCode: randomRoomCode,
    evaluateJoin: evaluateJoin,
    createReconnectBudget: createReconnectBudget
  };
})(typeof window !== 'undefined' ? window : globalThis);
