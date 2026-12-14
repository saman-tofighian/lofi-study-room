import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../lib/stats.js';
import * as T from '../lib/tasks.js';

test('ثبتِ پومودورو و جمعِ روزانه', () => {
  let st = S.emptyStats();
  st = S.addPomodoro(st, '2026-12-01', 25);
  st = S.addPomodoro(st, '2026-12-01', 25);
  assert.deepEqual(S.dayStats(st, '2026-12-01'), { pomodoros: 2, minutes: 50 });
  assert.deepEqual(S.dayStats(st, '2026-12-02'), { pomodoros: 0, minutes: 0 });
});

test('رشته‌ی روزهای پیاپی: امروزِ خالی از دیروز می‌شمره و روزِ خالی زنجیره رو می‌شکنه', () => {
  const today = new Date(2026, 11, 5);
  let st = S.emptyStats();
  for (const k of ['2026-12-04', '2026-12-03', '2026-12-02']) st = S.addPomodoro(st, k, 25);
  assert.equal(S.streak(st, today), 3);
  st = S.addPomodoro(st, '2026-12-05', 25);
  assert.equal(S.streak(st, today), 4);
  let broken = S.addPomodoro(S.emptyStats(), '2026-12-05', 25);
  broken = S.addPomodoro(broken, '2026-12-03', 25);
  assert.equal(S.streak(broken, today), 1);
  assert.equal(S.streak(S.emptyStats(), today), 0);
});

test('رشته‌ی ۷ روزه از مرزِ ماه/سال', () => {
  const today = new Date(2027, 0, 2);
  const st = S.addPomodoro(S.emptyStats(), '2026-12-31', 25);
  const w = S.weekSeries(st, today);
  assert.equal(w.length, 7);
  assert.equal(w[0].key, '2026-12-27');
  assert.equal(w[6].key, '2027-01-02');
  assert.equal(w.find((d) => d.key === '2026-12-31').minutes, 25);
});

test('کارها: افزودن، انجام، حذف، شمارش پومودورو', () => {
  let ts = [];
  ts = T.addTask(ts, '  نوشتن گزارش  ');
  ts = T.addTask(ts, '   '); // خالی نادیده گرفته می‌شه
  ts = T.addTask(ts, 'مرور فصل ۳');
  assert.equal(ts.length, 2);
  assert.equal(ts[0].title, 'نوشتن گزارش');
  const [a, b] = ts;
  assert.equal(new Set(ts.map((t) => t.id)).size, 2);
  ts = T.addPomodoroTo(ts, a.id);
  ts = T.toggleTask(ts, a.id);
  assert.equal(ts[0].pomodoros, 1);
  assert.equal(ts[0].done, true);
  assert.equal(T.firstOpen(ts), b.id);
  assert.equal(T.clearDone(ts).length, 1);
  assert.equal(T.removeTask(ts, b.id).length, 1);
});
