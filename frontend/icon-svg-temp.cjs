// Generate SVG icons for Agri-Marketplace PWA
// Then we'll use the PNG generator to convert them

const fs = require('fs');
const path = require('path');
const publicDir = 'C:\\Users\\venka\\Desktop\\My Projects\\agri-marketplace\\frontend\\public';

// Create 192x192 SVG - tree symbol
const svg192 = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <rect width="192" height="192" fill="#0f172a"/>
  <path d="M96 40 C60 40 30 70 30 105 C30 130 60 155 96 155 C132 155 162 130 162 105 C162 70 132 40 96 40 Z M96 50 C65 50 40 75 40 105 C40 125 75 140 96 140 C115 140 150 125 150 105 C150 80 115 55 96 55 C77 55 42 80 42 105 C42 130 77 145 96 145 C115 145 150 130 150 105 Z M96 80 L96 105 M120 70 L120 105 L145 105 L145 70 Z M56 70 L56 105 L40 105 L40 70 Z M96 115 L96 140 M56 115 L56 135 L40 135 L40 115 Z M120 115 L120 135 L145 135 L145 115 Z"
        fill="#16a34a"/>
  <path d="M96 162 L96 172"
        stroke="#16a34a" stroke-width="8"/>
  <circle cx="70" cy="60" r="10" fill="#16a34a"/>
  <circle cx="122" cy="60" r="10" fill="#16a34a"/>
</svg>`;

// Create 512x512 SVG - basket/stall symbol
const svg512 = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0f172a"/>
  <path d="M256 40 C220 40 180 70 180 110 C180 150 220 175 256 175 C290 175 330 150 330 110 C330 70 290 40 256 40 Z M256 50 C230 50 190 75 190 110 C190 145 270 160 290 160 C310 160 350 145 350 110 C350 75 310 50 256 50 C202 50 165 75 165 110 C165 160 200 175 225 175 C250 175 275 160 295 145 C315 160 330 160 330 110 Z M256 115 L256 155 M310 115 L310 155 M200 115 L200 155 Z M256 170 L256 182"
        fill="#16a34a"/>
  <path d="M256 260 L256 280 M160 260 L160 280 M400 260 L400 280"
        stroke="#16a34a" stroke-width="8"/>
  <rect x="160" y="210" width="92" height="70" rx="8" fill="#16a34a"/>
  <line x1="200" y1="250" x2="240" y2="250" stroke="#16a34a" stroke-width="6"/>
  <line x1="180" y1="270" x2="260" y2="270" stroke="#16a34a" stroke-width="4"/>
</svg>`;

const svg192Path = path.join(publicDir, 'icon-192.svg');
const svg512Path = path.join(publicDir, 'icon-512.svg');

fs.writeFileSync(svg192Path, svg192);
fs.writeFileSync(svg512Path, svg512);

console.log('SVG icons created');
console.log(`192 SVG: ${svg192.length} chars`);
console.log(`512 SVG: ${svg512.length} chars`);