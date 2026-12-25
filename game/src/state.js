import { pens, terrainHeight } from './valley.js';

export function beginRound() {
  return {
    tick: 0, time: 0, finished: null, running: true, mode: 'field', home: [],
    hero: { x: 1, n: 24, y: terrainHeight(1, 24), vx: 0, vn: 0, vy: 0, yaw: 0, facing: 0, pitch: .12, grounded: true, flying: false, stride: 0, safe: [1, 24] },
    bridge: { active: 'east', move: null, hold: null, held: 0, reservation: null },
    herds: Object.fromEntries(Object.entries(pens).map(([name, p]) => [name, {
      name, phase: 'resting', bank: name, queue: [], elapsed: 0, path: [], memberDelay: 1.65,
      members: [0, 1, 2].map(i => ({ x: p[0] + Math.sin(i * 2.3) * 3, n: p[1] + i * 2.3, h: terrainHeight(p[0], p[1]), yaw: i * 1.3, d: i, moving: false }))
    }])),
    stones: 0, discovered: false, pin: null, notice: '', noticeUntil: 0, soundEvents: [], keys: new Set(), visited: new Set(['Home'])
  };
}

export function notify(state, message, seconds = 3) {
  state.notice = message;
  state.noticeUntil = state.time + seconds;
}

export function formatTime(t) {
  const seconds = Math.floor(t);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
