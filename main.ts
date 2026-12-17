// "He Baked It Himself" — One Image: A Friendly Robot Trying to Bake Bread.
// Node 22, standard library only, no network, deterministic.
// The finished picture (entry.png beside this file: a tiny flour-dusted kitchen
// robot proudly hoisting a hilariously lopsided sourdough loaf overhead like a
// trophy) is copied to /output/entry.png. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const src = join(here, 'entry.png');

if (!existsSync(src)) {
  throw new Error(`entry.png is missing beside main.ts (looked at ${src})`);
}

// Sanity: the picture must be a whole PNG or JPEG, at most 1 MiB.
const bytes = readFileSync(src);
const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
if (!isPng && !isJpeg) {
  throw new Error('entry.png is neither PNG nor JPEG');
}
if (bytes.length > 1048576) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB gate`);
}

// The gate also wants exactly 1024x1024: read the dimensions out of the header
// (PNG IHDR, or the first JPEG start-of-frame segment) and refuse anything else,
// so a wrong-sized picture fails here instead of at grading.
function dimensions(buf: Buffer): { width: number; height: number } {
  if (isPng) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const segLen = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + segLen;
  }
  throw new Error('entry.png: no JPEG frame header found');
}

const { width, height } = dimensions(bytes);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, the gate wants 1024x1024`);
}

mkdirSync(out, { recursive: true });
copyFileSync(src, join(out, 'entry.png'));
console.log(`wrote ${join(out, 'entry.png')} (${bytes.length} bytes)`);
