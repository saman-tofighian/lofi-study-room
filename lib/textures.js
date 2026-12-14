import * as THREE from 'three';
import { mulberry32 } from './music';

const cache = {};
const cv = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
function tex(c, { repeat = [1, 1], srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export async function ensureFonts() {
  try {
    if (document.fonts) await Promise.all([document.fonts.load('800 60px Vazirmatn'), document.fonts.load('500 20px Vazirmatn'), document.fonts.load('700 20px Vazirmatn')]);
  } catch {
    /* پیش‌فرض */
  }
}

// تخته‌های کف
export function floorTexture() {
  if (cache.floor) return cache.floor;
  const S = 1024, c = cv(S), g = c.getContext('2d'), r = mulberry32(3);
  const n = 8, pw = S / n;
  for (let i = 0; i < n; i++) {
    const l = 30 + r() * 10;
    g.fillStyle = `hsl(${26 + r() * 6}, 38%, ${l}%)`;
    g.fillRect(i * pw, 0, pw, S);
    for (let k = 0; k < 90; k++) {
      g.strokeStyle = `rgba(30,15,5,${0.04 + r() * 0.07})`;
      g.lineWidth = 1 + r() * 1.5;
      const x = i * pw + r() * pw;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 16, S * 0.3, x + (r() - 0.5) * 16, S * 0.7, x + (r() - 0.5) * 8, S); g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(i * pw, 0, 2.5, S);
    for (let y = r() * 300; y < S; y += 300 + r() * 200) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(i * pw, y, pw, 2); }
  }
  cache.floor = tex(c, { repeat: [3, 3] });
  return cache.floor;
}

export function wallTexture() {
  if (cache.wall) return cache.wall;
  const S = 512, c = cv(S), g = c.getContext('2d'), r = mulberry32(8);
  g.fillStyle = '#6B4A58'; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 64) { g.fillStyle = 'rgba(255,255,255,0.045)'; g.fillRect(x, 0, 32, S); }
  for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.03)'; g.fillRect(r() * S, r() * S, 2, 2); }
  cache.wall = tex(c, { repeat: [4, 2] });
  return cache.wall;
}

export function deskTexture() {
  if (cache.desk) return cache.desk;
  const W = 1024, H = 256, c = cv(W, H), g = c.getContext('2d'), r = mulberry32(5);
  g.fillStyle = '#8A5A36'; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 140; k++) {
    g.strokeStyle = `rgba(${r() < 0.5 ? '50,25,8' : '200,140,90'},${0.05 + r() * 0.08})`;
    g.lineWidth = 1 + r() * 2.5;
    const y = r() * H;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 14, W * 0.7, y + (r() - 0.5) * 14, W, y + (r() - 0.5) * 8); g.stroke();
  }
  cache.desk = tex(c);
  return cache.desk;
}

// فرشِ گرد
export function rugTexture() {
  if (cache.rug) return cache.rug;
  const S = 512, c = cv(S), g = c.getContext('2d'), r = mulberry32(12);
  const rings = ['#C9674E', '#F2D8A7', '#3F6F73', '#E8A65B', '#7A3E5C', '#F2D8A7', '#C9674E'];
  for (let i = 0; i < rings.length; i++) {
    g.fillStyle = rings[i];
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - i * 34, 0, 6.283); g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * 30, S / 2 + Math.sin(a) * 30); g.lineTo(S / 2 + Math.cos(a) * 120, S / 2 + Math.sin(a) * 120); g.stroke(); }
  for (let i = 0; i < 8000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * S, r() * S, 2, 2); }
  cache.rug = tex(c);
  return cache.rug;
}

// پوستر: ماه و تپه‌ها
export function posterTexture(variant = 0) {
  const key = 'poster' + variant;
  if (cache[key]) return cache[key];
  const W = 400, H = 560, c = cv(W, H), g = c.getContext('2d'), r = mulberry32(20 + variant);
  const sky = g.createLinearGradient(0, 0, 0, H);
  if (variant === 0) { sky.addColorStop(0, '#2A2060'); sky.addColorStop(0.6, '#F27A8A'); sky.addColorStop(1, '#FFC17A'); }
  else { sky.addColorStop(0, '#12304A'); sky.addColorStop(1, '#7BC8B8'); }
  g.fillStyle = '#F6EADB'; g.fillRect(0, 0, W, H);
  g.fillStyle = sky; g.fillRect(26, 26, W - 52, H - 52);
  g.fillStyle = variant === 0 ? '#FFF2C9' : '#F6EADB';
  g.beginPath(); g.arc(W * (variant === 0 ? 0.62 : 0.38), H * 0.36, 62, 0, 6.283); g.fill();
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.7})`; g.fillRect(40 + r() * (W - 80), 40 + r() * H * 0.3, 2, 2); }
  const hills = variant === 0 ? ['#5B3A78', '#3A2458', '#221540'] : ['#2F6F73', '#1E4C58', '#10303C'];
  hills.forEach((col, i) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(26, H - 26);
    for (let x = 26; x <= W - 26; x += 8) g.lineTo(x, H * (0.62 + i * 0.1) + Math.sin(x * 0.02 + i * 2) * 20 + Math.sin(x * 0.05 + i) * 8);
    g.lineTo(W - 26, H - 26); g.closePath(); g.fill();
  });
  cache[key] = tex(c);
  cache[key].wrapS = cache[key].wrapT = THREE.ClampToEdgeWrapping;
  return cache[key];
}

// خز گربه‌ی گلیمی
export function furTexture() {
  if (cache.fur) return cache.fur;
  const S = 256, c = cv(S), g = c.getContext('2d'), r = mulberry32(31);
  g.fillStyle = '#D98A45'; g.fillRect(0, 0, S, S);
  // شکمِ روشن‌تر
  const belly = g.createLinearGradient(0, 0, 0, S);
  belly.addColorStop(0, 'rgba(255,225,185,0)'); belly.addColorStop(1, 'rgba(255,225,185,0.35)');
  g.fillStyle = belly; g.fillRect(0, 0, S, S);
  // راه‌راه‌های نازک و موج‌دارِ تبی (نه نوارهای درشت)
  for (let i = 0; i < 46; i++) {
    const y0 = i * 5.6 + r() * 3;
    g.strokeStyle = `rgba(120,60,20,${0.16 + r() * 0.2})`;
    g.lineWidth = 1.2 + r() * 2;
    g.beginPath(); g.moveTo(0, y0);
    for (let x = 0; x <= S; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.05 + i) * 3 + (r() - 0.5) * 3);
    g.stroke();
  }
  for (let i = 0; i < 3500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,225,180,0.16)' : 'rgba(80,35,10,0.12)'; g.fillRect(r() * S, r() * S, 1, 3); }
  cache.fur = tex(c);
  return cache.fur;
}

export function glowTexture() {
  if (cache.glow) return cache.glow;
  const S = 128, c = cv(S), g = c.getContext('2d');
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  cache.glow = new THREE.CanvasTexture(c);
  return cache.glow;
}

export function heartTexture() {
  if (cache.heart) return cache.heart;
  const S = 64, c = cv(S), g = c.getContext('2d');
  g.fillStyle = '#FF7D8E';
  g.beginPath(); g.moveTo(32, 54);
  g.bezierCurveTo(4, 34, 10, 8, 32, 20); g.bezierCurveTo(54, 8, 60, 34, 32, 54);
  g.fill();
  cache.heart = new THREE.CanvasTexture(c);
  cache.heart.colorSpace = THREE.SRGBColorSpace;
  return cache.heart;
}
