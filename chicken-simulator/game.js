import { controls, tilt, motionIsRecent } from './controls.js';
// Chicken Simulator - a Lotion Studios LLC chaos sandbox prototype.
import * as THREE from './vendor/three.module.min.js';
import { makeRex, makeBuilding, makeTree, makeDustPile, makeChicken, mat, makeCourthouse, makeStorefront, makeBandstand, makeStarFountain, makeBarnardStatue, makeAnnex, makePecan, makeRubble, makeThrownFork, makeFurnace, makeRotisserie } from './models.js';
import { ENTITIES, QUANTITIES, SPAWNABLE } from './entities.js';
import { initAudio, toggleSound, setAudioPaused, sfx } from './sfx.js';
import { DIALOGUE as D, line } from './dialogue.js'; // every spoken line lives in dialogue.js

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

// ---------- world: the Glen Rose, Texas courthouse square (stylized) ----------
// From OpenStreetMap: the 1893 Somervell County Courthouse sits in the middle of the square and faces east;
// Vernon, Walnut, Barnard and Elm streets run around it, storefronts face in (Campbell Building, Palace Theatre,
// First National Bank, Talley Building...). The real grid is turned about 30 degrees; here it's squared up:
// +X = east, +Z = north. The four streets run on out of town as a # grid; a ring road loops at +-60.
const WORLD = 110;
const walls = []; // {minX,maxX,minZ,maxZ,h, bld?}
function flat(w, d, color, x, z, y = 0.02) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mat(color)); m.position.set(x, y, z); scene.add(m); return m;
}
const SQ = { lawn: 17, street: 22, row: 33.5, rowDepth: 9 }; // lawn half-size, street center line, storefront row center, row depth
flat(260, 260, 0x7cc35a, 0, 0, -0.02);
flat(38, 38, 0xcfc8b8, 0, 0, 0.0);                 // sidewalk around the lawn
flat(34, 34, 0x9ccf6a, 0, 0, 0.015);               // courthouse lawn
for (const s of [-60, 60]) { flat(130, 10, 0x3d3d3d, 0, s); flat(10, 130, 0x3d3d3d, s, 0); }
for (const s of [-SQ.street, SQ.street]) { flat(130, 10, 0x444444, 0, s, 0.025); flat(10, 130, 0x444444, s, 0, 0.025); }
for (let i = -56; i <= 56; i += 8) for (const s of [-SQ.street, SQ.street]) { flat(3, 0.3, 0xf2d43c, i, s, 0.05); flat(0.3, 3, 0xf2d43c, s, i, 0.05); }
for (const s of [-1, 1]) { flat(36, 3, 0xcfc8b8, 0, s * 28.5, 0.01); flat(3, 36, 0xcfc8b8, s * 28.5, 0, 0.01); } // sidewalks in front of the stores
function addWall(x, z, w, d, h) { const W = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h }; walls.push(W); return W; }

// destructible buildings: laser them (hp = seconds of chicken laser; the T-Rex does 3x), they darken and smoke,
// then crumble into rubble for points. resetGame() rebuilds them.
const BLD = ENTITIES.building;
const blds = [];
function addBuilding(g, x, z, w, d, h, o = {}) {
  g.position.set(x, 0, z); scene.add(g);
  const W = addWall(x, z, w, d, h);
  if (!o.hp) return W;
  const tint = []; // own copies of every material, so damage never tints another building that shares one
  g.traverse(m => { if (!m.isMesh) return; m.material = Array.isArray(m.material) ? m.material.map(q => q.clone()) : m.material.clone();
    for (const q of [].concat(m.material)) if (q.color) tint.push({ q, c: q.color.clone() }); });
  const b = { g, W, x, z, w, d, h, hp: o.hp, max: o.hp, pts: o.pts, name: o.name, tint, dead: false, fall: -1, rubble: null };
  W.bld = b; blds.push(b); return W;
}
const CHAR = new THREE.Color(0x2b2119);
function damageBuilding(b, amt, at) {
  if (b.dead || b.fall >= 0) return;
  b.hp -= amt; const k = Math.min(1, 1 - b.hp / b.max) * 0.65;
  for (const t of b.tint) t.q.color.copy(t.c).lerp(CHAR, k);
  if (Math.random() < 0.25) fxSprite('smoke', at.clone().add(new THREE.Vector3(rand(-0.4, 0.4), 0.3, rand(-0.4, 0.4))), { size: 0.7, up: 1.4 });
  if (b.hp <= 0) {
    b.fall = 0; walls.splice(walls.indexOf(b.W), 1); sfx.crumble(); shake = Math.max(shake, 0.5);
    addScore(b.pts, new THREE.Vector3(b.x, b.h + 1, b.z), b.name + ' WRECKED!', 'big'); bump('bldg');
    if (Math.random() < 0.6) chickenSay(line(D.chicken.wrecked), true);
  }
}
function updateBuildings(dt) {
  for (const b of blds) {
    if (b.fall < 0 || b.dead) continue;
    b.fall += dt; const k = Math.min(1, b.fall / 1.3);
    b.g.scale.y = Math.max(0.02, 1 - k * k); b.g.rotation.z = Math.sin(b.fall * 30) * 0.02 * (1 - k);
    if (Math.random() < dt * 30) burst(new THREE.Vector3(b.x + rand(-b.w / 2, b.w / 2), rand(0.3, b.h * (1 - k) + 0.5), b.z + rand(-b.d / 2, b.d / 2)), 2, [0x9a948c, 0xbdb6ab, 0x8e7f6f], { speed: 3, size: 0.35, life: 1.3 });
    if (Math.random() < dt * 12) fxSprite('smoke', new THREE.Vector3(b.x + rand(-b.w / 2, b.w / 2), rand(0.5, 2), b.z + rand(-b.d / 2, b.d / 2)), { size: rand(1, 1.8), up: 1.5, life: 2 });
    if (k >= 1) { b.dead = true; b.g.visible = false; b.rubble = makeRubble(b.w, b.d); b.rubble.position.set(b.x, 0, b.z); scene.add(b.rubble); }
  }
}
function restoreBuildings() {
  for (const b of blds) {
    if (b.rubble) { scene.remove(b.rubble); b.rubble = null; }
    if (!walls.includes(b.W)) walls.push(b.W);
    b.hp = b.max; b.dead = false; b.fall = -1; b.g.visible = true; b.g.scale.y = 1; b.g.rotation.z = 0;
    for (const t of b.tint) t.q.color.copy(t.c);
  }
}

// the courthouse (faces east) and the square
{ const g = makeCourthouse(16, 11, 8); addBuilding(g, 0, 0, 11, 16, 8, { hp: BLD.courthouse.hp, pts: BLD.courthouse.pts, name: 'COURTHOUSE' }); addWall(6.1, 0, 1.2, 4, 3.2); }
{ const g = makeAnnex(); g.rotation.y = -Math.PI / 4; g.position.set(10.5, 0, -12); scene.add(g); addWall(10.5, -12, 6, 6, 3.6); } // the 1985 annex, faces southeast
{ const g = makeBandstand(); g.position.set(-10, 0, 12); scene.add(g); addWall(-10, 12, 5, 5, 0.5); }
{ const g = makeStarFountain(); g.position.set(12.5, 0, 1); scene.add(g); addWall(12.5, 1, 4, 4, 0.6); }
{ const g = makeBarnardStatue(); g.rotation.y = Math.PI / 2; g.position.set(12.5, 0, -6.5); scene.add(g); addWall(12.5, -6.5, 1.6, 2.6, 2.9); }
// pecan trees on the west side of the square, where the farmers set up
function pecanAt(x, z, s) { const t = makePecan(s); t.position.set(x, 0, z); scene.add(t); addWall(x, z, 0.6 * s, 0.6 * s, 3.5 * s); }
for (const z of [-14, -8, -2, 4]) pecanAt(-14, z, rand(0.9, 1.1));
// storefront rows facing in, with alleys (gaps) between some. [width, height, color, sign, awning, destructible]
const ROWS = {
  east:  [[7, 6, 0xb5651d, 'CAMPBELL BLDG', 0x2e7d32, 1], [3], [6, 5.5, 0xc9b79c, 'PALACE THEATRE', 0xb03a2e, 0], [6, 5, 0x9a7b5a, 'FEED & SEED', 0xd9a62e, 1], [3], [7, 6.5, 0xa0522d, 'HARDWARE', 0x2f5a8a, 0]],
  south: [[8, 7, 0xd9c8a9, 'FIRST NATIONAL BANK', null, 1], [3], [6, 5, 0xb5651d, 'DINER', 0xc62828, 0], [6, 5.5, 0x8e7f6f, 'BOOTS & SADDLES', 0x6d4c41, 1], [3], [6, 5, 0xcf8f6d, 'ANTIQUES', 0x00838f, 0]],
  north: [[7, 6, 0xc9b79c, 'TALLEY BLDG', null, 0], [3], [6, 5, 0xa3b18a, 'BAKERY', 0xf48fb1, 1], [3], [6, 5.5, 0xb5651d, 'BARBER', 0x1565c0, 0], [3], [6, 6, 0x9aa5b1, 'GENERAL STORE', 0x2e7d32, 1]],
  west:  [[7, 5.5, 0xcf8f6d, 'TITLE CO.', null, 0], [3], [6, 5, 0xd9c8a9, 'CAFE', 0xef6c00, 1], [6, 6, 0xa0522d, 'LODGE', null, 0], [3], [7, 5, 0x8e7f6f, 'BOOKS', 0x6a1b9a, 1]],
};
const SIDES = { north: [0, 1, Math.PI], south: [0, -1, 0], east: [1, 0, -Math.PI / 2], west: [-1, 0, Math.PI / 2] }; // outward normal x, z; rotation so the front faces the square
for (const [side, list] of Object.entries(ROWS)) {
  const [nx, nz, ry] = SIDES[side], total = list.reduce((a, r) => a + r[0], 0); let u = -total / 2;
  for (const r of list) {
    const [w, h, color, sign, awn, hp] = r; const mid = u + w / 2; u += w; if (!h) continue;
    const g = makeStorefront(w, h, SQ.rowDepth, color, sign, awn); g.rotation.y = ry;
    const x = nx ? nx * SQ.row : mid, z = nz ? nz * SQ.row : mid;
    addBuilding(g, x, z, nx ? SQ.rowDepth : w, nx ? w : SQ.rowDepth, h, hp ? { hp: BLD.store.hp, pts: BLD.store.pts, name: sign } : {});
  }
}
{ const barn = makeBuilding(14, 8, 10); barn.position.set(85, 0, 82); barn.children[0].material[0] = mat(0xb03a2e); scene.add(barn); addWall(85, 82, 14, 10, 8); }
// the cow pasture (QUANTITIES.cow.area), a split-rail fence you can hop
{ const [x0, x1, z0, z1] = QUANTITIES.cow.area, post = mat(0x8b6a43);
  const rail = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), post); m.position.set(x, 0.9, z); scene.add(m); const m2 = m.clone(); m2.position.y = 0.5; scene.add(m2); };
  rail((x0 + x1) / 2, z0, x1 - x0, 0.12); rail((x0 + x1) / 2, z1, x1 - x0, 0.12); rail(x0, (z0 + z1) / 2, 0.12, z1 - z0); rail(x1, (z0 + z1) / 2, 0.12, z1 - z0);
  flat(x1 - x0, z1 - z0, 0x8fc65e, (x0 + x1) / 2, (z0 + z1) / 2, 0.01); }
// the corner nook: a little L of brick wall where scared humans huddle (behind the stores, southwest)
const NOOK = { x: -40, z: -46 };
function brick(x, z, w, d, h) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0xa0522d)); m.position.set(x, h / 2, z); scene.add(m); addWall(x, z, w, d, h); }
brick(NOOK.x - 3.5, NOOK.z, 7, 0.5, 2.4); brick(NOOK.x, NOOK.z + 3.25, 0.5, 7, 2.4);
function treeAt(x, z, s) { const t = makeTree(s); t.position.set(x, 0, z); scene.add(t); addWall(x, z, 0.6 * s, 0.6 * s, 4.3 * s); }
const onStreet = (x, z, m = 2) => [-SQ.street, SQ.street, -60, 60].some(s => Math.abs(x - s) < 5 + m || Math.abs(z - s) < 5 + m);
for (let i = 0, n = 0; i < 200 && n < 16; i++) { // yard trees in the corner blocks
  const x = rand(29, 54) * (Math.random() < 0.5 ? -1 : 1), z = rand(29, 54) * (Math.random() < 0.5 ? -1 : 1);
  if (onStreet(x, z) || Math.abs(z - ENTITIES.track.z) < 5 || Math.hypot(x - NOOK.x + 3, z - NOOK.z - 3) < 7) continue;
  treeAt(x, z, rand(0.8, 1.2)); n++;
}
for (let i = 0; i < 40; i++) {
  let x = rand(-105, 105), z = rand(-105, 105);
  if (Math.abs(x) < 70 && Math.abs(z) < 70) continue;
  if (Math.abs(x - 85) < 12 && Math.abs(z - 82) < 10) continue;
  { const [x0, x1, z0, z1] = QUANTITIES.cow.area; if (x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3) continue; }
  if (Math.abs(z - ENTITIES.track.z) < 5) continue; // keep the rails clear
  treeAt(x, z, rand(0.9, 1.6));
}
// the train track, behind the north row of stores, running out of town both ways
const trackObj = ENTITIES.track.make(ENTITIES.track.length); trackObj.position.set(0, 0, ENTITIES.track.z); scene.add(trackObj);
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
function spawnNear(min, max, margin = 1.5) {
  for (let i = 0; i < 60; i++) {
    const a = rand(-Math.PI, Math.PI), d = rand(min, max), x = clamp(player.pos.x + Math.sin(a) * d, -100, 100), z = clamp(player.pos.z + Math.cos(a) * d, -100, 100);
    if (walls.some(b => x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin)) continue;
    return new THREE.Vector3(x, 0, z);
  }
  return freeSpot(min);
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
function popup(text, pos, cls = '', life, follow) {
  const el = document.createElement('div'); el.className = 'pop ' + cls; el.textContent = text; popLayer.appendChild(el);
  const rec = { el, pos: (pos || follow.v).clone(), t: 0, life: life ?? (cls.includes('say') ? 1.8 : 1.1), follow };
  pops.push(rec);
  if (pops.length > 40) { const i = pops.findIndex(p => !p.keep); if (i >= 0) { pops[i].el.remove(); pops.splice(i, 1); } }
  return rec;
}
const projV = new THREE.Vector3();
// speech bubbles never pile up flush like a titlebar: each one that overlaps an older bubble slides up above it, with a gap
const POP_GAP = 8;
function updatePops(dt) {
  const placed = [];
  for (let i = 0; i < pops.length; i++) {
    const p = pops[i]; p.t += dt; if (p.follow) p.pos.copy(p.follow.v).y += p.follow.dy; else p.pos.y += dt * 1.4;
    if (p.t > p.life) { p.el.remove(); pops.splice(i, 1); i--; continue; }
    projV.copy(p.pos).project(camera);
    if (projV.z > 1) { p.el.style.opacity = 0; continue; }
    const x = (projV.x + 1) / 2 * innerWidth; let y = (1 - projV.y) / 2 * innerHeight;
    if (/\b(say|tag)\b/.test(p.el.className)) {
      if (!p.w) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; }
      let want = y;
      for (let moved = true, n = 0; moved && n < 12; n++) { // push up past every bubble it overlaps
        moved = false;
        for (const r of placed) if (Math.abs(x - r.x) < (p.w + r.w) / 2 + POP_GAP && Math.abs(want - r.y) < (p.h + r.h) / 2 + POP_GAP) { want = r.y - (p.h + r.h) / 2 - POP_GAP; moved = true; }
      }
      p.oy = p.oy == null ? want - y : p.oy + (want - y - p.oy) * Math.min(1, dt * 14); // ease, so bubbles glide instead of jumping
      y += p.oy; placed.push({ x, y: want, w: p.w, h: p.h });
    }
    p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    p.el.style.opacity = String(Math.min(1, (p.life - p.t) * 3));
  }
}
let toastT = 0;
function toast(t, dur = 1.6) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; toastT = dur; }
function flash() { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); }

// ---------- score / objectives ----------
const REX_COST = 1200;
const REX_EAT_TIME = 0.45; let rexBite = 0; // seconds a person takes to go down the T-Rex's throat
const stats = { score: 0, charge: 0, trash: 0, chicken: 0, cat: 0, human: 0, car: 0, ride: 0, rex: 0, dogsTrained: 0, errors: 0,
  roasted: 0, loot: 0, lootPts: 0, abducted: 0, popcorn: 0, derails: 0, poopSteps: 0, pokes: 0, bldg: 0, cow: 0, bob: 0, pecked: 0, forkHits: 0, frozen: 0 };
const OBJ = [
  { k: 'trash', n: 5, label: 'Trash cans trashed' }, { k: 'chicken', n: 5, label: 'Rival chickens poofed' },
  { k: 'bldg', n: 2, label: 'Buildings wrecked' }, { k: 'human', n: 5, label: 'Humans roasted' },
  { k: 'car', n: 3, label: 'Cars disabled' }, { k: 'ride', n: 1, label: 'Ride a dog of war' }, { k: 'rex', n: 1, label: 'Become the T-Rex' },
];
let objHTML = '', allDone = false;
function renderObj() {
  const h = OBJ.map(o => { const v = Math.min(stats[o.k], o.n); return `<li class="${v >= o.n ? 'done' : ''}">${o.label} ${o.n > 1 ? v + '/' + o.n : ''}</li>`; }).join('');
  if (h !== objHTML) { objHTML = h; $('objList').innerHTML = h; }
  if (!allDone && OBJ.every(o => stats[o.k] >= o.n)) { allDone = true; toast('TOWN CONQUERED', 3); sfx.ding(); }
}
// on-screen scorecard (and the same numbers on the game-over screen)
const CARD = [['roasted', 'Roasted'], ['loot', 'Loot'], ['abducted', 'Rescued'], ['popcorn', 'Popped'], ['derails', 'Trains'], ['bldg', 'Wrecked']];
let cardHTML = '';
function cardMarkup() { return CARD.map(([k, l]) => `<span>${l}</span><b data-k="${k}">${stats[k].toLocaleString()}</b>`).join(''); }
function renderCard() { const h = cardMarkup(); if (h !== cardHTML) { cardHTML = h; $('card').innerHTML = h; } }
function bump(k) { const o = OBJ.find(x => x.k === k); stats[k]++; if (o && stats[k] === o.n) { sfx.ding(); popup('OBJECTIVE!', player.pos.clone().add(new THREE.Vector3(0, 3, 0)), 'big'); } }
function addScore(pts, pos, label, cls = '') {
  stats.score += pts; if (!player.isRex) stats.charge = Math.min(REX_COST, stats.charge + pts);
  popup(`${label} +${pts}`, pos, cls);
}

// ---------- player ----------
const player = {
  pos: new THREE.Vector3(10, 0, 10), vel: new THREE.Vector3(), heading: Math.PI / 4, onGround: true, flaps: 0,
  r: 0.45, isRex: false, rexT: 0, riding: null, phase: 0, knockCD: 0, stepT: 0,
  hp: ENTITIES.player.hp, hurtT: 99, frozenT: 0, // health meter; seconds since the last hit; Lucky's stop-motion ray
};
player.chicken = ENTITIES.player.make(); scene.add(player.chicken);
// (the cyborg chicken's laser eye is already glowing red; the other eye stays a normal chicken eye)
player.rex = makeRex(); player.rex.visible = false; scene.add(player.rex);
let yaw = Math.PI / 4 + Math.PI, pitch = 0.25; yaw = Math.PI / 4;

// ---------- entities ----------
const entities = [];
// CFG = one merged row per world entity, built from the ENTITIES + QUANTITIES tables in entities.js
const CFG = Object.fromEntries([...SPAWNABLE, 'holder'].map(t => [t, { ...ENTITIES[t], ...QUANTITIES[t] }]));
const LOOPS = [
  [[62.5, -62.5], [62.5, 62.5], [-62.5, 62.5], [-62.5, -62.5]],
  [[57.5, 57.5], [57.5, -57.5], [-57.5, -57.5], [-57.5, 57.5]],
  [[24.5, -24.5], [24.5, 24.5], [-24.5, 24.5], [-24.5, -24.5]], // around the courthouse square, both ways
  [[19.5, 19.5], [19.5, -19.5], [-19.5, -19.5], [-19.5, 19.5]],
];
let carN = 0;
// the asphalt the cars may use (matches the road slabs drawn in the world section): ring road at +-60, square streets at +-22, all 10 wide
const ROADS = [[-65, 65, 55, 65], [-65, 65, -65, -55], [55, 65, -65, 65], [-65, -55, -65, 65], // [minX, maxX, minZ, maxZ]: ring road
  [-65, 65, 17, 27], [-65, 65, -27, -17], [17, 27, -65, 65], [-27, -17, -65, 65]];                      // the square's four streets
const CAR_EDGE = 1.1; // keep the body this far inside the road edge
function keepOnRoad(p) { // snap a car back onto the nearest bit of road, so it never cuts across the grass
  let bx = p.x, bz = p.z, bd = Infinity;
  for (const [x0, x1, z0, z1] of ROADS) {
    const x = clamp(p.x, x0 + CAR_EDGE, x1 - CAR_EDGE), z = clamp(p.z, z0 + CAR_EDGE, z1 - CAR_EDGE), d = (x - p.x) ** 2 + (z - p.z) ** 2;
    if (d < bd) { bd = d; bx = x; bz = z; } if (d === 0) break;
  }
  p.x = bx; p.z = bz;
}
function spawn(type, pos) {
  const c = CFG[type], obj = c.make(); obj.rotation.order = 'YXZ';
  const e = { type: c.base || type, kind: type, obj, pos: obj.position, r: c.r, hp: c.hp, h: obj.userData.height, alive: true, remove: false, state: 'ok', t: 0, st: 0,
    heading: rand(-Math.PI, Math.PI), phase: rand(0, 6), vel: new THREE.Vector3(), target: null, pause: 0, sayCD: rand(3, 10), atkCD: 0 };
  if (type === 'car') {
    e.loop = LOOPS[carN++ % LOOPS.length]; let wi = Math.floor(rand(0, 4));
    for (let k = 0; k < 4; k++) { const w = e.loop[(wi + k) % 4]; if (Math.hypot(w[0] - player.pos.x, w[1] - player.pos.z) > 25) { wi = (wi + k) % 4; break; } }
    const w = e.loop[wi]; e.pos.set(w[0], 0, w[1]); e.wi = (wi + 1) % 4;
    const n = e.loop[e.wi]; e.heading = Math.atan2(n[0] - w[0], n[1] - w[1]); e.speed = rand(8, 12);
  } else e.pos.copy(pos || (c.area ? new THREE.Vector3(rand(c.area[0] + 2, c.area[1] - 2), 0, rand(c.area[2] + 2, c.area[3] - 2)) : c.spawnRange ? spawnNear(...c.spawnRange) : freeSpot(type === 'trash' ? 0 : 30)));
  obj.rotation.y = e.heading; scene.add(obj); entities.push(e); return e;
}
const rollSpawn = t => Math.random() < QUANTITIES[t].spawnChance;
const HUDDLE_SPOTS = [[-0.9, 0.9], [-1.8, 0.9], [-0.9, 1.8], [-1.8, 1.8], [-2.7, 0.9], [-0.9, 2.7]];
function spawnHuddle() {
  for (let i = 0; i < QUANTITIES.human.huddle; i++) {
    const [dx, dz] = HUDDLE_SPOTS[i % HUDDLE_SPOTS.length];
    const e = spawn('human', new THREE.Vector3(NOOK.x + dx + rand(-0.15, 0.15), 0, NOOK.z + dz + rand(-0.15, 0.15))); e.huddle = true;
  }
}
// spots for the guaranteed friends near the spawn point, used by QUANTITIES[type].nearSpawn
const NEAR_SPAWN = { dog: [[14, 16]], trash: [[16, 9], [5, 14]], chicken: [[7, 17]], minion: [[12, 13], [8, 13]] };
const STROLL_SPOTS = [[18, 14], [14, 20], [20, 20]];
function initWorld() {
  for (const t of SPAWNABLE) {
    const q = QUANTITIES[t];
    for (let i = 0; i < q.start; i++) spawn(t);
    if (!q.start && q.spawnChance < 1 && rollSpawn(t)) spawn(t); // the once-per-round roll for rare things
    (NEAR_SPAWN[t] || []).slice(0, q.nearSpawn || 0).forEach(([x, z]) => spawn(t, new THREE.Vector3(x, 0, z)));
  }
  for (let i = 0; i < QUANTITIES.human.strollers; i++) { const [x, z] = STROLL_SPOTS[i % STROLL_SPOTS.length]; spawn('human', new THREE.Vector3(x, 0, z)).stroller = true; }
  spawnHuddle();
  if (/[?&]a[sz]riel\b/.test(location.search) && !entities.some(e => e.type === 'blackcat')) spawn('blackcat', new THREE.Vector3(player.pos.x + 7 * Math.sin(Math.PI / 4), 0, player.pos.z + 7 * Math.cos(Math.PI / 4)));
}
initWorld();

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
    const pp = e.type === 'human' && Math.random() < 0.35 ? nearPoop(e, 16) : null;
    e.target = pp ? { x: pp.obj.position.x, z: pp.obj.position.z } : { x: clamp(e.pos.x + rand(-15, 15), -100, 100), z: clamp(e.pos.z + rand(-15, 15), -100, 100) };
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
const sayAt = (e, text, dy = 2.3, life) => popup(text, e.pos.clone().add(new THREE.Vector3(0, dy, 0)), 'say', life);
// the chicken's own speech bubble, riding above its head
let chickCD = 0, chatterT = rand(9, 15);
function chickenSay(text, force = false, life = 2.2) {
  if (!text || (!force && chickCD > 0) || ending) return null;
  chickCD = 1.4; return popup(text, null, 'say chick', life, { v: player.pos, dy: player.isRex ? 6.5 : 1.9 });
}
let joke = null, cadence = null, sprintT = 0, cadenceCD = rand(20, 35);
const CADENCE_BEAT = 1.9; // seconds per cadence line
function stopCadence() { if (cadence) { cadence.rec.t = cadence.rec.life; cadence = null; } } // drops the box too
function startCadence() {
  const L = D.chicken.cadence, rec = popup('', null, 'say chick cadence', L.length * CADENCE_BEAT + 0.6, { v: player.pos, dy: player.isRex ? 6.5 : 2.6 });
  const lines = L.map((t, k) => { const d = document.createElement('div'); d.textContent = t; if (k === 0) d.className = 'now'; rec.el.appendChild(d); return d; });
  cadence = { i: 0, t: 0, rec, lines };
}
function updateChatter(dt) {
  chickCD -= dt; cadenceCD -= dt; if (ending || !started || standoff || bust) return;
  // the joke: setup, a beat, then the punchline
  if (joke && (joke.t -= dt) <= 0) { chickenSay(joke.punch, true, 3); joke = null; chatterT = rand(14, 24); return; }
  // the running cadence: after a few seconds of sprinting, now and then, one line at a time
  const sprinting = !player.isRex && !player.riding && Math.hypot(player.vel.x, player.vel.z) > 7;
  sprintT = sprinting ? sprintT + dt : 0;
  if (cadence) { // one big box with the whole verse; each line lights up on its beat, starting with the Foghorn Leghorn line
    const L = D.chicken.cadence; cadence.t += dt; chickCD = 1.4;
    const i = Math.min(L.length - 1, Math.floor(cadence.t / CADENCE_BEAT));
    if (i !== cadence.i) { cadence.i = i; cadence.lines.forEach((el, k) => { el.className = k < i ? 'sung' : k === i ? 'now' : ''; }); }
    if (cadence.t >= L.length * CADENCE_BEAT) { cadence = null; cadenceCD = rand(45, 75); chatterT = rand(10, 16); }
    return;
  }
  if (!joke && sprintT > 2.5 && cadenceCD <= 0) { startCadence(); return; }
  if (joke || (chatterT -= dt) > 0) return;
  chatterT = rand(14, 24);
  const car = entities.find(e => e.type === 'car' && e.alive && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 12);
  if (!car && Math.random() < 0.35) { if (chickenSay(D.chicken.jokeSetup, false, 2)) joke = { punch: line(D.chicken.jokes), t: 2.2 }; return; }
  chickenSay(line(car ? D.chicken.nearCar : D.chicken.idle));
}

function kill(e, how) {
  if (!e.alive || e.type === 'dog' || e.type === 'blackcat' || e.type === 'steve' || e.type === 'holder' || e.type === 'minion') return;
  if (e.type === 'cow') cowLines();
  e.alive = false; const c = center(e), up = c.clone().add(new THREE.Vector3(0, 1, 0));
  if (how === 'stomp' && e.type === 'human' && player.isRex) { // the T-Rex eats people: lift into the jaw, chomp (updateEntity 'eaten')
    e.state = 'eaten'; e.st = REX_EAT_TIME; e.from = e.pos.clone(); rexBite = REX_EAT_TIME; sfx.scream();
    addScore(CFG[e.kind].pts, up, 'EATEN!', 'big'); bump('human'); humanDown(e); return;
  }
  if (how === 'stomp' && e.type !== 'car') {
    e.state = 'pancake'; e.st = 0.9; e.obj.scale.y = 0.08; sfx.stomp();
    addScore(CFG[e.kind].pts, up, 'SQUASHED!', 'big'); bump(e.type); if (e.type === 'human') humanDown(e); return;
  }
  switch (e.type) {
    case 'trash': {
      const lid = e.obj.userData.parts.lid; scene.attach(lid);
      props.push({ mesh: lid, vel: new THREE.Vector3(rand(-3, 3), rand(8, 11), rand(-3, 3)), spin: rand(6, 12), life: 6 });
      burst(c, 26, [0x7f8c8d, 0x95a5a6, 0x6fcf97, 0xf2c94c, 0xffffff, 0x8d6e63], { speed: 6, size: 0.18 });
      e.remove = true; sfx.clang(); addScore(CFG.trash.pts, up, 'TRASHED!'); bump('trash'); break;
    }
    case 'chicken':
      burst(c, 30, [0xffffff, 0xf3e5c0, 0xffa51f], { speed: 4, g: 2, life: 1.8, size: 0.14 });
      e.remove = true; sfx.poof(); sfx.cluck(); addScore(CFG.chicken.pts, up, 'POOF!'); bump('chicken'); break;
    case 'cat':
      e.state = 'launched'; e.st = 2.2; setMats(e, mat(0x222222)); e.vel.set(rand(-4, 4), 13, rand(-4, 4));
      burst(c, 12, 0x555555, { speed: 3 }); sfx.meow(); addScore(CFG.cat.pts, up, line(D.cat.launched)); bump('cat'); break;
    case 'human':
      if (e.kind === 'bob') { // Farmer Bob gets knocked flying, hat and all; back after QUANTITIES.bob.respawnDelay
        e.state = 'launched'; e.st = 1.8; e.vel.set(rand(-5, 5), 12, rand(-5, 5)); sfx.boing(); stats.bob++;
        popup(line(D.bob.down), up.clone().add(new THREE.Vector3(0, 0.6, 0)), 'say'); addScore(CFG.bob.pts, up, 'FARMER BOB DOWN!', 'big'); break;
      }
      e.state = 'dusting'; e.st = 0.8; setMats(e, mat(0x9a948c)); sfx.poof();
      if (Math.random() < 0.6) popup(line(D.human.roasted), up.clone().add(new THREE.Vector3(0, 0.6, 0)), 'say');
      else if (Math.random() < 0.3) chickenSay(line(D.chicken.roast));
      addScore(CFG[e.kind].pts, up, how === 'peck' ? 'PECKED!' : 'ROASTED!'); bump('human'); humanDown(e); break;
    case 'cow':
      e.state = 'toasted'; e.st = 1.3; setMats(e, mat(0x4a2a14)); sfx.moo(); sfx.poof();
      addScore(CFG.cow.pts, up, 'TOASTED!'); bump('cow'); break;
    case 'car':
      e.state = 'disabled'; e.vel.set(0, how === 'stomp' ? 0 : 7, 0); e.spinX = how === 'stomp' ? 0 : rand(-1.5, 1.5);
      e.obj.userData.parts.bodyMat.color.multiplyScalar(0.35); if (how === 'stomp') e.obj.scale.y = 0.45;
      burst(c, 30, [0xff7b00, 0xffd000, 0x444444], { speed: 7, size: 0.25 }); sfx.boom();
      addScore(CFG.car.pts, up, how === 'stomp' ? 'CRUNCHED!' : 'DISABLED!', 'big'); bump('car'); e.deadT = 45; break;
  }
}
function popcornHuman(e) {
  if (!e.alive || e.type !== 'human') return;
  e.alive = false; e.state = 'launched'; e.st = 1.4; e.popcorn = true; setMats(e, mat(0xfff3c4));
  e.vel.set(rand(-5, 5), rand(9, 14), rand(-5, 5)); sfx.poof();
  const up = center(e).add(new THREE.Vector3(0, 1, 0));
  if (Math.random() < 0.4) popup(line(D.human.popcorn), up.clone().add(new THREE.Vector3(0, 0.6, 0)), 'say');
  addScore(ENTITIES.cornStrike.pts, up, 'POPCORNED!'); bump('human'); stats.popcorn++; humanDown(e);
}
// a human was defeated (roasted, squashed or popcorned): count it and drop shiny loot
function humanDown(e) {
  stats.roasted++;
  const Q = QUANTITIES.loot;
  if (Math.random() < Q.spawnChance) dropLoot(e.pos);
  if (Math.random() < Q.bonusChance) dropLoot(e.pos);
}

// ---------- shiny loot ----------
const loot = [];
function pickKind() {
  const ks = ENTITIES.loot.kinds, tot = ks.reduce((a, k) => a + k.weight, 0); let r = Math.random() * tot;
  for (const k of ks) if ((r -= k.weight) < 0) return k; return ks[0];
}
function dropLoot(pos, kindId) {
  const Q = QUANTITIES.loot; if (loot.length >= Q.max) { scene.remove(loot[0].obj); loot.shift(); }
  const k = kindId ? ENTITIES.loot.kinds.find(x => x.id === kindId) : pickKind(), obj = ENTITIES.loot.make(k.id);
  const a = rand(0, 6.28), d = rand(0.6, 1.6), x = pos.x + Math.sin(a) * d, z = pos.z + Math.cos(a) * d;
  obj.position.set(x, 0, z); obj.rotation.y = rand(0, 6); scene.add(obj);
  const L = { obj, kind: k, t: 0, hop: 0.6 }; loot.push(L); return L;
}
function updateLoot(dt) {
  const Q = QUANTITIES.loot, R = ENTITIES.loot.pickRadius + (player.isRex ? 1.6 : 0);
  for (let i = loot.length - 1; i >= 0; i--) {
    const L = loot[i], o = L.obj, sp = o.userData.parts.spin; L.t += dt;
    sp.rotation.y += dt * 3; sp.position.y = 0.45 + Math.sin(L.t * 3) * 0.08 + Math.max(0, L.hop - L.t) * 2.2;
    if (Math.random() < dt * 2.5) burst(o.position.clone().add(new THREE.Vector3(rand(-0.2, 0.2), 0.7, rand(-0.2, 0.2))), 1, [0xffffff, 0xfff3a0], { g: -1, speed: 0.5, size: 0.07, life: 0.6 });
    if (Q.life - L.t < 5) o.visible = Math.floor(L.t * 6) % 2 === 0;
    if (L.t > Q.life) { scene.remove(o); loot.splice(i, 1); continue; }
    if (ending || L.t < 0.4) continue;
    if (Math.hypot(o.position.x - player.pos.x, o.position.z - player.pos.z) < R && player.pos.y < 2.5) collectLoot(i);
  }
}
function collectLoot(i) {
  const L = loot[i]; scene.remove(L.obj); loot.splice(i, 1);
  stats.loot++; stats.lootPts += L.kind.pts; sfx.coin();
  burst(L.obj.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 14, [0xffd34d, 0xffffff, 0xfff3a0], { speed: 3, size: 0.1, life: 0.8 });
  addScore(L.kind.pts, player.pos.clone().add(new THREE.Vector3(0, 2.6, 0)), L.kind.name.toUpperCase());
  chickenSay(line(D.chicken.loot), true, 1.8);
}

// ---------- chicken poop ----------
const poops = [];
let poopT = rand(...QUANTITIES.poop.every);
function dropPoop(pos) {
  const Q = QUANTITIES.poop; if (poops.length >= Q.max) { scene.remove(poops[0].obj); poops.shift(); }
  const obj = ENTITIES.poop.make(), p = pos || player.pos, back = player.heading + Math.PI;
  obj.position.set(p.x + Math.sin(back) * 0.5, 0, p.z + Math.cos(back) * 0.5); obj.rotation.y = rand(0, 6); scene.add(obj);
  const pp = { obj, t: 0, steps: 0 }; poops.push(pp); sfx.plop(); return pp;
}
function updatePoop(dt) {
  const Q = QUANTITIES.poop, E = ENTITIES.poop;
  // the chicken goes now and then while it walks around
  if (started && !ending && !player.isRex && !player.riding && player.onGround && Math.hypot(player.vel.x, player.vel.z) > 1 && (poopT -= dt) <= 0) { poopT = rand(...Q.every); dropPoop(); }
  for (let i = poops.length - 1; i >= 0; i--) {
    const pp = poops[i]; pp.t += dt;
    if (pp.t > Q.life) { scene.remove(pp.obj); poops.splice(i, 1); continue; }
    for (const o of entities) {
      if (o.type !== 'human' || !o.alive || o.huddle || (o.state !== 'ok' && o.state !== 'panic')) continue;
      if ((o.poopCD || 0) > simT) continue;
      if (Math.hypot(o.pos.x - pp.obj.position.x, o.pos.z - pp.obj.position.z) > E.r + o.r) continue;
      poopStep(o, pp);
    }
  }
}
function poopStep(o, pp) {
  o.poopCD = simT + QUANTITIES.poop.stepCooldown;
  o.state = 'stunned'; o.st = 1.1; pp.steps++; pp.obj.scale.y = Math.max(0.35, 1 - pp.steps * 0.3); sfx.splat();
  burst(pp.obj.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 8, [0x6b4a2b, 0x8a6a45], { speed: 2.5, size: 0.09 });
  stats.poopSteps++; addScore(ENTITIES.poop.pts, o.pos.clone().add(new THREE.Vector3(0, 2.9, 0)), 'SPLAT!');
  sayAt(o, line(D.human.poopStep));
  if (Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z) < 60) chickenSay(line(D.chicken.poopStep), true);
}
// sometimes a strolling human just wanders right over to the nearest poop. They never learn.
function nearPoop(e, maxD) { let b = null, bd = maxD; for (const pp of poops) { const d = Math.hypot(pp.obj.position.x - e.pos.x, pp.obj.position.z - e.pos.z); if (d < bd) { bd = d; b = pp; } } return b; }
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
  if (e.state === 'eaten') { // rising into the T-Rex's mouth, shrinking, then chomp
    e.st -= dt; const k = 1 - Math.max(0, e.st) / REX_EAT_TIME;
    const mouth = player.rex.userData.parts.head.localToWorld(new THREE.Vector3(0, -0.4, 1.4)); mouth.y -= e.h * 0.5;
    e.pos.lerpVectors(e.from, mouth, Math.min(1, k * 1.3)); e.obj.scale.setScalar(Math.max(0.15, 1 - k * 0.8));
    const P = e.obj.userData.parts; if (P && P.armL) { P.armL.rotation.x = P.armR.rotation.x = -2.8; if (P.legL) { P.legL.rotation.x = Math.sin(k * 40) * 0.7; P.legR.rotation.x = -P.legL.rotation.x; } }
    if (e.st <= 0) { burst(center(e), 14, [0x9a2a1a, 0xc69a72, 0x5a3a1c], { speed: 3, size: 0.14 }); sfx.chomp(); shake = Math.max(shake, 0.2); e.remove = true; }
    return;
  }
  if (e.state === 'toasted') { // a lasered cow: charred, smoking, then gone
    e.st -= dt; if (Math.random() < dt * 8) fxSprite('smoke', center(e).add(new THREE.Vector3(rand(-0.5, 0.5), 0.6, rand(-0.5, 0.5))), { size: 0.8, up: 1.3 });
    if (e.st <= 0) { burst(center(e), 18, [0x4a2a14, 0x2b1a0c, 0x9a948c], { speed: 3 }); e.remove = true; } return;
  }
  if (e.state === 'dusting') {
    e.st -= dt; e.obj.scale.y = Math.max(0.05, e.st / 0.8); burst(center(e), 2, [0x9a948c, 0xbdb6ab], { speed: 1.5, g: -1, life: 1.5, spread: 0.4 });
    if (e.st <= 0) { dustPile(e.pos); e.remove = true; } return;
  }
  if (e.state === 'launched') {
    e.st -= dt; e.vel.y -= 18 * dt; e.pos.addScaledVector(e.vel, dt); e.obj.rotation.x += dt * 12;
    if (e.pos.y < 0) { e.pos.y = 0; e.vel.y = Math.abs(e.vel.y) * 0.4; }
    if (e.st <= 0) { if (e.popcorn) burst(center(e), 26, [0xffffff, 0xfff6d5, 0xffe08a], { speed: 5, size: 0.22, life: 1.4 }); else burst(center(e), 12, 0x444444, { speed: 2 }); e.remove = true; } return;
  }
  if (e.state === 'disabled') {
    e.vel.y -= 18 * dt; e.pos.y = Math.max(0, e.pos.y + e.vel.y * dt); if (e.pos.y === 0) { e.vel.y = 0; e.spinX = 0; e.obj.rotation.x *= 0.9; }
    e.obj.rotation.x += (e.spinX || 0) * dt * 4; e.obj.rotation.z = 0.12;
    if (Math.random() < dt * 8) burst(e.pos.clone().add(new THREE.Vector3(0, 1.8, 1.2)), 1, [0x333333, 0x666666], { speed: 0.6, g: -2, life: 2, size: 0.4 });
    e.deadT -= dt; if (e.deadT <= 0) { burst(center(e), 20, 0x555555, { speed: 3 }); e.remove = true; }
    if (pd < e.r + player.r) pushPlayer(e, pd, pdx, pdz);
    return;
  }
  if (e.state === 'abducted' || e.state === 'held') return; // driven by Lucky / TheHannah
  if (e.state === 'down') { e.st -= dt; if (e.st <= 0) { e.state = 'panic'; e.st = 5; e.obj.rotation.x = 0; } return; }
  if (e.state === 'stunned') { e.st -= dt; e.heading += dt * 14; e.obj.rotation.y = e.heading; if (e.st <= 0) e.state = 'ok'; return; }

  const c = CFG[e.kind];
  const scary = player.isRex ? 22 : 6;
  switch (e.type) {
    case 'trash': break;
    case 'chicken':
      s = pd < scary ? flee(e, player.pos.x, player.pos.z, 4, dt) : wander(e, dt, c.speed);
      if (Math.random() < dt * 0.15 && pd < 25) { sfx.cluck(); if (Math.random() < 0.3) sayAt(e, line(D.rivalChicken.idle), 1.3); } break;
    case 'cat': {
      const scared = pd < scary + 2; if (scared && !e.hissed) { e.hissed = true; if (Math.random() < 0.5) sayAt(e, line(D.cat.flee), 1.2); } else if (!scared) e.hissed = false;
      s = scared ? flee(e, player.pos.x, player.pos.z, 6, dt) : wander(e, dt, c.speed); break;
    }
    case 'blackcat': s = updateBlackCat(e, dt, pd, pdx, pdz, c); break;
    case 'human': {
      if (e.kind === 'pitchfork') { s = updatePitchfork(e, dt, pd, c); break; }
      if (e.kind === 'bob') { s = updateBob(e, dt, pd, c); break; }
      if (e.huddle && e.state !== 'panic') {
        // cowering in the corner: crouch, shake, arms over heads, eyes on the chicken
        e.heading = turnTo(e.heading, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), dt * 3);
        const P = e.obj.userData.parts, k = Math.sin(performance.now() / 70 + e.phase) * 0.12;
        e.obj.scale.y = 0.82; P.armL.rotation.x = -2.6 + k; P.armR.rotation.x = -2.6 - k; P.armL.rotation.z = 0.5; P.armR.rotation.z = -0.5;
        e.sayCD -= dt;
        if (e.sayCD <= 0 && pd < 22) { e.sayCD = rand(7, 15); sayAt(e, line(D.human.huddle), 2.1); }
        e.obj.rotation.y = e.heading; return;
      }
      if (e.state === 'panic') { e.st -= dt; if (e.st <= 0) e.state = 'ok'; s = flee(e, player.pos.x, player.pos.z, 4.8, dt); }
      else if (pd < scary) { e.state = 'panic'; e.st = 4; sfx.scream(); }
      else s = wander(e, dt, c.speed);
      e.sayCD -= dt;
      if (e.sayCD <= 0 && pd < 18) { e.sayCD = rand(6, 14); sayAt(e, line(D.human.idle)); }
      break;
    }
    case 'dog': s = updateDog(e, dt, pd); break;
    case 'minion': s = updateMinion(e, dt, pd, c); break;
    case 'cow': s = updateCow(e, dt, pd, c); break;
    case 'steve': {
      if (e.state === 'busted' && bust && bust.capture) return; // updateCapture drives him
      if (e.state === 'busted') { // frozen in the scene: faces the chicken, shakes while lasered
        e.heading = turnTo(e.heading, Math.atan2(-pdx, -pdz), dt * 6); e.obj.rotation.y = e.heading;
        const P = e.obj.userData.parts, z = bust && bust.laser;
        e.obj.rotation.z = z ? Math.sin(simT * 55) * 0.09 : 0; P.armL.rotation.x = P.armR.rotation.x = z ? -2.7 : 0;
        return;
      }
      if (e.fight) { // the song is playing: he comes straight for you, arms out
        const P = e.obj.userData.parts; if (pd > 1.4) s = steer(e, player.pos.x, player.pos.z, ENTITIES.steve.chaseSpeed, dt); else e.heading = turnTo(e.heading, Math.atan2(-pdx, -pdz), dt * 6);
        e.obj.rotation.y = e.heading; animLegs(e, s, dt); P.armL.rotation.x = P.armR.rotation.x = -1.4; return;
      }
      // drift toward the chicken with a little wobble, so he wanders in rather than beelines
      e.t -= dt; if (!e.wob || e.t <= 0) { e.wob = { x: rand(-7, 7), z: rand(-7, 7) }; e.t = rand(2, 4); }
      const w = pd < 10 ? 0 : 1;
      s = steer(e, player.pos.x + e.wob.x * w, player.pos.z + e.wob.z * w, c.speed, dt); break;
    }
    case 'holder': { // stands still holding the chicken, turning to keep an eye on you; shakes while lasered
      e.heading = turnTo(e.heading, Math.atan2(-pdx, -pdz), dt * (e.state === 'busted' ? 6 : 1.5)); e.obj.rotation.y = e.heading;
      e.obj.rotation.z = e.state === 'busted' && bust && bust.laser ? Math.sin(simT * 55) * 0.09 : 0;
      if (!player.isRex && pd < e.r + player.r && pd > 0.001 && player.pos.y < e.h + 0.2) pushPlayer(e, pd, pdx, pdz);
      return;
    }
    case 'car': {
      const w = e.loop[e.wi]; if (Math.hypot(w[0] - e.pos.x, w[1] - e.pos.z) < 3) e.wi = (e.wi + 1) % 4;
      const want = Math.atan2(w[0] - e.pos.x, w[1] - e.pos.z); e.heading = turnTo(e.heading, want, dt * 4);
      let sp = e.speed * Math.max(0.3, Math.cos(angDiff(e.heading, want))); // brake into corners and U-turns
      const fx = Math.sin(e.heading), fz = Math.cos(e.heading);
      if (!player.isRex) { const ahead = -(pdx * fx + pdz * fz); if (ahead > 0 && ahead < 7 && Math.abs(pdx * fz - pdz * fx) < 1.6 && player.pos.y < 1.5) sp *= 0.25; }
      e.pos.x += fx * sp * dt; e.pos.z += fz * sp * dt; s = sp; keepOnRoad(e.pos);
      e.obj.userData.parts.wheels.forEach(wh => wh.rotation.x += sp * dt * 2.5);
      if (pd < e.r + player.r + 0.3 && player.pos.y < 1.6) {
        if (player.isRex) kill(e, 'stomp');
        else if (player.knockCD <= 0) {
          player.knockCD = 1.2; const d = pd || 1; player.vel.set(pdx / -d * -12, 7, pdz / -d * -12); player.onGround = false;
          sfx.honk(); popup('HONK!', player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'red'); hurtChicken(ENTITIES.player.damage.carBump);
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
  if (e.kind === 'pitchfork') { const A = e.obj.userData.parts.armR; A.rotation.x = e.forkUp ? -1.45 + Math.sin(e.phase * 2) * 0.12 : -0.45; }
}
// Asriel the black cat: stalks the chicken, taunts it and swats it with a hiss, daring you to laser him (which is game over)
function updateBlackCat(e, dt, pd, pdx, pdz, c) {
  e.sayCD = (e.sayCD ?? rand(1, 3)) - dt;
  // running into him is game over (he keeps his distance, so it only happens if YOU close in)
  if (started && !ending && !bust && !standoff && pd < e.r + player.r + (player.isRex ? 0.9 : 0.15) && player.pos.y < 1.5) { triggerHannah(e); return 0; }
  const busy = ending || bust || standoff || !started || window.__chickenPeace;
  if (busy || pd > c.stalkRange) { if (Math.random() < dt * 0.05 && pd < 20) sayAt(e, line(D.blackcat.idle), 1.2); return wander(e, dt, c.speed); }
  if (e.sayCD <= 0 && pd < 18) { e.sayCD = rand(...c.tauntEvery); sayAt(e, line(D.blackcat.taunt), 1.2, 2.4); if (Math.random() < 0.5) sfx.meow(); }
  const [near, far] = c.keepAway; let sp = 0; // hovers just out of reach, taunting
  if (pd < near + (player.isRex ? 3 : 0)) sp = flee(e, player.pos.x, player.pos.z, c.stalkSpeed, dt);
  else if (pd > far) sp = steer(e, player.pos.x, player.pos.z, c.stalkSpeed, dt);
  else e.heading = turnTo(e.heading, Math.atan2(-pdx, -pdz), dt * 6);
  return sp;
}
// ---------- health ----------
// hurtChicken: Farmer Bob's pitchforks, pitchfork pokes, car bumps. The T-Rex and scripted scenes take nothing.
function hurtChicken(amt) {
  if (!started || ending || bust || standoff || player.isRex || amt <= 0) return false;
  player.hp = Math.max(0, player.hp - amt); player.hurtT = 0; sfx.hurt();
  popup('-' + amt, player.pos.clone().add(new THREE.Vector3(rand(-0.4, 0.4), 2.2, 0)), 'red');
  const f = $('hurt'); if (f) { f.style.transition = 'none'; f.style.opacity = 0.55; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); }
  if (player.hp <= 0) simpleGameOver('health', 'Farmer Bob', line(D.bob.hit) + ' That chicken is done for.', 'Out of health. Watch out for Farmer Bob’s pitchforks!');
  return true;
}
function freezeChicken() {
  if (player.isRex || bust || ending || standoff || player.frozenT > 0) return false;
  player.frozenT = ENTITIES.lucky.freezeTime; stats.frozen++; sfx.freezeRay(); toast('FROZEN!', 1.2);
  chickenSay(line(D.chicken.frozen), true); if (player.riding) dismount();
  return true;
}
// a plain game over (no TheHannah scene): health at zero, or Steve's furnace
let HANNAH_WHO = null;
function simpleGameOver(kind, who, says, why) {
  if (ending) return;
  bust = null; if (steveFight) endSteveFight(false);
  ending = { phase: 'over', t: 0, simple: kind };
  mouseFire = touchFire = false; keys.clear(); actHeld = false; sfx.laser(false, false); sfx.stopLava();
  if (player.riding) dismount();
  document.body.classList.add('ending'); $('hint').style.display = 'none';
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (err) {}
  const go = $('gameover'); go.classList.add('show'); $('goTitle').hidden = false;
  if (HANNAH_WHO == null) HANNAH_WHO = $('goWho').textContent;
  $('goWho').textContent = who; $('hannahSays').textContent = says; $('goWhy').textContent = why; $('goWhy').hidden = false;
  $('goCard').innerHTML = `<b>ROUND ${round} SCORECARD</b><div>${cardMarkup()}<span>Score</span><b>${stats.score.toLocaleString()}</b></div>`; $('goCard').hidden = false;
  $('again').hidden = false; sfx.gameover();
}

// ---------- Farmer Bob: armed, keeps his distance, throws pitchforks ----------
const forks = [];
function clearShot(from, to) {
  ray.origin.copy(from); ray.direction.copy(to).sub(from); const len = ray.direction.length(); ray.direction.normalize();
  for (const w of walls) { const t = rayBox(w); if (t !== null && t > 0.2 && t < len) return false; }
  return true;
}
function throwFork(e, c) {
  const from = e.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), to = player.pos.clone().add(new THREE.Vector3(player.vel.x * 0.25, 0.6, player.vel.z * 0.25));
  const T = Math.max(0.35, from.distanceTo(to) / c.forkSpeed), vel = to.clone().sub(from).divideScalar(T); vel.y += 0.5 * 12 * T;
  const m = makeThrownFork(); m.position.copy(from); scene.add(m);
  forks.push({ m, vel, from: e, t: 0 }); sfx.forkThrow();
  if (Math.random() < 0.4) sayAt(e, line(D.bob.toss), 1.2);
}
function updateForks(dt) {
  for (let i = forks.length - 1; i >= 0; i--) {
    const f = forks[i]; f.t += dt; f.vel.y -= 12 * dt; f.m.position.addScaledVector(f.vel, dt);
    f.m.lookAt(tv.copy(f.m.position).add(f.vel));
    const p = f.m.position, hitP = Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < CFG.bob.forkHit && p.y > player.pos.y - 0.2 && p.y < player.pos.y + 1.6;
    let done = f.t > 4;
    if (hitP && !ending) {
      done = true;
      if (hurtChicken(ENTITIES.player.damage.bobFork)) {
        stats.forkHits++; const d = Math.hypot(f.vel.x, f.vel.z) || 1; player.vel.set(f.vel.x / d * 6, 4, f.vel.z / d * 6); player.onGround = false; player.knockCD = 0.5;
        burst(player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 10, 0xffffff, { g: 2, speed: 3, life: 1.2, size: 0.1 }); shake = Math.max(shake, 0.3);
        chickenSay(line(D.chicken.forkHit), true); if (f.from && f.from.alive) sayAt(f.from, line(D.bob.hit), 1.2);
      }
    } else if (p.y <= 0.3) { done = true; const stuck = f.m; stuck.position.y = 0.35; props.push({ mesh: stuck, life: 3 }); forks.splice(i, 1); continue; }
    else if (walls.some(w => p.x > w.minX && p.x < w.maxX && p.z > w.minZ && p.z < w.maxZ && p.y < w.h)) done = true;
    if (done) { scene.remove(f.m); forks.splice(i, 1); }
  }
}
function updateBob(e, dt, pd, c) {
  e.atkCD -= dt; e.sayCD -= dt; const P = e.obj.userData.parts;
  P.fork.visible = !forks.some(f => f.from === e);
  if (e.state === 'panic' || player.isRex) { // the T-Rex: even Bob runs
    if (e.state !== 'panic' && pd < 30) { e.state = 'panic'; e.st = 4; sayAt(e, 'NOPE!'); }
    if (e.state === 'panic') { e.st -= dt; if (e.st <= 0) e.state = 'ok'; return flee(e, player.pos.x, player.pos.z, c.runSpeed + 1, dt); }
  }
  if (ending || !started || window.__chickenPeace || bust) return wander(e, dt, c.speed);
  if (pd > 45) return steer(e, player.pos.x, player.pos.z, c.runSpeed, dt); // he's always hunting you
  if (e.sayCD <= 0 && pd < 30) { e.sayCD = rand(6, 11); sayAt(e, line(player.frozenT > 0 ? D.bob.frozen : D.bob.chase), 1.2, 2.4); }
  const [near, far] = c.keepAway; let sp = 0;
  if (pd < near) sp = flee(e, player.pos.x, player.pos.z, c.runSpeed, dt);
  else if (pd > far) sp = steer(e, player.pos.x, player.pos.z, c.runSpeed, dt);
  else e.heading = turnTo(e.heading, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), dt * 5);
  if (e.atkCD <= 0 && pd < c.throwRange && P.fork.visible) {
    e.atkCD = rand(...c.throwEvery) * (player.frozenT > 0 ? 0.35 : 1); // a frozen chicken is a sitting duck
    if (clearShot(e.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), player.pos.clone().add(new THREE.Vector3(0, 0.6, 0)))) {
      e.heading = Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z); throwFork(e, c);
    }
  }
  return sp;
}

// ---------- the chicken army: small AI chickens that hunt humans and peck them a little at a time ----------
function updateMinion(e, dt, pd, c) {
  e.atkCD -= dt; e.rt = (e.rt ?? 0) - dt; const P = e.obj.userData.parts;
  if (P.head) P.head.rotation.x = e.atkCD > c.peckEvery - 0.2 ? 0.7 : 0;
  if (!e.prey || !e.prey.alive || e.prey.remove || e.prey.state === 'abducted' || e.rt <= 0) {
    e.rt = 0.8; e.prey = null; let bd = c.hunt;
    for (const o of entities) if (o.type === 'human' && o.alive && !o.remove && o.state !== 'abducted' && o.state !== 'held') { const d = Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z); if (d < bd) { bd = d; e.prey = o; } }
  }
  const h = e.prey;
  if (h && !ending) {
    const d = Math.hypot(h.pos.x - e.pos.x, h.pos.z - e.pos.z);
    if (d > e.r + h.r + 0.3) return steer(e, h.pos.x, h.pos.z, c.speed, dt);
    e.heading = turnTo(e.heading, Math.atan2(h.pos.x - e.pos.x, h.pos.z - e.pos.z), dt * 8);
    if (e.atkCD <= 0) {
      e.atkCD = c.peckEvery; h.hp -= c.peck; stats.pecked++; sfx.cluck();
      burst(center(h), 3, [0xffffff, 0xd62020], { speed: 2, size: 0.08, life: 0.6 });
      if (h.kind === 'human' && h.state === 'ok') { h.state = 'panic'; h.st = 3; }
      if (Math.random() < 0.08) sayAt(e, line(D.minion.attack), 1.2);
      if (Math.random() < 0.06 && h.kind !== 'bob') sayAt(h, line(D.human.pecked));
      if (h.hp <= 0) kill(h, 'peck');
    }
    return 0;
  }
  if (pd > 7) return steer(e, player.pos.x + Math.sin(e.phase) * 3, player.pos.z + Math.cos(e.phase) * 3, c.speed, dt);
  return wander(e, dt, 1.2);
}

// ---------- Holstein cows: graze in the pasture ----------
function updateCow(e, dt, pd, c) {
  const [x0, x1, z0, z1] = QUANTITIES.cow.area; e.t -= dt;
  if (!e.target || e.t <= 0) { e.target = { x: rand(x0 + 2, x1 - 2), z: rand(z0 + 2, z1 - 2) }; e.t = rand(4, 9); e.pause = Math.random() < 0.6 ? rand(2, 5) : 0; }
  if (pd < 14 && Math.random() < dt * 0.08) sfx.moo();
  const P = e.obj.userData.parts; if (P.head) P.head.rotation.x = e.pause > 0 ? 0.5 : 0; // head down, grazing
  if (e.pause > 0) { e.pause -= dt; return 0; }
  const s = steer(e, e.target.x, e.target.z, c.speed, dt);
  e.pos.x = clamp(e.pos.x, x0 + 1, x1 - 1); e.pos.z = clamp(e.pos.z, z0 + 1, z1 - 1);
  return s;
}
let cowSayT = -1;
function cowLines() { chickenSay(D.chicken.cowZap[0], true, 2.4); cowSayT = 2.1; } // the second line follows (updateCowSay)
function updateCowSay(dt) { if (cowSayT > 0 && (cowSayT -= dt) <= 0) { chickenSay(D.chicken.cowZap[1], true, 3.2); cowSayT = -1; } }

// pitchfork farmers: spot the chicken, charge, poke (a cartoon bounce, no damage)
function updatePitchfork(e, dt, pd, c) {
  e.atkCD -= dt; e.sayCD -= dt;
  if (e.state === 'panic' || player.isRex) {
    if (e.state !== 'panic' && pd < 30) { e.state = 'panic'; e.st = 5; sayAt(e, line(D.pitchfork.flee)); sfx.scream(); }
    if (e.state === 'panic') { e.st -= dt; if (e.st <= 0) e.state = 'ok'; e.forkUp = false; return flee(e, player.pos.x, player.pos.z, 5, dt); }
  }
  if (ending || pd > c.sight || window.__chickenPeace) { e.forkUp = false; return wander(e, dt, c.speed); } // __chickenPeace: test-only switch
  e.forkUp = true;
  if (e.sayCD <= 0) { e.sayCD = rand(5, 10); sayAt(e, line(D.pitchfork.chase)); }
  if (pd < c.pokeRange + 0.3 && e.atkCD <= 0 && player.pos.y < 2) {
    e.atkCD = c.pokeCooldown; stats.pokes++; sfx.boing();
    const d = pd || 1; player.vel.set(-(e.pos.x - player.pos.x) / d * c.knockback, 6, -(e.pos.z - player.pos.z) / d * c.knockback);
    player.onGround = false; player.knockCD = 0.9; stats.charge = Math.max(0, stats.charge - c.chargeDrain); shake = Math.max(shake, 0.3);
    popup('POKE!', player.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 'red'); hurtChicken(ENTITIES.player.damage.pitchforkPoke);
    if (Math.random() < 0.5) sayAt(e, line(D.pitchfork.poke));
    chickenSay(line(D.chicken.pitchforkHit), true);
    return 0;
  }
  return pd > c.pokeRange * 0.8 ? steer(e, player.pos.x, player.pos.z, c.chaseSpeed, dt) : (e.heading = turnTo(e.heading, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), dt * 6), 0);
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
  e.atkCD -= dt; e.obj.userData.parts.swirl.rotation.y += dt * 6; // the hypnotic swirl keeps spinning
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
      if (prey.type === 'cat') { kill(prey, 'dog'); popup(line(D.dog.attack), e.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'big'); }
      else if (prey.kind === 'bob') { prey.hp -= c.biteBob; popup(line(D.dog.attack), e.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'big'); if (prey.hp <= 0) kill(prey, 'dog'); else knockDown(prey); }
      else knockDown(prey, 'DOG OF WAR!');
    }
    return s;
  }
  if (pd > 5) return steer(e, player.pos.x, player.pos.z, pd > 15 ? 12 : 7.5, dt);
  e.heading = turnTo(e.heading, Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z), dt * 3); return 0;
}

// ---------- input ----------
const keys = new Set(); let mouseFire = false, touchFire = false, actHeld = false, actConsumed = false, jumpQueued = false, started = false;
const STICK_FOLLOW = 5.5; // rad/s the camera (and the sight) swings to face where the stick is taking the chicken
// stick directions are read against refYaw, the view when the thumb went down, so the chicken really turns around
// when you pull back (instead of walking backward looking over its shoulder) and the camera never chases its own tail.
// Swing the thumb to a new direction (or recenter it) and refYaw catches up to the current view, so the stick always
// means "that way on the screen right now". While the aim pad is held, movement and aim are separate: the pad turns
// only the view and sight (refYaw stays put, so the chicken keeps running the same way), and the sight stops following
// the stick, so you can run one way and shoot another. Let go of the pad and the sight follows the stick again.
const stick = { x: 0, y: 0, id: null }; let manualAimAt = -Infinity, lookId = null, lookX = 0, lookY = 0, dragLook = false, refYaw = null, stickAng = null, padSwipe = 0;
const settingsDialog = $('settings');
const settingsOpen = () => settingsDialog.open;
const resetControlInput = () => {
  keys.clear(); releaseStick(); lookId = null; mouseFire = touchFire = dragLook = actHeld = jumpQueued = false;
};
$('openSettings').addEventListener('click', () => { resetControlInput(); setAudioPaused(true); });
settingsDialog.addEventListener('close', () => setAudioPaused(paused));
addEventListener('keydown', e => {
  if (!started || ending || settingsOpen()) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyM') toast(toggleSound() ? 'SOUND ON' : 'SOUND OFF', 1);
  if (bust) return; // input locked: the chicken is busy with Blocky Steve
  if (e.code === 'Space') jumpQueued = true;
  if (e.code === 'KeyE') actHeld = true;
  if (e.code === 'KeyT') tryRex();
  if (e.code === 'KeyL') callLucky();
  if (e.code === 'KeyC') cornStrike();
  if (e.code === 'KeyP' && !player.isRex) dropPoop();
  if (e.code === 'KeyQ') toggleLock();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyE') { actHeld = false; actConsumed = false; } });
addEventListener('blur', () => { keys.clear(); mouseFire = false; touchFire = false; actHeld = false; });
const canvas = $('c');
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => {
  if (!started || isTouch || settingsOpen()) return;
  if (document.pointerLockElement !== canvas) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
  if (e.button === 0) mouseFire = true; dragLook = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouseFire = false; dragLook = false; });
addEventListener('mousemove', e => {
  if (!started || isTouch || settingsOpen()) return;
  if (!bust && !lock && (document.pointerLockElement === canvas || dragLook)) { manualAimAt = performance.now(); const gain = controls.aimSensitivity * 0.000025; yaw -= e.movementX * gain; pitch = clamp(pitch + e.movementY * gain, PITCH_MIN, 1.2); }
});
// the aim pad (right side; dragging anywhere else off the stick works too): drag to aim. With LOCK on, a sideways swipe
// hops the lock to the next target that way.
const startLook = e => { if (e.pointerType !== 'touch' || !started || paused || settingsOpen()) return; lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; padSwipe = 0; };
canvas.addEventListener('pointerdown', startLook);
$('pad').addEventListener('pointerdown', e => { e.preventDefault(); startLook(e); });
addEventListener('pointermove', e => {
  if (e.pointerId === lookId && !bust && !paused) {
    const dx = e.clientX - lookX, dy = e.clientY - lookY;
    if (lock) { padSwipe += dx; if (Math.abs(padSwipe) > 60) { switchLock(Math.sign(padSwipe)); padSwipe = 0; } }
    else { manualAimAt = performance.now(); const gain = controls.aimSensitivity / 100; yaw -= dx * 0.006 * gain; pitch = clamp(pitch + dy * 0.005 * gain, PITCH_MIN, 1.2); } // aim only; the run direction (refYaw) stays
  }
  if (e.pointerId === lookId) { lookX = e.clientX; lookY = e.clientY; }
  if (e.pointerId === stick.id) moveStick(e);
});
function releaseStick() { stick.id = null; stick.x = stick.y = 0; refYaw = null; stickAng = null; $('knob').style.transform = ''; }
const endPtr = e => { if (e.pointerId === lookId) lookId = null; if (e.pointerId === stick.id) releaseStick(); };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
function moveStick(e) {
  const r = $('stick').getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy), m = 45; if (d > m) { dx *= m / d; dy *= m / d; }
  stick.x = dx / m; stick.y = dy / m; $('knob').style.transform = `translate(${dx}px,${dy}px)`;
}
$('stick').addEventListener('pointerdown', e => { e.preventDefault(); if (paused) return; stick.id = e.pointerId; refYaw = yaw; moveStick(e); });
function holdBtn(id, down, up) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); down(); });
  if (up) for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, up);
}
holdBtn('bZap', () => touchFire = true, () => touchFire = false);
holdBtn('bJump', () => jumpQueued = true);
holdBtn('bAct', () => actHeld = true, () => { actHeld = false; actConsumed = false; });
holdBtn('bRex', () => tryRex());
holdBtn('bLock', () => toggleLock());
// power buttons: pointerdown for mouse + touch (no focus steal, so Space still jumps), click for keyboard users
function powerBtn(id, fn) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.blur(); if (started && !ending && !bust) fn(); });
  b.addEventListener('click', e => { if (e.detail === 0 && started && !ending && !bust) fn(); });
}
powerBtn('bMercy', () => callLucky());
powerBtn('bCorn', () => cornStrike());
$('again').addEventListener('click', () => resetGame());
$('play').addEventListener('click', () => {
  if (isTouch) goLandscape();
  initAudio(); started = true; document.body.classList.add('playing'); $('start').style.display = 'none'; clock = performance.now();
  if (!isTouch) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
  toast('CAUSE CHAOS', 1.6); sfx.cluck();
});

// ---------- abilities ----------
function tryRex() {
  if (bust) return;
  if (player.isRex || stats.charge < REX_COST) { if (!player.isRex) toast('METER NOT FULL', 0.8); return; }
  if (player.riding) dismount();
  player.isRex = true; player.rexT = 30; player.r = 1.6; player.chicken.visible = false; player.rex.visible = true;
  flash(); sfx.roar(); toast('T-REX MODE', 2); shake = 0.8; bump('rex'); chickenSay(line(D.chicken.rex), true);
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
function mount(d) { player.riding = d; d.state = 'ok'; bump('ride'); sfx.bark(); toast('DOG OF WAR, MOUNTED', 1.4); player.pos.x = d.pos.x; player.pos.z = d.pos.z; chickenSay(line(D.chicken.ride), true); }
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
        trainT += dt; hint = `Hypnotizing dog... ${Math.min(100, Math.round(trainT / CFG.dog.hypnoTime * 100))}%`;
        if (Math.random() < dt * 3) sfx.bark();
        if (trainT >= CFG.dog.hypnoTime) {
          d.trained = true; d.obj.userData.parts.collar.visible = true; d.obj.userData.parts.hypno.visible = true; // spiral eyes + swirl
          burst(d.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 16, [0xb03cff, 0xffffff], { speed: 3, g: 1, life: 1.2, size: 0.12 }); actConsumed = true; trainT = 0; stats.dogsTrained++;
          popup(line(D.dog.trained), d.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'big'); sfx.ding();
        }
      } else { trainT = 0; hint = `Hold ${T} to hypnotize this dog`; }
    } else if (d && d.trained) {
      hint = `${isTouch ? 'Tap DOG' : 'Press E'} to ride`;
      if (actHeld && !actConsumed) { actConsumed = true; mount(d); }
    }
  }
  if (!hint && stats.charge >= REX_COST && !player.isRex) hint = isTouch ? 'Tap REX to turn into a T-Rex' : 'Press T to turn into a T-Rex';
  const h = $('hint'); if (h.textContent !== hint) { h.textContent = hint; h.style.display = hint ? 'block' : 'none'; }
}

// ---------- LOCK (aim assist) ----------
// Tap LOCK (or Q) and the sight sticks to one target: the camera keeps it centered, the chicken's head stays on it,
// and the laser goes straight to it, so you can run any direction (even away) and keep firing. Tap again to let go.
// If the target dies, gets beamed up or runs out of range, the lock hops to the next one near it, or lets go.
// Never locks the black cat (lasering him ends the game), dogs (your future mounts), the chicken army or the guy holding a chicken.
const LOCK_TYPES = new Set(['human', 'car', 'cow', 'chicken', 'cat', 'trash', 'steve']);
const LOCK_RANGE = 60, LOCK_KEEP = 75;
let lock = null;
const lockable = e => e && e.alive && !e.remove && LOCK_TYPES.has(e.type) && e !== player.riding && !['down', 'abducted', 'held', 'eaten'].includes(e.state);
const flatD = (e, x = player.pos.x, z = player.pos.z) => Math.hypot(e.pos.x - x, e.pos.z - z);
function bestLock(nearX, nearZ, skip) {
  let best = null, bs = Infinity;
  for (const e of entities) {
    if (!lockable(e) || e === skip) continue;
    const d = flatD(e); if (d > LOCK_RANGE) continue;
    // near a spot (retarget): closest to the old target; otherwise: closest to the middle of the view, then nearest
    const s = nearX != null ? flatD(e, nearX, nearZ) : Math.abs(angDiff(Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z), yaw)) * 25 + d;
    if (s < bs) { bs = s; best = e; }
  }
  return nearX != null && best && flatD(best, nearX, nearZ) > 25 ? null : best;
}
function setLock(e) { if (!e && stick.id != null) { refYaw = yaw; stickAng = null; } lock = e; $('bLock').classList.toggle('on', !!e); $('lockMark').hidden = !e; }
function toggleLock() {
  if (!started || ending || bust || paused) return;
  if (lock) { setLock(null); toast('LOCK OFF', 0.8); return; }
  const e = lockable(aimed) && flatD(aimed) <= LOCK_RANGE ? aimed : bestLock();
  if (!e) { toast('NOTHING TO LOCK', 1); return; }
  setLock(e); toast('LOCKED ON', 0.8); sfx.ding();
}
function screenX(e) { tv.copy(center(e)).project(camera); return tv.z < 1 ? tv.x : null; }
function switchLock(dir) { // aim-pad swipe: hop to the nearest target on that side of the screen
  if (!lock) return; const x0 = screenX(lock) ?? 0; let best = null, bd = Infinity;
  for (const e of entities) { if (!lockable(e) || e === lock || flatD(e) > LOCK_RANGE) continue; const x = screenX(e); if (x == null) continue; const d = (x - x0) * dir; if (d > 0 && d < bd) { bd = d; best = e; } }
  if (best) { setLock(best); sfx.ding(); }
}
function updateLock(dt) {
  if (!lock) return;
  if (ending || !started) { setLock(null); return; }
  if (!lockable(lock) || flatD(lock) > LOCK_KEEP) {
    const next = bestLock(lock.pos.x, lock.pos.z, lock);
    if (next) setLock(next); else { setLock(null); toast('LOCK LOST', 0.9); return; }
  }
  if (bust || standoff) return; // scripted scenes drive the camera themselves
  yaw = turnTo(yaw, Math.atan2(lock.pos.x - player.pos.x, lock.pos.z - player.pos.z), dt * 8);
  pitch += (clamp(pitch, 0.1, 0.45) - pitch) * Math.min(1, dt * 4); // a comfortable over-the-shoulder view
}
function updateAimAssist(dt) {
  const manual = lookId != null || performance.now() - manualAimAt < 180;
  if (!controls.aimAssist || !started || ending || lock || bust || standoff || !manual) return;
  let target = null, score = 0.14;
  const projected = new THREE.Vector3();
  for (const e of entities) {
    if (!lockable(e) || flatD(e) > 32) continue;
    const point = center(e);
    projected.copy(point).project(camera);
    const distance = Math.hypot(projected.x, projected.y);
    if (projected.z < -1 || projected.z > 1 || distance >= score || !clearShot(camera.position, point)) continue;
    target = { x: projected.x, y: projected.y };
    score = distance;
  }
  if (!target) return;
  const pull = Math.min(0.06, dt * 0.6);
  yaw -= target.x * pull;
  pitch = clamp(pitch - target.y * pull, PITCH_MIN, 1.2);
}
function lockShot() { // the laser goes straight to the locked target, unless a wall is in the way
  const to = center(lock); ray.origin.copy(player.pos); ray.origin.y += player.isRex ? 5 : 1.1;
  ray.direction.copy(to).sub(ray.origin); let best = ray.direction.length(); ray.direction.normalize();
  let hitW = null; for (const w of walls) { const t = rayBox(w); if (t !== null && t > 0.3 && t < best) { best = t; hitW = w; } }
  return hitW ? { e: null, point: ray.at(best, new THREE.Vector3()), t: best, w: hitW, lucky: false } : { e: lock, point: to, t: best, w: null, lucky: false };
}
function updateLockMark() {
  const m = $('lockMark'); if (!lock || bust || standoff) { if (!m.hidden) m.hidden = true; return; }
  tv.copy(center(lock)).project(camera);
  if (tv.z >= 1) { m.hidden = true; return; }
  m.hidden = false; m.style.transform = `translate(${((tv.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tv.y) / 2 * innerHeight).toFixed(1)}px)`;
}

// ---------- landscape only (phones / tablets) ----------
// Play goes fullscreen and asks the browser to lock landscape (Android Chrome does; iPhone Safari can't). Whenever a
// touch device is held in portrait anyway, a "rotate your phone" screen covers the game and the game pauses
// (sim, sounds and touches); turning the phone back resumes it right where it was.
let paused = false;
function goLandscape() {
  const el = document.documentElement, lockIt = () => { try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (err) {} };
  try {
    const fs = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : null;
    if (fs && fs.then) fs.then(lockIt, lockIt); else lockIt();
  } catch (err) { lockIt(); }
}
function checkOrientation() {
  const portrait = isTouch && innerHeight > innerWidth;
  $('rotate').hidden = !portrait; document.body.classList.toggle('portrait', portrait);
  if (portrait === paused) return;
  paused = portrait;
  if (paused) { releaseStick(); lookId = null; touchFire = mouseFire = false; actHeld = false; jumpQueued = false; keys.clear(); sfx.laser(false, false); }
  setAudioPaused(paused || settingsOpen());
  clock = performance.now(); // no time jump on resume
}
addEventListener('resize', checkOrientation); addEventListener('orientationchange', checkOrientation);
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', checkOrientation);

// ---------- laser ----------
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8); beamGeo.translate(0, 0.5, 0);
const beamOuter = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
const beamCore = new THREE.MeshBasicMaterial({ color: 0xffffee });
const beams = [0, 1].map(() => { const o = new THREE.Mesh(beamGeo, beamOuter), c = new THREE.Mesh(beamGeo, beamCore); o.visible = c.visible = false; scene.add(o, c); return { o, c }; });
const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), beamOuter); glow.visible = false; scene.add(glow);
const ray = new THREE.Ray(), tv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function pick() {
  camera.getWorldPosition(ray.origin); camera.getWorldDirection(ray.direction);
  let best = 140, hitE = null, hitW = null, hitL = false;
  for (const e of entities) {
    if (!e.alive || e === player.riding || e.type === 'minion') continue; // the chicken army: the laser passes through
    const c = center(e), rr = e.type === 'car' ? 1.9 : Math.max(e.r, e.h * 0.5) + 0.15;
    const oc = tv.copy(c).sub(ray.origin), b = oc.dot(ray.direction), d2 = oc.lengthSq() - b * b;
    if (d2 > rr * rr) continue; const t = b - Math.sqrt(rr * rr - d2);
    if (t > 0.5 && t < best) { best = t; hitE = e; }
  }
  if (lucky && lucky.phase !== 'down') { // Lucky's saucer can be targeted
    const oc = tv.copy(lucky.obj.position).sub(ray.origin), b = oc.dot(ray.direction), d2 = oc.lengthSq() - b * b, rr = 2.3;
    if (d2 < rr * rr) { const t = b - Math.sqrt(rr * rr - d2); if (t > 0.5 && t < best) { best = t; hitE = null; hitL = true; } }
  }
  for (const w of walls) {
    const t = rayBox(w); if (t !== null && t > 0.3 && t < best) { best = t; hitE = null; hitL = false; hitW = w; }
  }
  if (ray.direction.y < 0) { const t = -ray.origin.y / ray.direction.y; if (t < best) { best = t; hitE = null; hitL = false; hitW = null; } }
  return { e: hitE, point: ray.at(best, new THREE.Vector3()), t: best, w: hitE || hitL ? null : hitW, lucky: hitL };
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
// laser cooldown: your own fire builds heat; at laserHeat seconds the eyes overheat and need laserCool seconds.
// Scripted scenes (Steve, the train standoff) fire for free.
let laserHeat = 0, overheatT = 0;
function updateLaser(dt) {
  const LP = ENTITIES.player, wants = mouseFire || touchFire || keys.has('KeyF');
  const scripted = !!(bust || standoff);
  if (overheatT > 0) { overheatT -= dt; laserHeat = Math.max(0, LP.laserHeat * overheatT / LP.laserCool); }
  firing = started && !ending && (bust ? bust.laser : standoff ? standoff.laser : (wants && overheatT <= 0 && !(player.frozenT > 0)));
  if (!scripted && overheatT <= 0) {
    if (firing) laserHeat += dt; else laserHeat = Math.max(0, laserHeat - dt * 1.5);
    if (laserHeat >= LP.laserHeat) { overheatT = LP.laserCool; firing = false; toast('LASERS OVERHEATED', 1.2); sfx.poof(); }
  }
  const hot = overheatT > 0, hb = $('heat');
  if (hb) { hb.style.display = laserHeat > 0.05 ? 'block' : 'none'; hb.firstChild.style.width = Math.min(100, laserHeat / LP.laserHeat * 100).toFixed(1) + '%'; hb.classList.toggle('hot', hot); }
  $('cross').classList.toggle('hot', hot);
  const res = bust ? { point: bust.aim.clone(), e: null } : standoff && standoff.laser ? { point: standoff.aim.clone(), e: null } : lock ? lockShot() : pick(); aimed = res.e;
  $('cross').classList.toggle('on', !!aimed);
  sfx.laser(firing, player.isRex);
  const model = player.isRex ? player.rex : player.chicken, P = model.userData.parts;
  if (P.jaw) P.jaw.rotation.x = firing || rexBite > 0.08 ? (firing ? 0.45 : 0.6) : 0; if (rexBite > 0) rexBite -= dt;
  if (!firing) { beams.forEach(b => b.o.visible = b.c.visible = false); glow.visible = false; return; }
  const w = player.isRex ? 0.22 : 0.07;
  const eyes = player.isRex ? [P.eyeL, P.eyeR] : [P.laserEye]; // the cyborg chicken fires from its one laser eye
  if (eyes.length < 2) beams[1].o.visible = beams[1].c.visible = false;
  eyes.forEach((eye, i) => {
    const a = eye.getWorldPosition(new THREE.Vector3()), dir = res.point.clone().sub(a), len = dir.length(); dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    for (const [m, s] of [[beams[i].o, w], [beams[i].c, w * 0.35]]) { m.position.copy(a); m.quaternion.copy(q); m.scale.set(s, len, s); m.visible = true; }
  });
  glow.position.copy(res.point); glow.scale.setScalar((player.isRex ? 0.7 : 0.3) * rand(0.8, 1.2)); glow.visible = true;
  if (Math.random() < 0.7) burst(res.point, 1, [0xffd000, 0xff4a1a, 0xffffff], { speed: 4, size: 0.08, life: 0.4 });
  const dmg = dt * (player.isRex ? 3 : 1);
  if (!bust && !standoff && res.w && res.w.bld) damageBuilding(res.w.bld, dmg, res.point);
  if (!bust && !standoff && res.lucky) hitLucky(dmg);
  if (res.e) {
    const e = res.e;
    if (e.type === 'blackcat') { triggerHannah(e); return; }
    if (e.type === 'holder') { startBust(e); return; } // lasering him from afar starts the same scene
    if (e.type === 'steve') { steveHit(e, dmg); return; } // starts the song if it hasn't; kill him before it ends
    if (e.type === 'dog') { if (e.state !== 'stunned') { e.state = 'stunned'; e.st = 1.2; sfx.bark(); popup(line(D.dog.yelp), center(e).add(new THREE.Vector3(0, 1, 0)), 'red'); } }
    else { e.hp -= dt * (player.isRex ? 3 : 1); if (e.type === 'car' && Math.random() < 0.3) burst(res.point, 1, 0x555555, { g: -2, life: 1.5, size: 0.3, speed: 1 }); if (e.hp <= 0) kill(e, 'laser'); }
  }
  for (const o of entities) if (o.type === 'human' && o.kind !== 'pitchfork' && o.kind !== 'bob' && o.alive && o.state === 'ok' && !o.huddle && o.pos.distanceTo(res.point) < 8) { o.state = 'panic'; o.st = 4; }
}

// ---------- player update ----------
let shake = 0;
function updatePlayer(dt) {
  const rex = player.isRex, riding = player.riding;
  let ix = 0, iz = 0, sx = 0, sz = 0;
  // health comes back slowly after a while without a hit; Lucky's stop-motion ray freezes you in place
  player.hurtT += dt; if (player.hurtT > ENTITIES.player.regenDelay && player.hp < ENTITIES.player.hp && !ending) player.hp = Math.min(ENTITIES.player.hp, player.hp + ENTITIES.player.regen * dt);
  const frozen = player.frozenT > 0; if (frozen) { player.frozenT -= dt; jumpQueued = false; }
  if (started && !standoff && !bust && !frozen) {
    if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    const usingTilt = isTouch && motionIsRecent();
    const walkTilt = usingTilt && controls.tiltWalk && stick.id == null;
    sx = walkTilt && !controls.tiltTurn ? tilt.x : stick.x;
    sz = walkTilt ? -tilt.y : -stick.y;
    if (usingTilt && controls.tiltTurn && lookId == null && !lock) yaw -= tilt.x * dt * 1.5 * controls.aimSensitivity / 100;
  }
  if (stick.id != null && !lock && lookId == null) { // re-read the stick against the current view whenever the thumb changes direction (not while aiming with the pad)
    const sm = Math.hypot(sx, sz);
    if (sm < 0.2) { refYaw = yaw; stickAng = null; }
    else if (sm > 0.35) { const a = Math.atan2(sx, sz); if (stickAng == null) stickAng = a; else if (Math.abs(angDiff(a, stickAng)) > 0.6) { refYaw = yaw; stickAng = a; } }
  }
  // keys move relative to the view; the stick relative to refYaw (see STICK_FOLLOW), or to the view while locked on
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
  const sy = lock || refYaw == null ? yaw : refYaw, ssx = Math.sin(sy), ssz = Math.cos(sy);
  let mx = fx * iz + rx * ix + ssx * sz - ssz * sx, mz = fz * iz + rz * ix + ssz * sz + ssx * sx;
  const il = Math.hypot(mx, mz); if (il > 1) { mx /= il; mz /= il; }
  // phones: the sight follows the chicken. Push the stick any way (back included) and the camera, the crosshair and the
  // laser swing around to face that way. With LOCK on, the lock owns the view instead and the chicken can strafe/back up.
  if (stick.id != null && !lock && lookId == null && started && !standoff && !bust && Math.hypot(sx, sz) > 0.2)
    yaw = turnTo(yaw, Math.atan2(mx, mz), dt * STICK_FOLLOW);
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(stick.x, stick.y) > 0.95;
  const baseSpeed = rex ? (sprint ? 15 : 10) : riding ? (sprint ? 16 : 11) : (sprint ? 8 : 5);
  const speed = baseSpeed * (stick.id != null || (isTouch && controls.tiltWalk && motionIsRecent()) ? controls.moveSensitivity / 100 : 1);
  const k = 1 - Math.exp(-dt * (standoff ? 1.6 : player.onGround ? 10 : 2.5)); // the standoff brakes slowly
  if (player.knockCD > 0) player.knockCD -= dt;
  if (player.knockCD <= 0.6) { player.vel.x += (mx * speed - player.vel.x) * k; player.vel.z += (mz * speed - player.vel.z) * k; }
  if (bust) player.heading = turnTo(player.heading, bust.face, dt * 7);
  else if (standoff) player.heading = turnTo(player.heading, standoff.face, dt * 3);
  else if (lock) player.heading = turnTo(player.heading, Math.atan2(lock.pos.x - player.pos.x, lock.pos.z - player.pos.z), dt * 12); // eyes on the target, legs go wherever
  else if (firing) player.heading = turnTo(player.heading, yaw, dt * 12);
  else if (il > 0.1) player.heading = turnTo(player.heading, Math.atan2(mx, mz), dt * 10);
  // jump / flap
  if (standoff || bust) jumpQueued = false;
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
  // frozen: a stop-motion stutter (snaps to a new pose 6 times a second) with a cyan shimmer
  model.rotation.z = frozen ? (Math.floor(simT * 6) % 2 ? 0.08 : -0.06) : 0;
  if (frozen && Math.random() < dt * 14) burst(player.pos.clone().add(new THREE.Vector3(rand(-0.5, 0.5), rand(0.3, 1.4), rand(-0.5, 0.5))), 1, [0x8ff3ff, 0xffffff], { g: -1, speed: 0.5, life: 0.7, size: 0.09 });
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
    if (!bust) player.rexT -= dt; stats.charge = REX_COST * Math.max(0, player.rexT / 30); if (player.rexT <= 0) endRex();
  }
}
function stompRing() { burst(player.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 14, [0x8d6e63, 0xa1887f], { speed: 5, up: 0.4, size: 0.25 }); }

const PITCH_MIN = -0.9; // how far up you can look
function updateCamera(dt) {
  const rex = player.isRex, ride = player.riding ? 0.9 : 0;
  const tgt = player.pos.clone(); tgt.y += (rex ? 5 : 1.3) + ride;
  if (ending && ending.h && (ending.phase === 'grab' || ending.phase === 'leave' || ending.phase === 'confront')) {
    // frame TheHannah: halfway between the chicken spot and her, drifting with her as she leaves
    const k = ending.phase === 'confront' ? 0.5 : 0.85; tgt.x += (ending.h.position.x - player.pos.x) * k; tgt.z += (ending.h.position.z - player.pos.z) * k;
  }
  const dist = ending ? 8.5 : rex ? 15 : player.riding ? 7 : 6;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  camera.position.set(tgt.x - fx * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z - fz * Math.cos(pitch) * dist);
  if (camera.position.y < 0.4) camera.position.y = 0.4;
  const look = tgt.clone(); look.y += (rex ? 1.8 : 0.8) + Math.max(0, -pitch - 0.1) * 9; // past level the view tilts up (to aim at Lucky's saucer)
  camera.lookAt(look);
  if (shake > 0) { shake = Math.max(0, shake - dt * 1.5); camera.position.x += rand(-1, 1) * shake * 0.4; camera.position.y += rand(-1, 1) * shake * 0.4; }
  camera.updateMatrixWorld();
}

// ---------- respawn / loop ----------
// every type rolls on its own timer: respawnDelay, spawnChance and max all come from QUANTITIES
const spawnT = {};
let huddleT = QUANTITIES.human.huddleRespawnDelay, refillT = 0;
const countOf = t => entities.filter(e => e.kind === t && !e.remove && (e.alive || t === 'dog' || t === 'blackcat')).length;
function respawn(dt) {
  for (const t of SPAWNABLE) {
    const q = QUANTITIES[t]; if (!q.respawnDelay) continue;
    if (t === 'blackcat' && !started) continue; // his 2-minute clock starts when you press Play
    spawnT[t] = (spawnT[t] ?? (q.firstDelay ?? Math.min(3, q.respawnDelay))) - dt; if (spawnT[t] > 0) continue;
    spawnT[t] = q.respawnDelay;
    if (t === 'blackcat' && ending) continue;
    if (countOf(t) < q.max && rollSpawn(t)) spawn(t);
  }
  if (entities.some(e => e.huddle && e.alive)) huddleT = QUANTITIES.human.huddleRespawnDelay;
  else if ((huddleT -= dt) <= 0) { spawnHuddle(); huddleT = QUANTITIES.human.huddleRespawnDelay; }
  if (refillT > 0 && (refillT -= dt) <= 0) {
    for (let i = 0; i < QUANTITIES.human.refill; i++) spawn('human', spawnNear(12, 26));
    toast('MORE HUMANS!', 1.2);
  }
}

// ---------- Lucky: the humans' rescuer ----------
// Every LC.visitEvery seconds he flies in and beams up to LC.perVisit humans near the chicken (out of the game).
// While he's working he zaps the chicken with his stop-motion ray (frozen LC.freezeTime s, no damage).
// MERCY: near or aiming at a human, the chicken gets "Do you feel sorry for this human?" YES (L / button) calls him for that one.
// He can be shot down ONCE per game (LC.hp seconds of laser); then he's gone until the next game.
const beamGeo2 = new THREE.ConeGeometry(1, 1, 24, 1, true); beamGeo2.translate(0, -0.5, 0);
const beamMat2 = new THREE.MeshBasicMaterial({ color: 0x9dff6a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const tractor = new THREE.Mesh(beamGeo2, beamMat2); tractor.visible = false; scene.add(tractor);
const rayMat = new THREE.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const rayMesh = new THREE.Mesh(beamGeo, rayMat); rayMesh.visible = false; scene.add(rayMesh);
const LC = ENTITIES.lucky;
let lucky = null, luckyGone = false, luckyT = LC.firstVisit, luckyHp = LC.hp;
const rescuable = e => e.type === 'human' && e.kind !== 'bob' && e.alive && !e.remove && e.state !== 'abducted' && e.state !== 'held';
function luckyTarget() {
  let best = null, bd = LC.range;
  for (const e of entities) if (rescuable(e) && !e.claimed) { const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z); if (d < bd) { bd = d; best = e; } }
  return best;
}
// the human the mercy prompt is about: the one you're aiming at (within 30), else the nearest within LC.mercyRange
function mercyTarget() {
  if (aimed && rescuable(aimed) && !aimed.claimed && Math.hypot(aimed.pos.x - player.pos.x, aimed.pos.z - player.pos.z) < 30) return aimed;
  let best = null, bd = LC.mercyRange;
  for (const e of entities) if (rescuable(e) && !e.claimed) { const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z); if (d < bd) { bd = d; best = e; } }
  return best;
}
function luckyArrive(tgt, mercy) {
  const obj = LC.make();
  obj.position.set(player.pos.x + Math.sin(yaw) * 60 + rand(-15, 15), 34, player.pos.z + Math.cos(yaw) * 60 + rand(-15, 15));
  scene.add(obj); tgt.claimed = true;
  lucky = { obj, tgt, phase: 'in', t: 0, left: mercy ? 1 : LC.perVisit, mercy, rayCD: rand(...LC.firstRay), rayT: 0, queue: null };
  sfx.ufo(); toast(mercy ? 'LUCKY IS ON HIS WAY' : 'LUCKY IS RESCUING HUMANS!', 1.6);
  if (!mercy) popup(line(D.lucky.rescue), obj.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 'say', 2.6);
}
// "Do you feel sorry for this human?" YES: Lucky comes for that human
function callLucky() {
  if (!started || ending || bust) return false;
  if (luckyGone) { toast('LUCKY IS GONE', 1); return false; }
  const tgt = mercyTarget(); if (!tgt) { toast('NOBODY TO FEEL SORRY FOR', 1); return false; }
  chickenSay('Yeah... I feel sorry for this one.', true, 1.8); tgt.claimed = true; tgt.mercy = true;
  popup(line(D.lucky.mercyYes), tgt.pos.clone().add(new THREE.Vector3(0, 2.6, 0)), 'say', 2);
  if (lucky && lucky.phase !== 'down' && lucky.phase !== 'out') {
    if (lucky.phase === 'beam') lucky.queue = tgt; else { if (lucky.tgt) lucky.tgt.claimed = false; lucky.tgt = tgt; }
    lucky.left = Math.max(lucky.left, 1) + (lucky.phase === 'beam' ? 1 : 0); return true;
  }
  if (lucky) { scene.remove(lucky.obj); lucky = null; tractor.visible = false; }
  luckyArrive(tgt, true); return true;
}
function hitLucky(dmg) {
  if (!lucky || lucky.phase === 'down' || luckyGone) return;
  luckyHp -= dmg; if (Math.random() < 0.6) burst(lucky.obj.position, 2, [0xffd000, 0x8ff3ff, 0xffffff], { speed: 5, size: 0.12, life: 0.5 });
  if (luckyHp <= 0) shootDownLucky();
}
function shootDownLucky() {
  const L = lucky, o = L.obj; luckyGone = true;
  if (L.phase === 'beam' && L.tgt && !L.tgt.remove) { const h = L.tgt; h.alive = true; h.state = 'panic'; h.st = 3; h.pos.y = 0; h.obj.scale.setScalar(1); h.obj.rotation.x = 0; }
  for (const e of entities) e.claimed = false;
  tractor.visible = false; rayMesh.visible = false;
  const away = Math.atan2(o.position.x - player.pos.x, o.position.z - player.pos.z);
  L.phase = 'down'; L.t = 0; L.vel = new THREE.Vector3(Math.sin(away) * 14, 3, Math.cos(away) * 14);
  sfx.boom(); shake = Math.max(shake, 0.4); fxBurst(o.position, 10, 8, 1.2, 1.4);
  addScore(LC.pts, o.position.clone(), 'LUCKY SHOT DOWN!', 'big'); toast('LUCKY SHOT DOWN!', 2);
  popup(line(D.lucky.shotDown), o.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 'say', 2.6);
  chickenSay(line(D.chicken.luckyDown), true, 2.6);
}
const hv = new THREE.Vector3();
function updateLucky(dt) {
  if (!lucky) {
    tractor.visible = rayMesh.visible = false;
    if (started && !ending && !luckyGone && (luckyT -= dt) <= 0) { luckyT = LC.visitEvery; const t = luckyTarget(); if (t) luckyArrive(t, false); }
    return;
  }
  const L = lucky, o = L.obj, P = o.userData.parts, C = LC; L.t += dt;
  o.rotation.y += dt * 2.5;
  P.lucky.rotation.y = -o.rotation.y + Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
  P.lights.forEach((l, i) => l.material.color.setHSL((i / 10 + L.t * 0.8) % 1, 1, 0.6));
  if (L.phase === 'down') { // shot down: smoking, wobbling, crashing off into the distance
    L.vel.y -= 5 * dt; o.position.addScaledVector(L.vel, dt); o.rotation.z = Math.sin(L.t * 9) * 0.5; o.rotation.x = Math.cos(L.t * 7) * 0.3;
    if (Math.random() < dt * 20) fxSprite('smoke', o.position.clone(), { size: 1.2, up: 0.8, life: 1.8 });
    if (Math.random() < dt * 8) fxSprite('fire', o.position.clone(), { size: 0.7 });
    if (o.position.y < 1 || L.t > 4) { burst(o.position, 30, [0xc9d1d9, 0x7d8a96, 0xff7b00], { speed: 6, size: 0.25 }); scene.remove(o); lucky = null; }
    return;
  }
  // the stop-motion ray: while he works, every few seconds, if he can see the chicken
  L.rayCD -= dt;
  if (L.phase !== 'out' && L.rayCD <= 0 && !player.isRex && !bust && !standoff && !ending && player.frozenT <= 0 && o.position.distanceTo(player.pos) < C.rayRange) {
    L.rayCD = rand(...C.rayEvery);
    if (clearShot(o.position.clone().add(new THREE.Vector3(0, -0.5, 0)), player.pos.clone().add(new THREE.Vector3(0, 0.8, 0))) && freezeChicken()) {
      L.rayT = 0.5; popup(line(D.lucky.ray), o.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 'say', 2);
    }
  }
  if (L.rayT > 0) {
    L.rayT -= dt; const a = o.position.clone().add(new THREE.Vector3(0, -0.4, 0)), b = player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), dir = b.clone().sub(a), len = dir.length();
    rayMesh.position.copy(a); rayMesh.quaternion.setFromUnitVectors(UP, dir.normalize()); rayMesh.scale.set(0.12 + Math.random() * 0.08, len, 0.12 + Math.random() * 0.08);
    rayMesh.visible = Math.floor(L.t * 20) % 2 === 0; // stutters, stop-motion style
  } else rayMesh.visible = false;
  const nextTarget = () => { if (L.queue && !L.queue.remove && L.queue.alive) { const q = L.queue; L.queue = null; return q; } return L.left > 0 && !L.mercy ? luckyTarget() : null; };
  if (L.phase === 'in') {
    if (!L.tgt || !L.tgt.alive || L.tgt.remove) {
      L.tgt = nextTarget(); if (L.tgt) L.tgt.claimed = true;
      if (!L.tgt) { L.phase = 'out'; L.t = 0; popup(line(D.lucky.ranOff), o.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 'say', 2.4); return; }
    }
    hv.set(L.tgt.pos.x, C.hover, L.tgt.pos.z);
    const d = o.position.distanceTo(hv);
    if (d > 0.001) o.position.addScaledVector(hv.clone().sub(o.position).normalize(), Math.min(d, Math.min(C.speed, d * 2.2 + 3) * dt));
    if (d < 0.35) {
      const h = L.tgt; h.alive = false; h.state = 'abducted'; h.obj.rotation.x = 0; h.huddle = false;
      L.phase = 'beam'; L.t = 0; tractor.visible = true; sfx.beam(); toast('BEAM ME UP!', 1.8);
      popup(line(D.human.abducted), null, 'say beam', C.beamTime + 0.3, { v: h.pos, dy: 2.4 });
    }
  } else if (L.phase === 'beam') {
    const h = L.tgt, k = Math.min(1, L.t / C.beamTime), HP = h.obj.userData.parts;
    h.pos.y = (1 - Math.cos(Math.PI * k)) / 2 * (C.hover - 1.2);
    h.obj.rotation.y += dt * 5; h.obj.scale.setScalar(1 - 0.65 * k);
    HP.armL.rotation.x = HP.armR.rotation.x = -2.9; HP.legL.rotation.x = Math.sin(L.t * 14) * 0.6; HP.legR.rotation.x = -HP.legL.rotation.x;
    tractor.position.set(o.position.x, o.position.y - 0.4, o.position.z);
    tractor.scale.set(1.9, o.position.y - 0.4, 1.9); beamMat2.opacity = 0.28 + 0.12 * Math.sin(L.t * 20);
    if (Math.random() < dt * 25) burst(new THREE.Vector3(o.position.x + rand(-1, 1), rand(0.2, C.hover - 1), o.position.z + rand(-1, 1)), 1, [0x9dff6a, 0xffffff], { g: -4, speed: 0.8, life: 0.9, size: 0.1 });
    if (k >= 1) { // rescued: out of the game, no points for the chicken
      h.remove = true; tractor.visible = false; sfx.ding(); stats.abducted++; L.left--;
      popup(line(D.lucky.thanks), o.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 'say', 2.2);
      L.tgt = nextTarget(); L.t = 0;
      if (L.tgt) { L.tgt.claimed = true; L.phase = 'in'; } else L.phase = 'out';
    }
  } else {
    o.position.y += dt * (6 + L.t * 25); o.position.x += Math.sin(o.rotation.y) * dt * 6;
    if (L.t > 2.4) { scene.remove(o); lucky = null; }
  }
}

// ---------- Corn Cannon Airstrike ----------
const ringGeo = new THREE.RingGeometry(2.6, 3.2, 32);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
const cobs = [], cornQueue = []; let cornT = 0;
const cornBusy = () => cornQueue.length > 0 || cobs.length > 0;
function centroid(list) { let x = 0, z = 0; for (const e of list) { x += e.pos.x; z += e.pos.z; } return { x: x / list.length, z: z / list.length }; }
function cornTargets() {
  const hum = entities.filter(e => e.type === 'human' && e.alive && !e.remove), ts = [];
  const hud = hum.filter(e => e.huddle); if (hud.length) ts.push(centroid(hud));   // always hit the corner huddle
  const near = hum.filter(e => Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 70);
  const groups = near.map(e => near.filter(o => Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 7)).sort((a, b) => b.length - a.length);
  for (const g of groups) {
    if (ts.length >= QUANTITIES.cornStrike.maxTargets) break;
    const c = centroid(g); if (ts.every(t => Math.hypot(t.x - c.x, t.z - c.z) > 9)) ts.push(c);
  }
  if (!ts.length) ts.push({ x: player.pos.x + Math.sin(yaw) * 14, z: player.pos.z + Math.cos(yaw) * 14 });
  return ts.slice(0, QUANTITIES.cornStrike.maxTargets);
}
function cornStrike() {
  if (!started || ending) return;
  if (cornBusy()) { toast('CORN CANNON RELOADING', 0.9); return; }
  const Q = QUANTITIES.cornStrike, ts = cornTargets(); cornT = 0;
  ts.forEach((t, ti) => {
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(t.x, 0.08, t.z); scene.add(ring);
    props.push({ mesh: ring, life: ti * 0.35 + Q.cobsPerTarget * 0.12 + 1.8 });
    for (let i = 0; i < Q.cobsPerTarget; i++) cornQueue.push({ at: ti * 0.35 + i * 0.12 + 0.5, x: t.x + rand(-2.2, 2.2), z: t.z + rand(-2.2, 2.2) });
  });
  toast('CORN CANNON AIRSTRIKE!', 1.8); sfx.whistle();
}
function cornBlast(x, y, z) {
  const C = ENTITIES.cornStrike, p = new THREE.Vector3(x, y + 0.4, z);
  burst(p, 24, [0xffffff, 0xfff6d5, 0xffe08a], { speed: 7, size: 0.24, g: 9, life: 1.5 });
  burst(p, 10, [0xf6c90e, 0xffb300], { speed: 5, size: 0.12 });
  burst(p, 8, [0xeeeeee, 0xdddddd], { speed: 2, g: -2, life: 1.2, size: 0.5, spread: 0.8 });
  if (Math.random() < 0.5) popup(line(D.cornStrike.pops), p.clone().add(new THREE.Vector3(0, 1.5, 0)), 'big');
  sfx.popcorn(); shake = Math.max(shake, 0.45 * Math.max(0, 1 - p.distanceTo(player.pos) / 50));
  for (const o of entities) {
    if (o.type !== 'human' || !o.alive) continue;
    const d = Math.hypot(o.pos.x - x, o.pos.z - z);
    if (d < C.blastRadius) popcornHuman(o); else if (d < C.knockRadius) { o.huddle = false; knockDown(o); }
  }
}
function updateCorn(dt) {
  if (cornQueue.length) {
    cornT += dt;
    for (let i = cornQueue.length - 1; i >= 0; i--) {
      const q = cornQueue[i]; if (q.at > cornT) continue; cornQueue.splice(i, 1);
      const m = ENTITIES.cornStrike.make(); m.position.set(q.x, 36 + rand(0, 6), q.z); m.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.4, 0.4));
      scene.add(m); cobs.push({ m, vy: -30, spin: rand(4, 9) });
    }
  }
  for (let i = cobs.length - 1; i >= 0; i--) {
    const c = cobs[i], m = c.m; c.vy -= 12 * dt; m.position.y += c.vy * dt; m.rotation.y += c.spin * dt;
    if (Math.random() < dt * 20) burst(m.position, 1, [0xf6c90e, 0xffe08a], { g: 2, speed: 0.6, size: 0.08, life: 0.5 });
    const gy = groundAt(m.position.x, m.position.z, m.position.y);
    if (m.position.y <= gy + 0.3) { cornBlast(m.position.x, gy, m.position.z); scene.remove(m); cobs.splice(i, 1); }
  }
}

// ---------- the train: comes through on a timer, derails if it hits the chicken ----------
const TRK = ENTITIES.track, TE = ENTITIES.train, TQ = QUANTITIES.train;
let train = null, trainWait = TQ.firstDelay;
function spawnTrain(dir) {
  if (train) return false;
  dir = dir ?? (Math.random() < 0.5 ? 1 : -1);
  const cars = TE.cars.map((k, i) => {
    const m = TE.make(k, TE.carColors[i % TE.carColors.length]); m.rotation.order = 'YXZ'; m.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(m);
    return { m, vel: new THREE.Vector3(), spin: 0, tip: 0 };
  });
  train = { dir, x: -dir * (TRK.length / 2 + 6), cars, state: 'run', t: 0, hornCD: 0 };
  placeTrain(); sfx.horn();
  if (Math.abs(player.pos.z - TRK.z) < 45) toast(line(D.train.warning), 1.4);
  return true;
}
function placeTrain() { train.cars.forEach((c, i) => c.m.position.set(train.x - train.dir * i * TE.carGap, 0, TRK.z)); }
function removeTrain(poof) {
  if (!train) return;
  for (const c of train.cars) { if (poof) burst(c.m.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 18, [0x555555, 0x888888], { speed: 3, size: 0.4 }); scene.remove(c.m); }
  train = null; trainWait = TQ.respawnDelay;
}
function derailTrain() {
  const T = train; T.state = 'wreck'; T.t = 0;
  const front = new THREE.Vector3(T.x + T.dir * 2.9, 1.2, TRK.z);
  sfx.crash(); shake = 1; flash(); toast('TRAIN DERAILED!', 2.2);
  burst(front, 40, [0xff7b00, 0xffd000, 0x444444, 0xffffff], { speed: 9, size: 0.3 });
  addScore(TE.pts, player.pos.clone().add(new THREE.Vector3(0, 3, 0)), 'DERAILED!', 'big'); stats.derails++;
  chickenSay(line(D.chicken.derail), true);
  const sgn = Math.random() < 0.5 ? 1 : -1;
  T.cars.forEach((c, i) => {
    const side = (i % 2 ? -1 : 1) * sgn;
    const fwd = i === 0 ? 3 : TE.speed * Math.max(0.25, 0.85 - i * 0.15);
    c.vel.set(T.dir * fwd, i === 0 ? 7 : rand(3, 5), side * (i === 0 ? 8 : rand(3, 6)));
    c.tip = side * Math.PI / 2 * rand(0.85, 1.1); c.spin = rand(-1.2, 1.2);
  });
  player.vel.set(-T.dir * 3, 5, 0); player.onGround = false; // a little bounce; the chicken is fine
}
function updateTrain(dt) {
  standoffCD -= dt; updateRockets(dt);
  if (!standoff && !train && canStandoff()) startStandoff();
  if (standoff) updateStandoff(dt);
  if (!train) { if (standoff) return; if ((trainWait -= dt) <= 0) { trainWait = TQ.respawnDelay; if (Math.random() < TQ.spawnChance) spawnTrain(); } return; }
  const T = train; T.t += dt;
  if (T.state === 'run') {
    T.x += T.dir * TE.speed * dt; placeTrain();
    for (const c of T.cars) c.m.userData.parts.wheels.forEach(w => w.rotation.y += TE.speed * dt * 2.4);
    const eng = T.cars[0].m.position;
    if (Math.random() < dt * 14) burst(new THREE.Vector3(eng.x + T.dir * 1.5, 3.9, eng.z), 1, [0x666666, 0x999999, 0xdddddd], { g: -3, speed: 1, life: 2, size: 0.45 });
    T.hornCD -= dt;
    const pd = Math.hypot(player.pos.x - eng.x, player.pos.z - eng.z);
    if (pd < 40 && T.hornCD <= 0) { T.hornCD = 3.5; sfx.horn(); sfx.bell(); }
    const front = T.x + T.dir * 2.9, rel = T.dir * (player.pos.x - front);
    const onTrack = Math.abs(player.pos.z - TRK.z) < TRK.halfWidth && player.pos.y < 2.2 && !ending;
    if (onTrack && rel <= 0.3 && rel > -2.5) { derailTrain(); return; }
    // anything else on the rails gets shoved off
    for (const o of entities) {
      if (!o.alive || Math.abs(o.pos.z - TRK.z) > 1.6 || Math.abs(o.pos.x - T.x) > 3) continue;
      o.pos.z = TRK.z + (o.pos.z >= TRK.z ? 2.8 : -2.8);
      if (o.type === 'human') knockDown(o, 'TRAIN!');
    }
    if (T.dir * T.x > TRK.length / 2 + 8 + T.cars.length * TE.carGap) removeTrain(false);
  } else {
    for (const c of T.cars) {
      const m = c.m; c.vel.y -= 18 * dt; m.position.addScaledVector(c.vel, dt);
      if (m.position.y <= 0) { m.position.y = 0; c.vel.y = Math.abs(c.vel.y) > 3 ? -c.vel.y * 0.25 : 0; const f = Math.exp(-dt * 2.5); c.vel.x *= f; c.vel.z *= f; c.spin *= f; }
      m.rotation.x += (c.tip - m.rotation.x) * Math.min(1, dt * 3); m.rotation.y += c.spin * dt;
      if (Math.random() < dt * 3) burst(m.position.clone().add(new THREE.Vector3(0, 2, 0)), 1, [0x444444, 0x666666], { g: -2, speed: 0.6, life: 2.5, size: 0.5 });
    }
    if (T.t > TQ.wreckLinger) removeTrain(true);
  }
}

// ---------- the standoff: the chicken steps on the tracks, the script takes over, and the train loses ----------
// brake (slows down, turns to face where the train will come from, callout box + tune) -> the train starts only now
// -> wait (keeps singing) -> fire (laser eyes + rockets from under the wings) -> done -> control comes back
let standoff = null, standoffCD = 0;
const rockets = [];
function canStandoff() {
  return started && !ending && !bust && !player.isRex && !player.riding && player.onGround && standoffCD <= 0 &&
    Math.abs(player.pos.z - TRK.z) < TRK.halfWidth && Math.abs(player.pos.x) < TRK.length / 2 - 25;
}
function startStandoff() {
  const dir = player.pos.x > 0 ? 1 : -1; // the train comes from the far end, so it has a long run at him
  standoff = { phase: 'brake', t: 0, dir, face: Math.atan2(-dir, 0), lineI: 0, lineT: 0, bubble: null, songT: 0, laser: false, aim: new THREE.Vector3() };
  standoffLine();
}
function standoffLine() {
  const S = standoff, L = D.chicken.standoff;
  if (S.bubble) S.bubble.life = 0;
  S.bubble = popup(L[S.lineI++ % L.length], null, 'say chick', 2.1, { v: player.pos, dy: 1.9 }); S.lineT = 2.1;
}
function endStandoff() {
  if (standoff && standoff.bubble) standoff.bubble.life = 0;
  standoff = null; standoffCD = 25;
}
function updateStandoff(dt) {
  const S = standoff; S.t += dt;
  if ((S.songT -= dt) <= 0) S.songT = sfx.trainSong();
  if ((S.phase === 'brake' || S.phase === 'wait') && (S.lineT -= dt) <= 0) standoffLine();
  yaw = turnTo(yaw, S.face, dt * 2); // the camera swings around behind him
  if (S.phase === 'brake') {
    player.pos.z += (TRK.z - player.pos.z) * Math.min(1, dt * 4); player.vel.z *= Math.exp(-dt * 6); // keep him on the rails
    const still = Math.hypot(player.vel.x, player.vel.z) < 0.3, facing = Math.abs(angDiff(S.face, player.heading)) < 0.15;
    if ((S.t > 1.2 && still && facing) || S.t > 4) { spawnTrain(S.dir); S.phase = 'wait'; S.t = 0; }
  } else if (S.phase === 'wait') {
    if (!train || train.state !== 'run') { endStandoff(); return; }
    const front = train.x + train.dir * 2.9;
    if (train.dir * (player.pos.x - front) < 34) {
      S.phase = 'fire'; S.t = 0; S.laser = true; S.aim.set(front, 1.6, TRK.z);
      if (S.bubble) S.bubble.life = 0;
      S.bubble = popup(line(D.chicken.standoffFire), null, 'say chick', 1.8, { v: player.pos, dy: 1.9 });
      launchRockets();
    }
  } else if (S.phase === 'fire') {
    if (train && train.state === 'run') {
      const front = train.x + train.dir * 2.9; S.aim.set(front, 1.6, TRK.z);
      if (train.dir * (player.pos.x - front) < 3) blowUpTrain(); // the rockets were late; the lasers finish it
    }
    if (S.t > 1.3) { S.laser = false; S.phase = 'done'; S.t = 0; }
  } else if (S.t > 1.2) endStandoff();
}
function launchRockets() {
  const P = player.chicken.userData.parts;
  [P.wingL, P.wingR].forEach((w, i) => {
    const m = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), mat(0xdddddd)); m.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 8), mat(0xd62828)); nose.position.y = 0.34; m.add(nose);
    const pos = w.getWorldPosition(new THREE.Vector3()); pos.y -= 0.15; m.position.copy(pos); scene.add(m);
    rockets.push({ m, vel: new THREE.Vector3((i ? 1 : -1) * 2, 6, 0), t: 0 });
  });
  sfx.rocket();
}
function blowUpTrain() {
  if (!train || train.state !== 'run') return;
  derailTrain();
  train.cars.forEach((c, i) => setTimeout(() => { burst(c.m.position.clone().add(new THREE.Vector3(0, 2, 0)), 30, [0xff7b00, 0xffd000, 0x333333], { speed: 10, size: 0.4 }); sfx.boom(); }, 120 + i * 180));
  shake = 1.4;
}
function updateRockets(dt) {
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.t += dt;
    const target = train ? new THREE.Vector3(train.x + train.dir * 2.9, 1.8, TRK.z) : r.m.position.clone().add(r.vel);
    const want = target.clone().sub(r.m.position); const d = want.length();
    want.normalize().multiplyScalar(20);
    r.vel.lerp(want, Math.min(1, dt * (r.t < 0.25 ? 2 : 8)));
    r.m.position.addScaledVector(r.vel, dt);
    r.m.quaternion.setFromUnitVectors(UP, r.vel.clone().normalize());
    if (Math.random() < 0.9) burst(r.m.position.clone(), 1, [0xffd000, 0xff7b00, 0xaaaaaa], { g: -1, speed: 1, life: 0.5, size: 0.15 });
    if (d < 1.6 || r.t > 2) {
      burst(r.m.position.clone(), 26, [0xff7b00, 0xffd000, 0xffffff], { speed: 8, size: 0.3 }); sfx.boom();
      scene.remove(r.m); rockets.splice(i, 1);
      if (d < 1.6) blowUpTrain();
    }
  }
}

// ---------- Blocky Steve: once per game, and the lava chicken song is a countdown ----------
// He shows up QUANTITIES.steve.firstDelay s in. Laser him or let him get within SV.engageRange (in sight): the song
// (sounds/lava_chicken.mp3, all of it) starts and he chases you. Kill him before it ends (SV.hp seconds of laser):
// the song stops; chicken = poof + D.chicken.steveBust; T-Rex = the scripted scene below (SV.sceneTime, input locked):
//   turn -> fire (he's cooked, burning) -> walk up -> eat (lift into the jaw, chomp) + D.chicken.steveEat -> after
// The song ends first: the capture scene (grab -> walk to a furnace -> cook -> a rotisserie chicken comes out and says
// D.steve.lavaOver) and game over. The bust machinery is also used by the guy holding a chicken (B.hold).
// endBust() always unlocks: it runs at sceneTime, on any error, on game over and on restart.
const SV = ENTITIES.steve;
let bust = null;
function startBust(e) {
  if (bust || !started || ending || standoff || !e || !e.alive || e.state === 'busted') return false;
  e.state = 'busted';
  const hold = e.type === 'holder';
  bust = { phase: 'turn', t: 0, total: 0, e, face: player.heading, laser: false, aim: center(e), sound: null, rex: player.isRex, hold };
  if (hold) { holderFired = true; bust.rex = false; bust.bubble = steveLine(D.chicken.holderZap, HV.sceneTime); sfx.cluck(); } // no T-Rex eating here: lasers either way
  // (Steve: the song is already over by now; steveDown() stopped it)
  if (joke) joke = null; stopCadence();
  return true;
}
// little pixel sprites for smoke and fire, drawn once on tiny canvases (nearest-filtered to stay blocky)
function pixTex(rows, pal) {
  const c = document.createElement('canvas'); c.width = c.height = rows.length; const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}
const SMOKE_ROWS = ['...aaaa.','..abbbba','.abbbbba','abbbccba','abbbccba','.abbbbba','..abbba.','...aaa..'];
const FIRE_ROWS = [['...a....','...ab...','..abb.a.','.abbba..','.abcbba.','abccbba.','abcccba.','.abcba..'],
                   ['....a...','..a.ba..','..abba..','.abbbba.','.abccba.','abcccbba','.abcccba','..abba..']];
const FX_TEX = {
  smoke: pixTex(SMOKE_ROWS, { a: '#6f6a64', b: '#9a948c', c: '#c9c3b9' }),
  fire: FIRE_ROWS.map(r => pixTex(r, { a: '#e0251b', b: '#ff7b00', c: '#ffd000' })),
};
const fxs = [];
function fxSprite(kind, pos, o = {}) {
  if (fxs.length > 80) { scene.remove(fxs[0].sp); fxs[0].sp.material.dispose(); fxs.shift(); }
  const m = new THREE.SpriteMaterial({ map: kind === 'fire' ? FX_TEX.fire[0] : FX_TEX.smoke, transparent: true, depthWrite: false, opacity: o.opacity ?? 0.95 });
  const sp = new THREE.Sprite(m); sp.position.copy(pos); const s = o.size ?? 0.6; sp.scale.set(s, s, 1); sp.renderOrder = 5; scene.add(sp);
  const f = { sp, kind, life: o.life ?? (kind === 'fire' ? 0.7 : 1.4), s, grow: o.grow ?? (kind === 'fire' ? -0.4 : 1.1),
    v: new THREE.Vector3(rand(-1, 1) * (o.speed ?? 0.8), o.up ?? (kind === 'fire' ? 1.8 : 1.1), rand(-1, 1) * (o.speed ?? 0.8)), t: 0 };
  f.max = f.life; fxs.push(f); return f;
}
function fxBurst(pos, nSmoke, nFire, spread = 0.5, scale = 1) {
  for (let i = 0; i < nSmoke; i++) fxSprite('smoke', pos.clone().add(new THREE.Vector3(rand(-1, 1) * spread, rand(-0.3, 0.6) * spread, rand(-1, 1) * spread)), { size: rand(0.6, 1.1) * scale, speed: 1.4 * scale });
  for (let i = 0; i < nFire; i++) fxSprite('fire', pos.clone().add(new THREE.Vector3(rand(-1, 1) * spread, rand(-0.5, 0.4) * spread, rand(-1, 1) * spread)), { size: rand(0.45, 0.8) * scale, speed: 1.0 * scale });
}
function updateFx(dt) {
  for (let i = fxs.length - 1; i >= 0; i--) {
    const f = fxs[i]; f.t += dt; f.life -= dt;
    if (f.life <= 0) { scene.remove(f.sp); f.sp.material.dispose(); fxs.splice(i, 1); continue; }
    f.sp.position.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * 1.5);
    const s = Math.max(0.05, f.s * (1 + f.grow * f.t)); f.sp.scale.set(s, s, 1);
    f.sp.material.opacity = Math.min(1, f.life / f.max * 1.6) * (f.kind === 'smoke' ? 0.85 : 1);
    if (f.kind === 'fire') f.sp.material.map = FX_TEX.fire[Math.floor(f.t * 12) % 2]; // flicker
  }
}
function poofSteve(e) {
  if (!e || e.remove) return;
  const c = center(e);
  burst(c, 34, [0x14a5a5, 0x3a3ab0, 0x4a2f1b, 0xc69a72, 0xffffff], { speed: 6, size: 0.22 });
  burst(c, 14, [0x9a948c, 0xbdb6ab, 0xeeeeee], { speed: 2, g: -2, life: 1.4, size: 0.5, spread: 0.6 });
  fxBurst(c, 10, 8, 0.6);
  e.alive = false; e.remove = true; sfx.poof(); sfx.pop(); sfx.recordScratch(); // the music cuts out with a record scratch
}
// lasered by the T-Rex: every block goes charred brown (new materials, so other models keep theirs)
function cookSteve(e) {
  if (!e || e.cooked) return; e.cooked = true;
  const c = new THREE.Color(), char = new THREE.Color(0x3a1d0c);
  e.obj.traverse(o => { if (o.isMesh && o.material && o.material.color) { c.copy(o.material.color).lerp(char, 0.72); o.material = mat(c.getHex()); } });
  fxBurst(center(e).add(new THREE.Vector3(0, 0.5, 0)), 0, 7, 0.45, 1.3); sfx.poof();
}
function eatSteve(e) {
  if (!e || e.remove) return;
  const c = center(e);
  burst(c, 18, [0x3a1d0c, 0x5a3418, 0x2a1408], { speed: 3, size: 0.16 });
  fxBurst(c, 6, 2, 0.4);
  e.alive = false; e.remove = true; sfx.chomp(); sfx.recordScratch();
}
function endBust() {
  if (!bust) return;
  const B = bust; bust = null;
  if (B.capture) { jumpQueued = false; return; } // the furnace scene ends in game over (or a restart clears it)
  try { if (B.e && B.e.state === 'busted' && !B.e.remove) (B.hold ? smokeHolder : poofSteve)(B.e); } catch (err) { console.error(err); }
  jumpQueued = false; chatterT = Math.max(chatterT, 8);
}
function steveLine(text, life) { chickCD = 1.4; return popup(text, null, 'say chick long', life, { v: player.pos, dy: player.isRex ? 6.5 : 1.9 }); } // wraps on narrow screens
let steveT = QUANTITIES.steve.firstDelay, steveSpawned = false, steveFight = null;
const captureProps = [];
function startSteveSong(e) {
  if (steveFight || !started || ending || !e || !e.alive || e.state !== 'ok') return;
  let snd = null; try { snd = sfx.lavaChicken(Infinity); } catch (err) { console.error(err); }
  const len = snd === 'file' && sfx.lavaDuration ? sfx.lavaDuration : SV.songFallback;
  steveFight = { e, t: 0, len, snd, loopT: 1.15 }; e.fight = true;
  toast('LA LA LA LAVA CHICKEN!', 2); chickenSay(line(D.chicken.steveSong), true, 2.4);
  $('lava').hidden = false; $('lavaT').textContent = Math.ceil(len);
}
function endSteveFight(scratch) {
  if (!steveFight) return;
  if (scratch) sfx.recordScratch(); else sfx.stopLava();
  if (steveFight.e) steveFight.e.fight = false; steveFight = null; $('lava').hidden = true;
}
function steveHit(e, dmg) {
  if (bust || !e.alive || e.state !== 'ok' || ending) return;
  if (!steveFight) startSteveSong(e);
  e.hp -= dmg; if (Math.random() < 0.5) burst(center(e), 2, [0x14a5a5, 0xffd000], { speed: 3, size: 0.1, life: 0.4 });
  if (e.hp <= 0) steveDown(e);
}
function steveDown(e) {
  endSteveFight(false); // the song stops (poofSteve / eatSteve add the record scratch)
  addScore(1500, center(e).add(new THREE.Vector3(0, 1.5, 0)), 'STEVE DOWN!', 'big');
  if (player.isRex) { startBust(e); return; } // the T-Rex scene: cooked, walked up to, eaten
  poofSteve(e); steveLine(D.chicken.steveBust, 4.5);
}
function updateSteveFight(dt) {
  if (!steveSpawned && started && !ending && (steveT -= dt) <= 0) { steveSpawned = true; spawn('steve'); } // once per game
  const F = steveFight;
  if (!F) {
    if (!started || ending || bust || standoff) return;
    for (const e of entities) if (e.kind === 'steve' && e.alive && e.state === 'ok' && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < SV.engageRange
      && clearShot(center(e), player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)))) { startSteveSong(e); break; }
    return;
  }
  if (!F.e.alive || F.e.remove) { endSteveFight(false); return; }
  if (ending) return;
  F.t += dt; $('lavaT').textContent = Math.max(0, Math.ceil(F.len - F.t));
  if (F.snd === 'synth' && (F.loopT -= dt) <= 0) { F.loopT = 1.15; try { sfx.lavaChicken(); } catch (err) {} } // the placeholder jingle, looped
  if (F.t >= F.len && !bust) startCapture(F.e);
}
// the song ended first: Steve grabs the chicken, walks it to a furnace, and out comes a rotisserie chicken
function startCapture(e) {
  endSteveFight(false);
  if (player.isRex) endRex(); if (player.riding) dismount(); player.frozenT = 0;
  if (standoff) endStandoff();
  e.state = 'busted'; e.obj.rotation.z = 0;
  bust = { capture: true, phase: 'grab', t: 0, total: 0, e, face: yaw, laser: false, aim: center(e), rex: false, from: e.pos.clone() };
  mouseFire = touchFire = false; toast('THE SONG ENDED...', 1.6);
}
function updateCapture(B, dt) {
  const e = B.e, C = SV.capture, ch = player.chicken, P = e.obj.userData.parts;
  const hold = () => {
    const fx = Math.sin(e.heading), fz = Math.cos(e.heading);
    player.pos.x = e.pos.x + fx * 0.6; player.pos.z = e.pos.z + fz * 0.6; player.vel.set(0, 0, 0);
    ch.position.set(player.pos.x, 0.95, player.pos.z); ch.rotation.set(0, e.heading, 0); P.armL.rotation.x = P.armR.rotation.x = -1.3;
  };
  const walkLegs = () => { const a = Math.sin(B.total * 12) * 0.6; P.legL.rotation.x = a; P.legR.rotation.x = -a; };
  yaw = turnTo(yaw, B.face, dt * 2.5);
  if (B.phase === 'grab') { // he walks right up and picks the chicken up
    const k = Math.min(1, B.t / C.grab), dx = player.pos.x - B.from.x, dz = player.pos.z - B.from.z, d = Math.hypot(dx, dz) || 1, stop = Math.max(0, d - 0.6), sm = k * k * (3 - 2 * k);
    e.heading = Math.atan2(dx, dz); e.pos.set(B.from.x + dx / d * stop * sm, 0, B.from.z + dz / d * stop * sm); walkLegs();
    B.face = Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z) + 0.6;
    if (k >= 1) {
      let at = null; // a clear spot for the furnace, 4.5 m away
      for (let i = 0; i < 12 && !at; i++) { const a = e.heading + Math.PI + i * 0.52, p = new THREE.Vector3(e.pos.x + Math.sin(a) * 4.5, 0, e.pos.z + Math.cos(a) * 4.5); if (!collide(p.clone(), 1.2, 0)) at = p; }
      at = at || new THREE.Vector3(e.pos.x + 4.5, 0, e.pos.z);
      const f = makeFurnace(); f.position.copy(at); f.rotation.y = Math.atan2(e.pos.x - at.x, e.pos.z - at.z); scene.add(f); captureProps.push(f); B.furn = f;
      const u = new THREE.Vector3(e.pos.x - at.x, 0, e.pos.z - at.z).normalize();
      B.from = e.pos.clone(); B.to = at.clone().addScaledVector(u, 1.7); B.phase = 'walk'; B.t = 0;
      sfx.cluck(); popup('BAWK?!', player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 'red');
    }
  } else if (B.phase === 'walk') { // carries it to the furnace
    const k = Math.min(1, B.t / C.walk), f = B.furn.position;
    e.pos.lerpVectors(B.from, B.to, k); e.heading = Math.atan2(f.x - e.pos.x, f.z - e.pos.z); walkLegs(); hold();
    B.face = Math.atan2(f.x - player.pos.x, f.z - player.pos.z) + 0.5;
    if (k >= 1) { B.phase = 'cook'; B.t = 0; ch.visible = false; sfx.furnace(); fxBurst(f.clone().add(new THREE.Vector3(0, 0.6, 0)), 4, 6, 0.4); }
  } else if (B.phase === 'cook') { // into the lava
    const f = B.furn, lava = f.userData.parts.lava; lava.scale.y = 0.22 * (1.4 + Math.sin(B.t * 25) * 0.5);
    P.armL.rotation.x = P.armR.rotation.x = 0;
    if (Math.random() < dt * 10) fxSprite('smoke', f.position.clone().add(new THREE.Vector3(rand(-0.4, 0.4), 1.7, rand(-0.4, 0.4))), { size: 0.8, up: 1.6 });
    if (Math.random() < dt * 12) fxSprite('fire', f.localToWorld(new THREE.Vector3(rand(-0.3, 0.3), 0.5, 0.9)), { size: 0.45 });
    if (B.t >= C.cook) {
      const r = makeRotisserie(); r.position.copy(f.localToWorld(new THREE.Vector3(0, 0, 0.9))); r.rotation.y = f.rotation.y + Math.PI / 2; scene.add(r); captureProps.push(r);
      B.rot = r; B.rotFrom = r.position.clone(); B.rotTo = f.localToWorld(new THREE.Vector3(0, 0, 2.6)); B.phase = 'out'; B.t = 0; sfx.ding();
      B.bubble = popup(D.steve.lavaOver, null, 'say chick long', C.out + 30, { v: r.position, dy: 1.9 });
    }
  } else if (B.phase === 'out') { // a little rotisserie chicken hops out and delivers the news
    const k = Math.min(1, B.t / 0.6), r = B.rot;
    r.position.lerpVectors(B.rotFrom, B.rotTo, k); r.position.y = Math.sin(k * Math.PI) * 0.7; r.userData.parts.bird.rotation.x += dt * 4;
    B.face = Math.atan2(r.position.x - player.pos.x, r.position.z - player.pos.z);
    if (B.t >= C.out) simpleGameOver('lava', 'Rotisserie Chicken', D.steve.lavaOver, 'The lava chicken song ended before you stopped Steve.');
  }
}
function updateSteve(dt) {
  try {
    updateFx(dt); updateHolder(dt); updateSteveFight(dt);
    if (!bust) {
      if (!started || ending || standoff) return;
      for (const e of entities) if (e.kind === 'holder' && e.alive && e.state === 'ok' && lookingAt(e)) { startBust(e); break; }
      if (!bust) return;
    }
    const B = bust, e = B.e; B.t += dt; B.total += dt;
    if (B.capture) { if (!ending) updateCapture(B, dt); return; }
    if (ending || B.total >= (B.hold ? HV.sceneTime : SV.sceneTime)) { endBust(); return; }
    if (B.rex && !player.isRex) B.rex = false; // T-Rex ran out some other way: finish as the chicken
    const T = B.hold ? HV : B.rex ? SV.rex : SV.chicken;
    if (e && !e.remove) { B.face = Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z); if (B.phase !== 'eat') { B.aim.copy(center(e)); B.aim.y += 0.45; } }
    yaw = turnTo(yaw, B.face + (B.rex ? SV.rex.camSide : 0), dt * 2.5); // the camera swings around behind him (side-on for the T-Rex, so its body doesn't hide him)
    if (B.phase === 'turn') {
      if (B.t > T.turnTime || (B.t > 0.2 && Math.abs(angDiff(B.face, player.heading)) < 0.12)) { B.phase = 'fire'; B.t = 0; B.laser = true; }
    } else if (B.phase === 'fire') {
      if (Math.random() < dt * 30) burst(B.aim, 1, [0xffd000, 0xff4a1a, 0xffffff], { speed: 4, size: 0.1, life: 0.4 });
      if (Math.random() < dt * 10) fxSprite('fire', B.aim, { size: 0.4 });
      if (B.t > T.laserTime) {
        B.laser = false; B.t = 0; shake = Math.max(shake, 0.4);
        if (B.rex) { cookSteve(e); B.phase = 'walk'; B.from = player.pos.clone(); }
        else if (B.hold) { smokeHolder(e); B.phase = 'after'; }
        else { poofSteve(e); B.phase = 'after'; B.bubble = steveLine(D.chicken.steveBust, 4.5); }
      }
    } else if (B.phase === 'walk') { // the T-Rex stomps up to him, whatever the distance, in walkTime
      const k = Math.min(1, B.t / T.walkTime), d = Math.hypot(e.pos.x - B.from.x, e.pos.z - B.from.z), stop = Math.max(0, d - T.reach);
      const ease = k * k * (3 - 2 * k), ux = (e.pos.x - B.from.x) / (d || 1), uz = (e.pos.z - B.from.z) / (d || 1);
      player.pos.x = B.from.x + ux * stop * ease; player.pos.z = B.from.z + uz * stop * ease; player.vel.x = player.vel.z = 0;
      collide(player.pos, player.r, player.pos.y); player.rex.position.copy(player.pos);
      const P = player.rex.userData.parts, a = Math.sin(B.t * 14) * 0.6; P.legL.rotation.x = a; P.legR.rotation.x = -a;
      if (Math.random() < dt * 7) fxSprite('fire', center(e).add(new THREE.Vector3(rand(-0.45, 0.45), rand(-0.2, 0.9), rand(-0.45, 0.45))), { size: rand(0.5, 0.75), speed: 0.3 });
      if (Math.random() < dt * 4) fxSprite('smoke', e.pos.clone().add(new THREE.Vector3(0, e.h + 0.9, 0)), { size: 0.5, speed: 0.2, up: 1.6 });
      if (k >= 1) { B.phase = 'eat'; B.t = 0; B.lift = e.pos.clone(); sfx.stomp(); shake = Math.max(shake, 0.3); }
    } else if (B.phase === 'eat') { // jaw opens, he rises into it, chomp
      const P = player.rex.userData.parts, k = Math.min(1, B.t / T.eatTime);
      P.jaw.rotation.x = k < 0.8 ? 0.6 : 0;
      const mouth = P.head.localToWorld(new THREE.Vector3(0, -0.4, 1.4)); mouth.y -= e.h * 0.5;
      e.pos.lerpVectors(B.lift, mouth, Math.min(1, k * 1.4)); e.obj.scale.setScalar(Math.max(0.2, 1 - k * 0.7));
      if (k >= 0.8 && !e.remove) { eatSteve(e); shake = Math.max(shake, 0.35); B.bubble = steveLine(D.chicken.steveEat, 3); B.phase = 'after'; B.t = 0; }
    }
  } catch (err) { stats.errors++; console.error(err); endBust(); }
}

// ---------- The guy holding a chicken: once per game, look at him and the chicken handles it ----------
// He shows up HQ.firstDelay seconds in, HQ.spawnRange away, and stands there. Look at him (camera on him, within
// HV.lookRange, no building in the way) and the Steve scene machinery runs: input locks, the chicken says
// D.chicken.holderZap, lasers him, he goes up in smoke (smoke only, no ash pile). The chicken he held drops free
// and wanders off; it isn't an entity, so nothing can hurt it. holderFired / holderSpawned reset on a new game.
const HV = ENTITIES.holder, HQ = QUANTITIES.holder;
let holderT = HQ.firstDelay, holderSpawned = false, holderFired = false, freed = null;
function lookingAt(e) {
  const c = center(e); camera.getWorldPosition(ray.origin);
  const dx = c.x - player.pos.x, dz = c.z - player.pos.z, d = Math.hypot(dx, dz);
  if (d > HV.lookRange || Math.abs(angDiff(yaw, Math.atan2(dx, dz))) > HV.lookCone) return false;
  ray.direction.copy(c).sub(ray.origin); const len = ray.direction.length(); ray.direction.normalize();
  for (const w of walls) { const t = rayBox(w); if (t !== null && t > 0.3 && t < len) return false; } // a building's in the way
  return true;
}
function smokeHolder(e) {
  if (!e || e.remove) return;
  const c = center(e), held = e.obj.userData.parts.held;
  const at = held.getWorldPosition(new THREE.Vector3());
  // up in smoke: a column of grey puffs rising and spreading, no fire, no debris, no ash pile
  for (let i = 0; i < 18; i++) fxSprite('smoke', c.clone().add(new THREE.Vector3(rand(-0.5, 0.5), rand(-0.9, 0.9), rand(-0.5, 0.5))), { size: rand(0.7, 1.2), speed: 0.9, up: rand(1.2, 2.4), life: rand(1.4, 2.2) });
  burst(c, 12, [0x9a948c, 0xbdb6ab, 0xeeeeee], { speed: 1.6, g: -2, life: 1.6, size: 0.45, spread: 0.6 });
  e.obj.remove(held); e.alive = false; e.remove = true; sfx.poof();
  // the chicken drops free, full size, then wanders off
  const ch = makeChicken(0xffffff); ch.rotation.order = 'YXZ'; ch.scale.setScalar(0.55); ch.position.copy(at); ch.rotation.y = e.heading; scene.add(ch);
  if (freed) scene.remove(freed.obj);
  freed = { obj: ch, vy: 2.5, t: 0, ph: 0, heading: e.heading + Math.PI + rand(-0.8, 0.8), said: false };
}
function updateHolder(dt) {
  if (freed) {
    const F = freed, o = F.obj, P = o.userData.parts; F.t += dt;
    o.scale.setScalar(Math.min(1, 0.55 + F.t * 0.9));
    if (o.position.y > 0 || F.vy > 0) { F.vy -= 14 * dt; o.position.y = Math.max(0, o.position.y + F.vy * dt); P.wingL.rotation.z = -Math.abs(Math.sin(F.t * 30)); P.wingR.rotation.z = -P.wingL.rotation.z; }
    else if (F.t > 0.9) { // waddle away
      if (!F.said) { F.said = true; sfx.cluck(); }
      o.position.x += Math.sin(F.heading) * 2.4 * dt; o.position.z += Math.cos(F.heading) * 2.4 * dt; collide(o.position, 0.4, 0);
      F.ph += dt * 12; P.legL.rotation.x = Math.sin(F.ph) * 0.6; P.legR.rotation.x = -P.legL.rotation.x; P.wingL.rotation.z = P.wingR.rotation.z = 0;
      o.rotation.y = F.heading;
    }
    if (F.t > HV.freedLife) { scene.remove(o); freed = null; }
  }
  if (holderSpawned || !started || ending) return;
  holderT -= dt;
  if (holderT <= 0) { holderSpawned = true; const e = spawn('holder'); e.heading = Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z); e.obj.rotation.y = e.heading; }
}
function resetHolder() { holderT = HQ.firstDelay; holderSpawned = holderFired = false; if (freed) scene.remove(freed.obj); freed = null; }

// ---------- TheHannah: laser Asriel and it's game over ----------
// phases: enter (walks up) -> confront (says D.hannah.arrive) -> grab (GAME OVER, says D.hannah.gameOver)
//         -> leave (walks off with the chicken and Asriel, a quip or two) -> gone
let ending = null, round = 1;
function triggerHannah(cat) {
  if (ending) return;
  endBust();
  try { sfx.heKnew(); } catch (err) { console.error(err); } // "at this moment he knew he messed up"
  ending = { phase: 'enter', t: 0, cat, ph: 0, quipT: 1.5, quips: 0 };
  mouseFire = touchFire = false; keys.clear(); actHeld = false; sfx.laser(false, false);
  if (player.riding) dismount();
  if (player.isRex) { player.isRex = false; player.r = 0.45; player.rexT = 0; stats.charge = 0; player.chicken.visible = true; player.rex.visible = false; }
  player.vel.set(0, 0, 0); player.pos.y = 0; collide(player.pos, player.r, 0);
  player.chicken.position.copy(player.pos);
  cat.state = 'held'; cat.heading = Math.atan2(player.pos.x - cat.pos.x, player.pos.z - cat.pos.z); cat.obj.rotation.y = cat.heading;
  const C = ENTITIES.hannah, h = C.make(); h.rotation.order = 'YXZ'; h.scale.setScalar(C.scale || 1);
  // she walks in from in front of the camera, so you watch her come
  const start = new THREE.Vector3(player.pos.x + Math.sin(yaw) * 12, 0, player.pos.z + Math.cos(yaw) * 12); collide(start, 0.4, 0);
  h.position.copy(start); h.rotation.y = Math.atan2(player.pos.x - start.x, player.pos.z - start.z); scene.add(h); ending.h = h;
  ending.tag = popup(C.name, null, 'tag', 9999, { v: h.position, dy: 2.75 }); ending.tag.keep = true;
  popup(line(D.blackcat.lasered), center(cat).add(new THREE.Vector3(0, 0.8, 0)), 'say', 2); sfx.meow();
  popup(line(D.hannah.spotted), null, 'say hannah', 2.2, { v: h.position, dy: 3.2 });
  toast('UH OH...', 1.8);
  document.body.classList.add('ending'); $('hint').style.display = 'none';
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (err) {}
}
function walk(P, ph, amt) { const a = Math.sin(ph) * amt; P.legL.rotation.x = a; P.legR.rotation.x = -a; P.armL.rotation.x = -a; P.armR.rotation.x = a; }
function showGameOver(stage) {
  const go = $('gameover'); go.classList.add('show');
  if (HANNAH_WHO != null) $('goWho').textContent = HANNAH_WHO;
  if (stage === 'arrive') { $('goWhy').hidden = true; $('goTitle').hidden = true; $('again').hidden = true; $('goCard').hidden = true; $('hannahSays').textContent = line(D.hannah.arrive); return; }
  $('goTitle').hidden = false; $('hannahSays').textContent = line(D.hannah.gameOver);
  $('goWhy').textContent = 'You messed with Azriel.'; $('goWhy').hidden = false;
  $('goCard').innerHTML = `<b>ROUND ${round} SCORECARD</b><div>${cardMarkup()}<span>Score</span><b>${stats.score.toLocaleString()}</b></div>`; $('goCard').hidden = false;
  sfx.gameover();
}
function carryChicken(E) {
  // tucked under her arm, at her side, so she stays in view
  const h = E.h, ch = player.chicken, CP = ch.userData.parts, fx = Math.sin(h.rotation.y), fz = Math.cos(h.rotation.y), rx = -fz, rz = fx, k = ENTITIES.hannah.scale || 1;
  ch.position.set(h.position.x + (rx * 0.55 + fx * 0.1) * k, (0.95 + Math.sin(E.t * 18) * 0.03) * k, h.position.z + (rz * 0.55 + fz * 0.1) * k); ch.rotation.y = h.rotation.y + Math.PI / 2;
  ch.scale.setScalar(0.8);
  const f = Math.sin(performance.now() / 45) * 0.9; CP.wingL.rotation.z = -Math.abs(f) - 0.05; CP.wingR.rotation.z = Math.abs(f) + 0.05;
  CP.legL.rotation.x = Math.sin(E.t * 16) * 0.7; CP.legR.rotation.x = -CP.legL.rotation.x;
}
function updateEnding(dt) {
  if (ending.simple) { ending.t += dt; return; } // health / furnace game over: nothing to animate
  const E = ending, h = E.h, P = h.userData.parts, C = ENTITIES.hannah, ch = player.chicken; E.t += dt;
  pitch += (0.3 - pitch) * Math.min(1, dt * 3);
  if (E.phase === 'enter') {
    const dx = player.pos.x - h.position.x, dz = player.pos.z - h.position.z, d = Math.hypot(dx, dz);
    h.rotation.y = Math.atan2(dx, dz); ch.rotation.y = Math.atan2(-dx, -dz);
    if (d > 1.6) { const st = Math.min(d - 1.6, C.speed * dt); h.position.x += dx / d * st; h.position.z += dz / d * st; E.ph += dt * C.speed * 3; walk(P, E.ph, 0.6); }
    if (E.t > 6 && d > 1.6) h.position.set(player.pos.x - dx / d * 1.6, 0, player.pos.z - dz / d * 1.6);
    if (d <= 1.65 || E.t > 6) { E.phase = 'confront'; E.t = 0; showGameOver('arrive'); popup(line(D.hannah.arrive), null, 'say hannah', C.confrontTime, { v: h.position, dy: 3.2 }); }
  } else if (E.phase === 'confront') {
    // arms crossed... then one finger wagging at the chicken
    P.legL.rotation.x = P.legR.rotation.x = 0; P.armL.rotation.x = -0.6; P.armL.rotation.z = 0.9;
    P.armR.rotation.x = -1.5 + Math.sin(E.t * 9) * 0.15; P.armR.rotation.z = 0;
    P.head.rotation.z = Math.sin(E.t * 3) * 0.08;
    if (E.t > C.confrontTime) { E.phase = 'grab'; E.t = 0; sfx.cluck(); showGameOver('over'); P.armL.rotation.z = 0; P.head.rotation.z = 0; }
  } else if (E.phase === 'grab') {
    P.legL.rotation.x = P.legR.rotation.x = 0; P.armL.rotation.x = -0.5; P.armR.rotation.x = -0.4; P.armR.rotation.z = -0.6; // hand on hip
    carryChicken(E);
    if (E.t > 1.2) $('again').hidden = false;
    if (E.t > C.grabTime) { E.phase = 'leave'; E.t = 0; E.heading = yaw + 2.3; }
  } else if (E.phase === 'leave') {
    // off to the side, so the camera sees her, the chicken and Asriel go
    h.rotation.y = turnTo(h.rotation.y, E.heading, dt * 4);
    h.position.x += Math.sin(h.rotation.y) * C.leaveSpeed * dt; h.position.z += Math.cos(h.rotation.y) * C.leaveSpeed * dt;
    collide(h.position, 0.4, 0); E.ph += dt * C.leaveSpeed * 3; walk(P, E.ph, 0.5); P.armL.rotation.x = -0.5;
    carryChicken(E);
    if ((E.quipT -= dt) <= 0 && E.quips < 2) { E.quipT = 3.6; E.quips++; popup(line(D.hannah.quips), null, 'say hannah', 3.2, { v: h.position, dy: 3.2 }); }
    const cat = E.cat, rx = Math.cos(h.rotation.y), rz = -Math.sin(h.rotation.y);
    const tx = h.position.x + rx * 0.8 - Math.sin(h.rotation.y) * 0.3, tz = h.position.z + rz * 0.8 - Math.cos(h.rotation.y) * 0.3;
    const cdx = tx - cat.pos.x, cdz = tz - cat.pos.z, cd = Math.hypot(cdx, cdz), cs = Math.min(cd, 5 * dt);
    if (cd > 0.01) { cat.pos.x += cdx / cd * cs; cat.pos.z += cdz / cd * cs; }
    cat.heading = cd > 0.3 ? Math.atan2(cdx, cdz) : h.rotation.y; cat.obj.rotation.y = cat.heading; animLegs(cat, cs / dt, dt);
    if (E.t > C.leaveTime) { scene.remove(h); cat.remove = true; ch.visible = false; E.phase = 'gone'; if (E.tag) E.tag.life = 0; }
  }
}
function resetGame() {
  for (const e of entities) scene.remove(e.obj); entities.length = 0;
  for (const p of props) scene.remove(p.mesh); props.length = 0;
  for (const p of pops) p.el.remove(); pops.length = 0;
  for (const p of P) p.life = 0;
  if (lucky) scene.remove(lucky.obj); lucky = null; tractor.visible = false;
  for (const c of cobs) scene.remove(c.m); cobs.length = 0; cornQueue.length = 0;
  for (const L of loot) scene.remove(L.obj); loot.length = 0;
  for (const pp of poops) scene.remove(pp.obj); poops.length = 0; poopT = rand(...QUANTITIES.poop.every);
  chatterT = rand(9, 15); chickCD = 0; cardHTML = ''; joke = null; stopCadence(); sprintT = 0; cadenceCD = rand(20, 35);
  if (ending && ending.h) scene.remove(ending.h); ending = null;
  removeTrain(false); trainWait = TQ.firstDelay;
  if (standoff) endStandoff(); standoffCD = 0; bust = null; resetHolder();
  endSteveFight(false); sfx.stopLava(); steveT = QUANTITIES.steve.firstDelay; steveSpawned = false;
  for (const m of captureProps) scene.remove(m); captureProps.length = 0;
  for (const f of forks) scene.remove(f.m); forks.length = 0;
  luckyGone = false; luckyT = LC.firstVisit; luckyHp = LC.hp; rayMesh.visible = false; cowSayT = -1;
  restoreBuildings(); $('goWhy').hidden = true; if (HANNAH_WHO != null) $('goWho').textContent = HANNAH_WHO; for (const r of rockets) scene.remove(r.m); rockets.length = 0;
  for (const k of Object.keys(stats)) if (k !== 'errors') stats[k] = 0;
  allDone = false; objHTML = '';
  Object.assign(player, { isRex: false, rexT: 0, r: 0.45, riding: null, knockCD: 0, onGround: true, flaps: 0, heading: Math.PI / 4, hp: ENTITIES.player.hp, hurtT: 99, frozenT: 0 });
  player.chicken.visible = true;
  player.pos.set(10, 0, 10); player.vel.set(0, 0, 0);
  player.chicken.visible = true; player.rex.visible = false; player.chicken.rotation.set(0, 0, 0); player.chicken.scale.setScalar(1);
  setLock(null); yaw = Math.PI / 4; pitch = 0.25; carN = 0; trainT = 0; trainDog = null; refillT = 0;
  huddleT = QUANTITIES.human.huddleRespawnDelay; for (const k of Object.keys(spawnT)) delete spawnT[k];
  initWorld();
  document.body.classList.remove('ending'); $('gameover').classList.remove('show'); $('goTitle').hidden = true; $('goCard').hidden = true;
  started = true; clock = performance.now(); round++;
  if (!isTouch) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
  toast('ROUND ' + round + ': CAUSE CHAOS', 1.6); sfx.cluck();
}
let clock = performance.now(), hudScore = -1, simT = 0;
// health bar + the mercy prompt ("Do you feel sorry for this human?")
let hudHp = -1, mercyNow = null;
function updateHud() {
  const hp = Math.round(player.hp);
  if (hp !== hudHp) { hudHp = hp; $('hpFill').style.width = (player.hp / ENTITIES.player.hp * 100).toFixed(1) + '%'; $('hpNum').textContent = hp; $('hpBox').classList.toggle('low', hp <= 30); }
  $('hpBox').classList.toggle('frozen', player.frozenT > 0);
  mercyNow = started && !ending && !bust && !standoff && !luckyGone && !player.isRex ? mercyTarget() : null;
  const m = $('mercy'); if (m.hidden === !!mercyNow) m.hidden = !mercyNow;
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - clock) / 1000)); clock = now;
  try { if (!paused && !settingsOpen()) update(dt); renderer.render(scene, camera); } catch (err) { stats.errors++; console.error(err); }
  requestAnimationFrame(frame);
}
function update(dt) {
  {
    if (ending) updateEnding(dt); else updatePlayer(dt);
    for (const e of entities) if (e !== player.riding) updateEntity(e, dt);
    for (let i = entities.length - 1; i >= 0; i--) if (entities[i].remove) { scene.remove(entities[i].obj); entities.splice(i, 1); }
    updateLock(dt); updateAimAssist(dt); updateCamera(dt); updateLaser(dt); updateLockMark(); if (!ending && !bust) updateAct(dt); respawn(dt); updateLucky(dt); updateCorn(dt); updateTrain(dt); updateSteve(dt);
    updateForks(dt); updateBuildings(dt); updateCowSay(dt); updateHud();
    updateLoot(dt); updatePoop(dt); updateChatter(dt); simT += dt;
    $('bCorn').classList.toggle('busy', cornBusy());
    updateParticles(dt); updateProps(dt); updatePops(dt);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
    if (hudScore !== stats.score) { hudScore = stats.score; $('pts').textContent = stats.score.toLocaleString(); }
    $('meter').style.width = (stats.charge / REX_COST * 100).toFixed(1) + '%';
    const sc = $('score'); sc.classList.toggle('ready', stats.charge >= REX_COST && !player.isRex); sc.classList.toggle('rex', player.isRex);
    $('meterLabel').textContent = player.isRex ? `T-Rex ${Math.ceil(player.rexT)}s` : stats.charge >= REX_COST ? (isTouch ? 'READY: tap REX' : 'READY: press T') : 'T-Rex charge';
    $('bRex').classList.toggle('ready', stats.charge >= REX_COST && !player.isRex);
    renderObj(); renderCard();
  }
}
updateCamera(0); checkOrientation(); requestAnimationFrame(frame);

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
      for (let p = PITCH_MIN; p <= 1.2; p += 0.02) { pitch = p; updateCamera(0); if (pick().e === e) return true; }
    }
    return false;
  },
  ENTITIES, QUANTITIES, CFG, rollSpawn, countOf, DIALOGUE: D,
  loot, poops, dropLoot: (k, x, z) => dropLoot(new THREE.Vector3(x ?? player.pos.x + 3, 0, z ?? player.pos.z), k), dropPoop: () => dropPoop(),
  poopAt(x, z) { const pp = dropPoop(); pp.obj.position.set(x, 0, z); return pp; },
  chatter() { chatterT = 0; chickCD = 0; },
  get pops() { return pops.map(p => ({ text: p.el.textContent, cls: p.el.className })); },
  get card() { return Object.fromEntries(CARD.map(([k]) => [k, stats[k]])); },
  spawnAt(kind, x, z) { return spawn(kind, new THREE.Vector3(x, 0, z)); },
  get hannahObj() { return ending && ending.h; },
  lucky: () => callLucky(), corn: () => cornStrike(), restart: () => resetGame(), hannah: c => triggerHannah(c),
  get luckyState() { return lucky ? { phase: lucky.phase, target: lucky.tgt && lucky.tgt.type } : null; },
  get cornState() { return { queued: cornQueue.length, falling: cobs.length }; },
  get ending() { return ending ? { phase: ending.phase, t: ending.t } : null; },
  get started() { return started; }, get round() { return round; },
  // advance the simulation without rendering (headless tests run at ~2 fps)
  tick(sec, step = 1 / 30) { try { for (let i = 0, n = Math.round(sec / step); i < n; i++) update(step); } catch (err) { stats.errors++; console.error(err); } },
  spawnTrain: d => spawnTrain(d), get trainState() { return train ? { state: train.state, x: train.x, dir: train.dir, t: train.t } : null; },
  get chatter() { return { joke: joke && joke.punch, cadence: cadence && cadence.i, chatterT, cadenceCD }; }, setChatter(t, c) { chatterT = t; if (c != null) cadenceCD = c; },
  get standoff() { return standoff ? { phase: standoff.phase, t: standoff.t, laser: standoff.laser } : null; }, get rockets() { return rockets.length; },
  get bust() { return bust ? { phase: bust.phase, t: bust.t, total: bust.total, laser: bust.laser, sound: bust.sound, rex: bust.rex, hold: !!bust.hold } : null; },
  get holder() { const e = entities.find(x => x.kind === 'holder'); return { spawned: holderSpawned, fired: holderFired, timer: holderT, alive: !!(e && e.alive), state: e ? e.state : null, freed: freed ? { t: freed.t, y: freed.obj.position.y, x: freed.obj.position.x, z: freed.obj.position.z } : null }; },
  spawnHolder(dist = 12, ang = null) { holderSpawned = true; const a = ang ?? yaw; const e = spawn('holder', new THREE.Vector3(player.pos.x + Math.sin(a) * dist, 0, player.pos.z + Math.cos(a) * dist)); e.heading = a + Math.PI; e.obj.rotation.y = e.heading; return true; },
  setYaw(v) { yaw = v; },
  // test-only: LOCK + phone input
  toggleLock: () => toggleLock(), get lock() { return lock ? { kind: lock.kind, type: lock.type, alive: lock.alive, d: flatD(lock), e: lock } : null; },
  get paused() { return paused; }, get pitch() { return pitch; }, get aimed() { return aimed; },
  get health() { return { hp: player.hp, frozen: player.frozenT }; }, hurt: n => hurtChicken(n), freeze: () => freezeChicken(),
  get buildings() { return blds.map(b => ({ name: b.name, hp: b.hp, dead: b.dead, falling: b.fall >= 0, x: b.x, z: b.z, h: b.h, w: b.w, d: b.d })); },
  get luckyInfo() { return { gone: luckyGone, hp: luckyHp, timer: luckyT, phase: lucky ? lucky.phase : null, mercy: lucky ? lucky.mercy : null, pos: lucky ? lucky.obj.position.toArray() : null, tgt: lucky && lucky.tgt ? lucky.tgt.kind : null }; },
  luckyVisit() { luckyT = 0; }, mercy: () => callLucky(), get mercyShown() { return !$('mercy').hidden; },
  get steveInfo() { return { spawned: steveSpawned, timer: steveT, fight: steveFight ? { t: steveFight.t, len: steveFight.len, snd: steveFight.snd } : null, capture: bust && bust.capture ? bust.phase : null }; },
  setSongLeft(sec) { if (steveFight) steveFight.t = steveFight.len - sec; },
  get forks() { return forks.length; }, get ended() { return ending ? { simple: ending.simple || null, phase: ending.phase } : null; },
  get goText() { return { title: !$('goTitle').hidden, who: $('goWho').textContent, says: $('hannahSays').textContent, why: $('goWhy').hidden ? '' : $('goWhy').textContent }; },
  // test-only: point the camera so the crosshair lands nearest (x, y, z), then hold fire for sec seconds; returns the miss distance
  laserAt(x, y, z, sec = 1) {
    const tgt = new THREE.Vector3(x, y, z); yaw = Math.atan2(tgt.x - player.pos.x, tgt.z - player.pos.z); player.heading = yaw;
    let bp = pitch, bd = Infinity; for (let p = PITCH_MIN; p <= 1.2; p += 0.02) { pitch = p; updateCamera(0); const d = pick().point.distanceTo(tgt); if (d < bd) { bd = d; bp = p; } }
    pitch = bp; mouseFire = true; for (let t = 0; t < sec; t += 1 / 30) update(1 / 30); mouseFire = false; update(1 / 30); return bd;
  },
  quiet({ steve = true, lucky = true } = {}) { if (steve) steveSpawned = true; if (lucky) luckyT = 1e9; }, // test-only: keep Steve / Lucky out of a test
  get draw() { const r = renderer.info.render; return { calls: r.calls, triangles: r.triangles }; },
  get canvasSize() { return [renderer.domElement.width, renderer.domElement.height]; },
  get inputLocked() { return !!bust; }, get lavaLoaded() { return sfx.lavaLoaded; }, get lavaPlaying() { return sfx.lavaPlaying; }, get clipsLoaded() { return sfx.clipsLoaded; }, get yaw() { return yaw; }, get laser() { return { heat: laserHeat, overheat: overheatT, firing }; },
  spawnSteve(dist = 20) { steveSpawned = true; const a = rand(0, Math.PI * 2); return spawn('steve', new THREE.Vector3(clamp(player.pos.x + Math.sin(a) * dist, -100, 100), 0, clamp(player.pos.z + Math.cos(a) * dist, -100, 100))); },
  standOnTrack(x = 0) { player.pos.set(x, 0, TRK.z); player.vel.set(0, 0, 0); player.onGround = true; },
  spawnBlackCat() { if (countOf('blackcat') >= QUANTITIES.blackcat.max) return true; const e = spawn('blackcat', new THREE.Vector3(player.pos.x + Math.sin(yaw) * 6, 0, player.pos.z + Math.cos(yaw) * 6)); return !!e; },
  clearHumans() { for (const e of entities) if (e.type === 'human') { e.alive = false; e.remove = true; } },
  goTo(type) { const e = entities.find(x => x.type === type && x.alive); if (!e) return false; player.pos.set(e.pos.x + 1.2, 0, e.pos.z); return true; },
};
