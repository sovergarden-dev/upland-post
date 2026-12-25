import { readFileSync } from 'node:fs';

const recipe = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
const frame = recipe.frames.find((item: { name: string }) => item.name === process.argv[2]);
if (!frame) throw new Error('Choose 1-weave.jpg, 2-falls.jpg or 3-home.jpg');
const inputs = recipe.legs.flatMap((leg: { inputs: unknown[] }) => leg.inputs);
const take = Buffer.from(JSON.stringify({ inputs, stop: frame.tick }), 'utf8').toString('base64url');
console.log('http://localhost:8080/#take=' + take);
