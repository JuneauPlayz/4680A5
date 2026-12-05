// Balancing aid: copies sim/results/climb-best.json into game/content.json, one record per line.
import { readFileSync, writeFileSync } from 'node:fs';

const best = JSON.parse(readFileSync(new URL('./results/climb-best.json', import.meta.url), 'utf8'));

const inline = (v) =>
  Array.isArray(v)
    ? `[${v.map(inline).join(', ')}]`
    : v && typeof v === 'object'
      ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`).join(', ')} }`.replace('{  }', '{}')
      : JSON.stringify(v);

function block(v, indent = '') {
  const pad = `${indent}  `;
  if (Array.isArray(v)) {
    if (v.every((x) => typeof x !== 'object')) return inline(v);
    return `[\n${v.map((x) => pad + (x.tiers ? block(x, pad) : inline(x))).join(',\n')}\n${indent}]`;
  }
  if (v && typeof v === 'object') return `{\n${Object.entries(v).map(([k, x]) => `${pad}${JSON.stringify(k)}: ${block(x, pad)}`).join(',\n')}\n${indent}}`;
  return JSON.stringify(v);
}

writeFileSync(new URL('../game/content.json', import.meta.url), `${block(best)}\n`);
console.log('game/content.json updated');
