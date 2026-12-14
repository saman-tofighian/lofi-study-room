'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';

import state from '@/store';
import { rt } from '@/lib/rt';
import { lofi } from '@/lib/lofi';
import * as P from '@/lib/pomodoro';
import { drawScreen } from '@/lib/screen';
import { deskTexture, glowTexture } from '@/lib/textures';
import { mulberry32 } from '@/lib/music';

const TOP = 1.05; // سطحِ میز

function Bar({ from, to, r = 0.02, color = '#2A2A30', metal = 0.8 }) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    return { pos: a.clone().add(b).multiplyScalar(0.5), len: dir.length(), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()) };
  }, [from, to]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 10]} />
      <meshStandardMaterial color={color} metalness={metal} roughness={0.4} />
    </mesh>
  );
}

function DeskBody() {
  const wood = useMemo(() => deskTexture(), []);
  return (
    <group>
      <mesh position={[0.2, 1.0, -2.3]} castShadow receiveShadow>
        <boxGeometry args={[4.9, 0.1, 1.55]} />
        <meshStandardMaterial map={wood} roughness={0.55} />
      </mesh>
      {[-2.1, 2.5].map((x) => (
        <mesh key={x} position={[x, 0.5, -2.3]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 1.0, 1.45]} />
          <meshStandardMaterial color="#7A4E2E" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.1, 0.9, -3.0]} receiveShadow><boxGeometry args={[4.6, 0.5, 0.05]} /><meshStandardMaterial color="#6B4128" roughness={0.7} /></mesh>
      <mesh position={[0.05, TOP + 0.003, -2.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.9, 0.95]} />
        <meshStandardMaterial color="#2B2433" roughness={0.9} />
      </mesh>
    </group>
  );
}

function keyboardTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1D1A24'; g.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) {
    g.fillStyle = '#3A3546'; g.beginPath(); g.roundRect(14 + k * 34, 16 + r * 36, 30, 30, 5); g.fill();
  }
  g.fillStyle = '#3A3546'; g.beginPath(); g.roundRect(100, 198, 250, 30, 5); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Laptop() {
  const glow = useRef();
  const acc = useRef(0);
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; return c; }, []);
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [canvas]);
  const keys = useMemo(() => keyboardTexture(), []);

  useFrame((st, dt) => {
    acc.current += dt;
    if (acc.current < 1 / 14) return;
    acc.current = 0;
    const now = Date.now();
    const t = state.timer;
    const active = state.tasks.find((x) => x.id === state.activeTask);
    const spec = state.music && lofi.getSpectrum(rt.spectrum) ? rt.spectrum : null;
    drawScreen(canvas.getContext('2d'), 512, 320, {
      phase: t.phase, time: P.formatMMSS(P.remainingAt(t, now)), progress: P.progress(t, now, state.cfg), running: t.running,
      task: active?.title || '', cycle: t.cycle, cycles: state.cfg.cycles, spectrum: spec, t: st.clock.elapsedTime,
    });
    tex.needsUpdate = true;
    if (glow.current) glow.current.color.set(t.phase === 'focus' ? '#FFB27A' : '#7BE0B2');
  });

  return (
    <group position={[0.05, TOP + 0.015, -2.15]}>
      <mesh castShadow receiveShadow><boxGeometry args={[1.0, 0.03, 0.68]} /><meshStandardMaterial color="#B7B9C2" metalness={0.9} roughness={0.35} /></mesh>
      <mesh position={[0, 0.0155, 0.04]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 0.45]} /><meshStandardMaterial map={keys} roughness={0.6} /></mesh>
      <mesh position={[0, 0.0155, 0.28]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.28, 0.14]} /><meshStandardMaterial color="#9A9CA6" metalness={0.8} roughness={0.4} /></mesh>
      <group position={[0, 0.015, -0.33]} rotation={[-0.2, 0, 0]}>
        <mesh position={[0, 0.32, -0.012]} castShadow><boxGeometry args={[1.0, 0.64, 0.022]} /><meshStandardMaterial color="#B7B9C2" metalness={0.9} roughness={0.35} /></mesh>
        <mesh position={[0, 0.32, 0.002]}><planeGeometry args={[0.94, 0.58]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      </group>
      <pointLight ref={glow} position={[0, 0.35, 0.5]} intensity={0.9} distance={2.4} decay={2} color="#FFB27A" />
    </group>
  );
}

function Lamp() {
  const spot = useRef(), bulb = useRef(), shadeMat = useRef();
  const head = [-1.28, 1.98, -2.58];
  const base = [-1.8, TOP, -2.75];
  const target = useMemo(() => new THREE.Object3D(), []);
  const q = useMemo(() => {
    const d = new THREE.Vector3(-0.55 - head[0], TOP - head[1], -2.2 - head[2]).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(() => {
    const k = rt.lampK;
    if (spot.current) spot.current.intensity = 26 * k;
    if (bulb.current) bulb.current.color.setRGB(1, 0.78 * (0.5 + 0.5 * k), 0.45 * k).multiplyScalar(0.25 + 0.75 * k);
    if (shadeMat.current) shadeMat.current.emissiveIntensity = 0.1 + 0.6 * k;
  });
  return (
    <group>
      <mesh position={[base[0], base[1] + 0.02, base[2]]} castShadow><cylinderGeometry args={[0.2, 0.22, 0.04, 24]} /><meshStandardMaterial color="#2A2A30" metalness={0.8} roughness={0.4} /></mesh>
      <Bar from={[base[0], base[1], base[2]]} to={[base[0], 1.9, base[2]]} r={0.018} />
      <Bar from={[base[0], 1.9, base[2]]} to={head} r={0.016} />
      <group position={head} quaternion={q}>
        <mesh castShadow><coneGeometry args={[0.3, 0.26, 28, 1, true]} /><meshStandardMaterial ref={shadeMat} color="#E6B24C" emissive="#FF9A3A" emissiveIntensity={0.7} metalness={0.5} roughness={0.35} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, -0.04, 0]}><sphereGeometry args={[0.06, 14, 10]} /><meshBasicMaterial ref={bulb} color="#FFD08A" toneMapped={false} /></mesh>
      </group>
      <primitive object={target} position={[-0.55, TOP, -2.2]} />
      <spotLight ref={spot} position={[head[0], head[1] - 0.06, head[2]]} target={target} angle={0.9} penumbra={0.85} distance={7} decay={2} color="#FFC06E" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02} />
    </group>
  );
}

function Mug() {
  const refs = useRef([]);
  const geo = useMemo(() => new THREE.LatheGeometry([[0.001, 0], [0.105, 0], [0.11, 0.012], [0.11, 0.21], [0.1, 0.21], [0.1, 0.03], [0.001, 0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 28), []);
  const glowT = useMemo(() => glowTexture(), []);
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      const t = (clock.elapsedTime * 0.2 + i / 3) % 1;
      m.position.set(Math.sin(t * 6 + i * 2) * 0.03, t * 0.5, 0);
      m.scale.setScalar(0.08 + t * 0.2);
      m.material.opacity = (1 - t) * 0.28 * Math.min(1, t * 6);
    });
  });
  return (
    <group position={[0.95, TOP, -1.95]}>
      <mesh position={[0, 0.005, 0]} receiveShadow><cylinderGeometry args={[0.17, 0.17, 0.012, 24]} /><meshStandardMaterial color="#5A3A28" roughness={0.8} /></mesh>
      <mesh geometry={geo} position={[0, 0.012, 0]} castShadow receiveShadow><meshStandardMaterial color="#7BC8B8" roughness={0.3} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.099, 24]} /><meshStandardMaterial color="#3B2316" roughness={0.15} /></mesh>
      <mesh position={[0.115, 0.12, 0]} castShadow><torusGeometry args={[0.055, 0.015, 8, 16, Math.PI]} /><meshStandardMaterial color="#7BC8B8" roughness={0.3} /></mesh>
      <Billboard position={[0, 0.22, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} ref={(el) => (refs.current[i] = el)}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={glowT} transparent depthWrite={false} opacity={0.2} /></mesh>
        ))}
      </Billboard>
    </group>
  );
}

export function Plant({ position, scale = 1, leaves = 9, pot = '#C9674E', tall = 0.4 }) {
  const grp = useRef();
  const leaf = useMemo(() => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.16, 0.012, 0.085); g.translate(0.16, 0, 0); return g; }, []);
  const potGeo = useMemo(() => new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.12, 0.17], [0.125, 0.18], [0.11, 0.18], [0.001, 0.16]].map(([r, y]) => new THREE.Vector2(r, y)), 24), []);
  const data = useMemo(() => {
    const r = mulberry32(leaves * 7 + 1);
    return Array.from({ length: leaves }, (_, i) => ({ a: i * 2.399 + r() * 0.3, h: 0.16 + (i / leaves) * tall, rad: 0.015 + (i / leaves) * 0.06, tilt: 0.55 - (i / leaves) * 0.35 + r() * 0.2, s: 0.8 + r() * 0.5, c: i % 3 === 0 ? '#3E8E5A' : '#2F7A4A' }));
  }, [leaves, tall]);
  useFrame(({ clock }) => { if (grp.current) grp.current.rotation.z = Math.sin(clock.elapsedTime * 0.7) * 0.012; });
  return (
    <group position={position} scale={scale}>
      <mesh geometry={potGeo} castShadow receiveShadow><meshStandardMaterial color={pot} roughness={0.7} /></mesh>
      <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.105, 16]} /><meshStandardMaterial color="#3A2A20" roughness={1} /></mesh>
      <group ref={grp}>
        {data.map((d, i) => (
          <group key={i} position={[Math.cos(d.a) * d.rad, d.h, Math.sin(d.a) * d.rad]} rotation={[0, -d.a, d.tilt]} scale={d.s}>
            <mesh geometry={leaf} castShadow><meshStandardMaterial color={d.c} roughness={0.6} side={THREE.DoubleSide} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Props() {
  return (
    <group>
      {[['#6B8FA3', [-1.1, TOP + 0.035, -1.95], 0.1, 0.5, 0.36], ['#C96B5E', [-1.08, TOP + 0.105, -1.97], -0.18, 0.46, 0.34], ['#E3C46B', [-1.12, TOP + 0.165, -1.94], 0.08, 0.42, 0.3]].map(([c, p, ry, w, d], i) => (
        <mesh key={i} position={p} rotation={[0, ry, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.065, d]} /><meshStandardMaterial color={c} roughness={0.75} /></mesh>
      ))}
      <group position={[-1.1, TOP + 0.2, -1.95]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow><torusGeometry args={[0.15, 0.014, 8, 24, Math.PI]} /><meshStandardMaterial color="#222" roughness={0.5} /></mesh>
        {[-0.15, 0.15].map((x) => (
          <mesh key={x} position={[x, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.06, 0.06, 0.045, 18]} /><meshStandardMaterial color="#C96B5E" roughness={0.6} /></mesh>
        ))}
      </group>
      <group position={[0.55, TOP + 0.02, -1.72]} rotation={[0, 0.3, 0]}>
        <mesh castShadow receiveShadow><boxGeometry args={[0.42, 0.035, 0.58]} /><meshStandardMaterial color="#E07A5F" roughness={0.7} /></mesh>
        <mesh position={[0, 0.019, 0]}><boxGeometry args={[0.38, 0.004, 0.54]} /><meshStandardMaterial color="#F6EADB" roughness={0.9} /></mesh>
        <mesh position={[0.2, 0.04, 0.08]} rotation={[0, 0.5, Math.PI / 2]} castShadow><cylinderGeometry args={[0.009, 0.009, 0.3, 8]} /><meshStandardMaterial color="#2A5C8A" roughness={0.4} /></mesh>
      </group>
      <Plant position={[-0.78, TOP, -2.75]} scale={0.8} leaves={8} tall={0.3} pot="#E9DCC8" />
    </group>
  );
}

export default function Desk() {
  return (
    <group>
      <DeskBody />
      <Laptop />
      <Lamp />
      <Mug />
      <Props />
    </group>
  );
}
