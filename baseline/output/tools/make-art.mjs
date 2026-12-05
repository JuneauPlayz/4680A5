// Authoring tool: writes game/assets/*.svg. The style rules are in docs/ART_STYLE.md.
// Run only when art changes: node tools/make-art.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const P = {
  ink: '#0e131c', cream: '#f4ecd8', gold: '#ffd166',
  ember: '#ff8a3d', emberDeep: '#c4432b', emberBg: '#3a2023',
  mire: '#79c96b', mireDeep: '#3f7f5c', mireBg: '#17302b',
  steel: '#a8bccd', steelDeep: '#5d7389', steelBg: '#232d3b',
  gloom: '#b392e8', gloomDeep: '#6a4fa3', gloomBg: '#251e3a',
  rust: '#b9774f', teal: '#5cc8c2',
};

const S = `stroke="${P.ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const path = (d, fill) => `<path d="${d}" fill="${fill}" ${S}/>`;
const line = (d, color = P.ink, w = 2.5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${S}/>`;
const ellipse = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${S}/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const eyes = (x1, x2, y, color = P.ink) => dot(x1, y, 2.6, color) + dot(x2, y, 2.6, color) + dot(x1 + 0.9, y - 0.9, 0.8, P.cream) + dot(x2 + 0.9, y - 0.9, 0.8, P.cream);

const badge = (bg, rim, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 2 58 14 58 46 32 62 6 46 6 14Z" fill="${bg}" stroke="${rim}" stroke-width="2"/>${body}</svg>\n`;

const ember = (b) => badge(P.emberBg, P.emberDeep, b);
const mire = (b) => badge(P.mireBg, P.mireDeep, b);
const plain = (b) => badge(P.steelBg, P.steelDeep, b);
const foe = (b) => badge(P.gloomBg, P.gloomDeep, b);

const art = {
  // Ember
  wickling: ember(path('M32 9C38 18 46 24 46 36a14 14 0 0 1-28 0c0-8 5-11 7-17 3 3 4 5 4 7 3-5 4-10 3-17Z', P.ember) + path('M32 30c5 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12Z', P.gold) + eyes(28, 36, 40) + line('M26 52h12')),
  cindernewt: ember(path('M12 44c6 8 22 10 30 2 4 4 9 3 11-2-4 1-6-1-7-5 4-10-3-19-13-19s-17 9-13 18c-3 3-6 5-8 6Z', P.emberDeep) + path('M26 22l3-9 4 8 5-7 2 10Z', P.gold) + eyes(28, 39, 31) + line('M29 39q5 3 9 0') + dot(22, 41, 2, P.ember) + dot(43, 42, 2, P.ember)),
  bellowstoad: ember(ellipse(32, 39, 20, 14, P.ember) + circle(22, 24, 7, P.ember) + circle(42, 24, 7, P.ember) + eyes(22, 42, 24) + ellipse(32, 45, 11, 7, P.gold) + line('M20 35q12 6 24 0') + line('M13 52l7-4M51 52l-7-4')),
  flaremoth: ember(path('M30 30C20 12 8 14 10 26c1 8 10 11 18 9Z', P.ember) + path('M34 30c10-18 22-16 20-4-1 8-10 11-18 9Z', P.ember) + path('M30 36c-14-1-17 14-7 15 5 0 8-5 9-11Z', P.emberDeep) + path('M34 36c14-1 17 14 7 15-5 0-8-5-9-11Z', P.emberDeep) + ellipse(32, 35, 5, 15, P.gold) + line('M29 21l-5-9M35 21l5-9') + eyes(30, 34, 27) + dot(18, 24, 3, P.gold) + dot(46, 24, 3, P.gold)),
  kilnshell: ember(path('M11 44c0-17 10-27 23-27s20 11 20 27Z', P.emberDeep) + path('M24 44V32a9 9 0 0 1 18 0v12Z', P.ink) + path('M33 29c4 4 5 7 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9Z', P.gold) + circle(13, 45, 7, P.rust) + eyes(11, 15, 44) + line('M23 45v8M44 45v8M10 53h46', P.ink, 4) + path('M40 19v-8h7v13Z', P.rust)),
  // Mire
  sprigimp: mire(path('M32 22C30 12 21 9 15 12c2 8 9 12 17 10Z', P.mire) + path('M32 22c2-10 11-13 17-10-2 8-9 12-17 10Z', P.mire) + circle(32, 36, 14, P.cream) + eyes(27, 37, 35) + line('M28 42q4 3 8 0') + path('M25 49l-4 8h22l-4-8Z', P.mireDeep) + dot(32, 22, 3, P.gold)),
  puffcap: mire(path('M25 35h14l3 17H22Z', P.cream) + path('M10 35c0-14 10-23 22-23s22 9 22 23Z', P.gloom) + dot(22, 24, 4, P.mire) + dot(37, 19, 3, P.mire) + dot(45, 29, 3.5, P.mire) + eyes(28, 36, 42) + line('M29 49h6') + dot(13, 46, 2.5, P.mire) + dot(51, 45, 2, P.mire)),
  bramblehog: mire(path('M10 46l3-13-5-3 10-3-1-9 9 5 5-12 6 11 8-7 1 12 9 1-6 7 6 8Z', P.mireDeep) + path('M19 48c0-10 6-16 14-16s17 6 21 13c-4 7-30 9-35 3Z', P.rust) + eyes(33, 42, 40) + circle(54, 45, 3, P.ink) + line('M25 52v4M43 52v4', P.ink, 4)),
  reedheron: mire(line('M13 55V22M52 55V30', P.mire, 3) + ellipse(13, 18, 3, 7, P.rust) + ellipse(52, 26, 3, 7, P.rust) + path('M20 38c2-8 12-9 17-5-6-8-10-23 1-22 5 0 7 3 8 5l12 3-13 3c-6 1-3 6 0 12 3 10-5 16-13 15-8 0-15-4-12-11Z', P.steel) + dot(39, 16, 2.2, P.ink) + line('M27 49v9M35 49v9', P.gold, 3) + line('M22 39q8 6 17 2')),
  elderstump: mire(path('M18 22h28l1 24 9 10-13-4-5 5-6-6-7 6-4-6-13 4 9-9Z', P.rust) + ellipse(32, 22, 14, 6, P.cream) + line('M26 22q6-3 12 0') + path('M43 20c0-9 7-13 13-11-1 8-6 12-13 11Z', P.mire) + eyes(26, 38, 35) + line('M26 44q6-3 12 0') + path('M17 30c-6-2-9-6-8-11 6 1 9 4 8 11Z', P.mire)),
  // Unaligned
  tinsentry: plain(path('M19 25h26v24H19Z', P.steel) + path('M22 25c0-8 4-12 10-12s10 4 10 12Z', P.steelDeep) + path('M24 31h16v8H24Z', P.ink) + dot(28, 35, 2.2, P.gold) + dot(36, 35, 2.2, P.gold) + line('M32 13V7') + dot(32, 7, 3, P.teal) + line('M19 34h-8v12M45 34h8v12M25 49v8M39 49v8', P.ink, 4) + dot(24, 44, 1.8, P.ink) + dot(40, 44, 1.8, P.ink)),
  galeferret: plain(line('M8 20h16M6 28h11M10 52h19', P.teal, 3) + path('M13 44c8 8 20 2 24-8 2-6 3-14 9-17l1-8 5 7 6 1-3 9c0 5-6 7-9 7-2 14-13 22-23 20-6-1-9-5-10-11Z', P.cream) + path('M13 44c-5-2-7-8-5-13 3 5 7 6 11 8Z', P.steelDeep) + dot(50, 23, 2.4, P.ink) + line('M43 29q6 4 12-1', P.steelDeep, 3)),
  // Foes
  siltcrab: foe(line('M16 42l-8 8M22 47l-5 10M48 42l8 8M42 47l5 10', P.ink, 4) + ellipse(32, 39, 18, 12, P.rust) + path('M17 32C6 30 7 16 17 16l-2 7 7-4c3 7-1 13-5 13Z', P.gloom) + path('M47 32c11-2 10-16 0-16l2 7-7-4c-3 7 1 13 5 13Z', P.gloom) + eyes(27, 37, 36) + line('M27 44h10')),
  drownwisp: foe(path('M32 10c12 0 18 9 18 20 0 9-4 12-4 24l-7-6-6 8-6-8-8 5c3-9-1-13-1-23 0-11 3-20 14-20Z', P.teal) + ellipse(26, 29, 4, 5, P.ink) + ellipse(40, 29, 4, 5, P.ink) + dot(27, 28, 1.4, P.cream) + dot(41, 28, 1.4, P.cream) + ellipse(33, 40, 4, 3, P.ink)),
  thornling: foe(path('M32 8l5 13 13-6-6 13 13 6-13 5 6 14-13-6-5 11-6-11-13 6 6-14-12-5 12-6-5-13 13 6Z', P.mireDeep) + circle(32, 34, 12, P.gloom) + eyes(27, 37, 32) + line('M27 40l3-2 2 2 3-2 2 2')),
  mudcantor: foe(path('M14 54c0-24 6-40 18-40s18 16 18 40Z', P.rust) + eyes(26, 38, 28) + ellipse(32, 41, 6, 8, P.ink) + line('M50 20v-10l7 3', P.gold, 3) + dot(47, 21, 3.5, P.gold) + line('M8 31v-9', P.gold, 3) + dot(6, 32, 3, P.gold)),
  rustwarden: foe(path('M16 20l16-9 16 9v18c0 9-7 15-16 19-9-4-16-10-16-19Z', P.rust) + path('M21 27h22v6H21Z', P.ink) + dot(27, 30, 2, P.gold) + dot(37, 30, 2, P.gold) + line('M32 36v16M24 42h16', P.steelDeep, 4) + dot(21, 21, 2, P.ink) + dot(43, 21, 2, P.ink)),
  bogleech: foe(path('M12 50c-4-10 2-17 11-17 8 0 7-7 8-13 2-11 22-11 22 4 0 13-8 12-10 20-3 12-25 16-31 6Z', P.gloomDeep) + circle(43, 22, 8, P.ink) + line('M38 18l3 4M48 18l-3 4M38 27l3-3M48 27l-3-3', P.cream, 2) + dot(24, 43, 2.5, P.gloom) + dot(33, 40, 2.5, P.gloom) + dot(17, 45, 2, P.gloom)),
  gloamstalker: foe(path('M9 54l8-30-3-15 12 10h12l12-10-3 15 8 30-14-8-9 10-9-10Z', P.ink) + path('M20 30l9 4-7 3Z', P.gold) + path('M44 30l-9 4 7 3Z', P.gold) + line('M25 43l3 3 4-3 4 3 3-3', P.gloom, 2)),
  beacon: foe(line('M32 3v6M9 14l6 5M55 14l-6 5M4 31h9M60 31h-9', P.gold, 3) + path('M22 25h20l6 33H16Z', P.steelDeep) + path('M19 25l13-14 13 14Z', P.gloom) + circle(32, 33, 10, P.gold) + ellipse(32, 33, 3, 8, P.ink) + line('M18 46h28M17 52h30') + path('M28 58v-7a4 4 0 0 1 8 0v7Z', P.ink)),
  // Interface
  'tag-ember': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${path('M32 5c6 12 18 19 18 35a18 18 0 0 1-36 0c0-10 7-14 9-22 4 3 5 6 5 9 3-6 5-13 4-22Z', P.ember)}${path('M32 32c6 6 8 9 8 14a8 8 0 0 1-16 0c0-5 3-8 8-14Z', P.gold)}</svg>\n`,
  'tag-mire': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${path('M9 55C6 26 24 9 55 9c0 31-17 49-46 46Z', P.mire)}${line('M13 51Q28 34 45 20M25 38h13M33 30V19')}</svg>\n`,
  icon: badge(P.steelBg, P.gold, path('M22 24h20l3 26H19Z', P.steelDeep) + circle(32, 36, 8, P.gold) + path('M23 24c0-12 18-12 18 0Z', P.ember) + line('M32 15V8')),
};

mkdirSync(new URL('../game/assets/', import.meta.url), { recursive: true });
for (const [name, svg] of Object.entries(art)) writeFileSync(new URL(`../game/assets/${name}.svg`, import.meta.url), svg);
console.log(`wrote ${Object.keys(art).length} SVG files`);
