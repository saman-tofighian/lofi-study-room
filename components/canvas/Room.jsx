'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

import state from '@/store';
import { rt } from '@/lib/rt';
import { floorTexture, wallTexture, rugTexture, posterTexture } from '@/lib/textures';
import { drawOutdoor } from '@/lib/outdoor';
import { mulberry32 } from '@/lib/music';

export const WALL_Z = -3.1;
export const WIN = { x: 1.35, y: 2.4, w: 2.0, h: 1.5 };

function RainTextures() {
  return useMemo(() => {
    const mk = (w, h, draw) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };
    const r = mulberry32(99);
    const streaks = mk(256, 512, (g, w, h) => {
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() * h, len = 40 + r() * 170;
        const gr = g.createLinearGradient(0, y, 0, y + len);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(220,235,255,${0.25 + r() * 0.35})`);
        g.strokeStyle = gr; g.lineWidth = 1 + r() * 1.6;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + len); g.stroke();
      }
    });
    const drops = mk(512, 512, (g, w, h) => {
      for (let i = 0; i < 160; i++) {
        const x = r() * w, y = r() * h, rad = 1.5 + r() * 4.5;
        const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.6, 'rgba(190,215,245,0.25)'); gr.addColorStop(1, 'rgba(190,215,245,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad, rad * 1.35, 0, 0, 6.283); g.fill();
      }
    });
    return { streaks, drops };
  }, []);
}

function WindowView() {
  const outdoor = useRef();
  const { streaks, drops } = RainTextures();
  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    return c;
  }, []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [canvas]);
  const last = useRef({ h: -99, rain: -99, t: 0 });
  const s2 = useMemo(() => {
    const t = streaks.clone(); t.needsUpdate = true; t.repeat.set(1.4, 1.1); return t;
  }, [streaks]);
  const glassRef = useRef(), glass2 = useRef(), dropsRef = useRef();

  useFrame((st, dt) => {
    const L = last.current;
    const now = st.clock.elapsedTime;
    if ((Math.abs(rt.hour - L.h) > 0.05 || Math.abs(rt.rain - L.rain) > 0.04) && now - L.t > 0.12) {
      drawOutdoor(canvas.getContext('2d'), 1024, 512, rt.hour, rt.rain);
      tex.needsUpdate = true;
      L.h = rt.hour; L.rain = rt.rain; L.t = now;
    }
    const sp = state.reduceMotion ? 0.35 : 1;
    streaks.offset.y -= dt * 0.32 * sp;
    s2.offset.y -= dt * 0.55 * sp;
    s2.offset.x += dt * 0.004;
    if (glassRef.current) glassRef.current.material.opacity = rt.rain * 0.85;
    if (glass2.current) glass2.current.material.opacity = rt.rain * 0.6;
    if (dropsRef.current) dropsRef.current.material.opacity = rt.rain * 0.9;
  });

  const { x, y, w, h } = WIN;
  const bar = (px, py, bw, bh, d = 0.1) => (
    <mesh position={[px, py, WALL_Z + 0.02]} castShadow receiveShadow>
      <boxGeometry args={[bw, bh, d]} />
      <meshStandardMaterial color="#E9DCC8" roughness={0.6} />
    </mesh>
  );
  return (
    <group>
      <mesh position={[x, y + 0.1, -6.8]}>
        <planeGeometry args={[13, 6.5]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {bar(x - w / 2 - 0.04, y, 0.1, h + 0.2)}
      {bar(x + w / 2 + 0.04, y, 0.1, h + 0.2)}
      {bar(x, y + h / 2 + 0.04, w + 0.2, 0.1)}
      {bar(x, y - h / 2 - 0.04, w + 0.2, 0.1)}
      {bar(x, y, 0.05, h, 0.05)}
      {bar(x, y + 0.1, w, 0.05, 0.05)}
      <mesh position={[x, y - h / 2 - 0.08, WALL_Z + 0.2]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.45, 0.07, 0.42]} />
        <meshStandardMaterial color="#E9DCC8" roughness={0.55} />
      </mesh>
      <mesh position={[x, y, WALL_Z - 0.01]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#9FB6D8" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <mesh ref={glassRef} position={[x, y, WALL_Z - 0.012]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={streaks} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={glass2} position={[x, y, WALL_Z - 0.016]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={s2} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={dropsRef} position={[x, y, WALL_Z - 0.008]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={drops} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Frame({ position, size, variant }) {
  const tex = useMemo(() => posterTexture(variant), [variant]);
  return (
    <group position={position}>
      <mesh castShadow receiveShadow><boxGeometry args={[size[0] + 0.1, size[1] + 0.1, 0.05]} /><meshStandardMaterial color="#2A1A14" roughness={0.5} /></mesh>
      <mesh position={[0, 0, 0.03]}><planeGeometry args={size} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
    </group>
  );
}

function Radio() {
  const reels = useRef([]);
  const led = useRef();
  useFrame((s, dt) => {
    const on = state.music;
    reels.current.forEach((r, i) => r && (r.rotation.z -= on ? dt * (i ? 2.2 : 3.4) : 0));
    if (led.current) led.current.material.color.set(on ? '#7BE0B2' : '#3A2A2A');
  });
  return (
    <group position={[-3.45, 2.13, -2.95]}>
      <mesh castShadow receiveShadow><boxGeometry args={[0.6, 0.32, 0.2]} /><meshStandardMaterial color="#C97B5A" roughness={0.5} /></mesh>
      {[-0.2, 0.2].map((x, i) => (
        <mesh key={i} position={[x, 0.02, 0.105]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.01, 20]} /><meshStandardMaterial color="#2A1F1C" roughness={0.8} /></mesh>
      ))}
      <mesh position={[0, 0.05, 0.103]}><planeGeometry args={[0.2, 0.1]} /><meshStandardMaterial color="#1A1210" roughness={0.3} /></mesh>
      {[-0.045, 0.045].map((x, i) => (
        <group key={i} position={[x, 0.05, 0.11]} ref={(el) => (reels.current[i] = el)}>
          <mesh><circleGeometry args={[0.028, 14]} /><meshBasicMaterial color="#D8D0C0" /></mesh>
          <mesh position={[0.012, 0, 0.001]}><circleGeometry args={[0.007, 8]} /><meshBasicMaterial color="#1A1210" /></mesh>
        </group>
      ))}
      <mesh ref={led} position={[0.24, 0.11, 0.105]}><circleGeometry args={[0.012, 10]} /><meshBasicMaterial color="#3A2A2A" toneMapped={false} /></mesh>
      <mesh position={[0.2, 0.2, 0]} rotation={[0, 0, -0.5]}><cylinderGeometry args={[0.004, 0.004, 0.4, 6]} /><meshStandardMaterial color="#CFCFCF" metalness={1} roughness={0.3} /></mesh>
    </group>
  );
}

function Shelf() {
  const books = [['#6B8FA3', 0.07, 0.34], ['#C96B5E', 0.09, 0.4], ['#E3C46B', 0.06, 0.3], ['#7A9E7E', 0.08, 0.37], ['#8A6AA8', 0.07, 0.33]];
  let x = -2.55;
  return (
    <group>
      <mesh position={[-3.0, 1.97, -2.9]} castShadow receiveShadow><boxGeometry args={[1.9, 0.05, 0.4]} /><meshStandardMaterial color="#7A4E2E" roughness={0.6} /></mesh>
      {books.map(([c, w, h], i) => {
        const px = (x += w + 0.012) - w / 2;
        return <mesh key={i} position={[px, 2.0 + h / 2, -2.9]} rotation={[0, 0, i === 4 ? -0.18 : 0]} castShadow><boxGeometry args={[w, h, 0.26]} /><meshStandardMaterial color={c} roughness={0.75} /></mesh>;
      })}
      <Radio />
    </group>
  );
}

function FairyLights() {
  const ref = useRef();
  const N = 34;
  const { curve, wire } = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      pts.push(new THREE.Vector3(-4.6 + u * 9, 3.95 - Math.sin(u * Math.PI * 3) * 0.16 - Math.sin(u * Math.PI) * 0.1, WALL_Z + 0.06));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    return { curve: c, wire: new THREE.TubeGeometry(c, 100, 0.01, 5, false) };
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#FFD08A', toneMapped: false }), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const k = 0.25 + 0.75 * rt.lampK;
    for (let i = 0; i < N; i++) {
      curve.getPoint(i / (N - 1), v);
      o.position.set(v.x, v.y - 0.05, v.z);
      o.scale.setScalar(0.04 * k * (0.85 + Math.sin(clock.elapsedTime * 2 + i * 1.7) * 0.15));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={wire}><meshBasicMaterial color="#1A1210" /></mesh>
      <instancedMesh ref={ref} args={[undefined, mat, N]} frustumCulled={false}><sphereGeometry args={[1, 10, 8]} /></instancedMesh>
    </group>
  );
}

export default function Room() {
  const floor = useMemo(() => floorTexture(), []);
  const rug = useMemo(() => rugTexture(), []);
  const wallTex = useMemo(() => {
    const t = wallTexture().clone();
    t.needsUpdate = true;
    t.repeat.set(0.45, 0.45);
    return t;
  }, []);
  const wallGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-6, 0); s.lineTo(6, 0); s.lineTo(6, 5); s.lineTo(-6, 5); s.closePath();
    const { x, y, w, h } = WIN;
    const hole = new THREE.Path();
    hole.moveTo(x - w / 2, y - h / 2); hole.lineTo(x + w / 2, y - h / 2); hole.lineTo(x + w / 2, y + h / 2); hole.lineTo(x - w / 2, y + h / 2); hole.closePath();
    s.holes.push(hole);
    return new THREE.ShapeGeometry(s);
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial map={floor} roughness={0.65} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.012, 0.7]} receiveShadow>
        <circleGeometry args={[1.75, 48]} />
        <meshStandardMaterial map={rug} roughness={0.95} />
      </mesh>
      <mesh geometry={wallGeo} position={[0, 0, WALL_Z]} receiveShadow>
        <meshStandardMaterial map={wallTex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.09, WALL_Z + 0.02]}><boxGeometry args={[12, 0.18, 0.04]} /><meshStandardMaterial color="#E9DCC8" roughness={0.6} /></mesh>
      <WindowView />
      <Frame position={[-0.95, 2.55, WALL_Z + 0.04]} size={[0.8, 1.12]} variant={0} />
      <Frame position={[-2.0, 2.95, WALL_Z + 0.04]} size={[0.5, 0.7]} variant={1} />
      <Shelf />
      <FairyLights />
    </group>
  );
}
