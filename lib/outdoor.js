import { lookup, wrapHour } from './daynight';
import { mulberry32 } from './music';

const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// بیرونِ پنجره: آسمان، ستاره، خورشید/ماه، ابر و خط افقِ شهر (با چراغِ پنجره‌ها در شب)
export function drawOutdoor(g, W, H, hour, rain) {
  const k = lookup(hour);
  const gray = [0.33, 0.37, 0.44];
  const top = mix(k.top, gray.map((v) => v * (0.25 + k.sunI * 0.25)), rain * 0.55);
  const bot = mix(k.bottom, gray.map((v) => v * (0.35 + k.sunI * 0.25)), rain * 0.6);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, css(top));
  sky.addColorStop(1, css(bot));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  const rnd = mulberry32(42);
  const starA = k.stars * (1 - rain * 0.85);
  if (starA > 0.02) {
    for (let i = 0; i < 160; i++) {
      const x = rnd() * W, y = rnd() * H * 0.6, r = 0.4 + rnd() * 1.3, tw = 0.5 + rnd() * 0.5;
      g.fillStyle = `rgba(255,248,230,${starA * tw})`;
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
  }

  const h = wrapHour(hour);
  const day = h >= 6 && h < 18;
  const p = day ? (h - 6) / 12 : ((h < 6 ? h + 24 : h) - 18) / 12;
  const cx = W * (0.12 + 0.76 * p);
  const cy = H * (0.7 - 0.55 * Math.sin(p * Math.PI));
  const vis = (1 - rain * 0.7) * Math.min(1, Math.sin(p * Math.PI) * 3);
  if (vis > 0.02) {
    const r = day ? 38 : 30;
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, r * 5);
    glow.addColorStop(0, day ? `rgba(255,236,190,${0.75 * vis})` : `rgba(190,205,255,${0.5 * vis})`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(cx - r * 5, cy - r * 5, r * 10, r * 10);
    g.fillStyle = day ? `rgba(255,246,220,${vis})` : `rgba(235,240,255,${vis})`;
    g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
  }

  const cloudA = 0.16 + rain * 0.5 + (day ? 0.1 : 0);
  for (let i = 0; i < 9; i++) {
    const x = rnd() * W, y = H * (0.1 + rnd() * 0.35), w = 120 + rnd() * 200, hh = 24 + rnd() * 26;
    const cg = g.createRadialGradient(x, y, 0, x, y, w * 0.6);
    cg.addColorStop(0, css(mix(bot, [1, 1, 1], day ? 0.55 : 0.15), cloudA));
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cg;
    g.save(); g.translate(x, y); g.scale(1, hh / (w * 0.6)); g.translate(-x, -y);
    g.fillRect(x - w, y - w, w * 2, w * 2); g.restore();
  }

  const dark = [0.03, 0.03, 0.07];
  const layers = [
    { base: H * 0.78, minH: 40, maxH: 150, tint: 0.28, win: 0.0, w: [26, 60] },
    { base: H * 0.88, minH: 60, maxH: 210, tint: 0.5, win: 0.5, w: [34, 74] },
    { base: H * 1.0, minH: 90, maxH: 260, tint: 0.75, win: 1.0, w: [44, 92] },
  ];
  for (const L of layers) {
    const col = mix(bot, dark, L.tint);
    let x = -20;
    while (x < W + 20) {
      const bw = L.w[0] + rnd() * (L.w[1] - L.w[0]);
      const bh = L.minH + rnd() * (L.maxH - L.minH);
      g.fillStyle = css(col);
      g.fillRect(x, L.base - bh, bw, bh + 4);
      if (L.win > 0 && k.lamp > 0.2) {
        for (let wy = L.base - bh + 10; wy < L.base - 8; wy += 13) {
          for (let wx = x + 6; wx < x + bw - 8; wx += 11) {
            if (rnd() < 0.34) {
              g.fillStyle = `rgba(255,214,150,${k.lamp * L.win * (0.45 + rnd() * 0.5) * (1 - rain * 0.2)})`;
              g.fillRect(wx, wy, 5, 7);
            }
          }
        }
      }
      x += bw + 2 + rnd() * 6;
    }
  }
  const haze = g.createLinearGradient(0, H * 0.6, 0, H);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(1, css(bot, 0.35 + rain * 0.2));
  g.fillStyle = haze; g.fillRect(0, H * 0.6, W, H * 0.4);
}
