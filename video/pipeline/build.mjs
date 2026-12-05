// Builds the vertical (1080x1920) demo short from the real screen recordings.
// Captions are rendered as PNGs with Playwright (this ffmpeg has no drawtext), then each clip is
// cropped, scaled and overlaid on its caption card with ffmpeg, and the segments are concatenated.
//
//   node video/pipeline/build.mjs            # all segments -> video/out/a5-short.mp4
//   node video/pipeline/build.mjs 4          # only segment 4 (for checking), -> video/out/seg_04.mp4
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const OUT = path.join(ROOT, 'video/out');
const require = createRequire(path.join(ROOT, 'sim/package.json'));
const { chromium } = require('playwright');

const W = 1080, H = 1920, CLIP_W = 1000, CLIP_X = 40, CLIP_Y = 420, FPS = 30;
const cfg = JSON.parse(fs.readFileSync(path.join(HERE, 'segments.json'), 'utf8'));
const src = k => cfg.sources[k].replace(/^~/, os.homedir());
const only = process.argv[2] !== undefined ? Number(process.argv[2]) : null;
fs.mkdirSync(OUT, { recursive: true });

const CSS = `
* { margin: 0; box-sizing: border-box; }
body { width: ${W}px; height: ${H}px; background: #0b0f14; color: #e8edf2;
       font-family: "SF Pro Display", "Helvetica Neue", Helvetica, sans-serif; position: relative; overflow: hidden; }
.step { position: absolute; left: 60px; top: 120px; font: 700 34px/1 "SF Mono", Menlo, monospace;
        letter-spacing: 4px; color: #f2b544; }
.title { position: absolute; left: 60px; right: 60px; top: 175px; font-weight: 800; font-size: 68px; line-height: 1.1; }
.clip { position: absolute; left: ${CLIP_X - 4}px; width: ${CLIP_W + 8}px; border: 4px solid #2a3440; border-radius: 10px; }
.cap { position: absolute; left: 60px; right: 60px; font-size: 40px; line-height: 1.3; color: #c9d3dd; }
.cap b { font-family: "SF Mono", Menlo, monospace; font-weight: 600; color: #f2b544; font-size: 36px; }
.brand { position: absolute; left: 0; right: 0; bottom: 50px; text-align: center; font: 500 28px/1 "SF Mono", Menlo, monospace; color: #5d6b78; }
.center { position: absolute; left: 70px; right: 70px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; }
.big { font-weight: 900; font-size: 104px; line-height: 1.02; }
.sub { margin-top: 40px; font-size: 48px; line-height: 1.3; color: #c9d3dd; }
.accent { color: #f2b544; }
table { width: 100%; border-collapse: collapse; margin-top: 50px; font-size: 38px; }
th { text-align: right; color: #8b99a6; font-weight: 600; padding: 0 0 18px 20px; font-size: 32px; }
th:first-child { text-align: left; padding-left: 0; }
td { padding: 22px 0 22px 20px; border-top: 2px solid #1f2933; text-align: right; font-weight: 700; }
td:first-child { text-align: left; padding-left: 0; font-weight: 500; color: #c9d3dd; font-size: 34px; }
.win { color: #7ee2a8; } .bad { color: #ff8a7a; }
.note { margin-top: 50px; font-size: 36px; line-height: 1.35; color: #c9d3dd; }
`;

function cropSize(name) { const [w, h] = cfg.crops[name].split(':').map(Number); return { w, h }; }
function clipHeight(seg) { const { w, h } = cropSize(seg.crop); return Math.round(CLIP_W * h / w / 2) * 2; }

function cardHtml(seg) {
  const brand = `<div class="brand">CS4680 · Assignment 5 · One-Person Company</div>`;
  if (seg.card === 'title') return `<div class="center">
      <div class="step" style="position:static;margin-bottom:40px">CS4680 · ASSIGNMENT 5</div>
      <div class="big">My one-person<br><span class="accent">game studio</span></div>
      <div class="sub">I'm the boss. A team of 5 AI agents, on 3 AI tools, builds a roguelike autobattler.</div>
    </div>`;
  if (seg.card === 'compare') return `<div class="center">
      <div class="step" style="position:static;margin-bottom:30px">RESULT</div>
      <div class="big" style="font-size:84px">Team vs<br>one prompt</div>
      <div class="sub" style="font-size:36px;margin-top:24px">Same brief. The same bots play both games, seeds 1–1000.</div>
      <table>
        <tr><th></th><th>Team</th><th>Baseline</th></tr>
        <tr><td>No-skill bot<br>(always the first legal move)</td><td class="win">0%</td><td class="bad">80.8%</td></tr>
        <tr><td>Random bot win rate</td><td>7.9%</td><td>9.1%</td></tr>
        <tr><td>Crashes</td><td>0</td><td>0</td></tr>
        <tr><td>Independent review rounds</td><td>4</td><td>0</td></tr>
        <tr><td>Wall time</td><td>~3 h</td><td>55 min</td></tr>
      </table>
      <div class="note">The single prompt passed its own tests, but a bot with no strategy wins 81% of its runs.
        In the team's game, <span class="accent">skill matters</span>.</div>
    </div>${brand}`;
  if (seg.card === 'end') return `<div class="center" style="text-align:center">
      <div class="big" style="font-size:80px">Built by agents.<br><span class="accent">Run by me.</span></div>
      <div class="sub" style="font-family:'SF Mono',Menlo,monospace;font-size:38px;margin-top:60px">github.com/JuneauPlayz/4680A5</div>
    </div>${brand}`;
  const ch = clipHeight(seg);
  return `<div class="step">${seg.step}</div><div class="title">${seg.title}</div>
    <div class="clip" style="top:${CLIP_Y - 4}px;height:${ch + 8}px"></div>
    <div class="cap" style="top:${CLIP_Y + ch + 40}px">${seg.caption}</div>`;
}

function ff(args) { execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' }); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const parts = [];
for (const [i, seg] of cfg.segments.entries()) {
  if (only !== null && i !== only) continue;
  const id = String(i).padStart(2, '0');
  const png = path.join(OUT, `card_${id}.png`), mp4 = path.join(OUT, `seg_${id}.mp4`);
  await page.setContent(`<style>${CSS}</style>${cardHtml(seg)}`);
  await page.screenshot({ path: png });
  const fade = `fade=t=in:st=0:d=0.2,fade=t=out:st=${(seg.dur - 0.2).toFixed(2)}:d=0.2`;
  const audio = ['-f', 'lavfi', '-t', String(seg.dur), '-i', 'anullsrc=r=48000:cl=stereo'];
  const enc = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS),
               '-c:a', 'aac', '-b:a', '128k', '-t', String(seg.dur), mp4];
  if (seg.card) {
    ff(['-loop', '1', '-t', String(seg.dur), '-i', png, ...audio,
        '-filter_complex', `[0:v]fps=${FPS},${fade},format=yuv420p[v]`, '-map', '[v]', '-map', '1:a', ...enc]);
  } else {
    const speed = seg.speed || 1;
    ff(['-loop', '1', '-t', String(seg.dur), '-i', png,
        '-ss', String(seg.ss), '-t', String(seg.dur * speed), '-i', src(seg.src), ...audio,
        '-filter_complex',
        `[1:v]crop=${cfg.crops[seg.crop]},setpts=(PTS-STARTPTS)/${speed},fps=${FPS},scale=${CLIP_W}:${clipHeight(seg)}:flags=lanczos[c];` +
        `[0:v]fps=${FPS}[bg];[bg][c]overlay=${CLIP_X}:${CLIP_Y}:eof_action=repeat,${fade},format=yuv420p[v]`,
        '-map', '[v]', '-map', '2:a', ...enc]);
  }
  parts.push(mp4);
  console.log(`segment ${id} done (${seg.dur}s)`);
}
await browser.close();

if (only === null) {
  const list = path.join(OUT, 'concat.txt');
  fs.writeFileSync(list, parts.map(p => `file '${p}'`).join('\n') + '\n');
  const final = path.join(OUT, 'a5-short.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', final]);
  console.log('wrote', final);
}
