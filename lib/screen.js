import { toFaDigits } from './format';

const COL = { focus: ['#FFB45E', '#FF7D8E'], short: ['#7BE0B2', '#5AC8FA'], long: ['#9CC2FF', '#C79CFF'] };
const LABEL = { focus: 'تمرکز', short: 'استراحت کوتاه', long: 'استراحت بلند' };

// صفحه‌ی لپ‌تاپ: تایمر، کارِ فعال و اکولایزرِ موسیقی
export function drawScreen(g, W, H, d) {
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1A1326');
  bg.addColorStop(1, '#2A1C3C');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const [c1, c2] = COL[d.phase] || COL.focus;

  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(0, 0, W, 30);
  ['#FF6B6B', '#FFD166', '#7BE0B2'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(18 + i * 18, 15, 5, 0, 6.283); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = '500 14px Vazirmatn, Tahoma, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText('پومودورو', W / 2, 16);

  g.fillStyle = c1; g.font = '700 22px Vazirmatn, Tahoma, sans-serif';
  g.fillText(LABEL[d.phase], W / 2, 62);

  const tg = g.createLinearGradient(0, 80, 0, 170);
  tg.addColorStop(0, c1); tg.addColorStop(1, c2);
  g.fillStyle = tg;
  g.font = '800 96px Vazirmatn, Tahoma, sans-serif';
  g.shadowColor = c1; g.shadowBlur = d.running ? 26 : 8;
  g.fillText(toFaDigits(d.time), W / 2, 128);
  g.shadowBlur = 0;

  const bx = 70, bw = W - 140, by = 188;
  g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(bx, by, bw, 8);
  g.fillStyle = c1; g.fillRect(bx, by, bw * d.progress, 8);

  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = '500 17px Vazirmatn, Tahoma, sans-serif';
  const task = d.task ? `📌 ${d.task.length > 34 ? d.task.slice(0, 33) + '…' : d.task}` : d.running ? 'در حالِ کار…' : 'آماده‌ی شروع';
  g.fillText(task, W / 2, 222);

  for (let i = 0; i < d.cycles; i++) {
    g.fillStyle = i < d.cycle - (d.phase === 'focus' ? 1 : 0) ? c1 : 'rgba(255,255,255,0.18)';
    g.beginPath(); g.arc(W / 2 + (i - (d.cycles - 1) / 2) * 20, 248, 5, 0, 6.283); g.fill();
  }

  const n = 28;
  const bwid = (W - 60) / n;
  for (let i = 0; i < n; i++) {
    const v = d.spectrum ? d.spectrum[Math.min(d.spectrum.length - 1, Math.floor((i / n) * d.spectrum.length * 0.7))] / 255 : 0.04 + 0.03 * Math.sin(d.t * 2 + i);
    const h = 4 + v * 44;
    g.fillStyle = i % 2 ? c1 : c2;
    g.globalAlpha = 0.35 + v * 0.65;
    g.fillRect(30 + i * bwid, H - 16 - h, bwid - 3, h);
  }
  g.globalAlpha = 1;
}
