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

export function makeCat(color = 0xe08a2e, opts = {}) {
  const eyes = opts.eyes ?? 0x2ecc40;
  const g = new THREE.Group();
  part('box', color, 0.32, 0.3, 0.7, 0, 0.42, 0, g);
  const head = pivot(0, 0.68, 0.4, g);
  part('sph', color, 0.2, 0.18, 0.18, 0, 0, 0, head);
  part('cone', color, 0.07, 0.15, 0.05, 0.11, 0.18, 0, head);
  part('cone', color, 0.07, 0.15, 0.05, -0.11, 0.18, 0, head);
  part('sph', opts.eyes ? mat(eyes, { emissive: eyes, emissiveIntensity: 0.6 }) : eyes, 0.04, 0.05, 0.03, 0.08, 0.03, 0.16, head);
  part('sph', opts.eyes ? mat(eyes, { emissive: eyes, emissiveIntensity: 0.6 }) : eyes, 0.04, 0.05, 0.03, -0.08, 0.03, 0.16, head);
  if (opts.collar) { const c = part('cyl', opts.collar, 0.17, 0.05, 0.17, 0, 0.6, 0.3, g); c.rotation.x = 0.5; part('sph', 0xffd84a, 0.04, 0.04, 0.04, 0, 0.53, 0.45, g); }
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

export function makeHuman(opts = {}) {
  const g = new THREE.Group();
  const skin = pick(SKINS);
  const fork = !!opts.pitchfork;
  const legL = pivot(0.14, 0.85, 0, g), legR = pivot(-0.14, 0.85, 0, g);
  for (const l of [legL, legR]) {
    part('box', pick([0x2d4a7a, 0x333333, 0x6b5b3e]), 0.22, 0.85, 0.24, 0, -0.42, 0, l);
    part('box', 0x222222, 0.24, 0.1, 0.34, 0, -0.85, 0.05, l);
  }
  part('box', fork ? pick([0x3d6fb0, 0x2f5a8a]) : pick(SHIRTS), 0.55, 0.65, 0.3, 0, 1.18, 0, g);
  if (fork) { part('box', 0xd94b3d, 0.57, 0.3, 0.32, 0, 1.38, 0, g); } // flannel under the overalls
  const head = pivot(0, 1.68, 0, g);
  part('sph', skin, 0.2, 0.23, 0.2, 0, 0, 0, head);
  part('box', pick(HAIR), 0.42, 0.14, 0.42, 0, 0.17, -0.02, head);
  part('sph', 0x111111, 0.03, 0.035, 0.02, 0.07, 0.03, 0.19, head);
  part('sph', 0x111111, 0.03, 0.035, 0.02, -0.07, 0.03, 0.19, head);
  const mouth = part('sph', 0x7a2020, 0.05, 0.02, 0.02, 0, -0.09, 0.19, head);
  const armL = pivot(0.36, 1.45, 0, g), armR = pivot(-0.36, 1.45, 0, g);
  part('box', skin, 0.14, 0.6, 0.14, 0, -0.3, 0, armL);
  part('box', skin, 0.14, 0.6, 0.14, 0, -0.3, 0, armR);
  let pitchfork = null;
  if (fork) {
    // straw hat
    part('cyl', 0xe3c16f, 0.36, 0.03, 0.36, 0, 0.2, 0, head);
    part('cyl', 0xd8b25a, 0.2, 0.16, 0.2, 0, 0.29, 0, head);
    part('cyl', 0x8e2b1e, 0.205, 0.04, 0.205, 0, 0.23, 0, head);
    // the pitchfork runs on down from the right hand; raise the arm and it points forward
    pitchfork = pivot(0, -0.55, 0, armR);
    part('cyl', 0x8b5a2b, 0.035, 1.6, 0.035, 0, -0.35, 0, pitchfork);
    part('box', 0x9aa3ab, 0.32, 0.04, 0.05, 0, -1.15, 0, pitchfork);
    for (const x of [-0.14, 0, 0.14]) part('cone', 0x9aa3ab, 0.025, 0.32, 0.025, x, -1.32, 0, pitchfork).rotation.x = Math.PI;
  }
  g.userData.parts = { head, legL, legR, armL, armR, mouth, pitchfork };
  g.userData.height = 1.9;
  return g;
}

// TheHannah: long dark hair, dark outfit, same blocky cartoon build as the townsfolk.
export function makeHannah() {
  const g = new THREE.Group();
  const skin = 0xf0c8a0, hair = 0x120c10, top = 0x2b1a38, skirt = 0x1c1024, accent = 0x8e44ad;
  const legL = pivot(0.13, 0.85, 0, g), legR = pivot(-0.13, 0.85, 0, g);
  for (const l of [legL, legR]) {
    part('box', 0x22202a, 0.18, 0.85, 0.2, 0, -0.42, 0, l);
    part('box', 0x0b0b0b, 0.22, 0.16, 0.34, 0, -0.82, 0.05, l);
  }
  part('cone', skirt, 0.42, 0.55, 0.36, 0, 0.98, 0, g).rotation.x = Math.PI; // flared skirt
  part('box', top, 0.5, 0.6, 0.28, 0, 1.24, 0, g);
  part('box', accent, 0.52, 0.06, 0.3, 0, 1.0, 0, g); // belt
  const head = pivot(0, 1.72, 0, g);
  part('sph', skin, 0.2, 0.23, 0.2, 0, 0, 0, head);
  part('sph', hair, 0.23, 0.22, 0.23, 0, 0.07, -0.03, head);            // crown
  part('box', hair, 0.44, 1.0, 0.14, 0, -0.48, -0.14, head);            // long hair down the back
  part('box', hair, 0.08, 0.7, 0.12, 0.2, -0.3, 0.02, head);            // side locks
  part('box', hair, 0.08, 0.7, 0.12, -0.2, -0.3, 0.02, head);
  part('box', hair, 0.36, 0.08, 0.1, 0, 0.15, 0.15, head);              // bangs
  part('sph', 0x111111, 0.03, 0.04, 0.02, 0.07, 0.02, 0.19, head);
  part('sph', 0x111111, 0.03, 0.04, 0.02, -0.07, 0.02, 0.19, head);
  part('box', 0x111111, 0.07, 0.015, 0.02, 0.07, 0.08, 0.195, head).rotation.z = -0.35; // stern brows
  part('box', 0x111111, 0.07, 0.015, 0.02, -0.07, 0.08, 0.195, head).rotation.z = 0.35;
  const mouth = part('box', 0x6a2040, 0.08, 0.02, 0.02, 0, -0.1, 0.19, head);
  const armL = pivot(0.33, 1.5, 0, g), armR = pivot(-0.33, 1.5, 0, g);
  for (const a of [armL, armR]) { part('box', top, 0.15, 0.3, 0.15, 0, -0.15, 0, a); part('box', skin, 0.12, 0.32, 0.12, 0, -0.45, 0, a); }
  g.userData.parts = { head, legL, legR, armL, armR, mouth };
  g.userData.height = 1.95;
  return g;
}

// Lucky's little flying saucer, with Lucky in the bubble.
export function makeSaucer() {
  const g = new THREE.Group();
  part('sph', 0xc9d1d9, 2.3, 0.42, 2.3, 0, 0, 0, g);
  part('cyl', 0x7d8a96, 1.2, 0.25, 1.2, 0, -0.3, 0, g);
  part('cyl', mat(0x9dff6a, { emissive: 0x4caf50 }), 0.7, 0.08, 0.7, 0, -0.44, 0, g);
  const lucky = pivot(0, 0.55, 0, g);
  part('sph', 0x7ddc5a, 0.38, 0.42, 0.36, 0, 0, 0, lucky);
  part('sph', 0x111111, 0.12, 0.17, 0.06, 0.15, 0.05, 0.3, lucky).rotation.z = 0.4;
  part('sph', 0x111111, 0.12, 0.17, 0.06, -0.15, 0.05, 0.3, lucky).rotation.z = -0.4;
  part('sph', 0x3a7a2a, 0.08, 0.025, 0.03, 0, -0.2, 0.33, lucky);
  for (const x of [0.16, -0.16]) {
    part('cyl', 0x7ddc5a, 0.025, 0.35, 0.025, x, 0.5, 0, lucky).rotation.z = -x;
    part('sph', mat(0xffe14a, { emissive: 0xffaa00 }), 0.07, 0.07, 0.07, x * 1.6, 0.68, 0, lucky);
  }
  part('sph', new THREE.MeshLambertMaterial({ color: 0xaee9ff, transparent: true, opacity: 0.38, depthWrite: false }), 0.85, 0.8, 0.85, 0, 0.35, 0, g);
  const lights = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    lights.push(part('sph', new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.13, 0.13, 0.13, Math.sin(a) * 2.05, -0.05, Math.cos(a) * 2.05, g));
  }
  g.userData.parts = { lucky, lights };
  return g;
}

export function makeCorn() {
  const g = new THREE.Group();
  part('cyl', 0xf6c90e, 0.24, 1.0, 0.24, 0, 0, 0, g);
  part('sph', 0xf6c90e, 0.24, 0.2, 0.24, 0, 0.5, 0, g);
  for (let i = 0; i < 3; i++) { const h = part('cone', 0x5fae3a, 0.14, 0.9, 0.08, Math.sin(i * 2.1) * 0.2, -0.35, Math.cos(i * 2.1) * 0.2, g); h.rotation.set(Math.cos(i * 2.1) * 0.5, 0, -Math.sin(i * 2.1) * 0.5); }
  return g;
}

// Train track: two steel rails on wooden ties, running along X. len = total length.
export function makeTrack(len = 230) {
  const g = new THREE.Group();
  part('box', 0x8a7a66, len, 0.12, 3.6, 0, 0.06, 0, g);                       // gravel bed
  for (const z of [0.72, -0.72]) part('box', 0xb8bcc2, len, 0.14, 0.12, 0, 0.27, z, g); // rails
  const n = Math.floor(len / 1.4), ties = new THREE.InstancedMesh(G.box, mat(0x5b3a1e), n), d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { d.position.set(-len / 2 + i * 1.4 + 0.7, 0.15, 0); d.scale.set(0.35, 0.12, 2.4); d.updateMatrix(); ties.setMatrixAt(i, d.matrix); }
  g.add(ties);
  g.userData.height = 0.3;
  return g;
}

// One train car facing +X. kind: 'engine' | 'box' | 'caboose'.
export function makeTrainCar(kind = 'box', color = 0x8e2b1e) {
  const g = new THREE.Group();
  part('box', 0x222222, 4.8, 0.35, 2.3, 0, 0.75, 0, g);                       // chassis
  const wheels = [];
  for (const x of [-1.6, -0.6, 0.6, 1.6]) for (const z of [1.05, -1.05]) {
    const w = part('cyl', 0x333333, 0.42, 0.18, 0.42, x, 0.45, z, g); w.rotation.x = Math.PI / 2; wheels.push(w);
  }
  if (kind === 'engine') {
    const boiler = part('cyl', 0x1f1f1f, 0.95, 3.0, 0.95, 0.6, 1.9, 0, g); boiler.rotation.z = Math.PI / 2;
    part('cyl', 0xd4a017, 0.97, 0.15, 0.97, 1.4, 1.9, 0, g).rotation.z = Math.PI / 2;  // brass band
    part('cyl', 0x111111, 0.3, 1.0, 0.3, 1.5, 3.1, 0, g);                              // smokestack
    part('cone', 0x111111, 0.45, 0.4, 0.45, 1.5, 3.65, 0, g).rotation.x = Math.PI;
    part('box', color, 1.6, 2.2, 2.2, -1.5, 2.0, 0, g);                                // cab
    part('box', 0x111111, 1.8, 0.2, 2.4, -1.5, 3.15, 0, g);                            // cab roof
    part('box', 0x9fd3f0, 0.05, 0.6, 1.2, -0.68, 2.4, 0, g);                           // cab window
    part('sph', mat(0xfff6b0, { emissive: 0xffd84a }), 0.25, 0.25, 0.12, 2.15, 1.95, 0, g); // headlamp
    const cc = part('cone', 0xb71c1c, 0.9, 0.8, 1.1, 2.55, 0.75, 0, g); cc.rotation.z = -Math.PI / 2; // cow catcher
  } else if (kind === 'caboose') {
    part('box', 0xc62828, 4.2, 2.0, 2.2, 0, 1.95, 0, g);
    part('box', 0xc62828, 1.6, 0.8, 1.6, 0, 3.3, 0, g);
    part('box', 0x111111, 4.5, 0.15, 2.4, 0, 3.0, 0, g);
    for (const x of [-1.2, 1.2]) part('box', 0xfff3b0, 0.6, 0.5, 0.05, x, 2.2, 1.11, g);
  } else {
    part('box', color, 4.4, 2.2, 2.2, 0, 2.05, 0, g);
    part('box', 0x111111, 4.6, 0.15, 2.4, 0, 3.2, 0, g);
    part('box', 0x5a1a12, 1.4, 1.7, 0.05, 0, 1.95, 1.12, g);
  }
  g.userData.parts = { wheels };
  g.userData.height = 3.6;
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

// Shiny loot that defeated humans drop. kind = an id from ENTITIES.loot.kinds.
const GOLD = () => mat(0xffd34d, { emissive: 0x6a4a00 });
const SILVER = () => mat(0xd8dee6, { emissive: 0x333a44 });
export function makeLoot(kind = 'coin') {
  const g = new THREE.Group(), s = new THREE.Group(); s.position.y = 0.45; g.add(s);
  switch (kind) {
    case 'watch':
      part('cyl', GOLD(), 0.2, 0.06, 0.2, 0, 0, 0, s).rotation.x = Math.PI / 2;
      part('cyl', 0xfdfbf2, 0.16, 0.02, 0.16, 0, 0, 0.03, s).rotation.x = Math.PI / 2;
      part('box', 0x222222, 0.015, 0.11, 0.01, 0, 0.04, 0.045, s);
      part('cyl', GOLD(), 0.04, 0.06, 0.04, 0, 0.23, 0, s);
      for (let i = 0; i < 4; i++) part('sph', GOLD(), 0.025, 0.025, 0.025, 0.04 * i, 0.3 + 0.05 * i, 0, s);
      break;
    case 'keys': {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 14), SILVER()); r.position.y = 0.12; s.add(r);
      part('box', SILVER(), 0.05, 0.26, 0.015, -0.05, -0.06, 0, s).rotation.z = 0.3;
      part('box', mat(0xffd34d, { emissive: 0x6a4a00 }), 0.05, 0.22, 0.015, 0.06, -0.04, 0.01, s).rotation.z = -0.35;
      part('box', 0x2b2b2b, 0.1, 0.12, 0.03, 0.15, 0.02, -0.01, s); // car fob
      break;
    }
    case 'ring': {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 16), GOLD()); s.add(r);
      part('sph', mat(0xbff4ff, { emissive: 0x4aa8c0 }), 0.07, 0.08, 0.07, 0, 0.17, 0, s);
      break;
    }
    case 'duck':
      part('sph', 0xffd400, 0.17, 0.14, 0.2, 0, 0, 0, s);
      part('sph', 0xffd400, 0.11, 0.11, 0.11, 0, 0.15, 0.1, s);
      part('cone', 0xff8a00, 0.04, 0.09, 0.04, 0, 0.14, 0.23, s).rotation.x = Math.PI / 2;
      break;
    case 'cap':
      part('cyl', mat(0xd93030, { emissive: 0x401010 }), 0.14, 0.05, 0.14, 0, 0, 0, s).rotation.x = Math.PI / 2;
      part('cyl', SILVER(), 0.1, 0.06, 0.1, 0, 0, 0.003, s).rotation.x = Math.PI / 2;
      break;
    case 'spork':
      part('box', GOLD(), 0.04, 0.32, 0.02, 0, -0.05, 0, s);
      part('sph', GOLD(), 0.09, 0.12, 0.03, 0, 0.17, 0, s);
      break;
    case 'trophy':
      part('cyl', GOLD(), 0.12, 0.16, 0.12, 0, 0.08, 0, s);
      part('cyl', GOLD(), 0.03, 0.1, 0.03, 0, -0.05, 0, s);
      part('box', 0x3b2a1a, 0.16, 0.06, 0.16, 0, -0.12, 0, s);
      break;
    default: // coin
      part('cyl', GOLD(), 0.16, 0.035, 0.16, 0, 0, 0, s).rotation.x = Math.PI / 2;
      part('box', mat(0xfff0a0, { emissive: 0x8a6a00 }), 0.04, 0.12, 0.01, 0, 0, 0.022, s);
  }
  g.userData.parts = { spin: s };
  g.userData.height = 0.7;
  return g;
}

// A cartoon swirl of chicken poop.
export function makePoop() {
  const g = new THREE.Group(), c = 0x6b4a2b;
  part('sph', c, 0.26, 0.09, 0.26, 0, 0.06, 0, g);
  part('sph', c, 0.19, 0.08, 0.19, 0.01, 0.15, 0, g);
  part('sph', c, 0.12, 0.07, 0.12, 0, 0.23, 0.01, g);
  part('cone', c, 0.06, 0.1, 0.06, 0, 0.32, 0, g);
  part('sph', 0x8a6a45, 0.05, 0.02, 0.05, 0.08, 0.19, 0.1, g); // shine
  g.userData.height = 0.35;
  return g;
}

// Blocky Steve: a cube-headed miner built only from boxes (no textures), facing +Z like everything else.
export function makeSteve() {
  const g = new THREE.Group();
  const skin = 0xc69a72, hair = 0x4a2f1b, shirt = 0x14a5a5, pants = 0x3a3ab0, shoes = 0x5a5a5a;
  const legL = pivot(0.13, 0.78, 0, g), legR = pivot(-0.13, 0.78, 0, g);
  for (const l of [legL, legR]) {
    part('box', pants, 0.25, 0.7, 0.25, 0, -0.35, 0, l);
    part('box', shoes, 0.25, 0.1, 0.25, 0, -0.73, 0, l);
  }
  part('box', shirt, 0.5, 0.72, 0.25, 0, 1.14, 0, g);                 // torso
  const head = pivot(0, 1.75, 0, g);
  part('box', skin, 0.5, 0.5, 0.5, 0, 0, 0, head);                    // the cube head
  part('box', hair, 0.52, 0.13, 0.52, 0, 0.2, 0, head);               // hair on top
  part('box', hair, 0.52, 0.4, 0.08, 0, 0.03, -0.23, head);           // hair down the back
  part('box', hair, 0.08, 0.14, 0.52, 0.23, 0.12, 0, head);           // sideburns
  part('box', hair, 0.08, 0.14, 0.52, -0.23, 0.12, 0, head);
  // the pixel face, a few flat squares on the front
  for (const x of [0.13, -0.13]) {
    part('box', 0xffffff, 0.12, 0.06, 0.02, x, 0.01, 0.255, head);    // eye white
    part('box', 0x4b3a8c, 0.06, 0.06, 0.02, x + (x > 0 ? -0.03 : 0.03), 0.01, 0.262, head); // pupil
  }
  part('box', 0x8f5f40, 0.12, 0.06, 0.03, 0, -0.07, 0.255, head);     // nose
  const mouth = part('box', 0x6b3e26, 0.24, 0.05, 0.02, 0, -0.15, 0.255, head);
  const armL = pivot(0.37, 1.48, 0, g), armR = pivot(-0.37, 1.48, 0, g);
  for (const a of [armL, armR]) {
    part('box', shirt, 0.23, 0.25, 0.25, 0, -0.12, 0, a);             // short sleeve
    part('box', skin, 0.22, 0.5, 0.23, 0, -0.5, 0, a);
  }
  g.userData.parts = { head, legL, legR, armL, armR, mouth };
  g.userData.height = 2.0;
  return g;
}

// A townie holding a chicken out in front of him at waist level, both arms forward.
// The chicken rides in parts.held (a child group) until the scene sets it free.
export function makeHolder() {
  const g = makeHuman();
  const P = g.userData.parts;
  P.armL.rotation.x = P.armR.rotation.x = -1.05; // arms reach forward to the waist-high chicken
  P.armL.rotation.z = -0.12; P.armR.rotation.z = 0.12;
  const held = makeChicken(0xffffff); held.scale.setScalar(0.55); held.position.set(0, 0.6, 0.5); g.add(held);
  P.held = held;
  g.userData.parts = P;
  return g;
}
