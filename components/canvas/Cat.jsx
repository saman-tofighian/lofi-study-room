'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

import { rt } from '@/lib/rt';
import { petCat } from '@/store/actions';
import { furTexture, heartTexture } from '@/lib/textures';

function Hearts() {
  const refs = useRef([]);
  const tex = useMemo(() => heartTexture(), []);
  useFrame(() => {
    const el = (performance.now() - rt.hearts) / 1700;
    refs.current.forEach((s, i) => {
      if (!s) return;
      const t = el - i * 0.12;
      s.visible = t > 0 && t < 1;
      if (s.visible) {
        s.position.set(Math.sin(t * 5 + i * 2) * 0.12 + (i - 2) * 0.05, 0.4 + t * 0.7, 0.1);
        s.scale.setScalar(0.1 + 0.1 * Math.sin(Math.min(1, t * 2) * Math.PI / 2));
        s.material.opacity = Math.min(1, (1 - t) * 1.8);
      }
    });
  });
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <sprite key={i} ref={(el) => (refs.current[i] = el)} visible={false}>
          <spriteMaterial map={tex} transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

export default function Cat({ position = [1.78, 1.05, -2.5] }) {
  const body = useRef(), head = useRef(), tail = useRef();
  const fur = useMemo(() => new THREE.MeshStandardMaterial({ map: furTexture(), roughness: 0.92 }), []);
  const pink = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E9A0A8', roughness: 0.7 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2A1A12', roughness: 0.6 }), []);
  const tailGeo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([[0.3, 0.1, 0.1], [0.4, 0.08, 0.24], [0.26, 0.06, 0.36], [0.0, 0.06, 0.37], [-0.2, 0.06, 0.3]].map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(c, 24, 0.035, 8, false);
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (body.current) body.current.scale.set(1 + Math.sin(t * 1.5) * 0.012, 1 + Math.sin(t * 1.5) * 0.03, 1);
    if (head.current) head.current.position.y = 0.22 + Math.sin(t * 1.5) * 0.004;
    if (tail.current) tail.current.rotation.y = Math.sin(t * 0.9) * 0.1 + Math.max(0, Math.sin(t * 0.23)) * 0.1;
  });
  const hover = (v) => (e) => { e.stopPropagation(); document.body.style.cursor = v ? 'pointer' : ''; };
  return (
    <group position={position} rotation={[0, -0.25, 0]} scale={1.1}>
      <group ref={body}>
        <mesh position={[0.02, 0.18, 0]} scale={[0.36, 0.19, 0.24]} castShadow receiveShadow><sphereGeometry args={[1, 28, 18]} /><primitive object={fur} attach="material" /></mesh>
        <mesh position={[0.17, 0.16, 0.02]} scale={[0.2, 0.17, 0.22]} castShadow><sphereGeometry args={[1, 20, 14]} /><primitive object={fur} attach="material" /></mesh>
      </group>
      <group ref={tail}><mesh geometry={tailGeo} castShadow><primitive object={fur} attach="material" /></mesh></group>
      <group ref={head} position={[-0.27, 0.22, 0.12]} rotation={[0, 0.55, 0.12]}>
        <mesh scale={[1, 0.9, 0.95]} castShadow><sphereGeometry args={[0.145, 24, 18]} /><primitive object={fur} attach="material" /></mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[0.02, 0.12, s * 0.09]} rotation={[s * 0.35, 0, 0]}>
            <mesh castShadow><coneGeometry args={[0.05, 0.1, 4]} /><primitive object={fur} attach="material" /></mesh>
            <mesh position={[0.012, -0.005, 0]} scale={[0.6, 0.7, 0.6]}><coneGeometry args={[0.05, 0.1, 4]} /><primitive object={pink} attach="material" /></mesh>
          </group>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[-0.125, 0.015, s * 0.055]} rotation={[0, -Math.PI / 2, Math.PI]}><torusGeometry args={[0.025, 0.004, 6, 12, Math.PI]} /><primitive object={dark} attach="material" /></mesh>
        ))}
        <mesh position={[-0.14, -0.025, 0]}><sphereGeometry args={[0.014, 10, 8]} /><primitive object={pink} attach="material" /></mesh>
      </group>
      <mesh position={[-0.2, 0.05, 0.2]} scale={[0.07, 0.045, 0.05]}><sphereGeometry args={[1, 12, 8]} /><primitive object={fur} attach="material" /></mesh>
      <mesh position={[-0.12, 0.05, 0.22]} scale={[0.07, 0.045, 0.05]}><sphereGeometry args={[1, 12, 8]} /><primitive object={fur} attach="material" /></mesh>
      <Hearts />
      <mesh position={[0, 0.2, 0.05]} onClick={(e) => { if (e.delta > 6) return; e.stopPropagation(); petCat(); }} onPointerOver={hover(true)} onPointerOut={hover(false)}>
        <boxGeometry args={[0.95, 0.5, 0.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
