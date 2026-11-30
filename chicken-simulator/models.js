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
  // hypnotized: purple spiral eyes and a spinning swirl over the head (shown when the chicken hypnotizes him)
  const hypno = pivot(0, 0, 0, head); hypno.visible = false;
  for (const x of [0.12, -0.12]) part('sph', mat(0xc04dff, { emissive: 0x9b30ff }), 0.075, 0.08, 0.05, x, 0.08, 0.25, hypno);
  const swirl = pivot(0, 0.62, 0, hypno);
  for (let i = 0; i < 3; i++) { const r = part('cyl', mat(i % 2 ? 0xffffff : 0xb03cff, { emissive: i % 2 ? 0x555555 : 0x6a1aa8 }), 0.34 - i * 0.1, 0.03, 0.34 - i * 0.1, 0, i * 0.012, 0, swirl); }
  part('box', mat(0x111111), 0.5, 0.035, 0.06, 0, 0.04, 0, swirl);
  g.userData.parts = { head, tail, legs, collar, hypno, swirl };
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

// ---------- textures drawn once on tiny canvases ----------
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
let _carbon = null, _plaid = null, _cobble = null, _holstein = null;
const carbonTex = () => _carbon || (_carbon = canvasTex(16, 16, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ((i >> 2) + (j >> 2)) % 2 ? (j % 4 < 2 ? '#2b2f36' : '#1c1f24') : (i % 4 < 2 ? '#30353d' : '#16181c'); x.fillRect(i, j, 1, 1); } }, [3, 3]));
const plaidTex = () => _plaid || (_plaid = canvasTex(16, 16, (x) => { x.fillStyle = '#e08a2a'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#23305a'; x.fillRect(0, 5, 16, 4); x.fillRect(5, 0, 4, 16); x.fillStyle = '#7a3c12'; x.fillRect(0, 12, 16, 1); x.fillRect(12, 0, 1, 16); }, [2, 2]));
const cobbleTex = () => _cobble || (_cobble = canvasTex(16, 16, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = 95 + ((i * 7 + j * 13) % 5) * 14 + (((i >> 2) + (j >> 2)) % 2) * 10; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, j, 1, 1); } x.fillStyle = '#3d3d3d'; for (let k = 0; k < 16; k += 4) { x.fillRect(0, k, 16, 1); x.fillRect(k + ((k >> 2) % 2) * 2, 0, 1, 16); } }));
const holsteinTex = () => _holstein || (_holstein = canvasTex(32, 32, (x) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#141414';
  for (const [cx, cy, r] of [[7, 8, 6], [22, 5, 4], [25, 20, 7], [9, 25, 5], [16, 15, 3]]) { x.beginPath(); x.ellipse(cx, cy, r, r * 0.75, 0.6, 0, Math.PI * 2); x.fill(); } }));

// The player: still mostly a white chicken, but a cyborg: one big glowing laser eye (left), one biomechanical
// leg (right) and one carbon-fiber wing (right). parts.laserEye is the eye the laser comes from.
export function makeCyborgChicken() {
  const g = makeChicken(0xffffff), P = g.userData.parts;
  const lens = mat(0xff2a1a, { emissive: 0xaa0000 }), steel = mat(0x8c96a3), dark = mat(0x3a4049);
  P.eyeL.material = lens; P.eyeL.scale.set(0.085, 0.085, 0.06); P.eyeL.position.x = 0.14;  // the laser eye, bigger
  const ring = part('cyl', steel, 0.1, 0.04, 0.1, 0.14, 0.13, 0.215, P.head); ring.rotation.x = Math.PI / 2;  // metal socket
  part('box', dark, 0.03, 0.12, 0.03, 0.22, 0.13, 0.12, P.head);                                             // a cable to the back
  // biomechanical right leg: swap the orange leg for steel struts, a piston and a knee joint
  P.legR.clear();
  part('cyl', steel, 0.05, 0.2, 0.05, 0, -0.1, 0, P.legR);
  part('sph', dark, 0.07, 0.07, 0.07, 0, -0.2, 0, P.legR);
  part('cyl', steel, 0.035, 0.18, 0.035, 0, -0.29, 0.01, P.legR);
  part('cyl', mat(0xff2a1a, { emissive: 0x660000 }), 0.02, 0.1, 0.02, 0.045, -0.25, 0, P.legR);             // glowing piston line
  part('box', dark, 0.17, 0.04, 0.22, 0, -0.38, 0.05, P.legR);
  // carbon-fiber right wing
  P.wingR.clear();
  part('sph', new THREE.MeshLambertMaterial({ color: 0xffffff, map: carbonTex() }), 0.08, 0.26, 0.38, -0.02, -0.16, 0, P.wingR);
  part('box', steel, 0.1, 0.03, 0.34, -0.02, 0.06, 0, P.wingR);
  P.laserEye = P.eyeL;
  return g;
}

// Farmer Bob (from the owner's Farmer Bob art): an older farmer with grey hair, a tinfoil cowboy hat,
// an orange-and-navy plaid flannel, blue denim overalls and a tan work jacket. Throws pitchforks.
export function makeFarmerBob() {
  const g = new THREE.Group();
  const skin = 0xe0a983, denim = 0x3f6da8, jacket = 0xa8703a, foil = mat(0xd8dde3, { emissive: 0x2a2e33 });
  const legL = pivot(0.14, 0.85, 0, g), legR = pivot(-0.14, 0.85, 0, g);
  for (const l of [legL, legR]) { part('box', denim, 0.24, 0.85, 0.26, 0, -0.42, 0, l); part('box', 0x4a2c14, 0.26, 0.12, 0.36, 0, -0.85, 0.05, l); }
  part('box', new THREE.MeshLambertMaterial({ color: 0xffffff, map: plaidTex() }), 0.56, 0.66, 0.31, 0, 1.18, 0, g); // flannel
  part('box', denim, 0.58, 0.36, 0.33, 0, 0.98, 0, g);                       // overall bib + waist
  part('box', denim, 0.32, 0.24, 0.02, 0, 1.24, 0.165, g);                    // bib front
  for (const x of [0.17, -0.17]) part('box', denim, 0.06, 0.4, 0.02, x, 1.36, 0.165, g); // straps
  part('box', jacket, 0.62, 0.62, 0.2, 0, 1.2, -0.08, g);                     // jacket back
  const head = pivot(0, 1.7, 0, g);
  part('sph', skin, 0.21, 0.24, 0.21, 0, 0, 0, head);
  part('box', 0xbfbfbf, 0.43, 0.1, 0.3, 0, 0.1, -0.08, head);                 // grey hair
  for (const x of [0.07, -0.07]) part('sph', 0x111111, 0.03, 0.035, 0.02, x, 0.03, 0.2, head);
  part('box', 0xd9d9d9, 0.18, 0.025, 0.02, 0, 0.09, 0.2, head);                // bushy grey brows
  const mouth = part('sph', 0x7a2020, 0.05, 0.02, 0.02, 0, -0.1, 0.2, head);
  // the tinfoil cowboy hat: wide crinkled brim, tall dented crown, leather band
  part('cyl', foil, 0.46, 0.035, 0.42, 0, 0.2, 0, head).rotation.z = 0.06;
  part('cyl', foil, 0.24, 0.22, 0.22, 0, 0.34, 0, head);
  part('box', foil, 0.2, 0.06, 0.24, 0, 0.45, 0, head);
  part('cyl', 0x8a5a2a, 0.245, 0.04, 0.225, 0, 0.26, 0, head);
  const armL = pivot(0.38, 1.45, 0, g), armR = pivot(-0.38, 1.45, 0, g);
  for (const a of [armL, armR]) { part('box', jacket, 0.17, 0.55, 0.17, 0, -0.27, 0, a); part('box', skin, 0.12, 0.1, 0.12, 0, -0.58, 0, a); }
  const fork = pivot(0, -0.58, 0, armR); // the pitchfork he throws (hidden while one is in the air)
  part('cyl', 0x8b5a2b, 0.035, 1.6, 0.035, 0, -0.2, 0, fork);
  part('box', 0x9aa3ab, 0.32, 0.04, 0.05, 0, -1.0, 0, fork);
  for (const x of [-0.14, 0, 0.14]) part('cone', 0x9aa3ab, 0.025, 0.32, 0.025, x, -1.17, 0, fork).rotation.x = Math.PI;
  g.userData.parts = { head, legL, legR, armL, armR, mouth, fork };
  g.userData.height = 2.05;
  return g;
}
// a thrown pitchfork, points along +Z
export function makeThrownFork() {
  const g = new THREE.Group();
  part('cyl', 0x8b5a2b, 0.04, 1.6, 0.04, 0, 0, 0, g).rotation.x = Math.PI / 2;
  part('box', 0x9aa3ab, 0.34, 0.05, 0.05, 0, 0, 0.8, g);
  for (const x of [-0.14, 0, 0.14]) { const t = part('cone', 0x9aa3ab, 0.03, 0.34, 0.03, x, 0, 0.98, g); t.rotation.x = Math.PI / 2; }
  return g;
}

// black-and-white Holstein dairy cow
export function makeCow() {
  const g = new THREE.Group(), hide = new THREE.MeshLambertMaterial({ color: 0xffffff, map: holsteinTex() });
  part('box', hide, 0.9, 0.8, 1.7, 0, 1.15, 0, g);
  const head = pivot(0, 1.45, 0.95, g);
  part('box', hide, 0.5, 0.5, 0.55, 0, 0, 0, head);
  part('box', 0xf2a7b0, 0.42, 0.26, 0.2, 0, -0.14, 0.33, head);                 // pink muzzle
  for (const x of [0.07, -0.07]) part('sph', 0x5a2a30, 0.03, 0.03, 0.02, x, -0.12, 0.44, head);
  for (const x of [0.13, -0.13]) part('sph', 0x111111, 0.04, 0.05, 0.03, x, 0.1, 0.28, head);
  for (const x of [0.3, -0.3]) part('box', 0x141414, 0.2, 0.08, 0.14, x, 0.12, -0.05, head);   // ears
  for (const x of [0.16, -0.16]) part('cone', 0xe8e0c8, 0.04, 0.14, 0.04, x, 0.31, -0.06, head);
  part('sph', 0xf2a7b0, 0.2, 0.12, 0.2, 0, 0.72, -0.3, g);                        // udder
  const tail = pivot(0, 1.45, -0.86, g); part('cyl', 0x141414, 0.03, 0.8, 0.03, 0, -0.4, 0, tail);
  const legs = [];
  for (const [x, z] of [[0.3, 0.6], [-0.3, 0.6], [0.3, -0.6], [-0.3, -0.6]]) { const l = pivot(x, 0.78, z, g); part('box', 0xf4f4f0, 0.16, 0.7, 0.16, 0, -0.35, 0, l); part('box', 0x222222, 0.17, 0.1, 0.17, 0, -0.73, 0, l); legs.push(l); }
  g.userData.parts = { head, tail, legs };
  g.userData.height = 1.8;
  return g;
}

// one of the chicken army: a small white chicken in a red headband with tiny red laser-glow eyes
export function makeMinion() {
  const g = makeChicken(0xffffff), P = g.userData.parts;
  P.eyeL.material = P.eyeR.material = mat(0xff2a1a, { emissive: 0x880000 });
  part('box', 0xd62020, 0.5, 0.07, 0.5, 0, 0.2, 0, P.head);
  part('box', 0xd62020, 0.06, 0.18, 0.04, 0, 0.12, -0.28, P.head).rotation.x = 0.5;
  g.scale.setScalar(0.55); g.userData.height = 0.8;
  return g;
}

// Steve's furnace (blocky stone box with a lava-lit mouth) and the rotisserie chicken that comes out of it
export function makeFurnace() {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0xffffff, map: cobbleTex() });
  part('box', stone, 1.6, 1.6, 1.6, 0, 0.8, 0, g);
  part('box', 0x1a1a1a, 0.9, 0.55, 0.05, 0, 0.55, 0.81, g);
  const lava = part('box', mat(0xff6a00, { emissive: 0xff3a00 }), 0.8, 0.22, 0.05, 0, 0.4, 0.83, g);
  part('box', 0x2a2a2a, 1.0, 0.08, 0.06, 0, 1.15, 0.81, g);
  g.userData.parts = { lava }; g.userData.height = 1.6;
  return g;
}
export function makeRotisserie() {
  const g = new THREE.Group();
  part('cyl', 0x9aa3ab, 0.035, 1.4, 0.035, 0, 0.75, 0, g).rotation.z = Math.PI / 2;
  for (const x of [0.62, -0.62]) { part('box', 0x555555, 0.05, 0.75, 0.05, x, 0.37, 0.18, g).rotation.x = 0.3; part('box', 0x555555, 0.05, 0.75, 0.05, x, 0.37, -0.18, g).rotation.x = -0.3; }
  const bird = pivot(0, 0.75, 0, g);
  part('sph', 0x9c5a1e, 0.34, 0.27, 0.42, 0, 0, 0, bird);
  for (const x of [0.2, -0.2]) part('sph', 0x7a4012, 0.09, 0.09, 0.22, x, -0.08, 0.38, bird);
  part('sph', 0xb87333, 0.2, 0.08, 0.3, 0, 0.21, 0, bird);
  g.userData.parts = { bird }; g.userData.height = 1.2;
  return g;
}

// ---------- Glen Rose square ----------
const LIME = 0xd9c79c, LIME_DK = 0xbfa97a;
function archTex(cols, rows, wall = '#d9c79c') {
  return canvasTex(16 * cols, 16 * rows, (x, w, h) => { x.fillStyle = wall; x.fillRect(0, 0, w, h); x.fillStyle = '#3c4a5c';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { x.fillRect(5 + k * 16, 5 + r * 16, 6, 8); x.fillRect(6 + k * 16, 4 + r * 16, 4, 1); } });
}
// Somervell County Courthouse (1893): two-story rough limestone, Romanesque, faces east (+X), square
// clock tower in the middle with a steep roof. w along Z (front), d along X (depth).
export function makeCourthouse(w = 16, d = 11, h = 8) {
  const g = new THREE.Group();
  const wall = new THREE.MeshLambertMaterial({ color: 0xffffff, map: archTex(Math.round(w / 2), 2) });
  const wall2 = new THREE.MeshLambertMaterial({ color: 0xffffff, map: archTex(Math.round(d / 2), 2) });
  const roof = mat(0x5a5f66);
  const body = new THREE.Mesh(G.box, [wall, wall, roof, roof, wall2, wall2]); body.scale.set(d, h, w); body.position.y = h / 2; g.add(body);
  part('box', LIME_DK, d + 0.5, 0.5, w + 0.5, 0, h + 0.25, 0, g);
  // the east entrance: an arched porch
  part('box', LIME_DK, 1.2, 3.2, 4, d / 2 + 0.6, 1.6, 0, g);
  part('box', 0x3a2a1c, 0.1, 2.2, 1.6, d / 2 + 1.22, 1.1, 0, g);
  // clock tower
  part('box', LIME, 4, 5, 4, 0, h + 2.5, 0, g);
  for (const [x, z, ry] of [[2.02, 0, Math.PI / 2], [-2.02, 0, -Math.PI / 2], [0, 2.02, 0], [0, -2.02, Math.PI]]) {
    const f = part('cyl', mat(0xfffbe8), 1.1, 0.05, 1.1, x, h + 3.4, z, g); f.rotation.order = 'YXZ'; f.rotation.x = Math.PI / 2; f.rotation.y = ry;
    const hand = part('box', 0x111111, 0.1, 0.8, 0.06, x * 1.02, h + 3.6, z * 1.02, g); hand.rotation.y = ry;
  }
  const spire = part('cone', 0x4b5058, 3.1, 5, 3.1, 0, h + 7.5, 0, g); spire.rotation.y = Math.PI / 4;
  spire.geometry = new THREE.ConeGeometry(1, 1, 4);
  g.userData.parts = { body, wall, wall2 };
  return g;
}
// a one-story brick/stone storefront that faces +Z, with a parapet, display windows, an awning and a sign
export function makeStorefront(w, h, d, color, sign, awning) {
  const g = new THREE.Group();
  const front = canvasTex(64, 64, (x) => { x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#2f3d4f'; for (let k = 0; k < 4; k++) x.fillRect(4 + k * 15, 6, 9, 14); // upstairs windows
    x.fillStyle = '#6f8fb0'; x.fillRect(3, 38, 24, 22); x.fillRect(37, 38, 24, 22); x.fillStyle = '#4a2f1c'; x.fillRect(28, 36, 8, 28); });
  const side = mat(color), roof = mat(0x5a5a5a);
  const fm = new THREE.MeshLambertMaterial({ color: 0xffffff, map: front });
  const body = new THREE.Mesh(G.box, [side, side, roof, roof, fm, side]); body.scale.set(w, h, d); body.position.y = h / 2; g.add(body);
  part('box', color, w + 0.1, 0.7, d + 0.1, 0, h + 0.35, 0, g);
  if (awning) { const a = part('box', awning, w * 0.9, 0.12, 1.4, 0, h * 0.42, d / 2 + 0.65, g); a.rotation.x = 0.25; }
  if (sign) {
    const st = canvasTex(128, 24, (x) => { x.fillStyle = '#1e1a16'; x.fillRect(0, 0, 128, 24); x.fillStyle = '#f4e3b2'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(sign, 64, 13); });
    st.magFilter = THREE.LinearFilter;
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.85, 7), Math.min(w * 0.85, 7) * 24 / 128), new THREE.MeshBasicMaterial({ map: st }));
    sm.position.set(0, h * 0.62, d / 2 + 0.03); g.add(sm);
  }
  g.userData.parts = { body, mats: [side, fm] };
  return g;
}
export function makeBandstand() {
  const g = new THREE.Group();
  part('cyl', 0xe9e2cf, 2.6, 0.5, 2.6, 0, 0.25, 0, g);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; part('cyl', 0xffffff, 0.08, 2.6, 0.08, Math.sin(a) * 2.3, 1.8, Math.cos(a) * 2.3, g); }
  const r = part('cone', 0x2f6b3a, 3.0, 1.6, 3.0, 0, 3.9, 0, g); r.geometry = new THREE.ConeGeometry(1, 1, 8);
  return g;
}
// the native-rock star fountain
export function makeStarFountain(R = 2.4) {
  const g = new THREE.Group(), rock = mat(0xa89a7e);
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? R * 0.5 : R; const x = Math.sin(a) * r, y = Math.cos(a) * r; i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  g.add(new THREE.Mesh(geo, rock));
  const water = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(0x4fb3e8, { emissive: 0x0d3550 })); water.rotation.x = -Math.PI / 2; water.scale.setScalar(0.85); water.position.y = 0.5; g.add(water);
  part('cyl', rock, 0.3, 1.4, 0.3, 0, 0.7, 0, g);
  return g;
}
// bronze statue: Charles Barnard standing beside his wife Juana on her horse
export function makeBarnardStatue() {
  const g = new THREE.Group(), bronze = mat(0x8a5a2e, { emissive: 0x1a0d03 });
  part('box', 0xb7ab92, 2.6, 1.0, 1.6, 0, 0.5, 0, g);
  part('box', bronze, 0.5, 0.7, 1.4, 0.4, 1.9, 0, g);                 // horse body
  part('box', bronze, 0.3, 0.6, 0.35, 0.4, 2.3, 0.75, g).rotation.x = -0.5;
  for (const [x, z] of [[0.55, 0.5], [0.25, 0.5], [0.55, -0.5], [0.25, -0.5]]) part('box', bronze, 0.1, 0.55, 0.1, x, 1.3, z, g);
  part('box', bronze, 0.3, 0.55, 0.25, 0.4, 2.45, 0, g); part('sph', bronze, 0.13, 0.15, 0.13, 0.4, 2.85, 0, g); // Juana
  part('box', bronze, 0.28, 0.9, 0.22, -0.55, 1.45, 0, g); part('sph', bronze, 0.13, 0.15, 0.13, -0.55, 2.05, 0, g); // Charles
  part('cyl', bronze, 0.22, 0.05, 0.22, -0.55, 2.2, 0, g);
  return g;
}
export function makeAnnex(w = 7, d = 4.5, h = 3.6) {
  const g = new THREE.Group();
  part('box', 0xcfc2a0, w, h, d, 0, h / 2, 0, g); part('box', 0xb3a684, w + 0.2, 0.3, d + 0.2, 0, h + 0.15, 0, g);
  return g;
}
export function makePecan(s = 1) {
  const g = new THREE.Group();
  part('cyl', 0x6e5038, 0.3 * s, 2.6 * s, 0.3 * s, 0, 1.3 * s, 0, g);
  part('sph', 0x4f7f34, 2.0 * s, 1.5 * s, 2.0 * s, 0, 3.3 * s, 0, g);
  part('sph', 0x5c8f3c, 1.4 * s, 1.1 * s, 1.4 * s, 0.6 * s, 4.1 * s, 0.3 * s, g);
  return g;
}
export function makeRubble(w, d) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) part('box', pick([0x8e7f6f, 0x9a948c, 0x6e6052, 0xb5a58a]), rand0(0.6, 1.6), rand0(0.3, 0.9), rand0(0.6, 1.6), rand0(-w / 2.5, w / 2.5), 0.25, rand0(-d / 2.5, d / 2.5), g).rotation.y = rand0(0, 3);
  return g;
}
const rand0 = (a, b) => a + Math.random() * (b - a);
