'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSnapshot } from 'valtio';

import state from '@/store';
import { initClient } from '@/store/actions';
import { ensureFonts } from '@/lib/textures';
import Hud from '@/components/ui/Hud';
import CanvasBoundary, { Fallback } from '@/components/ui/CanvasBoundary';

const Scene = dynamic(() => import('@/components/canvas/Scene'), { ssr: false });

export default function Page() {
  const snap = useSnapshot(state);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      setWebgl(Boolean(c.getContext('webgl2') || c.getContext('webgl')));
    } catch {
      setWebgl(false);
    }
    initClient();
    ensureFonts().then(() => (state.ready = true));
  }, []);

  return (
    <main className="relative bg-[#0B0710] w-full h-[100dvh] overflow-hidden">
      <div className="fixed inset-0 z-0">
        {!webgl ? (
          <Fallback />
        ) : snap.ready ? (
          <CanvasBoundary>
            <Scene />
          </CanvasBoundary>
        ) : (
          <div className="flex flex-col justify-center items-center gap-3 h-full">
            <span className="text-5xl animate-pulse">☕</span>
            <p className="text-cream/60 text-sm">در حال چیدنِ اتاق…</p>
          </div>
        )}
      </div>
      <div className="z-[5] fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(8,4,12,0.6)_100%)] pointer-events-none" />
      <Hud />
    </main>
  );
}
