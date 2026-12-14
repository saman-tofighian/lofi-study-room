import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../lib/pomodoro.js';

const cfg = { focus: 25, short: 5, long: 15, cycles: 4, autoStart: false };
const T0 = 1_000_000;

test('شروع، وقفه و ادامه: زمانِ باقی‌مانده دقیق حفظ می‌شه', () => {
  let t = P.createTimer(cfg);
  assert.equal(P.remainingAt(t, T0), 25 * 60000);
  t = P.start(t, T0);
  assert.equal(P.remainingAt(t, T0 + 60000), 24 * 60000);
  t = P.pause(t, T0 + 60000);
  assert.equal(t.running, false);
  assert.equal(P.remainingAt(t, T0 + 999999), 24 * 60000); // وقتی متوقفه نمی‌گذره
  t = P.start(t, T0 + 500000);
  assert.equal(t.endAt, T0 + 500000 + 24 * 60000);
});

test('پایانِ تمرکز → استراحتِ کوتاه؛ بعد از چهار تمرکز → استراحتِ بلند', () => {
  let t = P.createTimer(cfg);
  const seen = [];
  let now = T0;
  for (let i = 0; i < 8; i++) {
    t = P.start(t, now);
    now = t.endAt;
    const r = P.catchUp(t, now, cfg);
    assert.equal(r.events.length, 1);
    seen.push(r.events[0].phase);
    t = r.timer;
  }
  assert.deepEqual(seen, ['focus', 'short', 'focus', 'short', 'focus', 'short', 'focus', 'long']);
  assert.equal(t.phase, 'focus');
  assert.equal(t.cycle, 1); // بعد از استراحتِ بلند، چرخه از نو
});

test('شمارنده‌ی چرخه: ۱،۲،۳،۴ و بعد long', () => {
  let t = P.createTimer(cfg);
  const cycles = [];
  for (let i = 0; i < 7; i++) {
    cycles.push(t.cycle + t.phase[0]);
    t = P.advance(t, cfg, { autoStart: false });
  }
  assert.deepEqual(cycles, ['1f', '1s', '2f', '2s', '3f', '3s', '4f']);
  assert.equal(t.phase, 'long'); // بعد از چهارمین تمرکز، استراحتِ بلند
  assert.equal(P.nextPhase(t, cfg), 'focus');
});

test('catchUp با autoStart: چند فازِ جاافتاده (تب خواب بوده)', () => {
  const c = { ...cfg, autoStart: true };
  let t = P.start(P.createTimer(c), T0);
  const now = T0 + (25 + 5 + 25) * 60000 + 1000; // دو فوکوس و یک استراحت گذشته
  const { timer, events } = P.catchUp(t, now, c);
  assert.deepEqual(events.map((e) => e.phase), ['focus', 'short', 'focus']);
  assert.equal(timer.phase, 'short');
  assert.equal(timer.running, true);
  assert.ok(P.remainingAt(timer, now) > 0 && P.remainingAt(timer, now) <= 5 * 60000);
});

test('رد شدن، بازنشانی، تغییر فاز، پیشرفت و قالب نمایش', () => {
  let t = P.start(P.createTimer(cfg), T0);
  assert.equal(P.skip(t, cfg).phase, 'short');
  assert.equal(P.skip(t, cfg).running, false);
  assert.ok(Math.abs(P.progress(t, T0 + 5 * 60000, cfg) - 0.2) < 1e-9);
  const r = P.reset(P.pause(t, T0 + 10000), cfg);
  assert.equal(r.remaining, 25 * 60000);
  assert.equal(P.setPhase(t, 'long', cfg).remaining, 15 * 60000);
  assert.equal(P.formatMMSS(25 * 60000), '25:00');
  assert.equal(P.formatMMSS(61_000), '01:01');
  assert.equal(P.formatMMSS(999), '00:01'); // رو به بالا گرد می‌شه
  assert.equal(P.formatMMSS(0), '00:00');
});
