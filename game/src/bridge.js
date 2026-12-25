import { clamp, distance, fallsPenalty, looms, spanPosition } from './valley.js';
import { notify } from './state.js';

export function aimedLoom(state) {
  const h = state.hero;
  let best = null, score = -Infinity;
  for (const [id, span] of Object.entries(looms)) for (const [side, end] of span.ends.entries()) {
    const d = distance([h.x, h.n], end);
    if (d > 12 || Math.abs(h.y - spanPosition(id, side)[2]) > 6) continue;
    const aim = (Math.sin(h.yaw) * (end[0] - h.x) + Math.cos(h.yaw) * (end[1] - h.n)) / Math.max(.1, d);
    const value = aim - d * .027;
    if (aim >= -.2 && value > score) { best = { id, side, label: span.banks[1 - side] }; score = value; }
  }
  return best;
}

function standingOnSpan(state) {
  const id = state.bridge.active;
  if (!id || !state.hero.grounded) return false;
  const [a, b] = looms[id].ends;
  const len = distance(a, b), dx = b[0] - a[0], dn = b[1] - a[1];
  const hx = state.hero.x - a[0], hn = state.hero.n - a[1];
  const t = (hx * dx + hn * dn) / (len * len);
  return t > .018 && t < .982 && Math.abs(hx * dn - hn * dx) / len < 3.05 && Math.abs(state.hero.y - spanPosition(id, t)[2]) < 1.25;
}

export function updateWeave(state, dt) {
  const b = state.bridge;
  if (b.move) {
    b.move.t += dt / 2.2;
    if (b.move.t >= 1) { b.active = b.move.to.id; b.move = null; state.soundEvents.push('latch'); }
    return;
  }
  if (!state.keys.has('KeyE')) { b.hold = null; b.held = 0; b.spent = false; return; }
  if (b.spent) return;
  const target = aimedLoom(state);
  if (!target) { b.hold = null; b.held = 0; return; }
  if (target.id === b.active) { notify(state, 'This crossing is open', .65); b.held = 0; return; }
  if (b.reservation || standingOnSpan(state)) {
    notify(state, b.reservation ? b.reservation + ' crossing · wait for the last calf' : 'Step off the weave to move it', 1.4);
    b.held = 0; return;
  }
  if (b.hold?.id !== target.id || b.hold.side !== target.side) b.held = 0;
  b.hold = target; b.held += dt;
  if (b.held < .48) return;
  b.spent = true; b.held = 0;
  const old = b.active, origin = looms[target.id].ends[target.side];
  const oldSide = distance(origin, looms[old].ends[0]) <= distance(origin, looms[old].ends[1]) ? 0 : 1;
  b.move = { from: old, oldSide, to: target, t: 0 };
  b.active = null;
  const orchardAffected = old === 'east' && state.herds.Orchard.phase !== 'home';
  b.consequence = orchardAffected ? 'Orchard via Falls +' + Math.round(fallsPenalty(state.discovered)) + 's' : '';
  b.caption = 'Weaving to ' + target.label;
  b.captionUntil = state.time + 3.2;
  state.soundEvents.push('weave');
}

export function wovenExtent(state, id) {
  const b = state.bridge;
  if (id === b.active) return { amount: 1, side: 0 };
  if (id === b.move?.from) return { amount: clamp(1 - b.move.t * 1.35, 0, 1), side: b.move.oldSide };
  if (id === b.move?.to.id) return { amount: clamp((b.move.t - .08) / .92, 0, 1), side: b.move.to.side };
  return { amount: 0, side: 0 };
}
