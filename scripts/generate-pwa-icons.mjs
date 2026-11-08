import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(body);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([len, body, crcBuf]);
}

function createPng(width, height, isMaskable = false) {
  // Signature
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // Raw image scanlines
  const bytesPerRow = 1 + width * 4;
  const rawData = Buffer.alloc(bytesPerRow * height);

  const cx = width / 2;
  const cy = height / 2;
  const rOuter = Math.min(width, height) * 0.44;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * bytesPerRow;
    rawData[rowOffset] = 0; // filter type None

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Deep Academic Indigo / Slate gradient background
      let r = 30 + Math.floor((x / width) * 10);
      let g = 27 + Math.floor((y / height) * 20);
      let b = 75 + Math.floor(((x + y) / (width + height)) * 30);
      let a = 255;

      // Outer gold ring
      if (dist >= rOuter - 4 && dist <= rOuter) {
        r = 245; g = 158; b = 11; // Amber Gold
      } else if (dist < rOuter - 6) {
        // Book / shield crest inside
        const nx = dx / rOuter;
        const ny = dy / rOuter;

        // Open book contour
        if (ny > -0.2 && ny < 0.45 && Math.abs(nx) < 0.65) {
          // Pages
          r = 248; g = 250; b = 252;
          // Lines on page
          if ((Math.floor(y) % 8 === 0) && Math.abs(nx) > 0.1 && Math.abs(nx) < 0.55) {
            r = 148; g = 163; b = 184;
          }
        }
        // Gold star/pen nib at top
        if (ny <= -0.2 && Math.abs(nx) < 0.25 && (ny + Math.abs(nx)) < 0.1) {
          r = 252; g = 211; b = 77;
        }
      }

      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const idatChunk = makeChunk('IDAT', zlib.deflateSync(rawData));
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const outDir = path.resolve('public');
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), createPng(192, 192));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), createPng(512, 512));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), createPng(512, 512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), createPng(180, 180));
console.log('PWA PNG Icons successfully generated!');
