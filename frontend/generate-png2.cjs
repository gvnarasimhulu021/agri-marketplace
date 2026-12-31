const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const publicDir = 'C:\\Users\\venka\\Desktop\\My Projects\\agri-marketplace\\frontend\\public';

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  const table = new Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      if (c & 1) c = 0xEDB88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[i] = c >>> 0;
  }
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const combined = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(combined);
  const chunkLen = Buffer.alloc(4);
  chunkLen.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crcVal, 0);
  return Buffer.concat([chunkLen, typeBuf, data, crc]);
}

function createPNG(width, height, rBg, gBg, bBg, rFg, gFg, bFg, symbol) {
  // PNG signature
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8);
  ihdrData.writeUInt8(2, 9);
  ihdrData.writeUInt8(0, 10);
  ihdrData.writeUInt8(0, 11);
  ihdrData.writeUInt8(0, 12);

  // Create pixel data: RGBA format
  const totalPixels = width * height;
  const rgbaData = Buffer.alloc(totalPixels * 4);

  // Fill background
  for (let i = 0; i < totalPixels; i++) {
    rgbaData[i * 4 + 0] = rBg;
    rgbaData[i * 4 + 1] = gBg;
    rgbaData[i * 4 + 2] = bBg;
    rgbaData[i * 4 + 3] = 255;
  }

  // Draw symbol based on parameter
  if (symbol === 'tree') {
    // Trunk
    const trunkX = Math.round(width / 2);
    const trunkY = Math.round(height * 3 / 4);
    const trunkHalfWidth = Math.max(1, Math.floor(width / 10));
    const trunkHeight = Math.max(1, Math.floor(height / 4));
    for (let ty = 0; ty < trunkHeight; ty++) {
      for (let tx = -trunkHalfWidth; tx <= trunkHalfWidth; tx++) {
        const px = trunkX + tx;
        const py = trunkY + ty;
        if (px >= 0 && px < width && py >= 0 && py < height) {
          const idx = (py * width + px) * 4;
          rgbaData[idx] = 65;      // brown
          rgbaData[idx + 1] = 42;
          rgbaData[idx + 2] = 0;
          rgbaData[idx + 3] = 255;
        }
      }
    }
    
    // Foliage: simple filled circle using midpoint
    const foliageCX = Math.round(width / 2);
    const foliageCY = Math.round(height * 2 / 3);
    const foliageRadius = Math.min(width, height) / 3;
    
    for (let py = -foliageRadius; py <= foliageRadius; py++) {
      for (let px = -foliageRadius; px <= foliageRadius; px++) {
        const distSq = px*px + py*py;
        if (distSq <= foliageRadius * foliageRadius) {
          const pxx = foliageCX + px;
          const pyy = foliageCY + py;
          if (pxx >= 0 && pxx < width && pyy >= 0 && pyy < height) {
            const idx = (pyy * width + pxx) * 4;
            rgbaData[idx] = rFg;
            rgbaData[idx + 1] = gFg;
            rgbaData[idx + 2] = bFg;
            rgbaData[idx + 3] = 255;
          }
        }
      }
    }
  }
  else if (symbol === 'basket') {
    // Simple basket/roof using filled shapes
    const centerX = Math.round(width / 2);
    const centerY = Math.round(height / 2);
    const basketW = Math.max(1, Math.floor(width / 3));
    const basketH = Math.max(1, Math.floor(height / 3));
    
    // Roof top triangle
    for (let py = 0; py < basketH / 2; py++) {
      const numPixels = basketW - Math.floor((basketW / (basketH / 2)) * py);
      const startX = centerX - Math.floor(numPixels / 2);
      const endX = centerX + Math.floor(numPixels / 2);
      for (let px = startX; px <= endX; px++) {
        if (px >= 0 && px < width) {
          const pyVal = centerY - basketH / 2 - py;
          if (pyVal >= 0 && pyVal < height) {
            const idx = (pyVal * width + px) * 4;
            rgbaData[idx] = rFg;
            rgbaData[idx + 1] = gFg;
            rgbaData[idx + 2] = bFg;
            rgbaData[idx + 3] = 255;
          }
        }
      }
    }
    
    // Basket body
    for (let py = 0; py < basketH; py++) {
      for (let px = -basketW / 2; px < basketW / 2; px++) {
        const pxx = centerX + px;
        const pyy = centerY + py;
        if (pxx >= 0 && pxx < width && pyy >= 0 && pyy < height) {
          const idx = (pyy * width + pxx) * 4;
          rgbaData[idx] = rFg;
          rgbaData[idx + 1] = gFg;
          rgbaData[idx + 2] = bFg;
          rgbaData[idx + 3] = 255;
        }
      }
    }
    
    // Handles
    const handleY = centerY / 3;
    for (let h = 0; h < Math.max(1, Math.floor(height / 8)); h++) {
      for (let w = -Math.max(1, Math.floor(width / 10)); w <= Math.max(1, Math.floor(width / 10)); w++) {
        // Left handle
        const pxxL = centerX - basketW / 2 + w;
        const pyyL = handleY + h;
        if (pxxL >= 0 && pxxL < width && pyyL >= 0 && pyyL < height) {
          const idx = (pyyL * width + pxxL) * 4;
          rgbaData[idx] = rFg;
          rgbaData[idx + 1] = gFg;
          rgbaData[idx + 2] = bFg;
          rgbaData[idx + 3] = 255;
        }
        // Right handle
        const pxxR = centerX + basketW / 2 - w;
        const pyyR = handleY + h;
        if (pxxR >= 0 && pxxR < width && pyyR >= 0 && pyyR < height) {
          const idx = (pyyR * width + pxxR) * 4;
          rgbaData[idx] = rFg;
          rgbaData[idx + 1] = gFg;
          rgbaData[idx + 2] = bFg;
          rgbaData[idx + 3] = 255;
        }
      }
    }
  }

  // Convert RGBA to RGB for PNG (filter byte = 0, then R+G+B)
  const rowSize = width * 3 + 1; // filter byte + 3 bytes per pixel
  const scanlineData = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    scanlineData[y * rowSize] = 0; // filter type = none
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = y * rowSize + 1 + x * 3; // +1 for filter byte
      scanlineData[dstIdx] = rgbaData[srcIdx];       // R
      scanlineData[dstIdx + 1] = rgbaData[srcIdx + 1]; // G
      scanlineData[dstIdx + 2] = rgbaData[srcIdx + 2]; // B
    }
  }

  // Compress with zlib
  const compressed = zlib.deflateSync(scanlineData);

  // Build PNG
  const png = Buffer.concat([
    sig,
    makeChunk('IHDR', ihdrData),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);

  return png;
}

// Icon colors: dark slate background #0f172a, bright green #16a34a
const rBg = parseInt('0f', 16); // 15
const gBg = parseInt('17', 16); // 23
const bBg = parseInt('2a', 16); // 42
const rFg = parseInt('16', 16); // 22
const gFg = parseInt('a3', 16); // 163
const bFg = parseInt('4a', 16); // 74

// Generate 192x192 tree icon
const png192 = createPNG(192, 192, rBg, gBg, bBg, rFg, gFg, bFg, 'tree');

// Generate 512x512 basket icon
const png512 = createPNG(512, 512, rBg, gBg, bBg, rFg, gFg, bFg, 'basket');

fs.writeFileSync(path.join(publicDir, 'icon-192.png'), png192);
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), png512);

console.log('Valid PNG icons created successfully');
console.log(`icon-192.png: ${png192.length} bytes`);
console.log(`icon-512.png: ${png512.length} bytes`);

// Verify PNG signatures
const png192Data = fs.readFileSync(path.join(publicDir, 'icon-192.png'));
const png512Data = fs.readFileSync(path.join(publicDir, 'icon-512.png'));

const expectedSig = '89504e470d0a1a0a';
const actual192Sig = png192Data.slice(0, 8).toString('hex');
const actual512Sig = png512Data.slice(0, 8).toString('hex');

console.log(`icon-192.png signature: ${actual192Sig} (expected: ${expectedSig}) ${actual192Sig === expectedSig ? 'VALID' : 'INVALID'}`);
console.log(`icon-512.png signature: ${actual512Sig} (expected: ${expectedSig}) ${actual512Sig === expectedSig ? 'VALID' : 'INVALID'}`);