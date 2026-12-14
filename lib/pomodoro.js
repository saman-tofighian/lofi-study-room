// ماشین‌حالتِ پومودورو. زمان به‌صورت «لحظه‌ی پایان» (timestamp) نگه داشته می‌شه، نه شمارنده؛
// پس حتی وقتی تب پس‌زمینه است و مرورگر setInterval رو کند می‌کنه، زمان دقیق می‌مونه.
export const DEFAULT_CFG = { focus: 25, short: 5, long: 15, cycles: 4, autoStart: false };
export const PHASES = ['focus', 'short', 'long'];
export const PHASE_LABEL = { focus: 'تمرکز', short: 'استراحت کوتاه', long: 'استراحت بلند' };
const MIN = 60000;

export const phaseMs = (phase, cfg = DEFAULT_CFG) => Math.max(1, cfg[phase] || 1) * MIN;

export function createTimer(cfg = DEFAULT_CFG) {
  return { phase: 'focus', cycle: 1, running: false, remaining: phaseMs('focus', cfg), endAt: null };
}

export const remainingAt = (t, now) => (t.running ? Math.max(0, t.endAt - now) : t.remaining);

export function start(t, now) {
  if (t.running) return t;
  return { ...t, running: true, endAt: now + t.remaining };
}

export function pause(t, now) {
  if (!t.running) return t;
  return { ...t, running: false, remaining: Math.max(0, t.endAt - now), endAt: null };
}

export const reset = (t, cfg) => ({ ...t, running: false, endAt: null, remaining: phaseMs(t.phase, cfg) });
export const setPhase = (t, phase, cfg) => ({ ...t, phase, running: false, endAt: null, remaining: phaseMs(phase, cfg) });

export function nextPhase(t, cfg) {
  if (t.phase === 'focus') return t.cycle >= cfg.cycles ? 'long' : 'short';
  return 'focus';
}

export function advance(t, cfg, { autoStart = cfg.autoStart, now = 0 } = {}) {
  const next = nextPhase(t, cfg);
  let cycle = t.cycle;
  if (t.phase === 'short') cycle = t.cycle + 1;
  else if (t.phase === 'long') cycle = 1;
  const base = { ...t, phase: next, cycle, remaining: phaseMs(next, cfg), running: false, endAt: null };
  return autoStart ? { ...base, running: true, endAt: now + base.remaining } : base;
}

// همه‌ی فازهای تمام‌شده تا لحظه‌ی now (برای وقتی تب خواب بوده یا صفحه دوباره باز شده)
export function catchUp(t, now, cfg) {
  const events = [];
  let cur = t;
  for (let guard = 0; guard < 12 && cur.running && now >= cur.endAt; guard++) {
    events.push({ phase: cur.phase, at: cur.endAt });
    cur = advance(cur, cfg, { now: cur.endAt });
  }
  return { timer: cur, events };
}

export const skip = (t, cfg) => advance(t, cfg, { autoStart: false });

export function progress(t, now, cfg) {
  return Math.min(1, Math.max(0, 1 - remainingAt(t, now) / phaseMs(t.phase, cfg)));
}

export function formatMMSS(ms) {
  const s = Math.ceil(ms / 1000);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
