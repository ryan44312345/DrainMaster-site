import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

// Optional asset preparation, not a dependency of npm run build.
// Usage: node scripts/prepare-story-video.mjs [absolute-path-to-ffmpeg]
const ffmpeg = process.argv[2] || 'ffmpeg';
const pack = readFileSync('public/drainmaster-game/Jogo.pck');
if (pack.toString('ascii', 0, 4) !== 'GDPC' || pack.readUInt32LE(4) !== 3) {
  throw new Error('Expected the existing Godot PCK version 3 export.');
}
const base = Number(pack.readBigUInt64LE(24));
let cursor = Number(pack.readBigUInt64LE(32));
const count = pack.readUInt32LE(cursor);
cursor += 4;
let source;
let resource;
for (let index = 0; index < count; index++) {
  const length = pack.readUInt32LE(cursor);
  cursor += 4;
  const name = pack.subarray(cursor, cursor + length).toString().replace(/\0+$/, '');
  cursor += length;
  const offset = Number(pack.readBigUInt64LE(cursor)); cursor += 8;
  const size = Number(pack.readBigUInt64LE(cursor)); cursor += 8;
  const checksum = pack.subarray(cursor, cursor + 16); cursor += 16;
  const flags = pack.readUInt32LE(cursor); cursor += 4;
  if (!name.endsWith('.ogv')) continue;
  if (source || flags !== 0 || base + offset + size > pack.length) throw new Error('Unexpected video resource.');
  const data = pack.subarray(base + offset, base + offset + size);
  if (!createHash('md5').update(data).digest().equals(checksum)) throw new Error('Video checksum mismatch.');
  source = data;
  resource = name;
}
if (!source) throw new Error('No story video found in the export.');
mkdirSync('.impeccable/media', { recursive: true });
mkdirSync('public/story', { recursive: true });
const extracted = '.impeccable/media/story-source.ogv';
writeFileSync(extracted, source);
function run(args) {
  const result = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  if (result.error || result.status !== 0) throw new Error('FFmpeg conversion failed. Install FFmpeg or pass its executable path.');
}
run(['-i', extracted, '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-g', '6',
  '-keyint_min', '6', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  '-metadata', `comment=Source: existing project Godot export Jogo.pck, res://${resource}; silent web adaptation.`,
  'public/story/game-history.mp4']);
run(['-i', 'public/story/game-history.mp4', '-frames:v', '1', '-q:v', '3', 'public/story/poster.jpg']);
writeFileSync('public/story/sources.json', JSON.stringify({
  origin: 'Existing project Godot export: public/drainmaster-game/Jogo.pck',
  resource: `res://${resource}`,
  sourceSha256: createHash('sha256').update(source).digest('hex'),
  assets: {
    'game-history.mp4': 'Original 24 fps frames restored without interpolation or scaling; silent 1280x720 H.264 web adaptation, CRF22, keyframe every6frames. Same preparation as the initial story video.',
    'poster.jpg': 'First frame extracted from the same story video.',
  },
  attribution: 'Original author not identified by the supplied export. No new authorship claim.',
}, null, 2) + '\n');
console.log(`Prepared story video and poster in ${resolve('public/story')}`);
