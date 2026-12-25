import { clamp, distance, floorAt, landmarks, mechanism, rimDistance, updrafts } from './valley.js';
import { callHerd, nearbyRestingHerd } from './herds.js';
import { notify } from './state.js';

export function handleKey(state, code, down) {
  if (!down) { state.keys.delete(code); return; }
  if (state.keys.has(code)) return;
  state.keys.add(code);
  if (code === 'Escape' || code === 'KeyM') {
    state.mode = state.mode === 'field' ? (code === 'KeyM' ? 'map' : 'pause') : 'field';
    state.running = state.mode === 'field';
    state.keys.clear(); return;
  }
  if (!state.running) return;
  const h = state.hero;
  if (code === 'Space') {
    if (h.grounded) { h.vy = 10.2; h.grounded = false; }
    else { h.flying = !h.flying; if (h.flying) { h.vy = Math.max(h.vy, .65); state.soundEvents.push('wing'); } }
  }
  if (code === 'KeyF') {
    if (distance([h.x, h.n], mechanism) < 11 && !state.discovered && Math.abs(h.y - floorAt(...mechanism, state)) < 13) {
      state.discovered = true; state.soundEvents.push('stone'); notify(state, 'Falls steps raised · a shorter way home', 5);
    } else { const herd = nearbyRestingHerd(state); if (herd) callHerd(state, herd); else state.soundEvents.push('bell'); }
  }
}

export function turnLook(state, dx, dy) {
  if (!state.running) return;
  state.hero.yaw += dx * .003;
  state.hero.pitch = clamp(state.hero.pitch + dy * .002, -.21, .85);
}

export function replayTrail(state, record, stop, tick) {
  if (!Number.isInteger(stop) || stop < 1 || stop > 216000) throw new Error('Invalid replay frame');
  const codes = { j:'Space', f:'KeyF', e:'KeyE', w:'KeyW', r:'ShiftLeft' };
  let frame = 0;
  for (const [at, dx, dy, controls] of record) {
    if (!Number.isInteger(at) || at < frame || !Number.isFinite(dx) || !Number.isFinite(dy)) throw new Error('Invalid input stamp');
    if (at >= stop) break;
    while (frame < at) { tick(); frame++; }
    turnLook(state, dx, dy);
    for (const control of controls.split(' ').filter(Boolean)) {
      const code = codes[control.at(-1)];
      if (!code) throw new Error('Unknown trail control');
      if (!control.startsWith('-')) handleKey(state,code,true);
      if (!control.startsWith('+')) handleKey(state,code,false);
    }
  }
  while (frame < stop) { tick(); frame++; }
}

export function advanceShepherd(state, dt) {
  const h = state.hero, keys = state.keys;
  const along = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
  const across = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  h.yaw += (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 1.9;
  const strength = Math.max(1, Math.hypot(along, across));
  const stride = h.flying ? 16.5 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 11.5 : 6.2;
  const forward = h.flying && !along && !across ? .52 : along;
  const dx = (Math.sin(h.yaw) * forward + Math.cos(h.yaw) * across) * stride / strength;
  const dn = (Math.cos(h.yaw) * forward - Math.sin(h.yaw) * across) * stride / strength;
  const ease = 1 - Math.exp(-dt * (h.flying ? 2.2 : 9));
  h.vx += (dx - h.vx) * ease; h.vn += (dn - h.vn) * ease;
  const oldFloor = floorAt(h.x, h.n, state);
  const x = h.x + dt * h.vx, n = h.n + dt * h.vn;
  const ground = floorAt(x, n, state);
  if (ground < h.y + 1.55 || h.grounded && ground - oldFloor < .6) { h.x = x; h.n = n; }
  else { h.vx *= .55; h.vn *= .55; }
  const floor = floorAt(h.x, h.n, state);
  if (h.grounded && floor < h.y - .6) h.grounded = false;
  if (h.flying) {
    let lift = 0;
    for (const p of updrafts) lift = Math.max(lift, 1 - distance([h.x, h.n], p) / 24);
    const target = -1.65 + 13 * Math.max(0, lift) * clamp(1 - (h.y - 46) / 54, 0, 1);
    h.vy += (target - h.vy) * (1 - Math.exp(-dt * 2.1));
  } else if (!h.grounded) h.vy -= 24 * dt;
  h.y += h.vy * dt;
  if (h.y <= floor && h.vy <= 0) {
    if (!h.grounded && h.vy < -3) state.soundEvents.push('land');
    h.y = floor; h.vy = 0; h.grounded = true; h.flying = false;
  }
  if (h.grounded) { h.y = floor; if (rimDistance(h.x, h.n) > 4) h.safe = [h.x, h.n]; }
  const speed = Math.hypot(h.vx, h.vn);
  if (speed > .45) { const angle = Math.atan2(h.vx, h.vn) - h.facing; h.facing += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 8); }
  if (speed <= .45 && (state.bridge.move || state.bridge.hold)) {
    const nearSpool=distance([h.x,h.n],[.55,25.7])<4;
    const facing=nearSpool?Math.atan2(.55-h.x,25.7-h.n):h.yaw;
    const angle=facing-h.facing;h.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*12);
  }
  if (h.grounded) h.stride += speed * dt;
  if (h.y < -15) {
    [h.x, h.n] = h.safe; h.y = floorAt(h.x, h.n, state); h.grounded = true; h.flying = false;
    h.vx = h.vn = h.vy = 0; notify(state, 'Back on the last safe ledge');
  }
  for (const [name, site] of Object.entries(landmarks)) if (distance([h.x, h.n], site) < 24) state.visited.add(name);
}
