/**
 * Capture Google Play screenshots from Expo Web (real UI, no device),
 * then wrap with marketing frames (caption + brand gradient) — factory hard.
 *
 * First-shot playbook: templates/store/SCREENSHOTS_TEMPLATE.md
 * Rule: templates/.cursor/rules/screenshots-first-shot.mdc
 *
 * Anti-double-frame (hard):
 *   Playwright always writes phone UI → store/screenshots/.raw/
 *   Frame always reads .raw/ → writes framed Play PNGs → store/screenshots/
 *   Never frame an already-framed OUT file in place.
 *
 * Usage:
 *   SCREENSHOT_BASE_URL=http://127.0.0.1:<free> npm run screenshots:pilot
 *     → one EN shot of SCENES[0], frame ONLY that stem, STOP — inspect before full
 *   SCREENSHOT_BASE_URL=http://127.0.0.1:<free> npm run screenshots
 *     → recapture all 8 into .raw/, frame once (all stems)
 *   --only=02-peak.png  → recapture that stem (en+ru) into .raw/, frame ONLY that stem
 *   --raw               → skip framing (leave .raw/ only)
 *   --start-web         → spawn Expo on BASE port
 *
 * Viewport: 360×640 CSS @ deviceScaleFactor 3 → PNG 1080×1920
 */
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "store", "screenshots");
/** Phone UI staging — never upload; frame reads from here only. */
const RAW = path.join(OUT, ".raw");
const BASE = process.env.SCREENSHOT_BASE_URL || "http://127.0.0.1:8081";
const WEB_PORT = (() => {
  try {
    return String(new URL(BASE).port || "8081");
  } catch {
    return "8081";
  }
})();
const START_WEB = process.argv.includes("--start-web");
const SKIP_FRAME = process.argv.includes("--raw");
const PILOT_ONLY = process.argv.includes("--pilot");
const ONLY_ARG = process.argv.find((a) => a.startsWith("--only="));
const ONLY_FILE = ONLY_ARG ? ONLY_ARG.slice("--only=".length).trim() : null;
const LANGS_ARG = process.argv.find((a) => a.startsWith("--langs="));
const LANGS = LANGS_ARG
  ? LANGS_ARG.slice("--langs=".length)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  : ["en", "ru"];

/**
 * 4 CTR scenes — filled job mocks + light/dark contrast.
 * Rename scene ids / files / needles per app. Keep filenames in sync with
 * scripts/frame-store-screenshots.js FRAMES keys.
 */
const SCENES = [
  { file: "01-idle.png", path: "/", scene: "idle", theme: "light" },
  { file: "02-compose.png", path: "/", scene: "compose", theme: "light" },
  { file: "03-layers.png", path: "/", scene: "layers", theme: "dark" },
  { file: "04-settings.png", path: "/settings", scene: "settings", theme: "dark" },
];

function appIdentityNeedles() {
  try {
    const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, "app.json"), "utf8"));
    const name = String(appJson?.expo?.name || "");
    const slug = String(appJson?.expo?.slug || "");
    return [name, slug].filter(Boolean);
  } catch {
    return [];
  }
}

function urlFor(lang, scene) {
  const q = new URLSearchParams({
    screenshot: "1",
    scene: scene.scene,
    lang,
    theme: scene.theme,
  });
  if (scene.sensitivity) q.set("sensitivity", scene.sensitivity);
  return `${BASE}${scene.path}?${q.toString()}`;
}

function fileName(lang, sceneFile) {
  return `${lang}_${sceneFile}`;
}

function localeNeedle(lang) {
  if (lang === "ru") {
    return /Наложение фото|Сохранить|Поделиться|Слои|Настройки|Выберите базовое фото/i;
  }
  if (lang === "tr") {
    return /Fotoğraf Katmanları|Kaydet|Paylaş|Katmanlar|Ayarlar|Temel fotoğrafı seçin/i;
  }
  return /Layers|Save|Share|Settings|Select base photo/i;
}

async function waitForServer(url, tries = 90) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server not ready at ${url}`);
}

async function assertThisApp(page) {
  const needles = appIdentityNeedles();
  if (!needles.length) {
    console.warn("preflight: could not read expo.name/slug from app.json — skip identity check");
    return;
  }
  try {
    await page.waitForFunction(
      (ids) => {
        const body = `${document.body?.innerText || ""}\n${document.body?.innerHTML || ""}`.toLowerCase();
        return ids.some((n) => n && body.includes(String(n).toLowerCase()));
      },
      needles,
      { timeout: 25000 },
    );
  } catch {
    throw new Error(
      `Wrong/stale Expo web at ${BASE} — expected app identity (${needles.join(
        " | ",
      )}). Free the port or set SCREENSHOT_BASE_URL to THIS app.`,
    );
  }
  console.log("preflight: app identity OK —", needles.join(" / "));
}

/**
 * Write phone UI into .raw/ only (never into framed OUT).
 * @returns {Promise<'ok' | 'fail'>}
 */
async function captureOne(page, lang, scene) {
  const name = fileName(lang, scene.file);
  const target = `${urlFor(lang, scene)}&_t=${Date.now()}`;
  console.log("capture", name, target);
  await page.goto("about:blank");
  await page.goto(target, { waitUntil: "networkidle", timeout: 120000 });

  let ok = true;
  try {
    await page.waitForFunction(
      (reSource) => new RegExp(reSource, "i").test(document.body?.innerText || ""),
      localeNeedle(lang).source,
      { timeout: 20000 },
    );
  } catch (err) {
    ok = false;
    console.error("locale wait FAILED:", name, err.message);
  }

  const bodyText = (await page.innerText("body").catch(() => "")) || "";
  if (/Uncaught Error|LogBox|resolveAssetSource is not a function/i.test(bodyText)) {
    console.error("runtime error overlay detected:", name);
    ok = false;
  }

  if (ok && (scene.scene === "compose" || scene.scene === "layers")) {
    try {
      await page.waitForSelector("img", { timeout: 15000 });
      await page.waitForTimeout(900);
    } catch (err) {
      ok = false;
      console.error("mock image wait FAILED:", name, err.message);
    }
  }

  fs.mkdirSync(RAW, { recursive: true });
  const outName = ok ? name : `FAIL_${name}`;
  await page.waitForTimeout(ok ? 700 : 200);
  await page.screenshot({
    path: path.join(RAW, outName),
    type: "png",
    fullPage: false,
  });
  return ok ? "ok" : "fail";
}

/**
 * Frame only the given SCENES[].file stems (e.g. ["01-job.png"]).
 * Empty list → frame every stem that has raw files (full suite).
 * Hard: never re-frame already-framed OUT as input (frame reads .raw/ only).
 */
function runFrame(stems) {
  if (SKIP_FRAME) return;
  const frameScript = path.join(ROOT, "scripts", "frame-store-screenshots.js");
  if (!fs.existsSync(frameScript)) {
    console.error(
      "Missing scripts/frame-store-screenshots.js — copy from factory templates and edit FRAMES before capture.",
    );
    process.exit(1);
  }
  const args = [frameScript, `--langs=${LANGS.join(",")}`];
  if (stems && stems.length) {
    args.push(`--only=${stems.join(",")}`);
  }
  console.log(
    "Framing marketing captions…",
    stems && stems.length ? `(only: ${stems.join(", ")})` : "(all raw stems)",
  );
  const framed = require("child_process").spawnSync(process.execPath, args, {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (framed.status !== 0) {
    process.exit(framed.status || 1);
  }
}

async function main() {
  let webProc = null;
  if (START_WEB) {
    console.log("Starting Expo web on port", WEB_PORT);
    webProc = spawn("npx", ["expo", "start", "--web", "--port", WEB_PORT], {
      cwd: ROOT,
      stdio: "ignore",
      shell: true,
    });
  }

  try {
    await waitForServer(BASE);
  } catch (e) {
    if (webProc) webProc.kill();
    console.error(e.message);
    console.error(`Start the web bundler first: npx expo start --web --port ${WEB_PORT}`);
    process.exit(1);
  }

  if (!SKIP_FRAME && !fs.existsSync(path.join(ROOT, "scripts", "frame-store-screenshots.js"))) {
    console.error(
      "Missing scripts/frame-store-screenshots.js — copy from factory templates and edit FRAMES before capture.",
    );
    process.exit(1);
  }

  let playwright;
  try {
    playwright = require("playwright");
  } catch {
    console.log("Installing playwright package (uses system Chrome; no browser download)…");
    require("child_process").execSync("npm install --no-save playwright", {
      cwd: ROOT,
      stdio: "inherit",
    });
    playwright = require("playwright");
  }

  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(RAW, { recursive: true });

  const browser = await playwright.chromium.launch({
    headless: true,
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  });
  const PHONE = { width: 360, height: 640, deviceScaleFactor: 3 };
  const context = await browser.newContext({
    viewport: { width: PHONE.width, height: PHONE.height },
    deviceScaleFactor: PHONE.deviceScaleFactor,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = `
      [data-expo-dev-tools], #devtools-container, #__expo-web-performance,
      div[style*="z-index: 10000"], a[href*="expo.dev"] { display: none !important; }
    `;
    document.documentElement.appendChild(style);
  });

  await page.goto(
    `${BASE}/?screenshot=1&scene=${SCENES[0].scene}&lang=en&theme=light&_t=${Date.now()}`,
    { waitUntil: "domcontentloaded", timeout: 120000 },
  );
  try {
    await assertThisApp(page);
  } catch (e) {
    await browser.close();
    if (webProc) webProc.kill();
    console.error(e.message);
    process.exit(1);
  }

  // Targeted reshoot of one stem (en+ru) — frame ONLY that stem.
  if (ONLY_FILE) {
    const scene = SCENES.find((s) => s.file === ONLY_FILE || s.file === `${ONLY_FILE}.png`);
    if (!scene) {
      console.error(`--only=${ONLY_FILE} not in SCENES:`, SCENES.map((s) => s.file).join(", "));
      await browser.close();
      if (webProc) webProc.kill();
      process.exit(1);
    }
    const failures = [];
    for (const lang of LANGS) {
      if ((await captureOne(page, lang, scene)) === "fail") failures.push(fileName(lang, scene.file));
    }
    await browser.close();
    if (webProc) webProc.kill();
    if (failures.length) {
      console.error("Targeted capture failed:", failures.join(", "));
      process.exit(1);
    }
    runFrame([scene.file]);
    console.log("Done targeted:", scene.file, "(other framed shots untouched)");
    process.exit(0);
  }

  const pilotLang = LANGS[0] || "en";
  const pilotScene = SCENES[0];
  console.log(`── PILOT (scene 0 ${pilotLang.toUpperCase()}) — fail fast before full suite ──`);
  const pilotResult = await captureOne(page, pilotLang, pilotScene);
  if (pilotResult === "fail") {
    await browser.close();
    if (webProc) webProc.kill();
    console.error(
      `PILOT FAILED: ${fileName(pilotLang, pilotScene.file)}. Fix redbox/mocks/needles, inspect .raw/FAIL_*.png, then retry --pilot. Do NOT run full suite.`,
    );
    process.exit(1);
  }

  if (PILOT_ONLY) {
    await browser.close();
    if (webProc) webProc.kill();
    runFrame([pilotScene.file]);
    const pilotFile = fileName(pilotLang, pilotScene.file);
    console.log("PILOT OK:", path.join(OUT, pilotFile));
    console.log(
      "Agent: visually inspect this ONE framed PNG. If green → run full screenshots (without --pilot). If red → fix and re-pilot.",
    );
    console.log(
      "Note: full suite re-captures ALL 8 into .raw/ then frames once — safe after pilot (no double-frame).",
    );
    process.exit(0);
  }

  // Full suite: recapture every shot into .raw/ (including pilot EN), then frame once.
  const failures = [];
  for (const lang of LANGS) {
    for (const scene of SCENES) {
      if (lang === pilotLang && scene.file === pilotScene.file) {
        continue;
      }
      if ((await captureOne(page, lang, scene)) === "fail") {
        failures.push(fileName(lang, scene.file));
      }
    }
  }

  await browser.close();
  if (webProc) webProc.kill();

  if (failures.length) {
    console.error(
      `Capture failed for ${failures.length} shot(s): ${failures.join(
        ", ",
      )}. Fix and recapture with --only=<file> (do not frame failures).`,
    );
    process.exit(1);
  }

  runFrame(SCENES.map((s) => s.file));
  console.log("Done: store/screenshots/");
  console.log("  4× en_*.png + 4× ru_*.png (1080×1920, framed from .raw/)");
  console.log("  Next: agent must visually inspect all 8 framed PNGs (first-shot inspect gate).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
