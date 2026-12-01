// ENGINE kit "casino": a luxury 1930s casino lobby — marble floor, gold columns, chandelier,
// velvet ropes, gaming tables, the grand clock, and the Unbeatable Vault with its three tokens.
// Built in the same low-poly / procedural-texture / toon style as the grocery + downtown kits.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import {T} from '../../core/clock';
import type {Tod} from '../../look/look';

type V3 = [number, number, number];
const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), sph = new THREE.SphereGeometry(1, 16, 12);
const plane = new THREE.PlaneGeometry(1, 1);
const mat = (c: string, o: any = {}) => lookToon({color: c, ...o}) as THREE.Material;
const gold = () => new THREE.MeshMatcapMaterial({color: '#d8a33c'}) as THREE.Material;

function tex(draw: (g: CanvasRenderingContext2D, s: number) => void, s = 512): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d')!; draw(g, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const marble = () => tex((g, s) => {
  g.fillStyle = '#201a20'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 34; i++) {
    const x = Math.random() * s, y = Math.random() * s;
    g.strokeStyle = `rgba(190,145,80,${0.05 + Math.random() * 0.14})`; g.lineWidth = 0.6 + Math.random() * 1.8;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 60, y - 40, x + 130, y + 70, x + 230, y + 10); g.stroke();
  }
  g.strokeStyle = 'rgba(212,170,96,.42)'; g.lineWidth = 5;
  g.strokeRect(s * 0.25, s * 0.25, s * 0.5, s * 0.5);
  g.strokeStyle = 'rgba(212,170,96,.18)'; g.lineWidth = 1.5;
  g.strokeRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88);
});

const damask = () => tex((g, s) => {
  const grd = g.createLinearGradient(0, 0, 0, s); grd.addColorStop(0, '#4a1626'); grd.addColorStop(1, '#2a0f1c');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(215,168,92,.22)'; g.lineWidth = 2;
  for (let y = 24; y < s; y += 64) for (let x = 24; x < s; x += 64) {
    g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x + 18, y, x, y + 18); g.quadraticCurveTo(x - 18, y, x, y - 18); g.stroke();
    g.beginPath(); g.arc(x, y, 5, 0, 7); g.stroke();
  }
});

const velvet = () => tex((g, s) => {
  g.fillStyle = '#6d1024'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,150,170,${Math.random() * 0.05})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
});

const plaque = (label: string, sub: string) => tex((g, s) => {
  const grd = g.createLinearGradient(0, 0, s, s); grd.addColorStop(0, '#c99a4a'); grd.addColorStop(0.5, '#8a6328'); grd.addColorStop(1, '#d8ad5c');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#3a2712'; g.lineWidth = 12; g.strokeRect(14, 14, s - 28, s - 28);
  g.fillStyle = '#2b1b0e'; g.textAlign = 'center'; g.font = `bold ${Math.round(s * 0.105)}px Georgia`;
  const words = label.toUpperCase().split(' '); words.forEach((w, i) => g.fillText(w, s / 2, s * 0.32 + i * s * 0.13));
  g.font = `${Math.round(s * 0.062)}px Georgia`; g.fillText(sub, s / 2, s * 0.86);
});

const signTex = (changed: boolean) => tex((g, s) => {
  g.fillStyle = '#150d14'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#b98837'; g.lineWidth = 10; g.strokeRect(12, 12, s - 24, s - 24);
  g.fillStyle = changed ? '#f2d79a' : '#c79a4a'; g.textAlign = 'center';
  g.font = `bold ${Math.round(s * 0.15)}px Georgia`;
  g.fillText(changed ? 'ASK BETTER' : 'THE HOUSE', s / 2, s * 0.44);
  g.fillText(changed ? 'QUESTIONS' : 'ALWAYS WINS', s / 2, s * 0.68);
}, 1024);

const clockTex = () => tex((g, s) => {
  g.fillStyle = '#efe0b8'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.46, 0, 7); g.fill();
  g.strokeStyle = '#8a6328'; g.lineWidth = 10; g.stroke();
  g.fillStyle = '#2b1b0e'; g.textAlign = 'center'; g.font = `bold ${Math.round(s * 0.09)}px Georgia`;
  for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.fillText(String(i), s / 2 + Math.sin(a) * s * 0.35, s / 2 - Math.cos(a) * s * 0.35 + s * 0.03); }
  g.strokeStyle = '#2b1b0e'; g.lineCap = 'round'; g.lineWidth = 12;
  g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2, s * 0.22); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + s * 0.2, s / 2); g.stroke();
  g.fillStyle = '#b98837'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.03, 0, 7); g.fill();
});

const felt = () => tex((g, s) => { g.fillStyle = '#14513f'; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(240,210,140,.28)'; g.lineWidth = 3; g.strokeRect(20, 20, s - 40, s - 40); });

// Onlookers stand in the wings, never between the camera and the puzzle or the two leads.
const CROWD: {who: string; p: V3}[] = [
  {who: 'man', p: [-3.2, 0, -2.5]}, {who: 'woman', p: [3.2, 0, -2.5]},
  {who: 'grandma', p: [-5.2, 0, -3.5]}, {who: 'youngman', p: [5.2, 0, -3.5]},
  {who: 'youngwoman', p: [-1.8, 0, -4.5]}, {who: 'shopper', p: [1.8, 0, -4.5]},
  {who: 'cop', p: [-6.5, 0, -5.0]}, {who: 'magee', p: [6.5, 0, -5.0]},
];

type Props = {f: number; tod: Tod};
export const Casino: React.FC<Props> = ({f, tod}) => {
  const m = useMemo(() => {
    const floorT = marble(); floorT.repeat.set(7, 9);
    const wallT = damask(); wallT.repeat.set(6, 2);
    const velT = velvet(); velT.repeat.set(2, 3);
    return {
      floor: lookToon({map: floorT}), wall: lookToon({map: wallT}), velvet: lookToon({map: velT}),
      brass: gold(), gold: mat('#e4b45a'), dark: mat('#19121b'), cream: mat('#efe0c0'),
      red: mat('#7e1226'), green: lookToon({map: felt()}), glass: new THREE.MeshBasicMaterial({color: '#b9d7d6', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide}),
      plaque: lookToon({map: plaque('WHAT DOES THIS', 'HOUSE FEAR MOST?')}),
      clock: lookToon({map: clockTex()}), glow: new THREE.MeshBasicMaterial({color: '#ffe3a6'}),
      signA: lookToon({map: signTex(false)}), signB: lookToon({map: signTex(true)}),
    };
  }, []);

  const solve = T('solve', 'TRUTH.'), twist = T('twist', 'staff.');
  const open = Math.min(1, Math.max(0, (f / 30 - solve - 0.15) / 0.8));
  const glow = Math.min(1, Math.max(0, (f / 30 - (solve - 0.9)) / 0.5));
  const reveal = Math.min(1, Math.max(0, (f / 30 - twist) / 0.5));
  const lifted = Math.min(1, Math.max(0, (f / 30 - T('solve', 'raised')) / 0.7));
  const tell = (f / 30 > T('notice', 'straightened') && f / 30 < T('notice', 'mirror.'));

  const P = (p: V3, s: V3, material: THREE.Material, r: V3 = [0, 0, 0]) =>
    <mesh geometry={box} material={material} position={p} scale={s} rotation={r} castShadow receiveShadow />;

  return (<group>
    {/* floor, ceiling, walls */}
    <mesh geometry={plane} material={m.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} scale={[20, 24, 1]} receiveShadow />
    {P([0, 6.2, 0], [20, 0.2, 24], m.dark)}
    {P([0, 3.1, -8], [20, 6.2, 0.3], m.wall)}
    {P([-9, 3.1, 0], [0.3, 6.2, 24], m.wall)}
    {P([9, 3.1, 0], [0.3, 6.2, 24], m.wall)}
    {/* red carpet runner */}
    <mesh geometry={plane} material={m.velvet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 6.5]} scale={[2.6, 11, 1]} receiveShadow />
    {/* columns */}
    {[-5.8, 5.8].flatMap((x) => [-3.2, 4.6].map((z) => <group key={`${x}:${z}`} position={[x, 0, z]}>
      <mesh geometry={cyl} material={m.cream} position={[0, 2.6, 0]} scale={[0.42, 5.2, 0.42]} castShadow receiveShadow />
      {P([0, 0.16, 0], [1.05, 0.32, 1.05], m.brass)}
      {P([0, 5.1, 0], [1.1, 0.34, 1.1], m.brass)}
      {[1.4, 3.6].map((y) => <mesh key={y} geometry={cyl} material={m.brass} position={[0, y, 0]} scale={[0.47, 0.14, 0.47]} />)}
    </group>))}
    {/* gaming tables in the background */}
    {[-4.4, 4.4].map((x) => <group key={x} position={[x, 0, 0.2]}>
      <mesh geometry={cyl} material={m.green} position={[0, 0.82, 0]} scale={[0.9, 0.12, 0.9]} castShadow receiveShadow />
      <mesh geometry={cyl} material={m.dark} position={[0, 0.42, 0]} scale={[0.25, 0.84, 0.25]} castShadow />
      <mesh geometry={cyl} material={m.brass} position={[0, 0.06, 0]} scale={[0.5, 0.12, 0.5]} />
      <mesh geometry={cyl} material={m.gold} position={[0.35, 0.9, 0.2]} scale={[0.09, 0.06, 0.09]} />
    </group>)}
    {/* velvet ropes */}
    {[-2.6, 2.6].map((x) => <group key={x}>
      {[6.4, 4.6, 2.8].map((z) => <group key={z}>
        <mesh geometry={cyl} material={m.brass} position={[x, 0.5, z]} scale={[0.055, 1.0, 0.055]} />
        <mesh geometry={sph} material={m.gold} position={[x, 1.02, z]} scale={0.1} />
      </group>)}
      {[5.5, 3.7].map((z) => <mesh key={z} geometry={cyl} material={m.red} position={[x, 0.86, z]} rotation={[Math.PI / 2, 0, 0]} scale={[0.035, 1.8, 0.035]} />)}
    </group>)}
    {/* grand clock + wall sign */}
    <mesh geometry={plane} material={m.clock} position={[0, 3.0, -7.82]} scale={[1.5, 1.5, 1]} />
    {P([0, 4.85, -7.8], [5.2, 1.0, 0.14], m.dark)}
    <mesh geometry={plane} material={reveal > 0.5 ? m.signB : m.signA} position={[0, 4.85, -7.71]} scale={[5.0, 0.92, 1]} />
    {/* chandelier */}
    <group position={[0, 4.5, 0.6]}>
      <mesh geometry={cyl} material={m.brass} position={[0, 0.85, 0]} scale={[0.035, 1.7, 0.035]} />
      <mesh geometry={cyl} material={m.brass} position={[0, 0, 0]} scale={[0.95, 0.09, 0.95]} />
      {Array.from({length: 12}, (_, i) => {
        const a = i * Math.PI / 6, x = Math.cos(a) * 0.9, z = Math.sin(a) * 0.9;
        return <group key={i}>
          <mesh geometry={cyl} material={m.brass} position={[x, -0.24, z]} scale={[0.02, 0.45, 0.02]} />
          <mesh geometry={sph} material={m.glow} position={[x, -0.52, z]} scale={0.11} />
        </group>;
      })}
      <pointLight position={[0, -0.4, 0]} intensity={14} distance={11} decay={1.5} color="#ffcf8a" />
    </group>
    {/* the Unbeatable Vault */}
    <group position={[0, 0, 0]}>
      {P([0, 0.45, 0], [1.7, 0.9, 1.1], m.dark)}
      {P([0, 0.9, 0], [1.85, 0.12, 1.25], m.brass)}
      {P([0, 1.38, -0.45], [1.3, 0.9, 0.06], m.dark)}
      {/* glass case + rotating door */}
      <mesh geometry={box} material={m.glass} position={[0, 1.38, 0.3]} scale={[1.3, 0.92, 0.9]} />
      {P([-0.65, 1.38, 0.3], [0.05, 0.95, 0.95], m.brass)}
      {P([0.65, 1.38, 0.3], [0.05, 0.95, 0.95], m.brass)}
      <group position={[-0.65, 1.38, 0.78]} rotation={[0, -open * 1.5, 0]}>
        {P([0.65, 0, 0], [1.3, 0.95, 0.05], m.brass)}
        <mesh geometry={box} material={m.glass} position={[0.65, 0, 0.02]} scale={[1.23, 0.88, 0.02]} />
      </group>
      {/* golden prize key inside */}
      <group position={[0, 1.3, 0.25]}>
        <mesh geometry={cyl} material={m.gold} position={[0, 0.08, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.05, 0.5, 0.05]} />
        <mesh geometry={cyl} material={m.gold} position={[-0.26, 0, 0]} scale={[0.18, 0.04, 0.18]} />
        <mesh geometry={sph} material={m.gold} position={[0, 0.08, 0]} scale={0.09} />
      </group>
      {/* plaque + dial */}
      <mesh geometry={plane} material={m.plaque} position={[0, 0.55, 0.561]} scale={[0.95, 0.62, 1]} />
      <mesh geometry={cyl} material={m.brass} position={[0, 1.38, 0.79]} rotation={[Math.PI / 2, 0, 0]} scale={[0.2, 0.05, 0.2]} />
      {glow > 0 && <mesh geometry={plane} position={[0, 1.38, 0.825]} scale={[0.34, 0.12, 1]}>
        <meshBasicMaterial color="#fff0c0" transparent opacity={glow * 0.95} />
      </mesh>}
      {/* velvet token tray */}
      {P([0, 1.0, 0.68], [1.55, 0.09, 0.45], m.red)}
      {P([0, 1.06, 0.68], [1.48, 0.02, 0.4], m.brass)}
      {/* gold token */}
      <mesh geometry={cyl} material={m.gold} position={[-0.42, 1.11, 0.68]} rotation={[Math.PI / 2, 0, 0]} scale={[0.11, 0.03, 0.11]} castShadow />
      {/* key token */}
      <group position={[0, 1.11, 0.68]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={cyl} material={m.brass} scale={[0.035, 0.18, 0.035]} />
        <mesh geometry={cyl} material={m.brass} position={[0, 0.11, 0]} scale={[0.07, 0.02, 0.07]} />
      </group>
      {/* mirror token — the one the owner kept straightening, then the kid lifted */}
      <group position={[0.42, 1.11 + lifted * 0.62 + (tell ? 0.03 : 0), 0.68 - lifted * 0.25]} rotation={[tell ? 0.22 : 0, 0, lifted * 0.5]}>
        <mesh geometry={cyl} material={m.brass} rotation={[Math.PI / 2, 0, 0]} scale={[0.13, 0.025, 0.13]} />
        <mesh geometry={plane} material={m.glass} position={[0, 0, 0.016]} scale={[0.22, 0.22, 1]} />
        <mesh geometry={plane} position={[0, 0, 0.02]} scale={[0.2, 0.2, 1]}>
          <meshBasicMaterial color="#ffffff" transparent opacity={0.22 + glow * 0.5 + lifted * 0.25} />
        </mesh>
      </group>
    </group>
    {/* staff pins on the crowd — invisible until the reveal */}
    {CROWD.map((c, i) => <mesh key={i} geometry={sph} position={[c.p[0], 1.05, c.p[2] + 0.12]} scale={0.055}>
      <meshBasicMaterial color="#ffd97a" transparent opacity={reveal * 0.95} toneMapped={false} />
    </mesh>)}
    {/* a warm key light from the chandelier direction, present in every shot */}
    <spotLight position={[0, 5.2, 1.0]} angle={0.85} penumbra={1} intensity={26} distance={16} decay={1.4} color="#ffd2a0" />
  </group>);
};

export const CASINO_SOLIDS: [number, number, number, number, number, number, string][] = [
  [-0.9, 0.9, 0, 1.85, -0.6, 0.9, 'vault'],
  [-1.0, 1.0, 0.9, 1.2, 0.4, 1.0, 'tray'],
  [-5.3, -3.5, 0, 1.0, -0.7, 1.1, 'left table'],
  [3.5, 5.3, 0, 1.0, -0.7, 1.1, 'right table'],
];
