const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const publicDir = 'C:\\Users\\venka\\Desktop\\My Projects\\agri-marketplace\\frontend\\public';
if (!fs.existsSync(publicDir)) { fs.mkdirSync(publicDir, { recursive: true }); }

function crc32_simple(data) {
  // data must be a Buffer
  let crc = 0xFFFFFFFF;
  const table = new Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      if (c & 1) {
        c = 0xEDB88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[i] = c >>> 0;
  }
  for (let i = 0; i < data.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ data[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function createChunk(typeStr, data) {
  // typeStr is 4-char string like 'IHDR' or 'IDAT'
  // data is a Buffer
  const typeBuf = Buffer.from(typeStr, 'ascii');
  const combined = Buffer.concat([typeBuf, data]);
  const crcVal = crc32_simple(combined);
  const chunkLen = Buffer.alloc(4);
  chunkLen.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crcVal, 0);
  return Buffer.concat([chunkLen, typeBuf, data, crc]);
}

function createPNG(width, height, color) {
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  if (isNaN(r) || isNaN(g) || isNaN(b)) {
    throw new Error(`Invalid color: ${color}`);
  }

  // PNG signature
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8);  // bit depth
  ihdrData.writeUInt8(2, 9);  // color type RGB
  ihdrData.writeUInt8(0, 10); // compression
  ihdrData.writeUInt8(0, 11); // filter
  ihdrData.writeUInt8(0, 12); // interlace

  // IDAT: solid color image data
  // Each scanline: 1 filter byte + width * 3 RGB bytes
  const rowSize = width * 3 + 1;
  const rawData = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    rawData[y * rowSize] = 0; // filter type = none (no filter)
    for (let x = 0; x < width; x++) {
      const px = y * width * 3 + x * 3;
      rawData[px + 1] = r; // R
      rawData[px + 2] = g; // G
      rawData[px + 3] = b; // B
    }
  }

  const compressed = zlib.deflateSync(rawData);

  // Build PNG chunks
  const png = Buffer.concat([
    sig,
    createChunk('IHDR', ihdrData),
    createChunk('IDAT', compressed),
    createChunk('IEND', Buffer.alloc(0))
  ]);

  return png;
}

// Generate the two icon sizes
const png192 = createPNG(192, 192, '#16a34a');
const png512 = createPNG(512, 512, '#16a34a');

fs.writeFileSync(path.join(publicDir, 'icon-192.png'), png192);
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), png512);

console.log('PNG icons created successfully');
console.log(`icon-192.png: ${png192.length} bytes`);
console.log(`icon-512.png: ${png512.length} bytes`);