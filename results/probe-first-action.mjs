// Contract-only probe: always take legalActions(state)[0]. Usage: node results/probe-first-action.mjs game baseline/output/game
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
for (const dir of process.argv.slice(2)) {
  const c = JSON.parse(fs.readFileSync(path.join(dir,'content.json')));
  const { createGame } = await import(pathToFileURL(path.resolve(dir,'engine.js')));
  const g = createGame(c); let w=0, cr=0, stuck=0;
  for (let s=1;s<=1000;s++){ try{ let st=g.newRun(s),n=0; while(!g.isOver(st)&&n<5000){st=g.step(st,g.legalActions(st)[0]);n++} if(n>=5000)stuck++; else if(g.isOver(st)==='win')w++ }catch(e){cr++} }
  console.log(dir, 'first-legal-action wins', (w/10).toFixed(1)+'%', 'crashes', cr, 'stuck', stuck);
}
