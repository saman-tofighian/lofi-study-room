export const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// آکوردهای جَز با ویسینگِ بدونِ ریشه (برای صدای رودز) + باس جدا
export const STATIONS = {
  rainy: {
    id: 'rainy', name: 'شب بارانی', bpm: 72, swing: 0.58, tone: 2500, rain: true, snare: true, melodyProb: 0.3,
    chords: [
      { name: 'Dm9', bass: 38, voicing: [53, 57, 60, 64] },
      { name: 'G13', bass: 43, voicing: [53, 59, 62, 64] },
      { name: 'Cmaj9', bass: 36, voicing: [52, 55, 59, 62] },
      { name: 'Am7', bass: 45, voicing: [55, 60, 64, 67] },
    ],
    scale: [62, 65, 67, 69, 72, 74, 77, 79, 81],
  },
  cafe: {
    id: 'cafe', name: 'کافه‌ی صبحگاهی', bpm: 80, swing: 0.55, tone: 3600, rain: false, snare: true, melodyProb: 0.42,
    chords: [
      { name: 'Fmaj9', bass: 41, voicing: [57, 60, 64, 67] },
      { name: 'Em7', bass: 40, voicing: [55, 59, 62, 67] },
      { name: 'Dm9', bass: 38, voicing: [53, 57, 60, 64] },
      { name: 'G13', bass: 43, voicing: [53, 59, 62, 64] },
    ],
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79],
  },
  midnight: {
    id: 'midnight', name: 'جاز نیمه‌شب', bpm: 66, swing: 0.6, tone: 2100, rain: false, snare: false, melodyProb: 0.26,
    chords: [
      { name: 'Fm9', bass: 41, voicing: [56, 60, 63, 67] },
      { name: 'Bb13', bass: 46, voicing: [56, 62, 65, 67] },
      { name: 'Ebmaj9', bass: 39, voicing: [55, 58, 62, 65] },
      { name: 'Abmaj7', bass: 44, voicing: [60, 63, 67, 70] },
    ],
    scale: [65, 68, 70, 72, 75, 77, 80, 82],
  },
};
export const STATION_IDS = Object.keys(STATIONS);

// تأخیرِ سوینگ برای شانزدهمِ فرد (ثانیه)
export function swingOffset(step, swing, stepDur) {
  return step % 2 === 1 ? (swing - 0.5) * 2 * stepDur * 0.66 : 0;
}

const KICK = [0, 7, 10];
const SNARE = [4, 12];

// رویدادهای یک میزان (۱۶ گام) برای ایستگاه و شماره‌ی میزان
export function barEvents(station, bar, rnd) {
  const ch = station.chords[bar % station.chords.length];
  const ev = [];
  ev.push({ step: 0, kind: 'chord', notes: ch.voicing, vel: 0.9, dur: 6 });
  if (rnd() < 0.7) ev.push({ step: 10, kind: 'chord', notes: ch.voicing, vel: 0.6, dur: 4 });
  ev.push({ step: 0, kind: 'bass', note: ch.bass, vel: 0.9, dur: 5 });
  if (rnd() < 0.8) ev.push({ step: 7, kind: 'bass', note: ch.bass + (rnd() < 0.3 ? 7 : 0), vel: 0.6, dur: 3 });
  if (rnd() < 0.5) ev.push({ step: 12, kind: 'bass', note: ch.bass + 12, vel: 0.5, dur: 3 });
  for (const s of KICK) if (s === 0 || rnd() < 0.85) ev.push({ step: s, kind: 'kick', vel: s === 0 ? 1 : 0.7 });
  if (station.snare) for (const s of SNARE) ev.push({ step: s, kind: 'snare', vel: 0.8 });
  else for (const s of SNARE) ev.push({ step: s, kind: 'brush', vel: 0.6 });
  if (bar % 4 === 3 && rnd() < 0.7) ev.push({ step: 15, kind: 'snare', vel: 0.35 });
  for (let s = 0; s < 16; s += 2) ev.push({ step: s, kind: 'hat', vel: s % 4 === 0 ? 0.55 : 0.35 + rnd() * 0.15, open: s === 14 });
  let idx = Math.floor(station.scale.length / 2);
  for (const s of [0, 4, 8, 12, 14]) {
    if (rnd() < station.melodyProb * (s === 14 ? 0.5 : 1)) {
      idx = Math.max(0, Math.min(station.scale.length - 1, idx + Math.round((rnd() - 0.5) * 4)));
      ev.push({ step: s, kind: 'melody', note: station.scale[idx], vel: 0.5 + rnd() * 0.3, dur: 2 + Math.floor(rnd() * 3) });
    }
  }
  return ev;
}
