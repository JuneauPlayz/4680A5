// Balancing aid: writes a starting point for climb.js from one search.js result.
//   node sim/make-start.js '<params json>'
import { readFileSync, writeFileSync } from 'node:fs';
import { apply } from './search.js';

const c = JSON.parse(readFileSync(new URL('../game/content.json', import.meta.url), 'utf8'));
apply(c, JSON.parse(process.argv[2]));
writeFileSync(new URL('./results/climb-start.json', import.meta.url), JSON.stringify(c, null, 2));
