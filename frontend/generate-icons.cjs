const fs = require('fs');
const path = require('path');
const publicDir = 'C:\\Users\\venka\\Desktop\\My Projects\\agri-marketplace\\frontend\\public';
if (!fs.existsSync(publicDir)) { fs.mkdirSync(publicDir, { recursive: true }); }
const svg192 = '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192"><rect width="192" height="192" fill="#0f172a"/><text x="96" y="112" font-family="sans-serif" font-size="90" fill="#16a34a" text-anchor="middle">🌾</text></svg>';
const svg512 = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0f172a"/><text x="256" y="320" font-family="sans-serif" font-size="220" fill="#16a34a" text-anchor="middle">🌾</text></svg>';
fs.writeFileSync(path.join(publicDir, 'icon-192.svg'), svg192);
fs.writeFileSync(path.join(publicDir, 'icon-512.svg'), svg512);
console.log('SVG icons created');