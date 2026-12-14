'use client';

import { useState } from 'react';
import { useSnapshot } from 'valtio';
import { LuPlus, LuTrash2, LuCheck, LuMinus, LuCloudRain, LuSun, LuMoon, LuSunset } from 'react-icons/lu';

import state from '@/store';
import * as A from '@/store/actions';
import { STATIONS, STATION_IDS } from '@/lib/music';
import { weekSeries, dayStats, dayKey, streak } from '@/lib/stats';
import { faNum, toFaDigits } from '@/lib/format';

const Seg = ({ value, onChange, options }) => (
  <div className="flex bg-black/25 p-1 rounded-xl">
    {options.map(([k, label]) => (
      <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={`flex-1 h-8 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${value === k ? 'bg-amber text-ink' : 'text-cream/60 hover:text-cream'}`}>{label}</button>
    ))}
  </div>
);
const Title = ({ children }) => <p className="mt-4 mb-2 font-bold text-[11px] text-cream/45">{children}</p>;
const Slider = ({ label, value, onChange }) => (
  <label className="block mb-2.5">
    <span className="flex justify-between text-[11px] text-cream/60"><span>{label}</span><span>{faNum(value * 100)}٪</span></span>
    <input type="range" min={0} max={1} step={0.01} value={value} onChange={(e) => onChange(Number(e.target.value))} dir="ltr" aria-label={label} className="mt-1 w-full accent-[#FFB45E]" />
  </label>
);

function TasksTab() {
  const snap = useSnapshot(state);
  const [v, setV] = useState('');
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); A.addTask(v); setV(''); }} className="flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value)} placeholder="امروز روی چی کار می‌کنی؟" aria-label="کار جدید" maxLength={80} className="flex-1 bg-black/25 px-3 border border-white/10 focus:border-amber rounded-xl outline-none h-10 text-cream placeholder:text-cream/35 text-sm" />
        <button type="submit" aria-label="افزودن" className="flex justify-center items-center bg-amber rounded-xl w-10 h-10 text-ink cursor-pointer"><LuPlus size={18} /></button>
      </form>
      <ul className="space-y-1.5 mt-3">
        {snap.tasks.length === 0 && <li className="py-6 text-cream/40 text-xs text-center">هنوز کاری ننوشتی. یکی اضافه کن و «در حال کار» رو انتخاب کن تا روی لپ‌تاپ دیده بشه.</li>}
        {snap.tasks.map((t) => (
          <li key={t.id} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 border ${snap.activeTask === t.id ? 'border-amber/60 bg-amber/10' : 'border-transparent bg-white/5'}`}>
            <button onClick={() => A.toggleTask(t.id)} aria-label={t.done ? 'برگردان' : 'انجام شد'} className={`flex shrink-0 justify-center items-center rounded-md w-6 h-6 border cursor-pointer ${t.done ? 'bg-mint border-mint text-ink' : 'border-white/30'}`}>{t.done && <LuCheck size={14} />}</button>
            <button onClick={() => A.setActive(t.id)} className={`flex-1 min-w-0 text-right text-[13px] truncate cursor-pointer ${t.done ? 'line-through text-cream/35' : 'text-cream'}`} title="انتخاب به‌عنوان کارِ فعال">{t.title}</button>
            {t.pomodoros > 0 && <span className="text-[11px] text-rose">🍅 {faNum(t.pomodoros)}</span>}
            <button onClick={() => A.removeTask(t.id)} aria-label="حذف" className="p-1 text-cream/35 hover:text-rose cursor-pointer"><LuTrash2 size={14} /></button>
          </li>
        ))}
      </ul>
      {snap.tasks.some((t) => t.done) && <button onClick={A.clearDone} className="mt-2 w-full h-8 text-[11px] text-cream/50 hover:text-cream cursor-pointer">پاک‌کردنِ انجام‌شده‌ها</button>}
    </div>
  );
}

function MixTab() {
  const snap = useSnapshot(state);
  return (
    <div>
      <p className="mb-2 font-bold text-[11px] text-cream/45">حال‌وهوا</p>
      <div className="gap-2 grid grid-cols-2">
        {Object.entries(A.MOODS).map(([k, m]) => (
          <button key={k} onClick={() => A.applyMood(k)} className="flex items-center gap-2 bg-white/6 hover:bg-white/12 px-3 rounded-xl h-10 text-cream text-xs cursor-pointer"><span>{m.icon}</span>{m.label}</button>
        ))}
      </div>

      <Title>موسیقی</Title>
      <div className="space-y-1.5">
        {STATION_IDS.map((id) => (
          <button key={id} onClick={() => A.setStation(id)} className={`flex w-full items-center justify-between rounded-xl px-3 h-10 text-xs cursor-pointer border ${snap.station === id ? 'border-amber/60 bg-amber/10 text-cream' : 'border-transparent bg-white/5 text-cream/70'}`}>
            <span>{STATIONS[id].name}</span>
            <span className="text-[10px] text-cream/40">{faNum(STATIONS[id].bpm)} BPM {snap.station === id && snap.music ? '· در حال پخش' : ''}</span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Slider label="بلندیِ موسیقی" value={snap.volume} onChange={A.setVolume} />
        <Slider label="باران" value={snap.rainVol} onChange={A.setRainVol} />
        <Slider label="خش‌خشِ وینیل" value={snap.vinylVol} onChange={A.setVinylVol} />
      </div>

      <Title>ساعتِ روز</Title>
      <Seg value={snap.timeMode} onChange={A.setTimeMode} options={[['auto', 'خودکار'], ['morning', 'صبح'], ['day', 'ظهر'], ['evening', 'عصر'], ['night', 'شب']]} />
      <Title>هوا</Title>
      <Seg value={snap.weather} onChange={A.setWeather} options={[['clear', '☀️ صاف'], ['rain', '🌧️ بارانی']]} />
      <Title>چراغِ مطالعه</Title>
      <Seg value={snap.lamp} onChange={A.setLamp} options={[['auto', 'خودکار'], ['on', 'روشن'], ['off', 'خاموش']]} />
    </div>
  );
}

function StatsTab() {
  const snap = useSnapshot(state);
  const week = weekSeries(snap.stats);
  const max = Math.max(30, ...week.map((d) => d.minutes));
  const today = dayStats(snap.stats, dayKey());
  const total = week.reduce((a, d) => a + d.minutes, 0);
  const DAYS = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
  return (
    <div>
      <div className="gap-2 grid grid-cols-3">
        {[['امروز', `${faNum(today.pomodoros)} 🍅`], ['رشته‌ی روزها', `${faNum(streak(snap.stats))} 🔥`], ['۷ روز اخیر', `${faNum(total)} دقیقه`]].map(([l, v]) => (
          <div key={l} className="bg-white/6 py-3 rounded-xl text-center"><p className="font-extrabold text-sm text-cream">{v}</p><p className="text-[10px] text-cream/45">{l}</p></div>
        ))}
      </div>
      <p className="mt-4 mb-2 font-bold text-[11px] text-cream/45">دقیقه‌های تمرکز</p>
      <div className="flex items-end gap-2 h-28" role="img" aria-label="نمودار ۷ روز اخیر">
        {week.map((d, i) => {
          const dow = new Date(d.key).getDay();
          return (
            <div key={d.key} className="flex flex-col flex-1 items-center gap-1 h-full">
              <div className="flex flex-1 items-end w-full"><div className="bg-amber/80 rounded-t-md w-full min-h-[3px]" style={{ height: `${(d.minutes / max) * 100}%`, opacity: i === 6 ? 1 : 0.6 }} /></div>
              <span className="text-[10px] text-cream/45">{DAYS[dow]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const Step = ({ label, value, onChange, min, max }) => (
  <div className="flex justify-between items-center py-1.5">
    <span className="text-cream/80 text-xs">{label}</span>
    <div className="flex items-center gap-2">
      <button onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="کم" className="flex justify-center items-center bg-white/10 disabled:opacity-30 rounded-lg w-7 h-7 text-cream cursor-pointer"><LuMinus size={14} /></button>
      <span className="w-9 font-bold text-cream text-sm text-center">{faNum(value)}</span>
      <button onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="زیاد" className="flex justify-center items-center bg-white/10 disabled:opacity-30 rounded-lg w-7 h-7 text-cream cursor-pointer"><LuPlus size={14} /></button>
    </div>
  </div>
);
const Toggle = ({ label, on, onClick }) => (
  <button onClick={onClick} role="switch" aria-checked={on} className="flex justify-between items-center py-2 w-full cursor-pointer">
    <span className="text-cream/80 text-xs">{label}</span>
    <span className={`flex items-center rounded-full w-10 h-6 px-0.5 transition-colors ${on ? 'bg-amber justify-end' : 'bg-white/15 justify-start'}`}><span className="bg-cream rounded-full w-5 h-5" /></span>
  </button>
);

function SettingsTab() {
  const snap = useSnapshot(state);
  return (
    <div>
      <Step label="مدتِ تمرکز (دقیقه)" value={snap.cfg.focus} min={1} max={90} onChange={(v) => A.setCfg('focus', v)} />
      <Step label="استراحتِ کوتاه" value={snap.cfg.short} min={1} max={30} onChange={(v) => A.setCfg('short', v)} />
      <Step label="استراحتِ بلند" value={snap.cfg.long} min={1} max={60} onChange={(v) => A.setCfg('long', v)} />
      <Step label="تعدادِ دور تا استراحتِ بلند" value={snap.cfg.cycles} min={2} max={8} onChange={(v) => A.setCfg('cycles', v)} />
      <div className="my-2 border-white/10 border-t" />
      <Toggle label="شروعِ خودکارِ فازِ بعدی" on={snap.cfg.autoStart} onClick={A.toggleAutoStart} />
      <Toggle label="اعلانِ پایانِ هر فاز" on={snap.notify} onClick={A.toggleNotify} />
      <Toggle label="افکت‌های صوتی (زنگ، کلیک)" on={snap.sfx} onClick={A.toggleSfx} />
      <Toggle label="کاهشِ حرکت (باران و انیمیشن‌ها آروم‌تر)" on={snap.reduceMotion} onClick={A.toggleReduceMotion} />
      <div className="mt-3 bg-white/5 p-3 rounded-xl text-[11px] text-cream/50 leading-6">
        میانبرها: <b>Space</b> شروع/توقف · <b>R</b> بازنشانی · <b>M</b> موسیقی · <b>F</b> حالتِ تمرکز
      </div>
      <button onClick={A.resetStats} className="mt-2 w-full h-9 text-[11px] text-rose/80 hover:text-rose cursor-pointer">پاک‌کردنِ آمار</button>
    </div>
  );
}

const TABS = [['tasks', 'کارها'], ['mix', 'میکس'], ['stats', 'آمار'], ['settings', 'تنظیمات']];

export default function Tabs() {
  const snap = useSnapshot(state);
  return (
    <div>
      <div className="flex gap-1 bg-black/25 mb-3 p-1 rounded-xl" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={snap.tab === k} onClick={() => (state.tab = k)} className={`flex-1 h-8 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${snap.tab === k ? 'bg-white/15 text-cream' : 'text-cream/50 hover:text-cream'}`}>{l}</button>
        ))}
      </div>
      {snap.tab === 'tasks' && <TasksTab />}
      {snap.tab === 'mix' && <MixTab />}
      {snap.tab === 'stats' && <StatsTab />}
      {snap.tab === 'settings' && <SettingsTab />}
    </div>
  );
}
