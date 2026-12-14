import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, STATION_IDS, barEvents, midiToFreq, mulberry32, swingOffset } from '../lib/music.js';
import { lookup, lightPosition, shortestDelta, targetHour, wrapHour } from '../lib/daynight.js';

test('تبدیلِ MIDI به فرکانس', () => {
  assert.equal(midiToFreq(69), 440);
  assert.ok(Math.abs(midiToFreq(60) - 261.63) < 0.01);
  assert.ok(Math.abs(midiToFreq(38) - 73.42) < 0.01);
});

test('ایستگاه‌ها: ۴ آکورد، نت‌ها در بازه‌ی نواختنی، ویسینگ‌ها صعودی', () => {
  assert.equal(STATION_IDS.length, 3);
  for (const s of Object.values(STATIONS)) {
    assert.equal(s.chords.length, 4);
    for (const c of s.chords) {
      assert.ok(c.bass >= 34 && c.bass <= 48, c.name);
      assert.ok(c.voicing.length === 4 && c.voicing.every((n) => n >= 50 && n <= 72), c.name);
      assert.deepEqual([...c.voicing].sort((a, b) => a - b), c.voicing, c.name);
    }
    assert.ok(s.scale.every((n) => n >= 58 && n <= 84));
    assert.ok(s.bpm >= 60 && s.bpm <= 90);
  }
});

test('الگوی هر میزان: آکورد روی گام ۰، گام‌ها ۰..۱۵، قطعی با بذر یکسان', () => {
  for (const s of Object.values(STATIONS)) {
    for (let bar = 0; bar < 8; bar++) {
      const ev = barEvents(s, bar, mulberry32(bar + 1));
      assert.ok(ev.some((e) => e.kind === 'chord' && e.step === 0), `${s.id} bar ${bar}`);
      assert.ok(ev.some((e) => e.kind === 'bass' && e.step === 0));
      assert.ok(ev.some((e) => e.kind === 'kick' && e.step === 0));
      assert.ok(ev.every((e) => e.step >= 0 && e.step <= 15 && e.vel > 0));
      assert.equal(ev.filter((e) => e.kind === 'hat').length, 8);
      const again = barEvents(s, bar, mulberry32(bar + 1));
      assert.deepEqual(ev, again);
    }
  }
  const mid = barEvents(STATIONS.midnight, 0, mulberry32(3));
  assert.ok(!mid.some((e) => e.kind === 'snare') && mid.some((e) => e.kind === 'brush'));
});

test('سوینگ فقط شانزدهم‌های فرد رو عقب می‌ندازه', () => {
  assert.equal(swingOffset(0, 0.58, 0.2), 0);
  assert.equal(swingOffset(2, 0.58, 0.2), 0);
  assert.ok(swingOffset(1, 0.58, 0.2) > 0);
  assert.equal(swingOffset(1, 0.5, 0.2), 0);
});

test('روز و شب: پیوسته، حلقوی و منطقی', () => {
  const a = lookup(0), b = lookup(24);
  assert.deepEqual(a.top, b.top);
  assert.ok(lookup(13).sunI > lookup(2).sunI);
  assert.ok(lookup(2).stars > lookup(13).stars);
  assert.ok(lookup(23).lamp > lookup(13).lamp); // شب چراغ روشن‌تره
  for (let h = 0; h < 24; h += 0.25) {
    const x = lookup(h), y = lookup(h + 0.05);
    for (const c of ['top', 'bottom', 'sun']) x[c].forEach((v, i) => assert.ok(Math.abs(v - y[c][i]) < 0.05, `${c}@${h}`));
    assert.ok(Number.isFinite(x.sunI) && x.top.every(Number.isFinite));
  }
});

test('موقعیتِ نور، کوتاه‌ترین مسیرِ ساعت و ساعتِ هدف', () => {
  assert.equal(lightPosition(12).day, true);
  assert.equal(lightPosition(23).day, false);
  assert.ok(lightPosition(12).y > lightPosition(7).y);
  assert.equal(shortestDelta(23, 1), 2);
  assert.equal(shortestDelta(1, 23), -2);
  assert.equal(wrapHour(-1), 23);
  assert.equal(targetHour('night'), 23);
  assert.equal(targetHour('auto', new Date(2026, 0, 1, 14, 30)), 14.5);
});
