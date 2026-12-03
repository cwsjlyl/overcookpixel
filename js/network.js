/**
 * Supabase Realtime 多人連線架構（Presence + Host-Authoritative + 自適應 20Hz/15Hz Broadcast）
 */
class MultiplayerManager {
  constructor() {
    this.client = null;
    this.channel = null;
    this.mode = 'local'; // 'local' | 'online'
    this.playerId = 'p_' + Math.random().toString(36).slice(2, 9);
    this.nickname = 'Chef_Master';
    this.roomCode = '8824';
    this.team = 'red';
    this.ready = false;
    this.joinedAt = Date.now();
    this.isHost = true;
    this.roster = {};
    this.lastPosSent = 0;
    this.scene = null;
    this.onRosterChanged = null;
    this.onStartMatch = null;
  }

  async connect(url, anonKey, nickname, roomCode, team) {
    this.disconnect();
    this.nickname = nickname || 'Chef';
    this.roomCode = roomCode || '8824';
    this.team = team;
    this.joinedAt = Date.now();

    if (!url || !anonKey || !window.supabase) {
      this.mode = 'local';
      this.isHost = true;
      return { ok: false, reason: '未填寫 Supabase 憑證，已維持單機雙人對戰模式' };
    }

    try {
      this.client = window.supabase.createClient(url.trim(), anonKey.trim(), {
        realtime: { params: { eventsPerSecond: 40 } }
      });

      this.channel = this.client.channel(`overpixel_room_${this.roomCode}`, {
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

          Object.keys(state).forEach((key) => {
            const entry = state[key][0];
            if (entry) {
              this.roster[key] = entry;
              if (entry.joinedAt < earliest) {
                earliest = entry.joinedAt;
                hostId = key;
              }
            }
          });
          this.isHost = hostId === this.playerId;
          if (this.onRosterChanged) this.onRosterChanged();
        })
        .on('broadcast', { event: 'pos' }, ({ payload }) => {
          if (this.scene && payload && payload.id !== this.playerId) {
            this.scene.onRemotePlayerPos(payload);
          }
        })
        .on('broadcast', { event: 'station_req' }, ({ payload }) => {
          if (this.isHost && this.scene) {
            this.scene.handleHostStationRequest(payload);
          }
        })
        .on('broadcast', { event: 'world_sync' }, ({ payload }) => {
          if (!this.isHost && this.scene) {
            this.scene.applyHostWorldSync(payload);
          }
        })
        .on('broadcast', { event: 'start_game' }, ({ payload }) => {
          if (this.onStartMatch) this.onStartMatch(payload);
        })
        .on('broadcast', { event: 'sabotage' }, ({ payload }) => {
          if (this.scene) this.scene.applySabotage(payload.targetTeam, payload.kind, false);
        });

      const status = await new Promise((resolve) => {
        this.channel.subscribe(async (st) => {
          if (st === 'SUBSCRIBED') {
            await this.trackPresence();
            resolve('SUBSCRIBED');
          } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') {
            resolve(st);
          }
        });
      });

      if (status === 'SUBSCRIBED') {
        this.mode = 'online';
        return { ok: true };
      }
      this.mode = 'local';
      return { ok: false, reason: `連線狀態: ${status}` };
    } catch (err) {
      this.mode = 'local';
      return { ok: false, reason: err.message || '連線失敗' };
    }
  }

  async trackPresence() {
    if (!this.channel) return;
    await this.channel.track({
      id: this.playerId,
      nickname: this.nickname,
      team: this.team,
      ready: this.ready,
      joinedAt: this.joinedAt
    });
  }

  sendPosSync(chefData) {
    if (this.mode !== 'online' || !this.channel) return;
    const now = performance.now();
    // 雙人 20Hz (50ms)；3~4 人同場自動切換為 15Hz (66ms) 避免超過免費版訊息額度
    const playerCount = Object.keys(this.roster).length;
    const intervalMs = playerCount > 2 ? 66 : 50;
    if (now - this.lastPosSent < intervalMs) return;
    this.lastPosSent = now;
    this.channel.send({
      type: 'broadcast',
      event: 'pos',
      payload: { id: this.playerId, ...chefData }
    });
  }

  broadcast(event, payload) {
    if (this.mode !== 'online' || !this.channel) return;
    this.channel.send({ type: 'broadcast', event, payload });
  }

  disconnect() {
    if (this.channel && this.client) {
      this.client.removeChannel(this.channel);
    }
    this.channel = null;
    this.mode = 'local';
    this.isHost = true;
  }
}

window.NET = new MultiplayerManager();
