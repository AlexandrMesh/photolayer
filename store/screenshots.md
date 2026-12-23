# Screenshots — Photo Layers

Regenerate:

```bash
cd D:/mobile-apps/photolayer
npx expo start --web --port 8127
SCREENSHOT_BASE_URL=http://127.0.0.1:8127 npm run screenshots:pilot
SCREENSHOT_BASE_URL=http://127.0.0.1:8127 npm run screenshots
# Turkish only (does not reframe en_/ru_):
SCREENSHOT_BASE_URL=http://127.0.0.1:8127 node ./scripts/capture-store-screenshots.js --langs=tr
```

Viewport: 360×640 CSS @3x → 1080×1920 PNG, then marketing frame. Banner hidden in `?screenshot=1`.

| File | Scene |
|------|--------|
| `*_01-idle.png` | Empty editor, pick a base photo |
| `*_02-compose.png` | Coast photo with food overlay and portrait stamp |
| `*_03-layers.png` | Layers sheet, stamp hidden |
| `*_04-settings.png` | Settings, language and theme |

Turkish UI shots: `tr_01-idle.png` … `tr_04-settings.png`. Capture with `--langs=tr` only.
