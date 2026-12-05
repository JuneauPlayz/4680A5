// Turns per-bot summaries into the T1-T10 table.
const pct = (n, d) => (d ? (100 * n) / d : 0);
const f = (v) => `${v.toFixed(1)}%`;

export function summarize(bot, primary, retries, replays, meta) {
  const count = (list, r) => list.filter((x) => x.result === r).length;
  const wins = primary.filter((r) => r.result === 'win');
  const tally = (list) => list.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  const lossByEnemy = tally(primary.filter((r) => r.result === 'loss').map((r) => r.lossEnemy ?? 'unknown'));
  const battlesLostByEnemy = {};
  for (const r of primary) for (const [e, n] of Object.entries(r.battlesLost)) battlesLostByEnemy[e] = (battlesLostByEnemy[e] ?? 0) + n;
  const unitWins = tally(wins.flatMap((r) => [...new Set(r.team)]));
  const wonLater = new Set(retries.filter((r) => r.result === 'win').map((r) => r.seed));
  const bad = [...primary, ...retries].filter((r) => r.result === 'crash' || r.result === 'softlock');
  const seedsWhere = (fn) => primary.filter(fn).map((r) => r.seed).slice(0, 10);
  return {
    bot, ...meta,
    runs: primary.length,
    wins: wins.length, winRate: pct(wins.length, primary.length),
    losses: count(primary, 'loss'),
    crashes: count(primary, 'crash'), softlocks: count(primary, 'softlock'),
    retryRuns: retries.length, retryCrashes: count(retries, 'crash'), retrySoftlocks: count(retries, 'softlock'),
    badExamples: bad.slice(0, 10).map((r) => ({ seed: r.seed, attempt: r.attempt, result: r.result, actions: r.actions, error: r.error })),
    battles: primary.reduce((s, r) => s + r.battles, 0),
    cappedBattles: meta.capKnown ? primary.reduce((s, r) => s + r.cappedBattles, 0) : null,
    cappedSeeds: meta.capKnown ? seedsWhere((r) => r.cappedBattles > 0) : [],
    floorReached: tally(primary.map((r) => r.floor)),
    lossByEnemy, battlesLostByEnemy,
    lossExampleSeeds: Object.fromEntries(Object.keys(lossByEnemy).map((e) => [e, seedsWhere((r) => r.result === 'loss' && (r.lossEnemy ?? 'unknown') === e)])),
    unitShareInWins: Object.fromEntries(Object.entries(unitWins).map(([u, n]) => [u, pct(n, wins.length)]).sort((a, b) => b[1] - a[1])),
    winnable: bot === 'smart' && meta.attempts > 1 ? pct(wins.length + wonLater.size, primary.length) : null,
    unwinnableSeeds: bot === 'smart' && meta.attempts > 1
      ? primary.filter((r) => r.result !== 'win' && !wonLater.has(r.seed)).map((r) => r.seed) : [],
    determinism: { checked: replays.length, mismatched: replays.filter((r) => !r.same).map((r) => r.seed) },
  };
}

export function targetRows(s, t) {
  const rows = [];
  const add = (id, label, threshold, measured, pass) => rows.push({ id, label, threshold, measured, result: pass === null ? 'NOT RUN' : pass ? 'PASS' : 'FAIL' });
  const range = (id, bot) => {
    const { min, max } = t[id];
    const v = s[bot]?.winRate;
    add(id, `${bot} win rate`, `${min}-${max}%`, v === undefined ? '-' : f(v), v === undefined ? null : v >= min && v <= max);
  };
  range('T1', 'random'); range('T2', 'greedy'); range('T3', 'smart');
  const all = s.random && s.greedy && s.smart;
  const g1 = all ? s.greedy.winRate - s.random.winRate : 0;
  const g2 = all ? s.smart.winRate - s.greedy.winRate : 0;
  add('T4', 'tier gaps', `>= ${t.T4.minGap} points`, all ? `greedy-random ${g1.toFixed(1)}, smart-greedy ${g2.toFixed(1)}` : '-', all ? g1 >= t.T4.minGap && g2 >= t.T4.minGap : null);
  const list = Object.values(s);
  const sum = (k) => list.reduce((n, x) => n + x[k], 0);
  const crashes = sum('crashes') + sum('retryCrashes');
  const locks = sum('softlocks') + sum('retrySoftlocks');
  add('T5', 'crashes / softlocks', '0 / 0', `${crashes} / ${locks} (${sum('runs')} runs + ${sum('retryRuns')} retries)`, crashes > t.T5.max || locks > t.T5.max ? false : all ? true : null);
  const w = s.smart?.winnable;
  add('T6', `winnability (smart, ${s.smart?.attempts ?? t.T6.attempts} attempts)`, `>= ${t.T6.min}%`, w == null ? '-' : f(w), w == null || s.smart.attempts !== t.T6.attempts ? null : w >= t.T6.min);
  const losses = {};
  for (const b of ['greedy', 'smart']) for (const [e, n] of Object.entries(s[b]?.lossByEnemy ?? {})) losses[e] = (losses[e] ?? 0) + n;
  const total = Object.values(losses).reduce((a, b) => a + b, 0);
  const top = Object.entries(losses).sort((a, b) => b[1] - a[1])[0];
  const both = s.greedy && s.smart;
  add('T7', 'max loss share of one enemy (greedy+smart)', `<= ${t.T7.max}%`, both ? (top ? `${top[0]} ${f(pct(top[1], total))}` : 'no losses') : '-', both ? !top || pct(top[1], total) <= t.T7.max : null);
  const u = s.smart && Object.entries(s.smart.unitShareInWins)[0];
  add('T8', 'max unit share in smart winning teams', `<= ${t.T8.max}%`, u ? `${u[0]} ${f(u[1])}` : '-', u ? u[1] <= t.T8.max : null);
  const checked = list.reduce((n, x) => n + x.determinism.checked, 0);
  const mism = list.flatMap((x) => x.determinism.mismatched.map((seed) => `${x.bot}:${seed}`));
  add('T9', `determinism (replay of first ${t.T9.seeds} seeds per bot)`, '0 mismatches', `${mism.length} of ${checked}${mism.length ? ` (${mism.join(', ')})` : ''}`, checked ? mism.length === 0 : null);
  rows.push({ id: 'T10', label: 'UI smoke test', threshold: '0 console errors', measured: 'run `npm run smoke`', result: 'SEPARATE' });
  return { rows, lossShare: Object.fromEntries(Object.entries(losses).map(([e, n]) => [e, pct(n, total)])) };
}

export function markdown(s, targets, meta) {
  const { rows, lossShare } = targetRows(s, targets);
  const out = [`# Simulator report`, '', `Game: \`${meta.gameDir}\`${meta.stub ? '  **STUB ENGINE: not valid for review**' : ''}`,
    `Seeds: ${meta.seeds}. Runtime: ${meta.runtime}s. Command: \`${meta.command}\``, `Thresholds: ${targets.source}`,
    meta.fullRange ? '' : '**Not the full 1-1000 seed range: results are indicative only.**', '',
    '| # | Target | Threshold | Measured | Result |', '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.label} | ${r.threshold} | ${r.measured} | ${r.result} |`), '',
    '| Bot | Runs | Win rate | Losses | Crashes | Softlocks | Battles | Capped battles |', '|---|---|---|---|---|---|---|---|',
    ...Object.values(s).map((x) => `| ${x.bot} | ${x.runs} | ${f(x.winRate)} | ${x.losses} | ${x.crashes} | ${x.softlocks} | ${x.battles} | ${x.cappedBattles ?? 'not measured (turn cap unknown)'} |`), '',
    '## Run-ending loss share per enemy (greedy + smart)', ...Object.entries(lossShare).sort((a, b) => b[1] - a[1]).map(([e, v]) => `- ${e}: ${f(v)}`), ''];
  for (const x of Object.values(s)) {
    out.push(`## ${x.bot}`, `- run-ending losses by enemy: ${JSON.stringify(x.lossByEnemy)}`, `- all lost battles by enemy: ${JSON.stringify(x.battlesLostByEnemy)}`,
      `- loss example seeds: ${JSON.stringify(x.lossExampleSeeds)}`, `- highest floor reached: ${JSON.stringify(x.floorReached)}`,
      `- unit share in winning teams: ${Object.entries(x.unitShareInWins).map(([u, v]) => `${u} ${f(v)}`).join(', ') || 'no wins'}`);
    if (x.cappedSeeds.length) out.push(`- seeds with capped battles: ${x.cappedSeeds.join(', ')}`);
    if (x.unwinnableSeeds.length) out.push(`- seeds not won in ${x.attempts} attempts (${x.unwinnableSeeds.length}): ${x.unwinnableSeeds.slice(0, 30).join(', ')}`);
    if (x.badExamples.length) out.push('- crashes / softlocks:', ...x.badExamples.map((b) => `  - seed ${b.seed} attempt ${b.attempt}: ${b.result} after ${b.actions} actions ${b.error ?? ''}`));
    out.push('');
  }
  return out.join('\n');
}
