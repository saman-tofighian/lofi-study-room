'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';

import state from '@/store';
import { rt } from '@/lib/rt';
import { lookup, lightPosition, shortestDelta, targetHour, wrapHour } from '@/lib/daynight';
import Room, { WALL_Z } from './Room';
import Desk, { Plant } from './Desk';
import Cat from './Cat';

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.3;
    return () => { scene.environment = null; env.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
}

// نورِ آسمان (خورشید/ماه از پنجره)، محیط، و چرخه‌ی روز/شب
function Lights() {
  const { scene } = useThree();
  const sun = useRef(), amb = useRef(), hemi = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    rt.hour = targetHour(state.timeMode);
    rt.rain = state.weather === 'rain' ? 1 : 0;
    const k = lookup(rt.hour);
    rt.lampK = state.lamp === 'on' ? 1 : state.lamp === 'off' ? 0 : k.lamp;
  }, []);
  useFrame((st, dt) => {
    const th = targetHour(state.timeMode);
    const d = shortestDelta(rt.hour, th);
    const step = Math.min(Math.abs(d), dt * 8);
    rt.hour = wrapHour(rt.hour + Math.sign(d) * step);
    rt.rain += ((state.weather === 'rain' ? 1 : 0) - rt.rain) * (1 - Math.exp(-dt * 1.6));
    const k = lookup(rt.hour);
    const lampT = state.lamp === 'on' ? 1 : state.lamp === 'off' ? 0 : k.lamp;
    rt.lampK += (lampT - rt.lampK) * (1 - Math.exp(-dt * 3));
    const dim = 1 - rt.rain * 0.5;
    const p = lightPosition(rt.hour);
    if (sun.current) {
      sun.current.color.setRGB(k.sun[0], k.sun[1], k.sun[2]);
      sun.current.intensity = k.sunI * 2.4 * dim;
      sun.current.position.set(p.x, p.y, p.z);
    }
    if (amb.current) amb.current.intensity = k.amb * 0.85;
    if (hemi.current) {
      hemi.current.color.setRGB(...k.hemiSky);
      hemi.current.groundColor.setRGB(...k.hemiGround);
      hemi.current.intensity = 0.32 * dim;
    }
    scene.environmentIntensity = k.env * (1 - rt.rain * 0.25);
  });
  return (
    <>
      <ambientLight ref={amb} intensity={0.2} color="#FFE2C4" />
      <hemisphereLight ref={hemi} args={['#3C4A9A', '#1A1020', 0.3]} />
      <primitive object={target} position={[0, 1, -2]} />
      <directionalLight ref={sun} target={target} position={[0, 4, -8]} intensity={1} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 3.5, -2.5, 1, 22]} />
      </directionalLight>
    </>
  );
}

// shiftX: وقتی پنلِ سمت راست باز است، صحنه رو کمی به چپ می‌بریم تا زیرِ پنل نره
const PRESETS = {
  desk: { pos: [0.3, 1.85, 2.1], target: [0.3, 1.4, -2.4], shiftX: 1.25 },
  window: { pos: [1.4, 1.95, -0.3], target: [1.4, 1.7, -3.0], shiftX: 0.75 },
  laptop: { pos: [0.05, 1.5, -0.6], target: [0.05, 1.3, -2.4], shiftX: 0.35 },
};

function Rig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const p = useMemo(() => new THREE.Vector3(), []);
  const t = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, dt) => {
    const c = st.controls;
    if (!c) return;
    const a = size.width / size.height;
    const fov = a < 0.75 ? 66 : a < 1.1 ? 56 : 46;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (rt.cam.active) {
      const pr = PRESETS[rt.cam.preset] || PRESETS.desk;
      const sh = !state.focusMode && a > 1.1 ? pr.shiftX : 0;
      p.set(pr.pos[0] + sh, pr.pos[1], pr.pos[2]); t.set(pr.target[0] + sh, pr.target[1], pr.target[2]);
      const k = 1 - Math.exp(-dt * 3.2);
      camera.position.lerp(p, k);
      c.target.lerp(t, k);
      // وقتی به مقصد رسید، دوربین رو آزاد می‌کنیم (مستقل از سرعتِ فریم)
      rt.cam.frames = (rt.cam.frames || 0) + 1;
      if ((camera.position.distanceToSquared(p) < 1e-4 && c.target.distanceToSquared(t) < 1e-4) || rt.cam.frames > 480) rt.cam.active = false;
    }
  });
  return null;
}

export default function Scene() {
  useEffect(() => {
    rt.cam = { preset: state.camera, frames: 0, active: true };
  }, []);
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: PRESETS.desk.pos, fov: 46, near: 0.05, far: 60 }}
      gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={['#0B0710']} />
      <Env />
      <Lights />
      <Room />
      <Desk />
      <Cat />
      <Plant position={[3.5, 0, -2.5]} scale={2.4} leaves={16} tall={0.55} pot="#B5694B" />
      <OrbitControls
        makeDefault
        target={PRESETS.desk.target}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={0.8}
        maxDistance={6.5}
        minPolarAngle={0.9}
        maxPolarAngle={1.75}
        minAzimuthAngle={-0.7}
        maxAzimuthAngle={0.7}
        rotateSpeed={0.5}
        zoomSpeed={0.7}
        onStart={() => (rt.cam.active = false)}
      />
      <Rig />
    </Canvas>
  );
}
