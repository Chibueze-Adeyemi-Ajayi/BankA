// Renders BankA's app icons from one drawing. Run with: node scripts/make-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const OUT = new URL("../public/icons/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

/** The mark: a bold "A" with a small coin dot, on the brand gradient. `inner` scales the mark inside the square (a maskable icon keeps it inside the safe zone). */
function drawing({ size, radius, inner }) {
  const s = size;
  const k = (s / 512) * inner;
  const off = (s - 512 * k) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a87cfb"/><stop offset=".55" stop-color="#7c3ee8"/><stop offset="1" stop-color="#5628a3"/></linearGradient>
      <radialGradient id="glow" cx=".25" cy=".15" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${s}" height="${s}" rx="${radius}" fill="url(#bg)"/>
    <rect width="${s}" height="${s}" rx="${radius}" fill="url(#glow)"/>
    <g transform="translate(${off} ${off}) scale(${k})">
      <path fill="#fff" fill-rule="evenodd" d="M256 112 L384 400 H330 L305 340 H207 L182 400 H128 Z M256 190 L228 292 H284 Z"/>
      <circle cx="372" cy="150" r="30" fill="#ffd166"/>
      <circle cx="372" cy="150" r="17" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5"/>
    </g>
  </svg>`);
}

const icons = [
  { file: "icon-192.png", size: 192, radius: 44, inner: 1 },
  { file: "icon-512.png", size: 512, radius: 118, inner: 1 },
  { file: "maskable-512.png", size: 512, radius: 0, inner: 0.72 },     // full-bleed: the platform crops it into its own shape
  { file: "apple-touch-icon.png", size: 180, radius: 0, inner: 0.9 },  // iOS rounds it itself, so no corners and no transparency
];
for (const i of icons) {
  await sharp(drawing(i)).png().toFile(OUT + i.file);
  console.log("wrote", i.file);
}
await sharp(drawing({ size: 512, radius: 118, inner: 1 })).resize(64, 64).png().toFile(new URL("../src/app/icon.png", import.meta.url).pathname);
console.log("wrote src/app/icon.png");
