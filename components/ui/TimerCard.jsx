'use client';

import { useSnapshot } from 'valtio';
import { LuPlay, LuPause, LuRotateCcw, LuSkipForward, LuMusic, LuFlame } from 'react-icons/lu';

import state from '@/store';
import { clock } from '@/store/clock';
import { toggleTimer, resetTimer, skipTimer, selectPhase, toggleMusic } from '@/store/actions';
import * as P from '@/lib/pomodoro';
import { dayStats, dayKey, streak } from '@/lib/stats';
import { toFaDigits, faNum } from '@/lib/format';

const COLOR = { focus: '#FFB45E', short: '#7BE0B2', long: '#9CC2FF' };

export default function TimerCard({ compact = false }) {
  const snap = useSnapshot(state);
  const clk = useSnapshot(clock);
  const t = snap.timer;
  const rem = P.remainingAt(t, clk.now);
  const prog = P.progress(t, clk.now, snap.cfg);
  const col = COLOR[t.phase];
  const today = dayStats(snap.stats, dayKey());
  const R = 54, C = 2 * Math.PI * R;
  const btn = 'flex justify-center items-center rounded-full w-11 h-11 bg-white/10 hover:bg-white/20 text-cream cursor-pointer transition-colors';

  return (
    <div>
      <div className="flex gap-1.5 bg-black/25 mb-3 p-1 rounded-2xl" role="tablist" aria-label="فاز">
        {P.PHASES.map((p) => (
          <button key={p} role="tab" aria-selected={t.phase === p} onClick={() => selectPhase(p)} className={`flex-1 h-9 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${t.phase === p ? 'bg-white/15 text-cream' : 'text-cream/50 hover:text-cream'}`}>
            {P.PHASE_LABEL[p]}
          </button>
        ))}
      </div>

      <div className={`flex items-center ${compact ? 'gap-4' : 'flex-col gap-3'}`}>
        <div className="relative shrink-0" style={{ width: compact ? 104 : 148, height: compact ? 104 : 148 }}>
          <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90" aria-hidden>
            <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
            <circle cx="64" cy="64" r={R} fill="none" stroke={col} strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - prog)} style={{ transition: 'stroke-dashoffset 0.3s linear', filter: t.running ? `drop-shadow(0 0 6px ${col})` : 'none' }} />
          </svg>
          <div className="absolute inset-0 flex flex-col justify-center items-center" aria-live="off">
            <span className={`font-extrabold tabular-nums ${compact ? 'text-2xl' : 'text-4xl'}`} style={{ color: col }}>{toFaDigits(P.formatMMSS(rem))}</span>
            <span className="text-[10px] text-cream/50">{P.PHASE_LABEL[t.phase]}</span>
          </div>
        </div>

        <div className="flex flex-col flex-1 items-center gap-3">
          <div className="flex items-center gap-3">
            <button onClick={resetTimer} className={btn} aria-label="بازنشانی" title="بازنشانی (R)"><LuRotateCcw size={18} /></button>
            <button onClick={toggleTimer} className="flex justify-center items-center rounded-full w-14 h-14 text-ink cursor-pointer shadow-lg active:scale-95 transition-transform" style={{ background: col, boxShadow: `0 8px 24px -8px ${col}` }} aria-label={t.running ? 'توقف' : 'شروع'} title="شروع/توقف (Space)">
              {t.running ? <LuPause size={24} /> : <LuPlay size={24} className="ms-0.5" />}
            </button>
            <button onClick={skipTimer} className={btn} aria-label="رد شدن" title="رد شدن"><LuSkipForward size={18} /></button>
            <button onClick={toggleMusic} className={`${btn} ${snap.music ? '!bg-amber/25 !text-amber' : ''}`} aria-label="موسیقی" aria-pressed={snap.music} title="موسیقی (M)"><LuMusic size={18} /></button>
          </div>
          <div className="flex items-center gap-1.5" aria-label={`دور ${t.cycle} از ${snap.cfg.cycles}`}>
            {Array.from({ length: snap.cfg.cycles }, (_, i) => (
              <span key={i} className="rounded-full w-2 h-2" style={{ background: i < t.cycle - (t.phase === 'focus' ? 1 : 0) ? col : 'rgba(255,255,255,0.2)' }} />
            ))}
          </div>
        </div>
      </div>

      {!compact && (
        <p className="flex justify-center items-center gap-3 mt-3 text-[11px] text-cream/55">
          <span>امروز: {faNum(today.pomodoros)} پومودورو · {faNum(today.minutes)} دقیقه</span>
          <span className="flex items-center gap-1 text-amber"><LuFlame size={13} /> {faNum(streak(snap.stats))} روز پیاپی</span>
        </p>
      )}
    </div>
  );
}
