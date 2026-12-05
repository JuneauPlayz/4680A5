# Task: artist, round 3
status: done
owner: artist
depends-on: none

## Inputs (read only these)
- reviews/round-2.md (findings R2-F2, R2-F4)
- out/art/style.md, game/assets/*.svg

## Outputs (write only these)
- game/assets/*.svg
- out/art/style.md
- tasks/artist.md (status line and Log only)

## Do
1. Set status to in-progress and log your start time; set done and log your finish time at the end.
2. Fix R2-F2 and R2-F4. Keep file names unchanged.
3. Check every SVG's stroke widths, not only the listed lines.

## Done when
- [ ] All stroke widths in game/assets/*.svg are within style.md
- [ ] Dark enemy silhouettes have a visible in-palette rim on #181A1F
- [ ] SVGs are still well-formed, self-contained, on-palette and 4 KB or less

## Revision notes
| ID | Type | Fails | Evidence | Suggested fix | Route |
|---|---|---|---|---|---|
| R2-F2 | art spec | checklist | `game/assets/enemy-furnace-sovereign.svg:18-20` uses stroke width 2.5; enemies allow 3 (outline) or 1.5-2 (detail). Present in round 1 and missed by that review | Set the three lines to `2` | artist |
| R2-F4 | art readability | checklist | On the new dark cards (`#181A1F`), the `#0E1014` silhouettes of `enemy-ash-beetles` and `enemy-cinder-crew` nearly vanish (`ui/sell-locked.png`, `ui/team-full.png`) | Add a `#7D8A99` or `#D94E34` rim around the dark enemy silhouettes, within the palette | artist |

## Log
- 2026-12-04T22:28:49-08:00 finished round 3: fixed R2-F2 by changing all three furnace grate detail strokes to 2px; fixed R2-F4 with 2px Steel rims on the dark ash-beetle and cinder-crew silhouettes; updated style.md and verified all SVGs with xmllint and sim/check.js.
- 2026-12-04T22:27:59-08:00 started round 3: fixing R2-F2 furnace detail strokes and adding visible Steel rims for R2-F4 dark enemy silhouettes.
- 2026-12-04T20:01:00-08:00 started: designing art style and SVG assets for Bramble & Brass.
- 2026-12-04T20:09:30-08:00 finished: wrote out/art/style.md (8 colours + 1 background) and 24 self-contained SVGs in game/assets/ (12 unit-*, 7 enemy-*, 2 tag-*, plus logo.svg, gold.svg, heart.svg). Verified all 24 SVGs pass XML parsing, viewBox="0 0 64 64", <= 4 KB, <title>, no external refs, and strict palette compliance.
- 2026-12-04T20:47:40-08:00 started round 2: fixing R1-F10 stroke-width spec compliance across game/assets/*.svg.
- 2026-12-04T21:02:10-08:00 finished round 2: R1-F10 fixed by converting thick strokes into filled paths and bringing all stroke-widths within style.md spec (2.5 player/tag/UI outlines, 3 enemy outlines, 1.5-2 details) in unit-sap-weaver.svg, tag-bramble.svg, enemy-bramble-conclave.svg, logo.svg, and unit-lantern-wisp.svg. Verified 0 errors across all 24 SVGs with xmllint and sim/check.js.
