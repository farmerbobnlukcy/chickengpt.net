const storageKey = 'chicken-simulator-controls';
const defaults = { moveSensitivity: 45, aimSensitivity: 100, aimAssist: true, tiltWalk: false, tiltTurn: false };
export const controls = { ...defaults };
export const tilt = { x: 0, y: 0 };
const dialog = document.getElementById('settings');
const status = document.getElementById('motionStatus');
const sensitivity = { moveSensitivity: [20, 100], aimSensitivity: [25, 200] };
let neutral = null, lastSample = -Infinity;
let motionPermission = typeof window.DeviceOrientationEvent?.requestPermission !== 'function';
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const key of Object.keys(defaults)) {
    if (typeof saved?.[key] !== typeof defaults[key]) continue;
    controls[key] = sensitivity[key] ? Math.max(sensitivity[key][0], Math.min(sensitivity[key][1], saved[key])) : saved[key];
  }
} catch {} // Storage can be disabled in private browsing.

for (const key of Object.keys(controls)) {
  const input = document.getElementById(key);
  if (sensitivity[key]) input.value = controls[key];
  else input.checked = controls[key];
  input.addEventListener('input', async () => {
    if (key.startsWith('tilt') && input.checked && !motionPermission) {
      try { motionPermission = await window.DeviceOrientationEvent.requestPermission() === 'granted'; }
      catch { motionPermission = false; }
      if (!motionPermission) {
        input.checked = false;
        status.textContent = 'Motion permission was denied.';
        return;
      }
    }
    if (key.startsWith('tilt')) {
      neutral = null;
      tilt.x = tilt.y = 0;
      status.textContent = input.checked ? 'Hold your device comfortably to set its neutral position.' : '';
    }
    controls[key] = sensitivity[key] ? Number(input.value) : input.checked;
    try { localStorage.setItem(storageKey, JSON.stringify(controls)); } catch {}
  });
}

document.getElementById('openSettings').addEventListener('click', () => {
  if (document.pointerLockElement) document.exitPointerLock();
  dialog.showModal();
});

addEventListener('deviceorientation', event => {
  if ((!controls.tiltWalk && !controls.tiltTurn) || event.beta == null || event.gamma == null) return;
  const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
  const x = event.gamma * Math.cos(angle) + event.beta * Math.sin(angle);
  const y = event.beta * Math.cos(angle) - event.gamma * Math.sin(angle);
  if (!neutral || neutral.angle !== angle) neutral = { x, y, angle };
  const axis = value => Math.sign(value) * Math.min(1, Math.max(0, (Math.abs(value) - 4) / 22));
  tilt.x = axis(x - neutral.x);
  tilt.y = axis(y - neutral.y);
  lastSample = performance.now();
});

export function motionIsRecent() {
  return performance.now() - lastSample < 500;
}
