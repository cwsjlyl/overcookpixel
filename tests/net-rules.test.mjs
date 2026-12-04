import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const store = new Map();
const context = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  },
  atob: (value) => Buffer.from(value, 'base64').toString('utf8'),
  console
};
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('../js/net-config.js', import.meta.url), 'utf8'), context);
const net = context.OP64_NET;

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.equal(html.includes('value="8824"'), false, 'lobby must not default to room 8824');
assert.match(html, /id="btn-create-room"/);
assert.match(html, /id="btn-join-room"/);
assert.match(html, /id="mp-advanced" class="mp-advanced hidden"/);
assert.equal(html.includes('nds-graphics'), false);

const creds = net.resolveCredentials();
assert.equal(creds.usingOverride, false);
assert.equal(creds.url, 'https://qzrnsiocsdgfqbtvrzhc.supabase.co');
const payload = JSON.parse(Buffer.from(creds.key.split('.')[1], 'base64').toString('utf8'));
assert.equal(payload.role, 'anon');
assert.equal(payload.ref, 'qzrnsiocsdgfqbtvrzhc');
assert.equal(net.looksLikeServiceRole(creds.key), false);
assert.equal(net.CHANNEL_PREFIX, 'overpixel64_room_');
assert.equal(net.channelName('2468'), 'overpixel64_room_2468');
assert.equal(net.channelName('2468').startsWith('cwsj-mk8-'), false);
assert.equal(net.RECONNECT_BUDGET_MS, 10000);
assert.equal(net.isValidRoomCode('2468'), true);
assert.equal(net.isValidRoomCode('882'), false);
assert.equal(net.isValidRoomCode(''), false);

const rejected = net.saveOverride('https://example.supabase.co', 'header.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig');
assert.equal(rejected.ok, false);
assert.equal(net.resolveCredentials().usingOverride, false);

const saved = net.saveOverride('https://example.supabase.co', creds.key);
assert.equal(saved.ok, true);
assert.equal(net.resolveCredentials().usingOverride, true);
assert.equal(net.resolveCredentials().url, 'https://example.supabase.co');
const cleared = net.clearOverride();
assert.equal(cleared.cleared, true);
assert.equal(net.resolveCredentials().usingOverride, false);
assert.equal(net.resolveCredentials().url, creds.url);

assert.equal(net.evaluateJoin({}, 'me', 'red', 'coop').ok, true);
const coopFull = net.evaluateJoin({
  a: { id: 'a', playMode: 'coop', joinedAt: 1 },
  b: { id: 'b', playMode: 'coop', joinedAt: 2 }
}, 'me', 'red', 'coop');
assert.equal(coopFull.ok, false);

const switched = net.evaluateJoin({
  a: { id: 'a', team: 'red', playMode: '2v2', joinedAt: 1 },
  b: { id: 'b', team: 'red', playMode: '2v2', joinedAt: 2 }
}, 'me', 'red', '2v2');
assert.equal(switched.ok, true);
assert.equal(switched.team, 'blue');
assert.equal(switched.switched, true);

const teamFull = net.evaluateJoin({
  a: { id: 'a', team: 'red', playMode: '2v2', joinedAt: 1 },
  b: { id: 'b', team: 'red', playMode: '2v2', joinedAt: 2 },
  c: { id: 'c', team: 'blue', playMode: '2v2', joinedAt: 3 },
  d: { id: 'd', team: 'blue', playMode: '2v2', joinedAt: 4 }
}, 'me', 'blue', 'coop');
assert.equal(teamFull.ok, false);

const inMatch = net.evaluateJoin({
  a: { id: 'a', team: 'red', playMode: 'coop', phase: 'playing', joinedAt: 1 }
}, 'me', 'red', 'coop');
assert.equal(inMatch.ok, false);
const resume = net.evaluateJoin({
  a: { id: 'a', team: 'red', playMode: 'coop', phase: 'playing', joinedAt: 1 }
}, 'me', 'red', 'coop', { resuming: true });
assert.equal(resume.ok, true);

let now = 1000;
const events = [];
const budget = net.createReconnectBudget({
  now: () => now,
  setTimeoutFn: (fn) => { events.push('timer'); return fn; },
  clearTimeoutFn: () => {},
  onRetrying: (info) => events.push('retry:' + info.remain),
  onFormalDisconnect: () => events.push('formal'),
  retry: () => events.push('go')
});
budget.noteFailure(1000);
assert.equal(events.includes('formal'), false);
assert.equal(events.some((item) => item === 'retry:10000'), true);
budget.noteFailure(10999);
assert.equal(events.includes('formal'), false);
budget.noteFailure(11000);
assert.equal(events.includes('formal'), true);
assert.equal(budget.state().formal, true);

const source = fs.readFileSync(new URL('../js/net-config.js', import.meta.url), 'utf8');
assert.equal(source.includes('nds-graphics'), false);
assert.equal(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*c2VydmljZV9yb2xl/.test(source), false);

console.log('net-rules ok');
