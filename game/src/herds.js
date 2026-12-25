import { atTrailTime, distance, junctions, pens, terrainHeight, trails } from './valley.js';
import { notify } from './state.js';

function sendAlong(herd, keys, destination, entrance = null) {
  const extending = herd.phase === 'walking' && herd.elapsed <= herd.duration + .04;
  const offset = extending ? herd.duration : 0;
  herd.phase = 'walking';
  herd.destination = destination;
  if (entrance) { herd.entrance = entrance; herd.releaseAt = offset + trails[keys[0]].seconds + trails[entrance].seconds + .9; }
  herd.waitSince = null;
  if (extending) herd.path = herd.path.concat(keys);
  else { herd.path = keys; herd.elapsed = 0; herd.starts = herd.members.map(yak => ({ ...yak })); }
  herd.duration = keys.reduce((time, key) => time + trails[key].seconds, offset);
}

export function callHerd(state, name) {
  const herd = state.herds[name];
  if (!herd || herd.phase !== 'resting' || distance([state.hero.x, state.hero.n], pens[name]) > 12) return false;
  sendAlong(herd, [name.toLowerCase() + 'Pen'], name);
  state.soundEvents.push('bell');
  notify(state, name + ' is on the trail');
  return true;
}

function leaveJunction(state, herd) {
  const bridge = state.bridge;
  if (bridge.move && herd.bank !== 'Orchard' && herd.bank !== 'Falls') return;
  if (herd.bank === 'Orchard' && bridge.active !== 'east') {
    sendAlong(herd, ['fallsApproach'], 'Falls');
    return;
  }
  if (herd.bank === 'Falls') {
    sendAlong(herd, [state.stones >= 1 ? 'caveSteps' : 'oldRoad', 'riverRoad'], 'Home');
    return;
  }
  const id = bridge.active;
  if (bridge.reservation || !id) return;
  let keys, destination;
  if (herd.bank === 'Bell' && (id === 'highEast' || id === 'highWest')) {
    const west = id === 'highWest';
    keys = [west ? 'bellWest' : 'bellEast', id, west ? 'millDescent' : 'orchardDescent', west ? 'millPen' : 'orchardPen'];
    destination = west ? 'Mill' : 'Orchard';
  } else if (herd.bank === 'Orchard' && id === 'east' || herd.bank === 'Mill' && id === 'west') {
    keys = [id + 'Lip', id, id + 'Home'];
    destination = 'Home';
  } else return;
  bridge.reservation = herd.name;
  sendAlong(herd, keys, destination, id);
}

function sampleLeg(herd, local) {
  let travelled = 0;
  for (const key of herd.path) {
    const trail = trails[key];
    if (local <= trail.seconds || key === herd.path.at(-1)) {
      const sample = atTrailTime(key, local);
      sample.d += travelled;
      return sample;
    }
    travelled += trail.length;
    local -= trail.seconds;
  }
}

function settle(state, herd) {
  herd.bank = herd.destination;
  if (herd.bank !== 'Home') {
    herd.phase = 'waiting';
    herd.waitSince ??= state.tick;
    return;
  }
  herd.phase = 'home';
  herd.arrived = state.time;
  state.home.push(herd.name);
  state.soundEvents.push('home');
  if (state.home.length === 3) state.finished = state.time;
  notify(state, herd.name + ' reached the horn gate');
}

export function advanceHerds(state, dt) {
  const herds = Object.values(state.herds);
  const ready=herds.filter(h=>h.phase==='waiting'||h.phase==='walking'&&h.destination!=='Home'&&h.elapsed>=h.duration);
  for(const h of ready){h.bank=h.destination;h.waitSince??=state.tick;}
  for (const herd of ready.sort((a, b) => a.waitSince - b.waitSince)) leaveJunction(state, herd);
  for (const herd of herds) {
    if (herd.phase === 'home') {
      const slot = ['Mill', 'Orchard', 'Bell'].indexOf(herd.name) - 1;
      herd.members.forEach((yak, i) => {
        const x = slot * 5.5 + (i - 1) * 2.3, n = -8 - 1.8 * i + slot * i;
        const d = distance([x, n], [yak.x, yak.n]);
        yak.moving = d > .22;
        if (yak.moving) {
          yak.yaw = Math.atan2(x - yak.x, n - yak.n);
          yak.x += Math.sin(yak.yaw) * dt * 2.8; yak.n += Math.cos(yak.yaw) * dt * 2.8;
          yak.h = terrainHeight(yak.x, yak.n); yak.d += dt * 2.8;
        }
      });
      continue;
    }
    if (herd.phase !== 'walking') continue;
    herd.elapsed += dt;
    herd.members.forEach((yak, i) => {
      const local = herd.elapsed - i * herd.memberDelay;
      if (local < 0) { yak.moving = false; return; }
      const sample = sampleLeg(herd, local);
      const blend = Math.min(1, local / 1.5);
      const onBridge = herd.entrance && state.bridge.reservation === herd.name;
      const passing = herd.name === 'Bell' && !onBridge && herd.destination !== 'Bell' ? 1.65 : 0;
      const separation = passing + (i === 0 ? 0 : (i === 1 ? .62 : -.62));
      const entrance = herd.starts[i];
      const settleSpace = Math.max(0, 1 - (herd.duration - local) / 1.6);
      const offset = local >= herd.duration ? 1 : Math.min(1, settleSpace);
      yak.x = entrance.x * (1 - blend) + (sample.x + Math.cos(sample.yaw) * separation - Math.sin(sample.yaw) * i * 2.25 * offset) * blend;
      yak.n = entrance.n * (1 - blend) + (sample.n - Math.sin(sample.yaw) * separation - Math.cos(sample.yaw) * i * 2.25 * offset) * blend;
      yak.h = entrance.h * (1 - blend) + sample.h * blend;
      yak.yaw = sample.yaw; yak.d = sample.d; yak.moving = local < herd.duration;
    });
    const tail = herd.elapsed - 2 * herd.memberDelay;
    if (herd.entrance && state.bridge.reservation === herd.name && tail > herd.releaseAt) {
      state.bridge.reservation = null;
      herd.entrance = null;
    }
    if (tail >= herd.duration) settle(state, herd);
  }
}

export function nearbyRestingHerd(state) {
  return Object.keys(junctions).find(name => state.herds[name].phase === 'resting' && distance([state.hero.x, state.hero.n], pens[name]) <= 12);
}
