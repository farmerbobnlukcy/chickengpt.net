// Low-poly cartoon models built from primitives. Every model faces +Z.
import * as THREE from './vendor/three.module.min.js';

const mats = new Map();
export function mat(color, extra) {
  const key = color + (extra ? JSON.stringify(extra) : '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {})));
  return mats.get(key);
}
const G = {
  sph: new THREE.SphereGeometry(1, 14, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 10),
};
function part(geo, color, sx, sy, sz, x, y, z, parent) {
  const m = new THREE.Mesh(G[geo], typeof color === 'string' || typeof color === 'number' ? mat(color) : color);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}
function pivot(x, y, z, parent) { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; }

export function makeChicken(color = 0xffffff) {
  const g = new THREE.Group();
  part('sph', color, 0.45, 0.42, 0.55, 0, 0.72, 0, g);           // body
  part('cone', color, 0.22, 0.45, 0.22, 0, 1.0, -0.5, g).rotation.x = -0.7; // tail
  const head = pivot(0, 1.12, 0.32, g);
  part('sph', color, 0.24, 0.26, 0.24, 0, 0.08, 0, head);
  part('cone', 0xffa51f, 0.07, 0.2, 0.07, 0, 0.04, 0.3, head).rotation.x = Math.PI / 2;
  part('box', 0xe0251b, 0.06, 0.14, 0.22, 0, 0.36, 0.02, head);
  part('sph', 0xe0251b, 0.06, 0.1, 0.06, 0, -0.1, 0.24, head);
  const eyeL = part('sph', 0x111111, 0.045, 0.05, 0.03, 0.13, 0.13, 0.2, head);
  const eyeR = part('sph', 0x111111, 0.045, 0.05, 0.03, -0.13, 0.13, 0.2, head);
  const wingL = pivot(0.4, 0.85, 0, g), wingR = pivot(-0.4, 0.85, 0, g);
  part('sph', color, 0.08, 0.26, 0.38, 0.02, -0.16, 0, wingL);
  part('sph', color, 0.08, 0.26, 0.38, -0.02, -0.16, 0, wingR);
  const legL = pivot(0.15, 0.38, 0, g), legR = pivot(-0.15, 0.38, 0, g);
  for (const l of [legL, legR]) {
    part('cyl', 0xffa51f, 0.04, 0.38, 0.04, 0, -0.19, 0, l);
    part('box', 0xffa51f, 0.16, 0.04, 0.2, 0, -0.38, 0.05, l);
  }
  g.userData.parts = { head, eyeL, eyeR, wingL, wingR, legL, legR };
  g.userData.height = 1.45;
  return g;
}

export function makeRex() {
  const g = new THREE.Group();
  const green = 0x4f9a3a, belly = 0xb7d67a;
  part('sph', green, 1.4, 1.5, 2.1, 0, 3.4, 0, g).rotation.x = -0.25;
  part('sph', belly, 1.05, 1.15, 1.6, 0, 3.15, 0.45, g).rotation.x = -0.25;
  const tail = pivot(0, 3.3, -1.6, g);
  part('cone', green, 0.95, 3.6, 0.95, 0, 0, -1.6, tail).rotation.x = -Math.PI / 2 - 0.15;
  const head = pivot(0, 5.0, 1.6, g);
  part('box', green, 1.2, 1.0, 1.9, 0, 0.1, 0.5, head);
  const jaw = pivot(0, -0.35, 0.0, head);
  part('box', belly, 1.1, 0.35, 1.7, 0, -0.1, 0.6, jaw);
  for (let i = 0; i < 6; i++) {
    const x = (i % 2 ? 1 : -1) * 0.45, z = 0.3 + Math.floor(i / 2) * 0.45;
    part('cone', 0xffffff, 0.08, 0.25, 0.08, x, -0.4, z + 0.2, head).rotation.x = Math.PI;
  }
  const eyeL = part('sph', 0xffe14a, 0.14, 0.14, 0.1, 0.55, 0.35, 0.9, head);
  const eyeR = part('sph', 0xffe14a, 0.14, 0.14, 0.1, -0.55, 0.35, 0.9, head);
  part('sph', 0x111111, 0.07, 0.1, 0.05, 0.62, 0.35, 0.95, head);
  part('sph', 0x111111, 0.07, 0.1, 0.05, -0.62, 0.35, 0.95, head);
  const armL = pivot(0.8, 3.9, 1.5, g), armR = pivot(-0.8, 3.9, 1.5, g);
  part('cyl', green, 0.12, 0.7, 0.12, 0, -0.3, 0.15, armL).rotation.x = 0.8;
  part('cyl', green, 0.12, 0.7, 0.12, 0, -0.3, 0.15, armR).rotation.x = 0.8;
  const legL = pivot(0.85, 2.6, -0.2, g), legR = pivot(-0.85, 2.6, -0.2, g);
  for (const l of [legL, legR]) {
    part('sph', green, 0.55, 1.0, 0.7, 0, -0.5, 0, l);
    part('cyl', green, 0.3, 1.6, 0.3, 0, -1.6, 0.1, l);
    part('box', 0x3c7a2c, 0.8, 0.3, 1.2, 0, -2.45, 0.35, l);
  }
  g.userData.parts = { head, jaw, tail, eyeL, eyeR, legL, legR, armL, armR };
  g.userData.height = 6;
  return g;
}

export function makeDog(color = 0x9b6a3c) {
  const g = new THREE.Group();
  part('box', color, 0.55, 0.45, 1.1, 0, 0.7, 0, g);
  const head = pivot(0, 1.05, 0.62, g);
  part('box', color, 0.45, 0.42, 0.45, 0, 0, 0, head);
  part('box', 0x6b4523, 0.25, 0.22, 0.3, 0, -0.08, 0.32, head);
  part('sph', 0x111111, 0.07, 0.06, 0.05, 0, -0.02, 0.48, head);
  part('box', 0x5a3a1c, 0.12, 0.28, 0.08, 0.2, 0.2, -0.08, head).rotation.z = -0.3;
  part('box', 0x5a3a1c, 0.12, 0.28, 0.08, -0.2, 0.2, -0.08, head).rotation.z = 0.3;
  part('sph', 0x111111, 0.04, 0.05, 0.03, 0.12, 0.08, 0.23, head);
  part('sph', 0x111111, 0.04, 0.05, 0.03, -0.12, 0.08, 0.23, head);
  const collar = part('cyl', 0xe0251b, 0.27, 0.08, 0.27, 0, 0.98, 0.45, g);
  collar.rotation.x = 0.4; collar.visible = false;
  const tail = pivot(0, 0.85, -0.55, g);
  part('cyl', color, 0.05, 0.45, 0.05, 0, 0.2, -0.05, tail).rotation.x = -0.6;
  const legs = [];
  for (const [x, z] of [[0.18, 0.4], [-0.18, 0.4], [0.18, -0.4], [-0.18, -0.4]]) {
    const l = pivot(x, 0.5, z, g); part('cyl', color, 0.07, 0.5, 0.07, 0, -0.25, 0, l); legs.push(l);
  }
  g.userData.parts = { head, tail, legs, collar };
  g.userData.height = 1.25;
  return g;
}

export function makeCat(color = 0xe08a2e) {
  const g = new THREE.Group();
  part('box', color, 0.32, 0.3, 0.7, 0, 0.42, 0, g);
  const head = pivot(0, 0.68, 0.4, g);
  part('sph', color, 0.2, 0.18, 0.18, 0, 0, 0, head);
  part('cone', color, 0.07, 0.15, 0.05, 0.11, 0.18, 0, head);
  part('cone', color, 0.07, 0.15, 0.05, -0.11, 0.18, 0, head);
  part('sph', 0x2ecc40, 0.04, 0.05, 0.03, 0.08, 0.03, 0.16, head);
  part('sph', 0x2ecc40, 0.04, 0.05, 0.03, -0.08, 0.03, 0.16, head);
  part('sph', 0xff8fa3, 0.025, 0.02, 0.02, 0, -0.03, 0.19, head);
  const tail = pivot(0, 0.5, -0.35, g);
  part('cyl', color, 0.035, 0.55, 0.035, 0, 0.25, -0.1, tail).rotation.x = -0.4;
  const legs = [];
  for (const [x, z] of [[0.1, 0.25], [-0.1, 0.25], [0.1, -0.25], [-0.1, -0.25]]) {
    const l = pivot(x, 0.28, z, g); part('cyl', color, 0.04, 0.28, 0.04, 0, -0.14, 0, l); legs.push(l);
  }
  g.userData.parts = { head, tail, legs };
  g.userData.height = 0.85;
  return g;
}

const SHIRTS = [0xd94b3d, 0x3d7bd9, 0xf2c94c, 0x6fcf97, 0x9b51e0, 0xf2994a, 0xffffff, 0x333333];
const SKINS = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
const HAIR = [0x2b1b0e, 0x6b4423, 0xd9b55a, 0x111111, 0x999999, 0xa0442a];
const pick = a => a[Math.floor(Math.random() * a.length)];

export function makeHuman() {
  const g = new THREE.Group();
  const skin = pick(SKINS);
  const legL = pivot(0.14, 0.85, 0, g), legR = pivot(-0.14, 0.85, 0, g);
  for (const l of [legL, legR]) {
    part('box', pick([0x2d4a7a, 0x333333, 0x6b5b3e]), 0.22, 0.85, 0.24, 0, -0.42, 0, l);
    part('box', 0x222222, 0.24, 0.1, 0.34, 0, -0.85, 0.05, l);
  }
  part('box', pick(SHIRTS), 0.55, 0.65, 0.3, 0, 1.18, 0, g);
  const head = pivot(0, 1.68, 0, g);
  part('sph', skin, 0.2, 0.23, 0.2, 0, 0, 0, head);
  part('box', pick(HAIR), 0.42, 0.14, 0.42, 0, 0.17, -0.02, head);
  part('sph', 0x111111, 0.03, 0.035, 0.02, 0.07, 0.03, 0.19, head);
  part('sph', 0x111111, 0.03, 0.035, 0.02, -0.07, 0.03, 0.19, head);
  const mouth = part('sph', 0x7a2020, 0.05, 0.02, 0.02, 0, -0.09, 0.19, head);
  const armL = pivot(0.36, 1.45, 0, g), armR = pivot(-0.36, 1.45, 0, g);
  part('box', skin, 0.14, 0.6, 0.14, 0, -0.3, 0, armL);
  part('box', skin, 0.14, 0.6, 0.14, 0, -0.3, 0, armR);
  g.userData.parts = { head, legL, legR, armL, armR, mouth };
  g.userData.height = 1.9;
  return g;
}

const CARS = [0xd63a3a, 0x2e86de, 0xf6b93b, 0x38ada9, 0xe1e1e1, 0x6a4c93];
export function makeCar() {
  const g = new THREE.Group();
  const c = pick(CARS);
  const bodyMat = new THREE.MeshLambertMaterial({ color: c });
  part('box', bodyMat, 1.9, 0.7, 4.0, 0, 0.75, 0, g);
  part('box', bodyMat, 1.7, 0.65, 2.0, 0, 1.4, -0.3, g);
  part('box', 0x9fd3f0, 1.72, 0.5, 0.05, 0, 1.42, 0.71, g);
  part('box', 0x9fd3f0, 1.72, 0.5, 0.05, 0, 1.42, -1.31, g);
  part('box', 0xfff6b0, 0.4, 0.2, 0.05, 0.6, 0.85, 2.01, g);
  part('box', 0xfff6b0, 0.4, 0.2, 0.05, -0.6, 0.85, 2.01, g);
  part('box', 0xb71c1c, 0.4, 0.2, 0.05, 0.6, 0.85, -2.01, g);
  part('box', 0xb71c1c, 0.4, 0.2, 0.05, -0.6, 0.85, -2.01, g);
  const wheels = [];
  for (const [x, z] of [[0.95, 1.3], [-0.95, 1.3], [0.95, -1.3], [-0.95, -1.3]]) {
    const w = part('cyl', 0x1a1a1a, 0.4, 0.3, 0.4, x, 0.4, z, g); w.rotation.z = Math.PI / 2; wheels.push(w);
  }
  g.userData.parts = { wheels, bodyMat };
  g.userData.height = 1.8;
  return g;
}

export function makeTrashCan() {
  const g = new THREE.Group();
  part('cyl', 0x7f8c8d, 0.38, 0.95, 0.38, 0, 0.48, 0, g);
  for (let i = 0; i < 3; i++) part('cyl', 0x95a5a6, 0.395, 0.04, 0.395, 0, 0.2 + i * 0.3, 0, g);
  const lid = part('cyl', 0x95a5a6, 0.42, 0.08, 0.42, 0, 1.0, 0, g);
  part('box', 0x95a5a6, 0.25, 0.06, 0.06, 0, 0.07, 0, lid).scale.set(0.6, 0.8, 0.15);
  g.userData.parts = { lid };
  g.userData.height = 1.1;
  return g;
}

let winTex = null;
function windowTexture() {
  if (winTex) return winTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    x.fillStyle = Math.random() < 0.3 ? '#fff3b0' : '#5b7a99';
    x.fillRect(4 + k * 16, 4 + r * 16, 9, 10);
  }
  winTex = new THREE.CanvasTexture(c);
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.magFilter = THREE.NearestFilter;
  return winTex;
}
const BLD = [0xc9b79c, 0xb5651d, 0x9aa5b1, 0xd9c8a9, 0x8e7f6f, 0xcf8f6d, 0xa3b18a];
export function makeBuilding(w, h, d) {
  const g = new THREE.Group();
  const t = windowTexture().clone(); t.needsUpdate = true;
  t.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4)));
  const side = new THREE.MeshLambertMaterial({ color: pick(BLD), map: t });
  const roof = mat(0x555555);
  const m = new THREE.Mesh(G.box, [side, side, roof, roof, side, side]);
  m.scale.set(w, h, d); m.position.y = h / 2; g.add(m);
  part('box', 0x444444, w + 0.4, 0.4, d + 0.4, 0, h + 0.2, 0, g);
  return g;
}

export function makeTree(s = 1) {
  const g = new THREE.Group();
  part('cyl', 0x7a5230, 0.25 * s, 2 * s, 0.25 * s, 0, s, 0, g);
  part('sph', pick([0x3f8f3a, 0x4caf50, 0x2e7d32]), 1.4 * s, 1.5 * s, 1.4 * s, 0, 2.8 * s, 0, g);
  return g;
}

export function makeDustPile() {
  const m = new THREE.Mesh(G.cone, mat(0x8a8580));
  m.scale.set(0.5, 0.35, 0.5); m.position.y = 0.17;
  return m;
}
