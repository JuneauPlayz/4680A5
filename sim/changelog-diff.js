// Every difference between round-1 content (rebuilt, see compare-round1.js) and today's, to check changelog.md against.
import { readFile } from 'node:fs/promises';
import { round1Content } from './round1-content.js';

const now = JSON.parse(await readFile(new URL('../game/content.json', import.meta.url), 'utf8'));
const walk = (a, b, at) => {
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const name = Array.isArray(b) && b[k]?.id ? b[k].id : k;
      walk(a[k], b[k], at ? `${at}.${name}` : name);
    }
  } else if (a !== b) console.log(`${at}: ${JSON.stringify(a) ?? 'absent'} -> ${JSON.stringify(b) ?? 'absent'}`);
};
walk(round1Content(now), now, '');
