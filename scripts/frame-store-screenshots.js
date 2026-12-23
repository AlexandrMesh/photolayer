/**
 * EXAMPLE — copy to app `scripts/frame-store-screenshots.js`.
 *
 * Factory hard: every Play shot ships inside a tap-magnet marketing frame
 * (brand palette + short caption + inset **real** UI). Gold: robux-calc / wall-listener.
 *
 * **Anti-double-frame (hard):**
 *   Input  = store/screenshots/.raw/en_XX-….png  (phone UI from Playwright)
 *   Output = store/screenshots/en_XX-….png       (Play upload)
 *   Never read framed OUT as input. Re-running this on OUT nests frames.
 *   Capture always stages .raw/; pass `--only=01-job.png,02-peak.png` to frame
 *   just those stems (targeted reshoot / pilot). Bare `screenshots:frame` frames
 *   every stem that has raw files.
 *
 * **Juicy plates (hard):** saturated washes that pull installs — not washed hospital
 * mint / dusty beige / near-white cream. Squint @ ~120px: chroma must still pop.
 *
 * **Diversity (hard):** across the 4 scenes each frame MUST use
 *   1) a **different saturated hue family** (not 2× same cream + 2× same charcoal)
 *   2) a **different decorative shape** (visible energy, opacity ~0.35–0.55)
 * Blind swipe test: gallery looks like a varied set, not caption clones on one plate.
 *
 * **Caption contrast (hard):** never put light title on a light top stop.
 *   - `mood: 'light'` → dark `title` / saturated `sub` (ink on mist/cream/sand)
 *   - `mood: 'dark'`  → near-white `title` / bright `sub`
 *   Script draws a caption plate + asserts relative luminance of title vs plate.
 *
 * **Caption fit (hard):** title + sub must stay **inside** the caption plate —
 *   never overflow left/right. Script wraps to ≤2 lines each and
 *   `assertCaptionFit` fails if copy is still too long. Prefer short lines.
 *
 * Edit before first capture:
 *   1) `PALETTES` ← themes/colors.ts + icon plate (4 distinct hues from the bank below)
 *   2) `FRAMES` keys ← must match capture SCENES `file` names; unique `palette` + `shape`
 *   3) EN/RU captions — **human language** (full phrases / short sentences that sell the
 *      download and make the job obvious). Forbidden: middot chip stacks
 *      (`Set BPM · ready`, `Theme · language · updates`). Out-loud test both locales.
 *      Keep title/sub short enough for the plate (see assertCaptionFit).
 *
 * Requires `sharp`. Invoked automatically at end of capture-store-screenshots.js
 * unless `--raw`.
 *
 *   node scripts/frame-store-screenshots.js
 *   node scripts/frame-store-screenshots.js --only=02-peak.png
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'store', 'screenshots');
/** Phone UI staging from capture — SSOT input. Never frame OUT in place. */
const RAW = path.join(OUT, '.raw');

const ONLY_ARG = process.argv.find((a) => a.startsWith('--only='));
const ONLY_STEMS = ONLY_ARG
  ? ONLY_ARG.slice('--only='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.endsWith('.png') ? s : `${s}.png`))
  : null;

const W = 1080;
const H = 1920;

/**
 * Four juicy hue families for this app (edit hexes to brand — keep saturation).
 * Do NOT reuse the same top/bottom pair on two scenes.
 * Reject pale hospital mint / dusty beige / near-white cream.
 *
 * Extra hue-family ideas (pick 4 that fit the brand — not all at once):
 *   teal lagoon · coral clay · citrus spray · indigo dusk · plum night ·
 *   moss emerald · sand amber · slate ink · peach clay · graphite steel
 */
const PALETTES = {
  lagoon: {
    mood: 'light',
    top: '#5EEAD4',
    bottom: '#0F766E',
    accent: '#F59E0B',
    wash: '#F97316',
    title: '#042F2E',
    sub: '#B45309',
    plate: '#ECFDF5',
  },
  citrus: {
    mood: 'light',
    top: '#FDE68A',
    bottom: '#EA580C',
    accent: '#0D9488',
    wash: '#7C3AED',
    title: '#431407',
    sub: '#0F766E',
    plate: '#FFFBEB',
  },
  ink: {
    mood: 'dark',
    top: '#1E293B',
    bottom: '#020617',
    accent: '#FBBF24',
    wash: '#22D3EE',
    title: '#FFF8E7',
    sub: '#FBBF24',
    plate: '#0B1220',
  },
  plum: {
    mood: 'dark',
    top: '#6B21A8',
    bottom: '#1E0B2F',
    accent: '#FB7185',
    wash: '#FBBF24',
    title: '#FFF5F8',
    sub: '#F9A8D4',
    plate: '#1A1018',
  },
};

/**
 * Keys = screenshot filenames WITHOUT lang prefix (= capture SCENES[].file).
 * Each entry: unique `palette` key + unique `shape`.
 */
const FRAMES = {
  '01-idle.png': {
    palette: 'lagoon',
    shape: 'orbs',
    en: {
      title: 'Start with one base photo',
      sub: 'Then stack stickers and extra shots as photo layers',
    },
    ru: {
      title: 'Сначала выберите фон',
      sub: 'Потом кладите стикеры и фото слоями сверху',
    },
    tr: {
      title: 'Önce temel fotoğrafı seçin',
      sub: 'Sonra çıkartma ve görselleri katman olarak ekleyin',
    },
  },
  '02-compose.png': {
    palette: 'citrus',
    shape: 'arcs',
    en: {
      title: 'Place every overlay by hand',
      sub: 'Drag, fade, and share the collage from one screen',
    },
    ru: {
      title: 'Расставьте каждое наложение сами',
      sub: 'Двигайте, приглушайте и делитесь коллажем с одного экрана',
    },
    tr: {
      title: 'Her katmanı elle yerleştirin',
      sub: 'Sürükleyin, soldurun ve kolajı aynı ekrandan paylaşın',
    },
  },
  '03-layers.png': {
    palette: 'ink',
    shape: 'diagonal',
    en: {
      title: 'Hide a layer without deleting it',
      sub: 'Compare the collage with and without that overlay',
    },
    ru: {
      title: 'Скройте слой и не удаляйте его',
      sub: 'Сравните коллаж с наложением и без него',
    },
    tr: {
      title: 'Katmanı silmeden gizleyin',
      sub: 'Kolajı o katmanla ve katmansız karşılaştırın',
    },
  },
  '04-settings.png': {
    palette: 'plum',
    shape: 'rings',
    en: {
      title: 'Keep the editor in your language',
      sub: 'Auto, English, Russian, or Turkish in Settings',
    },
    ru: {
      title: 'Редактор на привычном языке',
      sub: 'Авто, русский, английский или турецкий в настройках',
    },
    tr: {
      title: 'Editör sizin dilinizde kalsın',
      sub: 'Ayarlarda Otomatik, Türkçe, İngilizce veya Rusça',
    },
  },
};

/** Caption plate geometry (must match frameSvg). */
const PLATE = { x: 56, y: 56, w: 968, padX: 64 };
const TITLE_SIZE = 42;
const SUB_SIZE = 24;
const TITLE_MAX_LINES = 2;
const SUB_MAX_LINES = 2;

const SHAPES = new Set([
  'orbs',
  'arcs',
  'diagonal',
  'rings',
  'blobs',
  'stripes',
  'corners',
  'wave',
  'chevron',
  'mesh',
]);

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hexToRgb(hex) {
  const h = String(hex).replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** WCAG-ish contrast ratio between two hex colors. */
function contrastRatio(a, b) {
  const L1 = relativeLuminance(a);
  const L2 = relativeLuminance(b);
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

function shapeDecor(shape, p) {
  const a = p.accent;
  const w = p.wash;
  switch (shape) {
    case 'arcs':
      return `
  <path d="M -80 420 Q 540 -40 1160 420" fill="none" stroke="${a}" stroke-width="56" opacity="0.22"/>
  <path d="M -40 520 Q 540 80 1120 520" fill="none" stroke="${w}" stroke-width="28" opacity="0.18"/>`;
    case 'diagonal':
      return `
  <polygon points="0,0 420,0 0,520" fill="${a}" opacity="0.2"/>
  <polygon points="1080,0 1080,380 660,0" fill="${w}" opacity="0.16"/>
  <polygon points="0,1920 380,1920 0,1500" fill="${w}" opacity="0.12"/>`;
    case 'rings':
      return `
  <circle cx="900" cy="160" r="210" fill="none" stroke="${a}" stroke-width="28" opacity="0.28"/>
  <circle cx="900" cy="160" r="140" fill="none" stroke="${w}" stroke-width="18" opacity="0.22"/>
  <circle cx="160" cy="1780" r="180" fill="none" stroke="${a}" stroke-width="22" opacity="0.18"/>`;
    case 'blobs':
      return `
  <ellipse cx="160" cy="140" rx="200" ry="140" fill="${a}" opacity="0.22"/>
  <ellipse cx="980" cy="240" rx="160" ry="220" fill="${w}" opacity="0.18"/>
  <ellipse cx="920" cy="1760" rx="220" ry="120" fill="${a}" opacity="0.14"/>`;
    case 'stripes':
      return `
  <g opacity="0.14" stroke="${a}" stroke-width="26">
    <line x1="60" y1="-20" x2="320" y2="400"/>
    <line x1="160" y1="-20" x2="420" y2="400"/>
    <line x1="260" y1="-20" x2="520" y2="400"/>
  </g>
  <g opacity="0.1" stroke="${w}" stroke-width="22">
    <line x1="780" y1="-20" x2="1100" y2="360"/>
    <line x1="880" y1="-20" x2="1200" y2="360"/>
  </g>`;
    case 'corners':
      return `
  <rect x="-20" y="-20" width="280" height="280" rx="36" fill="${a}" opacity="0.22"/>
  <rect x="860" y="-40" width="280" height="220" rx="28" fill="${w}" opacity="0.18"/>
  <rect x="-40" y="1680" width="320" height="300" rx="40" fill="${w}" opacity="0.12"/>
  <rect x="820" y="1720" width="320" height="260" rx="32" fill="${a}" opacity="0.14"/>`;
    case 'wave':
      return `
  <path d="M0 280 C 180 200, 360 360, 540 280 S 900 200, 1080 300 L 1080 0 L 0 0 Z" fill="${a}" opacity="0.18"/>
  <path d="M0 1920 C 200 1760, 400 1880, 600 1780 S 900 1700, 1080 1820 L 1080 1920 Z" fill="${w}" opacity="0.14"/>`;
    case 'chevron':
      return `
  <polyline points="-40,220 200,60 440,220" fill="none" stroke="${a}" stroke-width="48" opacity="0.2"/>
  <polyline points="640,200 880,40 1120,200" fill="none" stroke="${w}" stroke-width="36" opacity="0.16"/>
  <polyline points="-40,1780 220,1600 480,1780" fill="none" stroke="${w}" stroke-width="40" opacity="0.12"/>`;
    case 'mesh':
      return `
  <g opacity="0.12" stroke="${a}" stroke-width="10">
    <path d="M0 120 H1080 M0 220 H1080 M0 320 H1080"/>
    <path d="M120 0 V400 M240 0 V400 M360 0 V400 M480 0 V400"/>
  </g>
  <g opacity="0.1" stroke="${w}" stroke-width="10">
    <path d="M0 1600 H1080 M0 1720 H1080 M0 1840 H1080"/>
    <path d="M700 1520 V1920 M820 1520 V1920 M940 1520 V1920"/>
  </g>`;
    case 'orbs':
    default:
      return `
  <circle cx="140" cy="120" r="160" fill="${a}" opacity="0.2"/>
  <circle cx="980" cy="220" r="200" fill="${w}" opacity="0.14"/>
  <circle cx="80" cy="1760" r="120" fill="${w}" opacity="0.1"/>`;
  }
}

/** Conservative width for bold UI sans (Cyrillic-safe). */
function estimateTextWidth(text, fontSize) {
  let w = 0;
  for (const ch of String(text)) {
    if (ch === ' ') w += fontSize * 0.32;
    else if (/[iIl1.,:;!'|]/.test(ch)) w += fontSize * 0.32;
    else if (/[mwMW@%]/.test(ch)) w += fontSize * 0.78;
    else if (/[А-Яа-яЁё]/.test(ch)) w += fontSize * 0.66;
    else w += fontSize * 0.58;
  }
  return w;
}

function wrapLines(text, fontSize, maxWidth, maxLines) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${cur} ${words[i]}`;
    if (estimateTextWidth(next, fontSize) <= maxWidth) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
    }
  }
  lines.push(cur);
  return lines;
}

function textBlock(lines, x, startY, fontSize, lineGap, fill, weight) {
  const tspans = lines
    .map((line, i) => {
      const y = startY + i * (fontSize + lineGap);
      return `<tspan x="${x}" y="${y}">${esc(line)}</tspan>`;
    })
    .join('');
  return `<text text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="${weight}" fill="${fill}">${tspans}</text>`;
}

function layoutCaption(title, sub) {
  const maxTextW = PLATE.w - PLATE.padX * 2;
  const titleLines = wrapLines(title, TITLE_SIZE, maxTextW, TITLE_MAX_LINES);
  const subLines = wrapLines(sub, SUB_SIZE, maxTextW, SUB_MAX_LINES);
  return { maxTextW, titleLines, subLines };
}

function assertCaptionFit() {
  for (const [file, meta] of Object.entries(FRAMES)) {
    for (const lang of ['en', 'ru']) {
      const cap = meta[lang];
      if (!cap?.title || !cap?.sub) {
        throw new Error(`${file} (${lang}): missing title/sub`);
      }
      const { maxTextW, titleLines, subLines } = layoutCaption(cap.title, cap.sub);
      if (titleLines.length > TITLE_MAX_LINES) {
        throw new Error(
          `${file} (${lang}): title needs ${titleLines.length} lines (>${TITLE_MAX_LINES}). Shorten: "${cap.title}"`,
        );
      }
      if (subLines.length > SUB_MAX_LINES) {
        throw new Error(
          `${file} (${lang}): sub needs ${subLines.length} lines (>${SUB_MAX_LINES}). Shorten: "${cap.sub}"`,
        );
      }
      for (const line of titleLines) {
        if (estimateTextWidth(line, TITLE_SIZE) > maxTextW) {
          throw new Error(
            `${file} (${lang}): title line overflows plate: "${line}"`,
          );
        }
      }
      for (const line of subLines) {
        if (estimateTextWidth(line, SUB_SIZE) > maxTextW) {
          throw new Error(`${file} (${lang}): sub line overflows plate: "${line}"`);
        }
      }
    }
  }
}

function frameSvg(meta, title, sub) {
  const p = PALETTES[meta.palette];
  if (!p) throw new Error(`Unknown palette "${meta.palette}"`);
  const shape = SHAPES.has(meta.shape) ? meta.shape : 'orbs';
  const accent = p.accent;
  const plate = p.plate || (p.mood === 'dark' ? '#0C0A08' : '#FFFDF8');
  const plateStroke = p.mood === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';

  const { titleLines, subLines } = layoutCaption(title, sub);
  const titleBlockH = titleLines.length * (TITLE_SIZE + 6) - 6;
  const subBlockH = subLines.length * (SUB_SIZE + 4) - 4;
  const plateH = Math.max(200, 36 + 18 + titleBlockH + 14 + subBlockH + 28);
  const titleStartY = PLATE.y + 36 + TITLE_SIZE;
  const subStartY = titleStartY + titleBlockH + 14;
  const barY = PLATE.y + plateH - 18;
  const uiTop = PLATE.y + plateH + 34;

  return {
    uiTop,
    svg: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${p.top}"/>
      <stop offset="55%" stop-color="${p.bottom}"/>
      <stop offset="100%" stop-color="${p.bottom}"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
    <filter id="captionShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.28"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  ${shapeDecor(shape, p)}
  <rect x="${PLATE.x}" y="${PLATE.y}" width="${PLATE.w}" height="${plateH}" rx="36" fill="${plate}" stroke="${plateStroke}" stroke-width="2" filter="url(#captionShadow)"/>
  <rect x="120" y="${PLATE.y + 18}" width="72" height="10" rx="5" fill="${accent}"/>
  ${textBlock(titleLines, 540, titleStartY, TITLE_SIZE, 6, p.title, 800)}
  ${textBlock(subLines, 540, subStartY, SUB_SIZE, 4, p.sub, 650)}
  <rect x="280" y="${barY}" width="520" height="5" rx="3" fill="url(#bar)"/>
  <rect x="78" y="${uiTop - 30}" width="924" height="${H - (uiTop - 30) - 70}" rx="48" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="4"/>
</svg>`),
  };
}

function assertContrast() {
  for (const [name, p] of Object.entries(PALETTES)) {
    if (p.mood !== 'light' && p.mood !== 'dark') {
      throw new Error(`Palette "${name}": set mood to "light" or "dark".`);
    }
    const plate = p.plate || (p.mood === 'dark' ? '#0C0A08' : '#FFFDF8');
    const titleRatio = contrastRatio(p.title, plate);
    const subRatio = contrastRatio(p.sub, plate);
    if (titleRatio < 4.5) {
      throw new Error(
        `Palette "${name}": title ${p.title} on plate ${plate} contrast ${titleRatio.toFixed(2)} < 4.5 (light text on light bg?).`,
      );
    }
    if (subRatio < 3.0) {
      throw new Error(
        `Palette "${name}": sub ${p.sub} on plate ${plate} contrast ${subRatio.toFixed(2)} < 3.0.`,
      );
    }
    if (p.mood === 'light' && relativeLuminance(p.title) > 0.45) {
      throw new Error(`Palette "${name}" mood=light but title is too light — use dark ink.`);
    }
    if (p.mood === 'dark' && relativeLuminance(p.title) < 0.55) {
      throw new Error(`Palette "${name}" mood=dark but title is too dark — use near-white.`);
    }
  }
}

function assertDiversity() {
  const entries = Object.entries(FRAMES);
  const palettes = entries.map(([, m]) => m.palette);
  const shapes = entries.map(([, m]) => m.shape);
  if (new Set(palettes).size < entries.length) {
    throw new Error('Factory rule: each FRAMES entry needs a unique palette (distinct bg hues).');
  }
  if (new Set(shapes).size < entries.length) {
    throw new Error('Factory rule: each FRAMES entry needs a unique shape.');
  }
  for (const [file, m] of entries) {
    if (!PALETTES[m.palette]) throw new Error(`${file}: unknown palette ${m.palette}`);
    if (!SHAPES.has(m.shape)) throw new Error(`${file}: unknown shape ${m.shape}`);
  }
}

async function frameOne(sharp, rawPath, outPath, meta, lang) {
  const cap = meta[lang];
  const framed = frameSvg(meta, cap.title, cap.sub);
  const uiH = Math.min(1600, H - framed.uiTop - 40);
  const uiBuf = await sharp(rawPath)
    .resize(900, uiH, { fit: 'cover', position: 'top', kernel: sharp.kernel.lanczos3 })
    .sharpen({ sigma: 0.6 })
    .composite([
      {
        input: Buffer.from(
          `<svg width="900" height="${uiH}"><rect width="900" height="${uiH}" rx="42" ry="42" fill="#fff"/></svg>`,
        ),
        blend: 'dest-in',
      },
    ])
    .png({ compressionLevel: 9, quality: 100 })
    .toBuffer();

  const bg = await sharp(framed.svg)
    .png({ compressionLevel: 9, quality: 100 })
    .toBuffer();
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp(bg)
    .composite([{ input: uiBuf, top: framed.uiTop, left: 90 }])
    .png({ compressionLevel: 9, quality: 100 })
    .toFile(outPath);
  console.log('framed', path.basename(outPath), meta.palette, meta.shape);
}

async function main() {
  let sharp;
  try {
    sharp = require('sharp');
  } catch {
    console.error('sharp required — npm install sharp --save-dev');
    process.exit(1);
  }

  assertContrast();
  assertDiversity();
  assertCaptionFit();

  if (!fs.existsSync(RAW)) {
    console.error(
      'Missing',
      RAW,
      '— capture writes phone UI here first. Do not frame store/screenshots/*.png in place (double-frame).',
    );
    process.exit(1);
  }

  fs.mkdirSync(OUT, { recursive: true });

  const entries = Object.entries(FRAMES).filter(([file]) => {
    if (!ONLY_STEMS) return true;
    return ONLY_STEMS.includes(file);
  });

  if (ONLY_STEMS) {
    const unknown = ONLY_STEMS.filter((s) => !FRAMES[s]);
    if (unknown.length) {
      throw new Error(`--only unknown FRAMES keys: ${unknown.join(', ')}`);
    }
    if (!entries.length) {
      throw new Error(`--only matched no FRAMES keys: ${ONLY_STEMS.join(', ')}`);
    }
  }

  const langsArg = process.argv.find((a) => a.startsWith('--langs='));
  const langs = langsArg
    ? langsArg
        .slice('--langs='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['en', 'ru', 'tr'];

  let framedCount = 0;
  for (const lang of langs) {
    for (const [file, meta] of entries) {
      const rawPath = path.join(RAW, `${lang}_${file}`);
      const outPath = path.join(OUT, `${lang}_${file}`);
      if (!fs.existsSync(rawPath)) {
        console.warn('skip missing raw', path.basename(rawPath));
        continue;
      }
      await frameOne(sharp, rawPath, outPath, meta, lang);
      framedCount += 1;
    }
  }

  if (!framedCount) {
    console.error('No raw PNGs framed. Run capture first (writes store/screenshots/.raw/).');
    process.exit(1);
  }
  console.log('Done framing →', OUT, `(${framedCount} from .raw/)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
