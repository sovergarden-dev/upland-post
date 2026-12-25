import { CatmullRomCurve3, Vector3 } from '../vendor/three.module.min.js';

export const landmarks = {
  Home: [0, 2], Mill: [-82, 145], Orchard: [82, 152], Bell: [-8, 292], Falls: [114, 73]
};
export const pens = { Mill: [-65, 122], Orchard: [65, 128], Bell: [-8, 270] };
export const crofts = [[29,-2,.92],[35,-16,1.1],[18,-26,.86],[25,-34,.98],[-27,-24,1.02],[-33,8,.95],[-38,-25,.83],[-18,-31,1.04],...Object.values(pens).map(([x,n])=>[x+9,n+11,1])];
export const looms = {
  west: { label: 'Mill', ends: [[-4, 30], [-26, 64]], banks: ['Home', 'Mill'] },
  east: { label: 'Orchard', ends: [[4, 30], [28, 72]], banks: ['Home', 'Orchard'] },
  highWest: { label: 'Bell', ends: [[-54, 206], [-32, 242]], banks: ['Mill', 'Bell'] },
  highEast: { label: 'Bell', ends: [[48, 208], [26, 242]], banks: ['Orchard', 'Bell'] }
};
export const mechanism = [107, 88];
export const updrafts = [[0, 26], [-27, 68], [28, 74], [-59, 193], [53, 198], [114, 100], [126, 58], [-17, 253], [73, 127], [-60, 120]];
export const hide = { Mill: 0xbd5738, Orchard: 0x267f79, Bell: 0x75539c };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

function channelLevel(x, n) {
  const lower = 48 + 5.8 * Math.sin(x / 28) + .00175 * x * x;
  const upper = 225 + 3 * Math.sin((x + 12) / 30) + 8 * Math.sin(x / 28) * smooth((Math.abs(x) - 57) / 30);
  const southRavine = Math.max(Math.abs(n - lower) - 10.7, (x - 153) * .72);
  const upperRavine = Math.abs(n - upper) - 11;
  const spine = Math.max(Math.abs(x - 9 * Math.sin(n / 19) - 3 * Math.cos(n / 8)) - 6.2, 55 - n, n - 225);
  return Math.min(southRavine, upperRavine, spine);
}

export function rimDistance(x, n) {
  const boundary = 1 - ((x - 6) / 200) ** 2 - ((n - 127) / 229) ** 2;
  return Math.min(channelLevel(x, n), boundary * 54 + 3 * Math.sin(n / 11));
}

export function terraceHeight(x, n) {
  return 12 + .043 * n + 2.3 * Math.sin((x + n) / 48) + 1.7 * Math.cos(x / 24 - n / 51) + 20 * smooth((n - 183) / 110) + 1.4 * Math.sin(n / 17) * smooth(Math.abs(x) / 60);
}

export function terrainHeight(x, n) {
  const d = rimDistance(x, n);
  const rim = terraceHeight(x, n);
  return mix(-28 + 1.8 * Math.cos(x / 12 + n / 17), rim, smooth((d + 8) / 9));
}

export function roofOrGround(x,n) {
  for(const [cx,cn,size] of crofts){
    const z=Math.abs(n-cn)/size;
    if(Math.abs(x-cx)<=3.43*size&&z<=3.2)return terrainHeight(cx,cn)+(5.38-z*.445)*size;
  }
  return terrainHeight(x,n);
}

export function spanPosition(id, t) {
  const [a, b] = looms[id].ends;
  const sag = 2.2 * 4 * t * (1 - t);
  const x = mix(a[0], b[0], t), n = mix(a[1], b[1], t);
  const y = Math.max(terrainHeight(x, n) + .28, mix(terrainHeight(...a), terrainHeight(...b), t) + .28 - sag);
  return [x, n, y];
}

export const stoneLine = [[104, 92], [111, 79], [118, 61], [122, 56]];
export function stoneHeight(x, n, raised) {
  let top = -Infinity;
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const sx = mix(104, 122, t), sn = mix(92, 56, t);
    if (Math.hypot(x - sx, n - sn) < 4.7) top = Math.max(top, terraceHeight(sx, sn) - (1 - raised) * 38);
  }
  return top;
}

export function floorAt(x, n, state) {
  let y = Math.max(roofOrGround(x, n), stoneHeight(x, n, state.stones));
  const id = state.bridge.active;
  if (!id) return y;
  const [a, b] = looms[id].ends;
  const len = distance(a, b), dx = (b[0] - a[0]) / len, dn = (b[1] - a[1]) / len;
  const t = ((x - a[0]) * dx + (n - a[1]) * dn) / len;
  if (t >= 0 && t <= 1 && Math.abs((x - a[0]) * dn - (n - a[1]) * dx) < 2.75) y = Math.max(y, spanPosition(id, t)[2]);
  return y;
}

function trail(points, span = null, stones = false) {
  const curve = new CatmullRomCurve3(points.map(([x, n]) => new Vector3(x, 0, n)), false, 'centripetal');
  const samples = [], count = Math.ceil(curve.getLength() / .75);
  let length = 0, seconds = 0;
  for (let i = 0; i <= count; i++) {
    const t = i / count, p = curve.getPointAt(t);
    const h = span ? spanPosition(span, 1 - t)[2] : stones ? Math.max(terrainHeight(p.x, p.z), stoneHeight(p.x, p.z, 1)) : terrainHeight(p.x, p.z);
    const prior = samples[i - 1];
    if (prior) {
      const ds = Math.hypot(p.x - prior.x, p.z - prior.n, h - prior.h);
      const tangent = curve.getTangentAt(t), prev = curve.getTangentAt((i - 1) / count);
      const turn = Math.acos(clamp(tangent.dot(prev), -1, 1));
      const speed = (span ? 2.5 : 3.45) / (1 + Math.min(1.3, Math.abs(h - prior.h) / Math.max(ds, .01)) + Math.min(.65, turn * 3));
      seconds += ds / speed;
      length += ds;
    }
    samples.push({ x: p.x, n: p.z, h, d: length, s: seconds });
  }
  return { points, samples, length, seconds, span, stones };
}

const reverse = (id, bank) => [looms[id].ends[bank], looms[id].ends[1 - bank]];
export const junctions = { Mill: [-26, 69], Orchard: [29, 77], Bell: [-6, 252] };
export const trails = {
  millPen: trail([pens.Mill, [-51, 115], [-48, 98], [-35, 91], junctions.Mill]),
  orchardPen: trail([pens.Orchard, [77, 123], [74, 108], [55, 101], [43, 93], junctions.Orchard]),
  bellPen: trail([pens.Bell, [-17, 266], [-16, 256], junctions.Bell]),
  bellWest: trail([junctions.Bell, [-17, 249], looms.highWest.ends[1]]),
  bellEast: trail([junctions.Bell, [8, 250], looms.highEast.ends[1]]),
  highWest: trail(reverse('highWest', 1), 'highWest'),
  highEast: trail(reverse('highEast', 1), 'highEast'),
  millDescent: trail([looms.highWest.ends[0], [-67, 193], [-77, 170], [-87, 155], [-76, 134], pens.Mill]),
  orchardDescent: trail([looms.highEast.ends[0], [61, 197], [73, 177], [87, 164], [87, 145], pens.Orchard]),
  westLip: trail([junctions.Mill, looms.west.ends[1]]),
  eastLip: trail([junctions.Orchard, looms.east.ends[1]]),
  west: trail(reverse('west', 1), 'west'), east: trail(reverse('east', 1), 'east'),
  westHome: trail([looms.west.ends[0], [-15, 23], [-32, 26], [-47, 17], [-56, 8], [-54, -4], [-38, -13], [-23, -8], [-17, 3], [-8, 6], [0, -3]]),
  eastHome: trail([looms.east.ends[0], [15, 25], [19, 14], [11, 8], [3, 3], [0, -3]]),
  fallsApproach: trail([junctions.Orchard, [49, 83], [72, 89], [91, 93], stoneLine[0]]),
  oldRoad: trail([stoneLine[0], [125, 101], [143, 106], [164, 109], [174, 97], [169, 78], [155, 65], [137, 59], stoneLine[3]]),
  caveSteps: trail([stoneLine[0], stoneLine[3]], null, true),
  riverRoad: trail([stoneLine[3], [101, 49], [80, 37], [54, 30], [31, 16], [11, 8], [3, 3], [0, -3]])
};

export function atTrailTime(key, seconds) {
  const { samples } = trails[key];
  let lo = 0, hi = samples.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (samples[mid].s < seconds) lo = mid; else hi = mid; }
  const a = samples[lo], b = samples[hi], t = clamp((seconds - a.s) / (b.s - a.s), 0, 1);
  return { x: mix(a.x, b.x, t), n: mix(a.n, b.n, t), h: mix(a.h, b.h, t), yaw: Math.atan2(b.x - a.x, b.n - a.n), d: mix(a.d, b.d, t) };
}

export function routeSeconds(keys) { return keys.reduce((sum, key) => sum + trails[key].seconds, 0); }
export function fallsPenalty(open) {
  return routeSeconds(['fallsApproach', open ? 'caveSteps' : 'oldRoad', 'riverRoad']) - routeSeconds(['eastLip', 'east', 'eastHome']);
}
