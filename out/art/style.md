# Art style: Bramble & Brass

## Palette
Eight core colours plus one dark background (`#181A1F`). Every SVG in `game/assets/` uses strictly these hex values.

| name | hex | used for |
|---|---|---|
| Void Slate (bg) | `#181A1F` | Background fill, deep recesses, card backdrop |
| Ink | `#0E1014` | Outer silhouettes, heavy outlines, enemy shadows |
| Moss | `#3E8C4B` | Primary Bramble fill, leaves, living vines |
| Sprout | `#8BD468` | Bramble highlights, spores, win state, healing accents |
| Bark | `#7A5236` | Wood, trunks, soil, carapace undersides, leather |
| Brass | `#C98A2C` | Primary Brass fill, plates, pipes, warm metal |
| Gleam | `#F2C96B` | Brass highlights, sparks, UI gold, lantern glow |
| Steel | `#7D8A99` | Iron frames, neutral stone, ash, rivets, disabled state |
| Ember | `#D94E34` | Enemy threat accents, furnace fire, UI HP/loss |

## Shapes
- **Bramble (`bramble`)**: Rounded, organic curves, leaf tips, mushroom caps, coiled vines, and curved thorns. Built with smooth `path` curves (`Q`/`C`), circles, and ellipses.
- **Brass (`brass`)**: Crisp, angular bevels, octagons, cog teeth, rivets, and symmetrical plated armor. Built with straight `polygon` / `path` edges and circular rivets.
- **Neutral (`null`)**: Balanced faceted shapes mixing warm stone/iron geometry with glowing inner cores.
- **Enemies**: Darker, heavier `#0E1014` silhouettes with thicker `3px` outlines, jagged defensive or aggressive postures, and `#D94E34` ember accents so enemies read immediately as hostile at 32 px. When a dark silhouette sits on the Void Slate background, add a visible `#7D8A99` Steel rim at `2px` so its edge remains readable.

## Icon spec
- `viewBox="0 0 64 64"`, `role="img"`, `aria-label` and `<title>` matching the unit/enemy/tag name.
- Primary outline stroke width: `2.5` (player/tag/UI) or `3` (enemies) with `stroke-linecap="round"` and `stroke-linejoin="round"`.
- Detail strokes: `1.5` to `2`.
- No `<text>`, no external URLs, no embedded fonts, no raster images; each file ≤ 4 KB.
- Designed for crisp silhouette readability at `32×32` px.

## UI colours
- **Gold**: `#F2C96B` (accented with `#C98A2C`)
- **HP**: `#D94E34` (Ember)
- **Win**: `#8BD468` (Sprout)
- **Loss**: `#D94E34` (Ember)
- **Disabled**: `#7D8A99` (Steel)

## Asset list
| id | file | concept |
|---|---|---|
| `moss-shell` | `game/assets/unit-moss-shell.svg` | Domed mossy tortoise shell with bark belly plate and twin sprout leaves |
| `spore-puff` | `game/assets/unit-spore-puff.svg` | Plump mushroom puffball with spotted green cap and floating glowing spores |
| `nettle-kin` | `game/assets/unit-nettle-kin.svg` | Round briar pod sprite bristling with curved green thorns and bright eyes |
| `sap-weaver` | `game/assets/unit-sap-weaver.svg` | Coiled vine spirit cradling a glowing golden-green sap drop in curved tendrils |
| `elder-bough` | `game/assets/unit-elder-bough.svg` | Ancient gnarled bark guardian crowned with a wide layered moss canopy |
| `tin-beetle` | `game/assets/unit-tin-beetle.svg` | Faceted brass clockwork scarab with riveted wing plates and steel mandibles |
| `spark-mite` | `game/assets/unit-spark-mite.svg` | Angular tripod automaton with twin brass prongs crackling with a bright spark |
| `rivet-lance` | `game/assets/unit-rivet-lance.svg` | Sleek diamond-plated brass lance helm with central rivet seam and steel point |
| `gear-herald` | `game/assets/unit-gear-herald.svg` | Octagonal brass automaton bearing a flared horn and toothed cogwheel halo |
| `boiler-knight` | `game/assets/unit-boiler-knight.svg` | Broad furnace-armored knight with twin smokestacks and glowing visor slit |
| `flint-rover` | `game/assets/unit-flint-rover.svg` | Chiseled flint-stone construct hound with angular legs and ember-spark heart |
| `lantern-wisp` | `game/assets/unit-lantern-wisp.svg` | Floating iron-framed diamond lantern housing a warm golden-ember wisp flame |
| `bramble` | `game/assets/tag-bramble.svg` | Organic curled thorny vine cradling a bright twin leaf emblem |
| `brass` | `game/assets/tag-brass.svg` | Crisp 8-tooth octagonal brass cogwheel with steel center hub and rivets |
| `ash-beetles` | `game/assets/enemy-ash-beetles.svg` | Twin dark steel-and-ash grub silhouettes with glowing ember eyes |
| `thorn-patrol` | `game/assets/enemy-thorn-patrol.svg` | Dark bark briar hound silhouette ringed by jagged thorns and ember fangs |
| `cinder-crew` | `game/assets/enemy-cinder-crew.svg` | Charred plated cinder shell flanked by two ember-winged spark gnats |
| `mire-stalkers` | `game/assets/enemy-mire-stalkers.svg` | Squat mire toad silhouette with wide ember eyes and dripping moss fangs |
| `iron-phalanx` | `game/assets/enemy-iron-phalanx.svg` | Interlocking dark iron tower shields topped by steel spears and ember slits |
| `bramble-conclave` | `game/assets/enemy-bramble-conclave.svg` | Hooded bark sentinel mask crowned with thorny antlers and ember eyes |
| `furnace-sovereign` | `game/assets/enemy-furnace-sovereign.svg` | Crowned iron-and-brass furnace boss head with roaring ember grate and horns |
| `logo` | `game/assets/logo.svg` | Split Bramble & Brass emblem pairing a curved vine with a toothed half-gear |
| `gold` | `game/assets/gold.svg` | Octagonal-rimmed brass coin stamped with a gleaming diamond crest |
| `heart` | `game/assets/heart.svg` | Faceted ember-red life heart with crisp ink outline and gleam highlight |
