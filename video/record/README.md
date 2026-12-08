# TenMon pitch recorder

From the worker checkout in WSL, install the isolated recording tools and record one production shot.

```sh
npm ci --prefix video/record --ignore-scripts
node video/record/record.mjs S08
```

The recorder uses the Chromium revision for Playwright 1.48.0. If the browser is missing, install it with `video/record/node_modules/.bin/playwright-core install chromium`, or point `CHROMIUM_PATH` at an existing Chromium executable. The recorder uses the platform FFmpeg from its local dependencies. Set `FFMPEG_PATH` to select another H.264-capable FFmpeg.

Each run creates `video/out/Sxx.mp4` and an adjacent JSON file with the UTC start, recorded seconds, URLs and observations. A successful run replaces that clip. Chromium uses a fresh browser context for each run. Only the arrow and click ring are injected. Coin prices, quotes, gate states and receipts come from the production pages. Gaps between pages can be trimmed while the destination loads. The MP4 uses the original 1920×1080 viewport at device scale 1, with quality-95 screencast frames encoded at 30 fps, H.264 CRF 17, yuv420p.

| Clip | Subject |
| --- | --- |
| S01 | Homepage hero, globe and ticker |
| S02 | Live prices and the listing verdict |
| S03 | Cost and verdict responses with measured HTTP status and latency |
| S04 | Coverage sphere and a failing coin's tooltip |
| S05 | Coin page, TenMon resolver, market sizing and candle chart |
| S06 | Devnet market creation, +10% and one hour |
| S07 | Five-tUSD quote preview on an open market |
| S08 | Flagged market, gate re-check, price chart and trade ticket |
| S09 | Resolved market, resolution evidence and devnet Explorer receipt |
| S10 | Homepage closing invitation |

Record S08 first while a flag is active. S05 selects a PASS or WARN pool from the live board and prefers a pool over one hour old with high recorded volume. S06 reuses the last S05 pool. To use a particular board pool for either shot, set `TENMON_CLIP_POOL` to its public address. Production offered 10 minutes, 30 minutes and one hour at capture time. The user selected one hour. The original S06 submission used `node video/record/record.mjs S06 --create-once`. The recorder writes `video/out/S06-attempt.json` before clicking and refuses a second attempt. The default S06 invocation writes the settings preview to `S06-preview.mp4`. Keep the original take for the creation and sizing sequence. S07 ends at the requested five-tUSD quote preview.

For the S07 traction cutaway, run `node video/record/record.mjs S07 --traction`. It records the live activity totals and opens “What is counted” to show the team-wallet exclusion. The output is `S07-traction.mp4`.
