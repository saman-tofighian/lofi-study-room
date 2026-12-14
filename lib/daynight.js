const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

// کلیدهای ساعت → رنگ‌ها و شدت‌ها
const K = [
  { h: 0, top: '#060A1C', bottom: '#17214A', sun: '#8FA8FF', sunI: 0.38, amb: 0.2, hemiSky: '#3C4A9A', hemiGround: '#1A1020', env: 0.22, stars: 1, lamp: 1 },
  { h: 5, top: '#0B1030', bottom: '#2A2F63', sun: '#8FA8FF', sunI: 0.34, amb: 0.2, hemiSky: '#3C4A9A', hemiGround: '#1A1020', env: 0.22, stars: 0.85, lamp: 1 },
  { h: 6.5, top: '#3E3A72', bottom: '#F4A582', sun: '#FFB38A', sunI: 0.75, amb: 0.3, hemiSky: '#8A7AA8', hemiGround: '#3A2418', env: 0.32, stars: 0.1, lamp: 0.55 },
  { h: 9, top: '#5E9BE0', bottom: '#CFE8FF', sun: '#FFF0D2', sunI: 1.5, amb: 0.5, hemiSky: '#BFD8FF', hemiGround: '#4A3A2A', env: 0.5, stars: 0, lamp: 0 },
  { h: 13, top: '#4C8FE0', bottom: '#BFE0FF', sun: '#FFF6E2', sunI: 1.7, amb: 0.55, hemiSky: '#CFE4FF', hemiGround: '#4A3A2A', env: 0.55, stars: 0, lamp: 0 },
  { h: 17, top: '#5C8FD8', bottom: '#FFD7A8', sun: '#FFD9A0', sunI: 1.25, amb: 0.45, hemiSky: '#C8CCEE', hemiGround: '#4A3020', env: 0.45, stars: 0, lamp: 0 },
  { h: 19, top: '#3A2C6B', bottom: '#FF7A5C', sun: '#FF9A6A', sunI: 0.75, amb: 0.3, hemiSky: '#8A6A9A', hemiGround: '#3A2018', env: 0.32, stars: 0.15, lamp: 0.65 },
  { h: 20.5, top: '#141638', bottom: '#4B3A74', sun: '#9AA8FF', sunI: 0.45, amb: 0.22, hemiSky: '#4A4A9A', hemiGround: '#1E1226', env: 0.25, stars: 0.6, lamp: 1 },
  { h: 24, top: '#060A1C', bottom: '#17214A', sun: '#8FA8FF', sunI: 0.38, amb: 0.2, hemiSky: '#3C4A9A', hemiGround: '#1A1020', env: 0.22, stars: 1, lamp: 1 },
];
const COLORS = ['top', 'bottom', 'sun', 'hemiSky', 'hemiGround'];
const NUMS = ['sunI', 'amb', 'env', 'stars', 'lamp'];
const KEYS = K.map((k) => ({ ...k, ...Object.fromEntries(COLORS.map((c) => [c, hex(k[c])])) }));

export const wrapHour = (h) => ((h % 24) + 24) % 24;

export function lookup(hour) {
  const h = wrapHour(hour);
  let i = 0;
  while (i < KEYS.length - 2 && h >= KEYS[i + 1].h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
  const s = t * t * (3 - 2 * t);
  const out = {};
  for (const c of COLORS) out[c] = a[c].map((v, j) => v + (b[c][j] - v) * s);
  for (const n of NUMS) out[n] = a[n] + (b[n] - a[n]) * s;
  return out;
}

// موقعیتِ نورِ خورشید/ماه که از پنجره‌ی پشتِ دیوار می‌تابه
export function lightPosition(hour) {
  const h = wrapHour(hour);
  const day = h >= 6 && h < 18;
  const p = day ? (h - 6) / 12 : ((h < 6 ? h + 24 : h) - 18) / 12; // ۰..۱ روی کمان
  return { x: -5 + p * 10, y: 1.5 + Math.sin(p * Math.PI) * 5.5, z: -8, day };
}

// کوتاه‌ترین مسیر (حلقوی) از ساعت a به b
export function shortestDelta(a, b) {
  let d = wrapHour(b) - wrapHour(a);
  if (d > 12) d -= 24;
  if (d < -12) d += 24;
  return d;
}

export const MODE_HOUR = { morning: 9, day: 13, evening: 18.6, night: 23 };
export function targetHour(mode, now = new Date()) {
  return mode === 'auto' ? now.getHours() + now.getMinutes() / 60 : MODE_HOUR[mode] ?? 23;
}
