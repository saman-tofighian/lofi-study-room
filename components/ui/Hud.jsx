'use client';

import { useSnapshot } from 'valtio';
import { AnimatePresence, motion } from 'framer-motion';
import { LuMaximize, LuMinimize, LuFocus, LuChevronUp, LuChevronDown } from 'react-icons/lu';

import state from '@/store';
import { clock } from '@/store/clock';
import { setCamera, toggleFocus } from '@/store/actions';
import * as P from '@/lib/pomodoro';
import { toFaDigits } from '@/lib/format';
import TimerCard from './TimerCard';
import Tabs from './Tabs';

const glass = 'bg-[#150F1C]/[0.78] backdrop-blur-xl border border-white/10 shadow-2xl';
const iconBtn = 'flex justify-center items-center bg-[#150F1C]/70 hover:bg-[#150F1C]/90 backdrop-blur-md border border-white/10 rounded-full w-10 h-10 text-cream cursor-pointer transition-colors';

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

export default function Hud() {
  const snap = useSnapshot(state);
  const clk = useSnapshot(clock);
  const t = snap.timer;

  return (
    <>
      <header className="top-0 right-0 left-0 z-20 fixed flex justify-between items-start gap-2 p-3 sm:p-4 pointer-events-none">
        <div className="pointer-events-auto">
          <h1 className="font-extrabold text-cream text-lg sm:text-xl drop-shadow-lg">☕ اتاق مطالعه</h1>
          <p className="hidden sm:block text-[11px] text-cream/55">تمرکز، لوفی و یه گربه‌ی خواب‌آلود</p>
        </div>
        <div className="flex items-center gap-2 pointer-events-auto">
          {[['desk', 'میز'], ['window', 'پنجره'], ['laptop', 'لپ‌تاپ']].map(([k, l]) => (
            <button key={k} onClick={() => setCamera(k)} aria-pressed={snap.camera === k} className={`hidden sm:flex items-center px-3 h-9 rounded-full text-[11px] font-bold cursor-pointer backdrop-blur-md border ${snap.camera === k ? 'bg-amber text-ink border-amber' : 'bg-[#150F1C]/70 text-cream border-white/10'}`}>{l}</button>
          ))}
          <button onClick={toggleFocus} aria-pressed={snap.focusMode} className={`${iconBtn} ${snap.focusMode ? '!bg-amber !text-ink' : ''}`} aria-label="حالت تمرکز" title="حالت تمرکز (F)"><LuFocus size={18} /></button>
          <button onClick={fullscreen} className={`${iconBtn} hidden sm:flex`} aria-label="تمام‌صفحه" title="تمام‌صفحه"><LuMaximize size={17} /></button>
        </div>
      </header>

      <AnimatePresence>
        {snap.focusMode && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`top-16 left-1/2 z-20 fixed px-5 py-2 rounded-full text-center -translate-x-1/2 ${glass}`}>
            <span className="font-extrabold text-xl tabular-nums" style={{ color: t.phase === 'focus' ? '#FFB45E' : '#7BE0B2' }}>{toFaDigits(P.formatMMSS(P.remainingAt(t, clk.now)))}</span>
            <span className="ms-2 text-[11px] text-cream/60">{P.PHASE_LABEL[t.phase]}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!snap.focusMode && (
          <motion.aside
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className={`z-20 fixed ${glass} right-0 left-0 bottom-0 rounded-t-3xl sm:rounded-3xl sm:right-4 sm:left-auto sm:bottom-4 sm:top-[4.2rem] sm:w-[22rem] flex flex-col max-h-[78dvh] sm:max-h-none`}
            aria-label="پنل"
          >
            <div className="p-4 pb-3">
              <TimerCard compact={typeof window !== 'undefined' && window.innerWidth < 640 && !snap.panelOpen} />
            </div>
            <button onClick={() => (state.panelOpen = !snap.panelOpen)} className="sm:hidden flex justify-center items-center py-1 text-cream/50 cursor-pointer" aria-label={snap.panelOpen ? 'بستن پنل' : 'باز کردن پنل'}>
              {snap.panelOpen ? <LuChevronDown size={20} /> : <LuChevronUp size={20} />}
            </button>
            <div className={`flex-1 px-4 pb-4 overflow-y-auto border-white/10 border-t pt-3 ${snap.panelOpen ? 'block' : 'hidden sm:block'}`}>
              <Tabs />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {snap.focusMode && (
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={toggleFocus} className={`bottom-6 left-1/2 z-20 fixed px-5 h-10 rounded-full text-cream text-xs font-bold -translate-x-1/2 cursor-pointer ${glass}`}>
            <LuMinimize className="inline me-1.5" size={14} /> خروج از حالت تمرکز
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {snap.toast && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="top-20 left-1/2 z-40 fixed bg-cream shadow-xl px-4 py-2 rounded-full max-w-[90vw] font-bold text-ink text-sm text-center -translate-x-1/2">
            {snap.toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
