import { subscribe } from 'valtio';
import state from './index';
import { clock } from './clock';
import * as P from '@/lib/pomodoro';
import * as T from '@/lib/tasks';
import { addPomodoro, dayKey, emptyStats } from '@/lib/stats';
import { lofi } from '@/lib/lofi';
import { STATIONS } from '@/lib/music';
import { rt } from '@/lib/rt';
import { toFaDigits } from '@/lib/format';

const KEY = 'lofi-room-v1';
const SAVED = ['cfg', 'timer', 'tasks', 'activeTask', 'stats', 'station', 'volume', 'rainVol', 'vinylVol', 'sfx', 'timeMode', 'weather', 'lamp', 'reduceMotion', 'notify', 'tab'];

let persistTimer;
function persist() {
  try {
    const o = {};
    SAVED.forEach((k) => (o[k] = JSON.parse(JSON.stringify(state[k]))));
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    /* حافظه پر/غیرفعال */
  }
}

let toastTimer;
export function toast(msg) {
  state.toast = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (state.toast = ''), 3000);
}

function notify(title, body) {
  if (!state.notify || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, silent: true });
  } catch {
    /* ignore */
  }
}

function onPhaseComplete(phase) {
  if (phase === 'focus') {
    state.stats = addPomodoro(state.stats, dayKey(), state.cfg.focus);
    if (state.activeTask) state.tasks = T.addPomodoroTo(state.tasks, state.activeTask);
    toast('یه پومودورو تموم شد! وقتِ استراحت ☕');
    notify('پومودورو تموم شد', 'وقتِ یه استراحتِ کوتاهه ☕');
  } else {
    toast('استراحت تموم شد؛ برگردیم سرِ کار 💪');
    notify('استراحت تموم شد', 'آماده‌ی دورِ بعدی؟');
  }
  lofi.bell(phase === 'focus' ? 'focus' : 'break');
}

let lastTitle = '';
function tick() {
  const now = Date.now();
  clock.now = now;
  const { timer, events } = P.catchUp(state.timer, now, state.cfg);
  if (events.length) {
    state.timer = timer;
    events.forEach((e) => onPhaseComplete(e.phase));
  }
  const t = state.timer;
  const title = t.running ? `${toFaDigits(P.formatMMSS(P.remainingAt(t, now)))} · ${P.PHASE_LABEL[t.phase]}` : 'اتاق مطالعه‌ی لوفی';
  if (title !== lastTitle) {
    lastTitle = title;
    document.title = title;
  }
}

// ---- تایمر ----
export function toggleTimer() {
  lofi.ensure(); // اولین کلیک، صدا رو باز می‌کنه
  const now = Date.now();
  state.timer = state.timer.running ? P.pause(state.timer, now) : P.start(state.timer, now);
  lofi.click();
  tick();
}
export function resetTimer() {
  state.timer = P.reset(state.timer, state.cfg);
  lofi.click();
}
export function skipTimer() {
  state.timer = P.skip(state.timer, state.cfg);
  lofi.click();
}
export function selectPhase(phase) {
  state.timer = P.setPhase(state.timer, phase, state.cfg);
  lofi.click();
}
export function setCfg(key, value) {
  const lim = { focus: [1, 90], short: [1, 30], long: [1, 60], cycles: [2, 8] }[key];
  state.cfg[key] = Math.min(lim[1], Math.max(lim[0], Math.round(value)));
  if (!state.timer.running) state.timer = P.reset(state.timer, state.cfg);
}
export function toggleAutoStart() {
  state.cfg.autoStart = !state.cfg.autoStart;
}

// ---- کارها ----
export function addTask(title) {
  state.tasks = T.addTask(state.tasks, title);
  if (!state.activeTask) state.activeTask = T.firstOpen(state.tasks);
}
export function toggleTask(id) {
  state.tasks = T.toggleTask(state.tasks, id);
  if (state.activeTask === id && state.tasks.find((t) => t.id === id)?.done) state.activeTask = T.firstOpen(state.tasks);
}
export function removeTask(id) {
  state.tasks = T.removeTask(state.tasks, id);
  if (state.activeTask === id) state.activeTask = T.firstOpen(state.tasks);
}
export function setActive(id) {
  state.activeTask = state.activeTask === id ? null : id;
}
export function clearDone() {
  state.tasks = T.clearDone(state.tasks);
  if (!state.tasks.find((t) => t.id === state.activeTask)) state.activeTask = T.firstOpen(state.tasks);
}
export function resetStats() {
  state.stats = emptyStats();
  toast('آمار پاک شد');
}

// ---- صدا ----
export function toggleMusic() {
  lofi.ensure();
  state.music = !state.music;
  if (state.music) lofi.play(state.station);
  else lofi.stop();
}
export function setStation(id) {
  state.station = id;
  lofi.ensure();
  lofi.setStation(id);
  if (!state.music) {
    state.music = true;
    lofi.play(id);
  }
}
export function setVolume(v) {
  state.volume = v;
  lofi.setVolume(v);
}
export function setRainVol(v) {
  state.rainVol = v;
  lofi.ensure();
  lofi.setRain(v);
}
export function setVinylVol(v) {
  state.vinylVol = v;
  lofi.ensure();
  lofi.setVinyl(v);
}
export function toggleSfx() {
  state.sfx = !state.sfx;
  lofi.sfxOn = state.sfx;
}

// ---- صحنه ----
export function setTimeMode(m) {
  state.timeMode = m;
}
export function setWeather(w) {
  state.weather = w;
  if (w === 'rain' && state.rainVol === 0) setRainVol(0.45);
  if (w === 'clear' && state.rainVol > 0) setRainVol(0);
}
export function setLamp(v) {
  state.lamp = v;
}
export function setCamera(c) {
  state.camera = c;
  rt.cam = { preset: c, frames: 0, active: true };
}
export function toggleFocus() {
  state.focusMode = !state.focusMode;
  setCamera(state.focusMode ? 'laptop' : 'desk');
}
export function toggleReduceMotion() {
  state.reduceMotion = !state.reduceMotion;
}

export const MOODS = {
  rainyNight: { label: 'شب بارانی', icon: '🌧️', timeMode: 'night', weather: 'rain', station: 'rainy', lamp: 'on' },
  sunnyMorning: { label: 'صبحِ آفتابی', icon: '☀️', timeMode: 'morning', weather: 'clear', station: 'cafe', lamp: 'off' },
  warmEvening: { label: 'عصرِ گرم', icon: '🌇', timeMode: 'evening', weather: 'clear', station: 'cafe', lamp: 'auto' },
  midnightJazz: { label: 'نیمه‌شبِ جَز', icon: '🌙', timeMode: 'night', weather: 'clear', station: 'midnight', lamp: 'on' },
};
export function applyMood(id) {
  const m = MOODS[id];
  state.timeMode = m.timeMode;
  state.lamp = m.lamp;
  setWeather(m.weather);
  setStation(m.station);
  toast(`حال‌وهوای «${m.label}»`);
}

export function petCat() {
  state.catPetted++;
  rt.hearts = performance.now();
  lofi.purr();
  if (state.catPetted % 5 === 1) toast('میو… 🐱 گربه خوشش اومد');
}

export async function toggleNotify() {
  if (state.notify) {
    state.notify = false;
    return;
  }
  if (typeof Notification === 'undefined') return toast('مرورگرت اعلان رو پشتیبانی نمی‌کنه');
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  state.notify = p === 'granted';
  toast(state.notify ? 'اعلان‌ها فعال شد' : 'اجازه‌ی اعلان داده نشد');
}

export function initClient() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) SAVED.forEach((k) => saved[k] !== undefined && (state[k] = saved[k]));
  } catch {
    /* خراب بود؛ پیش‌فرض */
  }
  state.music = false; // مرورگر بدون کلیک اجازه‌ی پخش نمی‌ده
  lofi.volume = state.volume;
  lofi.vinylVol = state.vinylVol;
  lofi.rainVol = state.rainVol;
  lofi.sfxOn = state.sfx;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !localStorage.getItem(KEY)) state.reduceMotion = true;
  // تایمرِ ذخیره‌شده: اگه وسط کار بسته شده، فازهای جاافتاده حساب می‌شن
  const r = P.catchUp(state.timer, Date.now(), state.cfg);
  state.timer = r.timer;
  r.events.forEach((e) => onPhaseComplete(e.phase));
  tick();
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', tick);
  subscribe(state, () => {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(persist, 500);
  });
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    if (e.code === 'Space' && tag !== 'BUTTON') { e.preventDefault(); toggleTimer(); }
    else if (e.key === 'r' || e.key === 'R') resetTimer();
    else if (e.key === 'm' || e.key === 'M') toggleMusic();
    else if (e.key === 'f' || e.key === 'F') toggleFocus();
  });
}
