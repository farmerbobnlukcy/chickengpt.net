// Tiny synthesized sound kit. Nothing to download, except one optional clip:
// sounds/lava_chicken.mp3 (a file the owner supplies). If it is missing or won't decode,
// sfx.lavaChicken() plays a short synthesized placeholder jingle instead.
let ctx = null, master = null, laser = null, on = true;
const LAVA_URL = new URL('./sounds/lava_chicken.mp3', import.meta.url).href;
let lavaBuf = null, lavaTried = false, lavaPlay = null, lavaGain = null;
function loadLava() {
  if (lavaTried || !ctx) return; lavaTried = true;
  fetch(LAVA_URL).then(r => (r.ok ? r.arrayBuffer() : null))
    .then(b => b && new Promise((ok, bad) => ctx.decodeAudioData(b, ok, bad)))
    .then(buf => { if (buf) lavaBuf = buf; }).catch(() => { lavaBuf = null; });
}

// two more of the owner's clips: the train standoff song (a 6 s cut, 1:00-1:06) and the TheHannah sting
// plus Hannah's cameo (sounds/cameo_hannah_azriel.wav), played right after the sting when Azriel is lasered
const CLIPS = { train: new URL('./sounds/chicken_train.mp3', import.meta.url).href, knew: new URL('./sounds/he_knew.mp3', import.meta.url).href,
  cameo: new URL('./sounds/cameo_hannah_azriel.wav', import.meta.url).href };
const clipBuf = {}, clipSrc = {}; let clipsTried = false;
function loadClips() {
  if (clipsTried || !ctx) return; clipsTried = true;
  for (const [k, url] of Object.entries(CLIPS))
    fetch(url).then(r => (r.ok ? r.arrayBuffer() : null))
      .then(b => b && new Promise((ok, bad) => ctx.decodeAudioData(b, ok, bad)))
      .then(buf => { if (buf) clipBuf[k] = buf; }).catch(() => {});
}
function playClip(k, vol = 1.4) { // returns the clip length in seconds, or 0 if it can't play
  const buf = clipBuf[k]; if (!buf || !ctx || !on || ctx.state !== 'running') return 0;
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = buf; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.setValueAtTime(vol, t + Math.max(0.05, buf.duration - 0.08)); g.gain.linearRampToValueAtTime(0.0001, t + buf.duration);
  s.connect(g); g.connect(master); s.start(t); s.stop(t + buf.duration + 0.02);
  clipSrc[k] = s; s.onended = () => { if (clipSrc[k] === s) delete clipSrc[k]; };
  return buf.duration;
}
function stopClip(k) { const s = clipSrc[k]; delete clipSrc[k]; if (s) try { s.stop(); } catch (e) {} }

export function initAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    loadLava(); loadClips();
  } catch (e) { ctx = null; }
}
// the rotate-your-phone pause: freeze every sound (songs included) and pick up where they left off
export function setAudioPaused(p) { try { if (ctx) { if (p) ctx.suspend(); else ctx.resume(); } } catch (e) {} }
export function toggleSound() { on = !on; if (master) master.gain.value = on ? 0.35 : 0; return on; }

function tone(type, f0, f1, dur, vol = 0.5, delay = 0) {
  if (!ctx || !on || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.5, freq = 1200, delay = 0) {
  if (!ctx || !on || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay;
  const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(); s.buffer = b;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

export const sfx = {
  laser(active, rex) {
    if (!ctx) return;
    if (active && on && !laser && ctx.state === 'running') {
      const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = rex ? 110 : 520;
      l.frequency.value = 28; lg.gain.value = rex ? 30 : 120;
      l.connect(lg); lg.connect(o.frequency);
      g.gain.value = 0.12; o.connect(g); g.connect(master); o.start(); l.start();
      laser = { o, l, g };
    } else if ((!active || !on) && laser) {
      const L = laser; laser = null;
      L.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      setTimeout(() => { try { L.o.stop(); L.l.stop(); } catch (e) {} }, 150);
    }
  },
  pop() { noise(0.25, 0.6, 2500); tone('square', 600, 120, 0.2, 0.25); },
  poof() { noise(0.4, 0.5, 900); },
  boom() { noise(0.8, 0.9, 500); tone('sine', 120, 40, 0.6, 0.6); },
  clang() { tone('square', 900, 300, 0.25, 0.25); tone('triangle', 1300, 500, 0.3, 0.2, 0.03); noise(0.15, 0.3, 4000); },
  cluck() { tone('square', 700, 450, 0.08, 0.2); tone('square', 900, 500, 0.1, 0.2, 0.1); },
  bark() { tone('sawtooth', 380, 160, 0.12, 0.35); noise(0.08, 0.2, 1500); },
  meow() { tone('triangle', 500, 900, 0.18, 0.25); tone('triangle', 900, 400, 0.25, 0.25, 0.18); },
  scream() { tone('sawtooth', 700, 1100, 0.35, 0.15); },
  honk() { tone('square', 330, 320, 0.25, 0.3); tone('square', 415, 410, 0.25, 0.25); },
  jump() { tone('square', 300, 700, 0.12, 0.15); },
  flap() { noise(0.1, 0.25, 700); },
  stomp() { tone('sine', 90, 35, 0.3, 0.7); noise(0.2, 0.4, 300); },
  roar() { tone('sawtooth', 140, 55, 1.4, 0.5); tone('sawtooth', 210, 70, 1.2, 0.3); noise(1.3, 0.5, 600); },
  ufo() { for (let i = 0; i < 4; i++) tone('sine', 420 + i * 60, 900 - i * 40, 0.3, 0.18, i * 0.25); },
  beam() { tone('triangle', 200, 1400, 2.4, 0.22); tone('sine', 300, 1800, 2.4, 0.12, 0.05); },
  whistle() { tone('sine', 1800, 500, 1.1, 0.15); tone('sine', 1500, 420, 1.1, 0.1, 0.3); },
  popcorn() { for (let i = 0; i < 5; i++) noise(0.06, 0.45, 3000, i * 0.05 + Math.random() * 0.03); tone('sine', 140, 50, 0.4, 0.5); },
  gameover() { [392, 370, 349, 262].forEach((f, i) => tone('triangle', f, f * 0.98, i === 3 ? 0.9 : 0.35, 0.3, i * 0.38)); },
  horn() { tone('sawtooth', 311, 305, 0.9, 0.18); tone('sawtooth', 392, 385, 0.9, 0.14); },
  bell() { for (let i = 0; i < 6; i++) tone('square', 1250, 1200, 0.12, 0.12, i * 0.28); },
  crash() { noise(1.2, 0.9, 700); tone('square', 600, 80, 0.8, 0.3); tone('sine', 90, 30, 1.0, 0.7, 0.1); noise(0.5, 0.5, 3000, 0.35); },
  coin() { tone('square', 988, 988, 0.08, 0.18); tone('square', 1319, 1319, 0.22, 0.18, 0.08); },
  chomp() { tone('square', 220, 90, 0.12, 0.35); noise(0.12, 0.5, 900, 0.02); tone('square', 180, 70, 0.14, 0.3, 0.16); noise(0.1, 0.4, 700, 0.17); },
  plop() { tone('sine', 260, 90, 0.12, 0.25); },
  splat() { noise(0.18, 0.5, 600); tone('sine', 180, 60, 0.15, 0.3); },
  boing() { tone('triangle', 180, 520, 0.25, 0.3); tone('sine', 520, 240, 0.2, 0.15, 0.12); },
  // the standoff tune: an original 8-bit chug, about 6.4 s. Returns its length in seconds.
  song() {
    const F = { D4: 293.7, E4: 329.6, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, A2: 110, E2: 82.4, G2: 98, D3: 146.8 };
    const q = 0.2; // one eighth note
    const mel = [['E5',1],['E5',1],['G5',1],['E5',1],['A5',2],['G5',2],['E5',1],['D5',1],['E5',1],['G5',1],['E5',4],
                 ['E5',1],['E5',1],['G5',1],['E5',1],['A5',2],['G5',2],['D5',1],['E5',1],['D5',1],['B4',1],['A4',4]];
    let t = 0;
    for (const [n, len] of mel) { tone('square', F[n], F[n], q * len * 0.9, 0.12, t); t += q * len; }
    const bass = ['A2','A2','E2','E2','G2','G2','D3','D3'];
    for (let i = 0; i < 32; i++) {
      const b = F[bass[Math.floor(i / 4) % bass.length]];
      tone('triangle', b, b, q * 0.8, 0.28, i * q);
      noise(0.07, i % 2 ? 0.28 : 0.12, 2600, i * q + q / 2); // the chug
    }
    tone('sine', 1800, 1500, 0.5, 0.12, 30 * q); // whistle at the end
    return 32 * q;
  },
  rocket() { noise(0.6, 0.35, 1800); tone('sawtooth', 220, 900, 0.5, 0.12); },
  // the Blocky Steve moment: the user's clip if it loaded, else an original placeholder jingle.
  // Goes through master, so the M / sound toggle mutes it. Returns 'file', 'synth' or null (silent).
  lavaChicken(clip = 4) {
    if (!ctx || !on || ctx.state !== 'running') return null;
    if (lavaPlay) { try { lavaPlay.stop(); } catch (e) {} lavaPlay = null; }
    if (lavaBuf) {
      const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, len = Math.min(clip, lavaBuf.duration);
      s.buffer = lavaBuf; g.gain.setValueAtTime(1.6, t);
      g.gain.setValueAtTime(1.6, t + Math.max(0, len - 0.35)); g.gain.linearRampToValueAtTime(0.0001, t + len);
      s.connect(g); g.connect(master); s.start(t); s.stop(t + len + 0.05);
      s.onended = () => { if (lavaPlay === s) lavaPlay = null; }; lavaPlay = s; lavaGain = g;
      return 'file';
    }
    // placeholder: a bubbly rising arpeggio and a lava "bloop" (original, not any real song)
    [262, 330, 392, 523, 392, 523, 659].forEach((f, i) => tone('square', f, f, 0.13, 0.13, i * 0.12));
    tone('sine', 180, 60, 0.5, 0.35, 0.9); noise(0.3, 0.25, 700, 0.95);
    return 'synth';
  },
  // Steve is destroyed: cut the lava chicken music with a quick record scratch (original synth, a "wik-wik")
  recordScratch() {
    if (!ctx) return;
    if (lavaPlay && lavaGain) { const t = ctx.currentTime; try { lavaGain.gain.cancelScheduledValues(t); lavaGain.gain.setValueAtTime(lavaGain.gain.value, t); lavaGain.gain.linearRampToValueAtTime(0.0001, t + 0.12); lavaPlay.stop(t + 0.15); } catch (e) {} lavaPlay = null; }
    tone('sawtooth', 900, 180, 0.12, 0.22); noise(0.12, 0.35, 2500);
    tone('sawtooth', 220, 1100, 0.1, 0.18, 0.13); noise(0.1, 0.3, 3000, 0.13);
  },
  get lavaPlaying() { return !!lavaPlay; },
  // the train standoff: the owner's clip on a loop if it loaded, else the original chiptune. Returns seconds until the next loop.
  trainSong() { return playClip('train', 1.3) || this.song(); },
  // TheHannah shows up: "at this moment he knew he messed up"
  heKnew() { return playClip('knew', 1.6); },
  // ...then Hannah's cameo line (15 s). Returns its length, or 0 if it can't play.
  hannahCameo() { return playClip('cameo', 1.4); },
  stopCameo() { stopClip('cameo'); },
  get cameoPlaying() { return !!clipSrc.cameo; },
  get clipsLoaded() { return Object.keys(clipBuf); },
  get lavaLoaded() { return !!lavaBuf; },
  get lavaDuration() { return lavaBuf ? lavaBuf.duration : 0; }, // seconds of sounds/lava_chicken.mp3 (0 until it loads)
  // stop the lava chicken song with a short fade (no scratch)
  stopLava() { if (!ctx || !lavaPlay) return; const t = ctx.currentTime; try { lavaGain.gain.cancelScheduledValues(t); lavaGain.gain.setValueAtTime(lavaGain.gain.value, t); lavaGain.gain.linearRampToValueAtTime(0.0001, t + 0.2); lavaPlay.stop(t + 0.25); } catch (e) {} lavaPlay = null; },
  // Lucky's stop-motion ray: a stuttering, stepped zap (original synth)
  freezeRay() { for (let i = 0; i < 6; i++) tone('square', 1400 - i * 150, 1400 - i * 150, 0.05, 0.12, i * 0.07); noise(0.25, 0.2, 4000, 0.05); },
  // a pitchfork whooshing through the air, and a hit
  forkThrow() { noise(0.25, 0.25, 1600); tone('triangle', 500, 250, 0.2, 0.1); },
  hurt() { tone('square', 420, 160, 0.18, 0.2); noise(0.1, 0.3, 1500); },
  // a building comes down
  crumble() { noise(1.2, 0.45, 500); tone('sawtooth', 90, 40, 1.0, 0.25); },
  moo() { tone('sawtooth', 190, 140, 0.55, 0.16); tone('sine', 150, 110, 0.6, 0.18, 0.05); },
  furnace() { noise(1.4, 0.3, 900); tone('sine', 110, 70, 1.2, 0.2); },
  ding() { tone('sine', 880, 880, 0.15, 0.3); tone('sine', 1320, 1320, 0.25, 0.3, 0.12); },
};
