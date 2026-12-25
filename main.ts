import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const source = fileURLToPath(new URL('./', import.meta.url));
const destination = path.resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const gallery = ['1-weave.jpg', '2-falls.jpg', '3-home.jpg'];
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
};

function verifyFrame(name: string): void {
  const file = path.join(source, 'screenshots', name);
  const entry = fs.lstatSync(file);
  if (!entry.isFile() || entry.size > 262144) throw new Error('Invalid gallery entry ' + name);
  const jpeg = fs.readFileSync(file);
  if (jpeg.readUInt16BE(0) !== 0xffd8 || jpeg.readUInt16BE(jpeg.length - 2) !== 0xffd9) throw new Error('Incomplete JPEG ' + name);
  let cursor = 2;
  while (cursor + 8 < jpeg.length && jpeg[cursor] === 255) {
    while (jpeg[cursor] === 255) cursor++;
    const marker = jpeg[cursor++];
    if (marker === 0xda || marker === 0xd9) break;
    const size = jpeg.readUInt16BE(cursor);
    if (size < 2 || cursor + size > jpeg.length) break;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (jpeg.readUInt16BE(cursor + 3) !== 800 || jpeg.readUInt16BE(cursor + 5) !== 1280) throw new Error('Unexpected frame dimensions in ' + name);
      return;
    }
    cursor += size;
  }
  throw new Error('Missing JPEG frame in ' + name);
}

const actual = fs.readdirSync(path.join(source, 'screenshots')).sort();
if (actual.length !== gallery.length || actual.some((file, index) => file !== gallery[index])) throw new Error('The gallery must contain the weave, falls and home frames in that order');
gallery.forEach(verifyFrame);
fs.mkdirSync(destination, { recursive: true });
if (fs.readdirSync(destination).length) throw new Error('Choose an empty output directory');
fs.cpSync(path.join(source, 'game'), path.join(destination, 'game'), { recursive: true });
const outputGallery = path.join(destination, 'screenshots');
fs.mkdirSync(outputGallery);
for (const frame of gallery) fs.copyFileSync(path.join(source, 'screenshots', frame), path.join(outputGallery, frame));
const dossier = buildDossier(destination, limits);
if (dossier.byteLength > 1572864) throw new Error('The gallery and source exceed the dossier limit');
fs.writeFileSync(path.join(destination, 'dossier.json'), dossier);
