// Chicken Simulator - a Lotion Studios LLC chaos sandbox prototype.
import * as THREE from './vendor/three.module.min.js';
import { makeChicken, makeRex, makeDog, makeCat, makeHuman, makeCar, makeTrashCan, makeBuilding, makeTree, makeDustPile, mat } from './models.js';
import { initAudio, toggleSound, sfx } from './sfx.js';

const $ = id => document.getElementById(id);
const isTouch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
if (isTouch) document.body.classList.add('touch');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const turnTo = (a, b, step) => a + clamp(angDiff(b, a), -step, step);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !isTouch });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ff);
scene.fog = new THREE.Fog(0x8fd3ff, 70, 190);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 400);
scene.add(new THREE.HemisphereLight(0xffffff, 0x5a7a44, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(40, 80, 25); scene.add(sun);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------- world ----------
const WORLD = 110;
const walls = []; // {minX,maxX,minZ,maxZ,h}
function flat(w, d, color, x, z, y = 0.02) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mat(color)); m.position.set(x, y, z); scene.add(m); return m;
}
flat(260, 260, 0x7cc35a, 0, 0, -0.02);
flat(120, 120, 0x9ccf6a, 30, 30, 0).scale.set(0.42, 1, 0.42); // park lawn
for (const s of [-60, 60]) { flat(130, 10, 0x3d3d3d, 0, s); flat(10, 130, 0x3d3d3d, s, 0); }
flat(120, 8, 0x444444, 0, 0, 0.025); flat(8, 120, 0x444444, 0, 0, 0.025);
for (let i = -55; i <= 55; i += 8) { flat(3, 0.3, 0xf2d43c, i, 0, 0.05); flat(0.3, 3, 0xf2d43c, 0, i, 0.05); }
function addWall(x, z, w, d, h) { walls.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h }); }
for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1]]) {
  for (const cx of [18, 42]) for (const cz of [18, 42]) {
    const w = rand(9, 14), d = rand(9, 14), h = rand(7, 24);
    const b = makeBuilding(w, h, d); b.position.set(sx * cx, 0, sz * cz); scene.add(b);
    addWall(sx * cx, sz * cz, w, d, h);
  }
}
{ const barn = makeBuilding(14, 8, 10); barn.position.set(85, 0, 82); barn.children[0].material[0] = mat(0xb03a2e); scene.add(barn); addWall(85, 82, 14, 10, 8); }
function treeAt(x, z, s) { const t = makeTree(s); t.position.set(x, 0, z); scene.add(t); addWall(x, z, 0.6 * s, 0.6 * s, 4.3 * s); }
for (let i = 0; i < 14; i++) treeAt(rand(10, 52), rand(10, 52), rand(0.8, 1.2));
for (let i = 0; i < 40; i++) {
  let x = rand(-105, 105), z = rand(-105, 105);
  if (Math.abs(x) < 70 && Math.abs(z) < 70) continue;
  if (Math.abs(x - 85) < 12 && Math.abs(z - 82) < 10) continue;
  treeAt(x, z, rand(0.9, 1.6));
}
function collide(p, r, y) {
  let hit = false;
  for (const b of walls) {
    if (y > b.h - 0.25) continue;
    const cx = clamp(p.x, b.minX, b.maxX), cz = clamp(p.z, b.minZ, b.maxZ);
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else {
      const l = p.x - b.minX, rr = b.maxX - p.x, f = p.z - b.minZ, k = b.maxZ - p.z, m = Math.min(l, rr, f, k);
      if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === f) p.z = b.minZ - r; else p.z = b.maxZ + r;
    }
  }
  if (Math.abs(p.x) > WORLD || Math.abs(p.z) > WORLD) hit = true;
  p.x = clamp(p.x, -WORLD, WORLD); p.z = clamp(p.z, -WORLD, WORLD);
  return hit;
}
function groundAt(x, z, y) {
  let g = 0;
  for (const b of walls) if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y >= b.h - 0.3) g = Math.max(g, b.h);
  return g;
}
function freeSpot(minFromPlayer = 30, margin = 1.5) {
  for (let i = 0; i < 60; i++) {
    const x = rand(-100, 100), z = rand(-100, 100);
    if (Math.hypot(x - player.pos.x, z - player.pos.z) < minFromPlayer) continue;
    if (walls.some(b => x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin)) continue;
    return new THREE.Vector3(x, 0, z);
  }
  return new THREE.Vector3(rand(5, 50), 0, rand(5, 50));
}

// ---------- particles ----------
const PMAX = 900;
const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), PMAX);
pMesh.frustumCulled = false; scene.add(pMesh);
const P = []; const dummy = new THREE.Object3D(); const tmpC = new THREE.Color();
for (let i = 0; i < PMAX; i++) { P.push({ life: 0 }); pMesh.setColorAt(i, tmpC.set(0xffffff)); dummy.scale.set(0, 0, 0); dummy.updateMatrix(); pMesh.setMatrixAt(i, dummy.matrix); }
let pNext = 0;
function burst(pos, n, color, o = {}) {
  for (let k = 0; k < n; k++) {
    const p = P[pNext]; pNext = (pNext + 1) % PMAX;
    const sp = o.speed ?? 4;
    p.x = pos.x + rand(-1, 1) * (o.spread ?? 0.3); p.y = pos.y + rand(-1, 1) * (o.spread ?? 0.3); p.z = pos.z + rand(-1, 1) * (o.spread ?? 0.3);
    p.vx = rand(-1, 1) * sp; p.vy = rand(0.2, 1) * sp * (o.up ?? 1); p.vz = rand(-1, 1) * sp;
    p.g = o.g ?? 12; p.life = p.max = rand(0.5, 1) * (o.life ?? 1); p.s = (o.size ?? 0.15) * rand(0.6, 1.4);
    pMesh.setColorAt(pNext === 0 ? PMAX - 1 : pNext - 1, tmpC.set(Array.isArray(color) ? color[k % color.length] : color));
  }
  pMesh.instanceColor.needsUpdate = true;
}
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) {
    const p = P[i];
    if (p.life <= 0) { if (p.max) { p.max = 0; dummy.scale.set(0, 0, 0); dummy.updateMatrix(); pMesh.setMatrixAt(i, dummy.matrix); } continue; }
    p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; }
    const s = p.s * Math.min(1, p.life / p.max * 2);
    dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.life * 5, p.life * 3, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
    pMesh.setMatrixAt(i, dummy.matrix);
  }
  pMesh.instanceMatrix.needsUpdate = true;
}
const props = [];
function updateProps(dt) {
  for (let i = props.length - 1; i >= 0; i--) {
    const p = props[i]; p.life -= dt;
    if (p.vel) {
      p.vel.y -= 18 * dt; p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.spin * dt; p.mesh.rotation.z += p.spin * 0.7 * dt;
      if (p.mesh.position.y < 0.05) { p.mesh.position.y = 0.05; p.vel.multiplyScalar(0.4); p.vel.y = Math.abs(p.vel.y) > 1 ? -p.vel.y * 0.4 : 0; p.spin *= 0.5; }
    }
    if (p.life <= 0) { scene.remove(p.mesh); props.splice(i, 1); }
  }
}

// ---------- HUD helpers ----------
const popLayer = $('popups'); const pops = [];
function popup(text, pos, cls = '') {
  const el = document.createElement('div'); el.className = 'pop ' + cls; el.textContent = text; popLayer.appendChild(el);
  pops.push({ el, pos: pos.clone(), t: 0, life: cls.includes('say') ? 1.8 : 1.1 });
  if (pops.length > 30) { pops[0].el.remove(); pops.shift(); }
}
const projV = new THREE.Vector3();
function updatePops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt; p.pos.y += dt * 1.4;
    if (p.t > p.life) { p.el.remove(); pops.splice(i, 1); continue; }
    projV.copy(p.pos).project(camera);
    if (projV.z > 1) { p.el.style.opacity = 0; continue; }
    const x = (projV.x + 1) / 2 * innerWidth, y = (1 - projV.y) / 2 * innerHeight;
    p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    p.el.style.opacity = String(Math.min(1, (p.life - p.t) * 3));
  }
}
let toastT = 0;
function toast(t, dur = 1.6) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; toastT = dur; }
function flash() { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); }

// ---------- score / objectives ----------
const REX_COST = 1200;
const stats = { score: 0, charge: 0, trash: 0, chicken: 0, cat: 0, human: 0, car: 0, ride: 0, rex: 0, dogsTrained: 0, errors: 0 };
const OBJ = [
  { k: 'trash', n: 5, label: 'Trash cans trashed' }, { k: 'chicken', n: 5, label: 'Rival chickens poofed' },
  { k: 'cat', n: 3, label: 'Cats launched' }, { k: 'human', n: 5, label: 'Humans dusted' },
  { k: 'car', n: 3, label: 'Cars disabled' }, { k: 'ride', n: 1, label: 'Ride a dog of war' }, { k: 'rex', n: 1, label: 'Become the T-Rex' },
];
let objHTML = '', allDone = false;
function renderObj() {
  const h = OBJ.map(o => { const v = Math.min(stats[o.k], o.n); return `<li class="${v >= o.n ? 'done' : ''}">${o.label} ${o.n > 1 ? v + '/' + o.n : ''}</li>`; }).join('');
  if (h !== objHTML) { objHTML = h; $('objList').innerHTML = h; }
  if (!allDone && OBJ.every(o => stats[o.k] >= o.n)) { allDone = true; toast('TOWN CONQUERED', 3); sfx.ding(); }
}
function bump(k) { const o = OBJ.find(x => x.k === k); stats[k]++; if (o && stats[k] === o.n) { sfx.ding(); popup('OBJECTIVE!', player.pos.clone().add(new THREE.Vector3(0, 3, 0)), 'big'); } }
function addScore(pts, pos, label, cls = '') {
  stats.score += pts; if (!player.isRex) stats.charge = Math.min(REX_COST, stats.charge + pts);
  popup(`${label} +${pts}`, pos, cls);
}

// ---------- player ----------
const player = {
  pos: new THREE.Vector3(10, 0, 10), vel: new THREE.Vector3(), heading: Math.PI / 4, onGround: true, flaps: 0,
  r: 0.45, isRex: false, rexT: 0, riding: null, phase: 0, knockCD: 0, stepT: 0,
};
player.chicken = makeChicken(0xffffff); scene.add(player.chicken);
player.chicken.userData.parts.eyeL.material = player.chicken.userData.parts.eyeR.material = mat(0xff2a1a, { emissive: 0x880000 });
player.rex = makeRex(); player.rex.visible = false; scene.add(player.rex);
let yaw = Math.PI / 4 + Math.PI, pitch = 0.25; yaw = Math.PI / 4;

// ---------- entities ----------
const entities = [];
const CFG = {
  trash: { make: makeTrashCan, r: 0.45, hp: 0.35, pts: 50, max: 18 },
  chicken: { make: () => makeChicken(Math.random() < 0.5 ? 0xb5651d : 0xf3e5c0), r: 0.45, hp: 0.3, pts: 75, max: 10, speed: 1.6 },
  cat: { make: () => makeCat([0xe08a2e, 0x777777, 0x222222, 0xf5f5f5][Math.floor(Math.random() * 4)]), r: 0.4, hp: 0.3, pts: 100, max: 6, speed: 2.5 },
  dog: { make: () => makeDog([0x9b6a3c, 0xd9b26f, 0x3b2a1a, 0xe8e0d0][Math.floor(Math.random() * 4)]), r: 0.5, hp: Infinity, pts: 0, max: 5, speed: 2.4 },
  human: { make: makeHuman, r: 0.4, hp: 0.45, pts: 150, max: 16, speed: 1.4 },
  car: { make: makeCar, r: 1.6, hp: 1.6, pts: 300, max: 6, speed: 11 },
};
const LOOPS = [
  [[62.5, -62.5], [62.5, 62.5], [-62.5, 62.5], [-62.5, -62.5]],
  [[57.5, 57.5], [57.5, -57.5], [-57.5, -57.5], [-57.5, 57.5]],
  [[-57, -2], [57, -2], [57, 2], [-57, 2]],
  [[2, -57], [2, 57], [-2, 57], [-2, -57]],
];
let carN = 0;
function spawn(type, pos) {
  const c = CFG[type], obj = c.make(); obj.rotation.order = 'YXZ';
  const e = { type, obj, pos: obj.position, r: c.r, hp: c.hp, h: obj.userData.height, alive: true, remove: false, state: 'ok', t: 0, st: 0,
    heading: rand(-Math.PI, Math.PI), phase: rand(0, 6), vel: new THREE.Vector3(), target: null, pause: 0, sayCD: rand(3, 10), atkCD: 0 };
  if (type === 'car') {
    e.loop = LOOPS[carN++ % LOOPS.length]; let wi = Math.floor(rand(0, 4));
    for (let k = 0; k < 4; k++) { const w = e.loop[(wi + k) % 4]; if (Math.hypot(w[0] - player.pos.x, w[1] - player.pos.z) > 25) { wi = (wi + k) % 4; break; } }
    const w = e.loop[wi]; e.pos.set(w[0], 0, w[1]); e.wi = (wi + 1) % 4;
    const n = e.loop[e.wi]; e.heading = Math.atan2(n[0] - w[0], n[1] - w[1]); e.speed = rand(8, 12);
  } else e.pos.copy(pos || freeSpot(type === 'trash' ? 0 : 30));
  obj.rotation.y = e.heading; scene.add(obj); entities.push(e); return e;
}
for (const [t, n] of [['trash', 18], ['chicken', 10], ['cat', 6], ['dog', 5], ['human', 16], ['car', 6]]) for (let i = 0; i < n; i++) spawn(t);
// a few guaranteed friends near the spawn point
spawn('dog', new THREE.Vector3(14, 0, 16)); spawn('trash', new THREE.Vector3(16, 0, 9)); spawn('chicken', new THREE.Vector3(7, 0, 17)); spawn('trash', new THREE.Vector3(5, 0, 14));

function steer(e, tx, tz, speed, dt) {
  const dx = tx - e.pos.x, dz = tz - e.pos.z; if (dx * dx + dz * dz < 0.01) return 0;
  const want = Math.atan2(dx, dz); e.heading = turnTo(e.heading, want, dt * 6);
  const s = speed * Math.max(0, Math.cos(angDiff(e.heading, want)));
  e.pos.x += Math.sin(e.heading) * s * dt; e.pos.z += Math.cos(e.heading) * s * dt;
  if (collide(e.pos, e.r, 0)) e.t = 0;
  return s;
}
function wander(e, dt, speed) {
  e.t -= dt;
  if (!e.target || e.t <= 0 || Math.hypot(e.pos.x - e.target.x, e.pos.z - e.target.z) < 1) {
    e.target = { x: clamp(e.pos.x + rand(-15, 15), -100, 100), z: clamp(e.pos.z + rand(-15, 15), -100, 100) };
    e.t = rand(3, 8); e.pause = Math.random() < 0.35 ? rand(1, 3) : 0;
  }
  if (e.pause > 0) { e.pause -= dt; return 0; }
  return steer(e, e.target.x, e.target.z, speed, dt);
}
function flee(e, fx, fz, speed, dt) {
  const dx = e.pos.x - fx, dz = e.pos.z - fz, d = Math.hypot(dx, dz) || 1;
  return steer(e, e.pos.x + dx / d * 6 + rand(-1, 1), e.pos.z + dz / d * 6 + rand(-1, 1), speed, dt);
}
function center(e) { return e.pos.clone().add(new THREE.Vector3(0, e.h * 0.5, 0)); }
function setMats(e, m) { e.obj.traverse(o => { if (o.isMesh) o.material = m; }); }
const SAYS = ['Is that a chicken?!', 'Not again!', 'RUN!', 'Its eyes are glowing!', 'Somebody call Farmer Bob!', 'Why is it looking at me?', 'I just wanted a sandwich!'];

function kill(e, how) {
  if (!e.alive || e.type === 'dog') return;
  e.alive = false; const c = center(e), up = c.clone().add(new THREE.Vector3(0, 1, 0));
  if (how === 'stomp' && e.type !== 'car') {
    e.state = 'pancake'; e.st = 0.9; e.obj.scale.y = 0.08; sfx.stomp();
    addScore(CFG[e.type].pts, up, 'SQUASHED!', 'big'); bump(e.type); return;
  }
  switch (e.type) {
    case 'trash': {
      const lid = e.obj.userData.parts.lid; scene.attach(lid);
      props.push({ mesh: lid, vel: new THREE.Vector3(rand(-3, 3), rand(8, 11), rand(-3, 3)), spin: rand(6, 12), life: 6 });
      burst(c, 26, [0x7f8c8d, 0x95a5a6, 0x6fcf97, 0xf2c94c, 0xffffff, 0x8d6e63], { speed: 6, size: 0.18 });
      e.remove = true; sfx.clang(); addScore(50, up, 'TRASHED!'); bump('trash'); break;
    }
    case 'chicken':
      burst(c, 30, [0xffffff, 0xf3e5c0, 0xffa51f], { speed: 4, g: 2, life: 1.8, size: 0.14 });
      e.remove = true; sfx.poof(); sfx.cluck(); addScore(75, up, 'POOF!'); bump('chicken'); break;
    case 'cat':
      e.state = 'launched'; e.st = 2.2; setMats(e, mat(0x222222)); e.vel.set(rand(-4, 4), 13, rand(-4, 4));
      burst(c, 12, 0x555555, { speed: 3 }); sfx.meow(); addScore(100, up, 'MEOW!!'); bump('cat'); break;
    case 'human':
      e.state = 'dusting'; e.st = 0.8; setMats(e, mat(0x9a948c)); sfx.poof();
      if (Math.random() < 0.6) popup('Aw, nuts.', up.clone().add(new THREE.Vector3(0, 0.6, 0)), 'say');
      addScore(150, up, 'DUSTED!'); bump('human'); break;
    case 'car':
      e.state = 'disabled'; e.vel.set(0, how === 'stomp' ? 0 : 7, 0); e.spinX = how === 'stomp' ? 0 : rand(-1.5, 1.5);
      e.obj.userData.parts.bodyMat.color.multiplyScalar(0.35); if (how === 'stomp') e.obj.scale.y = 0.45;
      burst(c, 30, [0xff7b00, 0xffd000, 0x444444], { speed: 7, size: 0.25 }); sfx.boom();
      addScore(300, up, how === 'stomp' ? 'CRUNCHED!' : 'DISABLED!', 'big'); bump('car'); e.deadT = 45; break;
  }
}
function knockDown(e, txt) {
  if (e.type !== 'human' || !e.alive || e.state === 'down') return;
  e.state = 'down'; e.st = 3; e.obj.rotation.x = -Math.PI / 2; sfx.scream();
  if (txt) addScore(60, center(e).add(new THREE.Vector3(0, 1, 0)), txt);
}

function animLegs(e, s, dt) {
  e.phase += s * dt * 4; const a = Math.sin(e.phase) * Math.min(0.7, s * 0.3), P = e.obj.userData.parts;
  if (P.legL) { P.legL.rotation.x = a; P.legR.rotation.x = -a; }
  if (P.armL) { P.armL.rotation.x = -a; P.armR.rotation.x = a; }
  if (P.legs) P.legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3 ? a : -a));
  if (P.tail && e.type !== 'car') P.tail.rotation.y = Math.sin(e.phase * 2) * 0.4;
}

function updateEntity(e, dt) {
  const pdx = e.pos.x - player.pos.x, pdz = e.pos.z - player.pos.z, pd = Math.hypot(pdx, pdz);
  let s = 0;
  // dying / special states
  if (e.state === 'pancake') { e.st -= dt; if (e.st <= 0) { burst(center(e), 20, e.type === 'chicken' ? 0xffffff : 0x9a948c, { speed: 3 }); if (e.type === 'human') dustPile(e.pos); e.remove = true; } return; }
  if (e.state === 'dusting') {
    e.st -= dt; e.obj.scale.y = Math.max(0.05, e.st / 0.8); burst(center(e), 2, [0x9a948c, 0xbdb6ab], { speed: 1.5, g: -1, life: 1.5, spread: 0.4 });
    if (e.st <= 0) { dustPile(e.pos); e.remove = true; } return;
  }
  if (e.state === 'launched') {
    e.st -= dt; e.vel.y -= 18 * dt; e.pos.addScaledVector(e.vel, dt); e.obj.rotation.x += dt * 12;
    if (e.pos.y < 0) { e.pos.y = 0; e.vel.y = Math.abs(e.vel.y) * 0.4; }
    if (e.st <= 0) { burst(center(e), 12, 0x444444, { speed: 2 }); e.remove = true; } return;
  }
  if (e.state === 'disabled') {
    e.vel.y -= 18 * dt; e.pos.y = Math.max(0, e.pos.y + e.vel.y * dt); if (e.pos.y === 0) { e.vel.y = 0; e.spinX = 0; e.obj.rotation.x *= 0.9; }
    e.obj.rotation.x += (e.spinX || 0) * dt * 4; e.obj.rotation.z = 0.12;
    if (Math.random() < dt * 8) burst(e.pos.clone().add(new THREE.Vector3(0, 1.8, 1.2)), 1, [0x333333, 0x666666], { speed: 0.6, g: -2, life: 2, size: 0.4 });
    e.deadT -= dt; if (e.deadT <= 0) { burst(center(e), 20, 0x555555, { speed: 3 }); e.remove = true; }
    if (pd < e.r + player.r) pushPlayer(e, pd, pdx, pdz);
    return;
  }
  if (e.state === 'down') { e.st -= dt; if (e.st <= 0) { e.state = 'panic'; e.st = 5; e.obj.rotation.x = 0; } return; }
  if (e.state === 'stunned') { e.st -= dt; e.heading += dt * 14; e.obj.rotation.y = e.heading; if (e.st <= 0) e.state = 'ok'; return; }

  const c = CFG[e.type];
  const scary = player.isRex ? 22 : 6;
  switch (e.type) {
    case 'trash': break;
    case 'chicken':
      s = pd < scary ? flee(e, player.pos.x, player.pos.z, 4, dt) : wander(e, dt, c.speed);
      if (Math.random() < dt * 0.15 && pd < 25) sfx.cluck(); break;
    case 'cat': s = pd < scary + 2 ? flee(e, player.pos.x, player.pos.z, 6, dt) : wander(e, dt, c.speed); break;
    case 'human': {
      if (e.state === 'panic') { e.st -= dt; if (e.st <= 0) e.state = 'ok'; s = flee(e, player.pos.x, player.pos.z, 4.8, dt); }
      else if (pd < scary) { e.state = 'panic'; e.st = 4; sfx.scream(); }
      else s = wander(e, dt, c.speed);
      e.sayCD -= dt;
      if (e.sayCD <= 0 && pd < 18) { e.sayCD = rand(6, 14); popup(SAYS[Math.floor(Math.random() * SAYS.length)], e.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), 'say'); }
      break;
    }
    case 'dog': s = updateDog(e, dt, pd); break;
    case 'car': {
      const w = e.loop[e.wi]; if (Math.hypot(w[0] - e.pos.x, w[1] - e.pos.z) < 3) e.wi = (e.wi + 1) % 4;
      const want = Math.atan2(w[0] - e.pos.x, w[1] - e.pos.z); e.heading = turnTo(e.heading, want, dt * 2.5);
      let sp = e.speed;
      const fx = Math.sin(e.heading), fz = Math.cos(e.heading);
      if (!player.isRex) { const ahead = -(pdx * fx + pdz * fz); if (ahead > 0 && ahead < 7 && Math.abs(pdx * fz - pdz * fx) < 1.6 && player.pos.y < 1.5) sp *= 0.25; }
      e.pos.x += fx * sp * dt; e.pos.z += fz * sp * dt; s = sp;
      e.obj.userData.parts.wheels.forEach(wh => wh.rotation.x += sp * dt * 2.5);
      if (pd < e.r + player.r + 0.3 && player.pos.y < 1.6) {
        if (player.isRex) kill(e, 'stomp');
        else if (player.knockCD <= 0) {
          player.knockCD = 1.2; const d = pd || 1; player.vel.set(pdx / -d * -12, 7, pdz / -d * -12); player.onGround = false;
          sfx.honk(); popup('HONK!', player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'red');
        }
      }
      for (const o of entities) {
        if (o === e || !o.alive || o.type === 'car' || o.type === 'trash' || o.state === 'down') continue;
        const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z; if (dx * dx + dz * dz > 4.5) continue;
        if (o.type === 'human') { knockDown(o); o.pos.x += dx * 0.8; o.pos.z += dz * 0.8; }
        else { o.pos.x += dx * 0.6; o.pos.z += dz * 0.6; }
      }
      break;
    }
  }
  // keep a body's distance from the player unless the T-Rex is stomping
  if (e.type !== 'car' && e !== player.riding) {
    const min = e.r + player.r;
    if (pd < min + (player.isRex ? 0.8 : 0) && player.pos.y < e.h + 0.2) {
      if (player.isRex) { if (e.type === 'dog') { e.state = 'stunned'; e.st = 1; sfx.bark(); e.pos.x += pdx / (pd || 1) * 3; e.pos.z += pdz / (pd || 1) * 3; } else kill(e, 'stomp'); }
      else if (pd > 0.001) pushPlayer(e, pd, pdx, pdz);
    }
  }
  e.obj.rotation.y = e.heading; animLegs(e, s, dt);
}
function pushPlayer(e, pd, pdx, pdz) {
  const min = e.r + player.r, k = (min - pd) / (pd || 1);
  if (e.type === 'trash' || e.state === 'disabled') { player.pos.x -= pdx * k; player.pos.z -= pdz * k; }
  else { e.pos.x += pdx * k; e.pos.z += pdz * k; }
}
function dustPile(pos) { const m = makeDustPile(); m.position.x = pos.x; m.position.z = pos.z; scene.add(m); props.push({ mesh: m, life: 20 }); }

function updateDog(e, dt, pd) {
  const c = CFG.dog;
  if (!e.trained) return pd < 3 && !player.isRex ? (e.heading = turnTo(e.heading, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), dt * 4), 0) : wander(e, dt, c.speed);
  e.atkCD -= dt;
  // dogs of war: chase cats and humans near the dog, otherwise heel
  let prey = null, best = 14;
  for (const o of entities) {
    if (!o.alive || (o.type !== 'cat' && o.type !== 'human') || o.state === 'down') continue;
    const d = Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z);
    if (d < best && Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z) < 30) { best = d; prey = o; }
  }
  if (prey && e.atkCD <= 0) {
    const s = steer(e, prey.pos.x, prey.pos.z, 8, dt);
    if (best < e.r + prey.r + 0.4) {
      e.atkCD = 2.5; sfx.bark();
      if (prey.type === 'cat') { kill(prey, 'dog'); popup("SIC 'EM!", e.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'big'); }
      else knockDown(prey, 'DOG OF WAR!');
    }
    return s;
  }
  if (pd > 5) return steer(e, player.pos.x, player.pos.z, pd > 15 ? 12 : 7.5, dt);
  e.heading = turnTo(e.heading, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), dt * 3); return 0;
}

// ---------- input ----------
const keys = new Set(); let mouseFire = false, touchFire = false, actHeld = false, actConsumed = false, jumpQueued = false, started = false;
const stick = { x: 0, y: 0, id: null }; let lookId = null, lookX = 0, lookY = 0, dragLook = false;
addEventListener('keydown', e => {
  if (!started) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') jumpQueued = true;
  if (e.code === 'KeyE') actHeld = true;
  if (e.code === 'KeyT') tryRex();
  if (e.code === 'KeyM') toast(toggleSound() ? 'SOUND ON' : 'SOUND OFF', 1);
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyE') { actHeld = false; actConsumed = false; } });
addEventListener('blur', () => { keys.clear(); mouseFire = false; touchFire = false; actHeld = false; });
const canvas = $('c');
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => {
  if (!started || isTouch) return;
  if (document.pointerLockElement !== canvas) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
  if (e.button === 0) mouseFire = true; dragLook = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouseFire = false; dragLook = false; });
addEventListener('mousemove', e => {
  if (!started || isTouch) return;
  if (document.pointerLockElement === canvas || dragLook) { yaw -= e.movementX * 0.0025; pitch = clamp(pitch + e.movementY * 0.0025, -0.3, 1.2); }
});
canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !started) return; lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; });
addEventListener('pointermove', e => {
  if (e.pointerId === lookId) { yaw -= (e.clientX - lookX) * 0.006; pitch = clamp(pitch + (e.clientY - lookY) * 0.005, -0.3, 1.2); lookX = e.clientX; lookY = e.clientY; }
  if (e.pointerId === stick.id) moveStick(e);
});
const endPtr = e => { if (e.pointerId === lookId) lookId = null; if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('knob').style.transform = ''; } };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
function moveStick(e) {
  const r = $('stick').getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy), m = 45; if (d > m) { dx *= m / d; dy *= m / d; }
  stick.x = dx / m; stick.y = dy / m; $('knob').style.transform = `translate(${dx}px,${dy}px)`;
}
$('stick').addEventListener('pointerdown', e => { e.preventDefault(); stick.id = e.pointerId; moveStick(e); });
function holdBtn(id, down, up) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); down(); });
  if (up) for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, up);
}
holdBtn('bZap', () => touchFire = true, () => touchFire = false);
holdBtn('bJump', () => jumpQueued = true);
holdBtn('bAct', () => actHeld = true, () => { actHeld = false; actConsumed = false; });
holdBtn('bRex', () => tryRex());
$('play').addEventListener('click', () => {
  initAudio(); started = true; $('start').style.display = 'none'; clock = performance.now();
  if (!isTouch) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
  toast('CAUSE CHAOS', 1.6); sfx.cluck();
});

// ---------- abilities ----------
function tryRex() {
  if (player.isRex || stats.charge < REX_COST) { if (!player.isRex) toast('METER NOT FULL', 0.8); return; }
  if (player.riding) dismount();
  player.isRex = true; player.rexT = 30; player.r = 1.6; player.chicken.visible = false; player.rex.visible = true;
  flash(); sfx.roar(); toast('T-REX MODE', 2); shake = 0.8; bump('rex');
}
function endRex() {
  player.isRex = false; player.r = 0.45; player.chicken.visible = true; player.rex.visible = false; stats.charge = 0;
  flash(); sfx.cluck(); toast('back to chicken', 1.2);
  burst(player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 30, [0x4f9a3a, 0xffffff], { speed: 6 });
}
let trainT = 0, trainDog = null;
function nearestDog(maxD) {
  let best = null, bd = maxD;
  for (const e of entities) if (e.type === 'dog' && e.state !== 'stunned') { const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z); if (d < bd) { bd = d; best = e; } }
  return best;
}
function mount(d) { player.riding = d; d.state = 'ok'; bump('ride'); sfx.bark(); toast('DOG OF WAR, MOUNTED', 1.4); player.pos.x = d.pos.x; player.pos.z = d.pos.z; }
function dismount() {
  const d = player.riding; if (!d) return; player.riding = null;
  d.pos.set(player.pos.x + Math.sin(player.heading + 1.6) * 1.2, 0, player.pos.z + Math.cos(player.heading + 1.6) * 1.2); collide(d.pos, d.r, 0);
}
function updateAct(dt) {
  let hint = '';
  const T = isTouch ? 'DOG' : 'E';
  if (player.isRex) { trainT = 0; }
  else if (player.riding) {
    hint = `${isTouch ? 'Tap DOG' : 'Press E'} to hop off`;
    if (actHeld && !actConsumed) { actConsumed = true; dismount(); }
  } else {
    const d = nearestDog(2.6);
    if (d && !d.trained) {
      if (actHeld && !actConsumed) {
        if (trainDog !== d) { trainDog = d; trainT = 0; }
        trainT += dt; hint = `Training dog... ${Math.min(100, Math.round(trainT / 1.2 * 100))}%`;
        if (Math.random() < dt * 3) sfx.bark();
        if (trainT >= 1.2) {
          d.trained = true; d.obj.userData.parts.collar.visible = true; actConsumed = true; trainT = 0; stats.dogsTrained++;
          popup('DOG OF WAR!', d.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'big'); sfx.ding();
        }
      } else { trainT = 0; hint = `Hold ${T} to train this dog`; }
    } else if (d && d.trained) {
      hint = `${isTouch ? 'Tap DOG' : 'Press E'} to ride`;
      if (actHeld && !actConsumed) { actConsumed = true; mount(d); }
    }
  }
  if (!hint && stats.charge >= REX_COST && !player.isRex) hint = isTouch ? 'Tap REX to turn into a T-Rex' : 'Press T to turn into a T-Rex';
  const h = $('hint'); if (h.textContent !== hint) { h.textContent = hint; h.style.display = hint ? 'block' : 'none'; }
}

// ---------- laser ----------
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8); beamGeo.translate(0, 0.5, 0);
const beamOuter = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
const beamCore = new THREE.MeshBasicMaterial({ color: 0xffffee });
const beams = [0, 1].map(() => { const o = new THREE.Mesh(beamGeo, beamOuter), c = new THREE.Mesh(beamGeo, beamCore); o.visible = c.visible = false; scene.add(o, c); return { o, c }; });
const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), beamOuter); glow.visible = false; scene.add(glow);
const ray = new THREE.Ray(), tv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function pick() {
  camera.getWorldPosition(ray.origin); camera.getWorldDirection(ray.direction);
  let best = 140, hitE = null;
  for (const e of entities) {
    if (!e.alive || e === player.riding) continue;
    const c = center(e), rr = e.type === 'car' ? 1.9 : Math.max(e.r, e.h * 0.5) + 0.15;
    const oc = tv.copy(c).sub(ray.origin), b = oc.dot(ray.direction), d2 = oc.lengthSq() - b * b;
    if (d2 > rr * rr) continue; const t = b - Math.sqrt(rr * rr - d2);
    if (t > 0.5 && t < best) { best = t; hitE = e; }
  }
  for (const w of walls) {
    const t = rayBox(w); if (t !== null && t > 0.3 && t < best) { best = t; hitE = null; }
  }
  if (ray.direction.y < 0) { const t = -ray.origin.y / ray.direction.y; if (t < best) { best = t; hitE = null; } }
  return { e: hitE, point: ray.at(best, new THREE.Vector3()), t: best };
}
function rayBox(w) {
  let tmin = 0, tmax = 1e9; const o = ray.origin, d = ray.direction;
  for (const [lo, hi, oo, dd] of [[w.minX, w.maxX, o.x, d.x], [0, w.h, o.y, d.y], [w.minZ, w.maxZ, o.z, d.z]]) {
    if (Math.abs(dd) < 1e-8) { if (oo < lo || oo > hi) return null; continue; }
    let t1 = (lo - oo) / dd, t2 = (hi - oo) / dd; if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return null;
  }
  return tmin;
}
let firing = false, aimed = null;
function updateLaser(dt) {
  firing = started && (mouseFire || touchFire || keys.has('KeyF'));
  const res = pick(); aimed = res.e;
  $('cross').classList.toggle('on', !!aimed);
  sfx.laser(firing, player.isRex);
  const model = player.isRex ? player.rex : player.chicken, P = model.userData.parts;
  if (P.jaw) P.jaw.rotation.x = firing ? 0.45 : 0;
  if (!firing) { beams.forEach(b => b.o.visible = b.c.visible = false); glow.visible = false; return; }
  const w = player.isRex ? 0.22 : 0.07;
  [P.eyeL, P.eyeR].forEach((eye, i) => {
    const a = eye.getWorldPosition(new THREE.Vector3()), dir = res.point.clone().sub(a), len = dir.length(); dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    for (const [m, s] of [[beams[i].o, w], [beams[i].c, w * 0.35]]) { m.position.copy(a); m.quaternion.copy(q); m.scale.set(s, len, s); m.visible = true; }
  });
  glow.position.copy(res.point); glow.scale.setScalar((player.isRex ? 0.7 : 0.3) * rand(0.8, 1.2)); glow.visible = true;
  if (Math.random() < 0.7) burst(res.point, 1, [0xffd000, 0xff4a1a, 0xffffff], { speed: 4, size: 0.08, life: 0.4 });
  if (res.e) {
    const e = res.e;
    if (e.type === 'dog') { if (e.state !== 'stunned') { e.state = 'stunned'; e.st = 1.2; sfx.bark(); popup('YELP!', center(e).add(new THREE.Vector3(0, 1, 0)), 'red'); } }
    else { e.hp -= dt * (player.isRex ? 3 : 1); if (e.type === 'car' && Math.random() < 0.3) burst(res.point, 1, 0x555555, { g: -2, life: 1.5, size: 0.3, speed: 1 }); if (e.hp <= 0) kill(e, 'laser'); }
  }
  for (const o of entities) if (o.type === 'human' && o.alive && o.state === 'ok' && o.pos.distanceTo(res.point) < 8) { o.state = 'panic'; o.st = 4; }
}

// ---------- player update ----------
let shake = 0;
function updatePlayer(dt) {
  const rex = player.isRex, riding = player.riding;
  let ix = 0, iz = 0;
  if (started) {
    if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    ix += stick.x; iz -= stick.y;
  }
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
  const mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(stick.x, stick.y) > 0.95;
  const speed = rex ? (sprint ? 15 : 10) : riding ? (sprint ? 16 : 11) : (sprint ? 8 : 5);
  const k = 1 - Math.exp(-dt * (player.onGround ? 10 : 2.5));
  if (player.knockCD > 0) player.knockCD -= dt;
  if (player.knockCD <= 0.6) { player.vel.x += (mx * speed - player.vel.x) * k; player.vel.z += (mz * speed - player.vel.z) * k; }
  if (firing) player.heading = turnTo(player.heading, yaw, dt * 12);
  else if (il > 0.1) player.heading = turnTo(player.heading, Math.atan2(mx, mz), dt * 10);
  // jump / flap
  if (jumpQueued) {
    jumpQueued = false;
    if (player.onGround) { player.vel.y = rex ? 10 : riding ? 8 : 7.5; player.onGround = false; player.flaps = 0; sfx.jump(); }
    else if (!rex && player.flaps < 4) { player.vel.y = Math.max(player.vel.y, 5.5); player.flaps++; sfx.flap(); burst(player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 3, 0xffffff, { g: 2, speed: 2, life: 1.2, size: 0.1 }); }
  }
  const glide = !rex && !player.onGround && player.vel.y < 0 && (keys.has('Space')) ? 0.35 : 1;
  player.vel.y -= 22 * glide * dt; if (glide < 1) player.vel.y = Math.max(player.vel.y, -3);
  player.pos.addScaledVector(player.vel, dt);
  collide(player.pos, player.r, player.pos.y);
  const g = groundAt(player.pos.x, player.pos.z, player.pos.y);
  if (player.pos.y <= g) {
    if (!player.onGround && rex && player.vel.y < -6) { shake = 0.6; sfx.stomp(); stompRing(); }
    player.pos.y = g; player.vel.y = 0; player.onGround = true; player.flaps = 0;
  } else if (player.pos.y > g + 0.05) player.onGround = false;
  // model
  const hs = Math.hypot(player.vel.x, player.vel.z);
  player.phase += hs * dt * (rex ? 0.9 : 3);
  const model = rex ? player.rex : player.chicken, P = model.userData.parts;
  model.position.copy(player.pos); model.rotation.y = player.heading;
  if (riding) {
    riding.pos.copy(player.pos); riding.heading = player.heading; riding.obj.rotation.y = player.heading; animLegs(riding, hs, dt);
    player.chicken.position.y += 0.92; P.legL.rotation.x = 1.0; P.legR.rotation.x = 1.0;
  } else {
    const a = Math.sin(player.phase) * Math.min(0.8, hs * 0.15);
    P.legL.rotation.x = a; P.legR.rotation.x = -a;
  }
  if (P.wingL) { const f = player.onGround ? Math.sin(player.phase * 2) * 0.1 * Math.min(1, hs) : Math.sin(performance.now() / 50) * 0.9; P.wingL.rotation.z = -Math.abs(f) - 0.05; P.wingR.rotation.z = Math.abs(f) + 0.05; }
  if (rex) {
    P.tail.rotation.y = Math.sin(player.phase) * 0.25; P.armL.rotation.x = Math.sin(performance.now() / 120) * 0.4; P.armR.rotation.x = -P.armL.rotation.x;
    player.stepT += hs * dt; if (player.onGround && player.stepT > 3.2) { player.stepT = 0; sfx.stomp(); shake = Math.max(shake, 0.25); stompRing(); }
    player.rexT -= dt; stats.charge = REX_COST * Math.max(0, player.rexT / 30); if (player.rexT <= 0) endRex();
  }
}
function stompRing() { burst(player.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 14, [0x8d6e63, 0xa1887f], { speed: 5, up: 0.4, size: 0.25 }); }

function updateCamera(dt) {
  const rex = player.isRex, ride = player.riding ? 0.9 : 0;
  const tgt = player.pos.clone(); tgt.y += (rex ? 5 : 1.3) + ride;
  const dist = rex ? 15 : player.riding ? 7 : 6;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  camera.position.set(tgt.x - fx * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z - fz * Math.cos(pitch) * dist);
  if (camera.position.y < 0.4) camera.position.y = 0.4;
  const look = tgt.clone(); look.y += rex ? 1.8 : 0.8;
  camera.lookAt(look);
  if (shake > 0) { shake = Math.max(0, shake - dt * 1.5); camera.position.x += rand(-1, 1) * shake * 0.4; camera.position.y += rand(-1, 1) * shake * 0.4; }
  camera.updateMatrixWorld();
}

// ---------- respawn / loop ----------
let respawnT = 3;
function respawn(dt) {
  respawnT -= dt; if (respawnT > 0) return; respawnT = 2.5;
  for (const t of Object.keys(CFG)) {
    const n = entities.filter(e => e.type === t && (e.alive || e.type === 'dog')).length;
    if (n < CFG[t].max) spawn(t);
  }
}
let clock = performance.now(), hudScore = -1;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - clock) / 1000)); clock = now;
  try {
    updatePlayer(dt);
    for (const e of entities) if (e !== player.riding) updateEntity(e, dt);
    for (let i = entities.length - 1; i >= 0; i--) if (entities[i].remove) { scene.remove(entities[i].obj); entities.splice(i, 1); }
    updateCamera(dt); updateLaser(dt); updateAct(dt); respawn(dt);
    updateParticles(dt); updateProps(dt); updatePops(dt);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
    if (hudScore !== stats.score) { hudScore = stats.score; $('pts').textContent = stats.score.toLocaleString(); }
    $('meter').style.width = (stats.charge / REX_COST * 100).toFixed(1) + '%';
    const sc = $('score'); sc.classList.toggle('ready', stats.charge >= REX_COST && !player.isRex); sc.classList.toggle('rex', player.isRex);
    $('meterLabel').textContent = player.isRex ? `T-Rex ${Math.ceil(player.rexT)}s` : stats.charge >= REX_COST ? (isTouch ? 'READY: tap REX' : 'READY: press T') : 'T-Rex charge';
    $('bRex').classList.toggle('ready', stats.charge >= REX_COST && !player.isRex);
    renderObj();
    renderer.render(scene, camera);
  } catch (err) { stats.errors++; console.error(err); }
  requestAnimationFrame(frame);
}
updateCamera(0); requestAnimationFrame(frame);

// Test hooks for automated play-testing.
window.__chicken = {
  stats, player, entities, keys, get firing() { return firing; },
  setFire(v) { mouseFire = v; }, act(v) { actHeld = v; if (!v) actConsumed = false; }, jump() { jumpQueued = true; },
  fillRex() { stats.charge = REX_COST; }, rex: tryRex,
  aimAt(type) {
    const list = entities.filter(e => e.type === type && e.alive && e.state !== 'down');
    list.sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos));
    for (const e of list.slice(0, 5)) for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4, d = player.isRex ? 9 : e.type === 'car' ? 9 : 5;
      player.pos.set(e.pos.x + Math.sin(ang) * d, 0, e.pos.z + Math.cos(ang) * d); player.vel.set(0, 0, 0);
      if (collide(player.pos.clone(), player.r + 0.5, 0)) continue;
      yaw = Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z); player.heading = yaw;
      for (let p = -0.3; p <= 1.2; p += 0.02) { pitch = p; updateCamera(0); if (pick().e === e) return true; }
    }
    return false;
  },
  goTo(type) { const e = entities.find(x => x.type === type && x.alive); if (!e) return false; player.pos.set(e.pos.x + 1.2, 0, e.pos.z); return true; },
};
