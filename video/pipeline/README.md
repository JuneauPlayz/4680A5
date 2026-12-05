# Demo video pipeline

Builds the vertical 1080x1920 short `video/out/a5-short.mp4` from the real screen recordings. Nothing in it is mocked
up: every clip is cropped from a recording, and the numbers on the cards come from `reviews/round-4.md` and
`results/`.

```bash
node video/pipeline/build.mjs        # all segments + concat (about 2 min)
node video/pipeline/build.mjs 4      # re-render one segment only
```

- `segments.json`: the source recordings, the named crops, and one entry per segment. Fields: `ss` = source start,
  `dur` = output seconds, `speed`, `crop`, plus caption text. Cards (`title`, `compare`, `end`) are HTML in `build.mjs`.
- Captions are rendered to PNG with Playwright (from `sim/node_modules`), because this ffmpeg build has no
  `drawtext`. ffmpeg then overlays each crop on its card and joins the segments.
- The A4 pipeline wasn't on disk (A4 ignored `video/` in git), so this is a rebuild for the same vertical-short format.
- Shot lists with timestamps: `video/rec1-moments.md`, `video/rec2-moments.md`, `video/rec3-moments.md`.
