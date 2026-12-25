const codes = { j: 'Space', f: 'KeyF', e: 'KeyE', w: 'KeyW', r: 'ShiftLeft' };

export function replayTrail(record, stop, key, look, tick) {
  if (!Number.isInteger(stop) || stop < 1 || stop > 216000) throw new Error('Invalid replay frame');
  let frame = 0;
  for (const [at, dx, dy, controls] of record) {
    if (!Number.isInteger(at) || at < frame || !Number.isFinite(dx) || !Number.isFinite(dy)) throw new Error('Invalid input stamp');
    if (at >= stop) break;
    while (frame < at) { tick(); frame++; }
    if (dx || dy) look(dx, dy);
    for (const control of controls.split(' ').filter(Boolean)) {
      const symbol = control.at(-1), code = codes[symbol];
      if (!code) throw new Error('Unknown trail control');
      if (!control.startsWith('-')) key(code,true);
      if (!control.startsWith('+')) key(code,false);
    }
  }
  while (frame < stop) { tick(); frame++; }
}
