#!/usr/bin/env node
/**
 * Factory gate: Yandex Mobile Ads 8.7+ must resolve via https://maven.yandex.net/
 *
 * EAS fails if the plugin still points at ads.maven.yandex.net:
 *   Certificate for <ads.maven.yandex.net> doesn't match … [maven.yandex.net]
 *
 * Usage (from app root):
 *   node scripts/verify-yandex-maven.js
 *   node path/to/verify-yandex-maven.js --root D:/mobile-apps/batteryhealth
 *   node path/to/verify-yandex-maven.js --all
 *
 * Exit 1 on hard failures.
 */
const fs = require('fs');
const path = require('path');

const ALL = process.argv.includes('--all');
const rootArgIdx = process.argv.indexOf('--root');
const ROOT_OVERRIDE =
  rootArgIdx >= 0 && process.argv[rootArgIdx + 1] ? process.argv[rootArgIdx + 1] : null;

const GOOD_HOST = 'maven.yandex.net';
const BAD_HOST = 'ads.maven.yandex.net';
const GOOD_URL = `https://${GOOD_HOST}/`;
const BAD_URL = `https://${BAD_HOST}/`;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function hasYandexDep(pkg) {
  if (!pkg || typeof pkg !== 'object') return false;
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  return Object.prototype.hasOwnProperty.call(deps, 'yandex-mobile-ads');
}

function pluginListed(appJson) {
  const plugins = appJson?.expo?.plugins;
  if (!Array.isArray(plugins)) return false;
  return plugins.some((p) => {
    if (typeof p === 'string') return p.includes('withYandexAdsMaven');
    if (Array.isArray(p) && typeof p[0] === 'string') return p[0].includes('withYandexAdsMaven');
    return false;
  });
}

/** Active Maven URL must be maven.yandex.net; legacy host only allowed as migrate-from constant. */
function checkPluginSource(src) {
  const errors = [];
  const warnings = [];

  // Do not match LEGACY_YANDEX_ADS_MAVEN — only the active constant / literal url.
  const assignsGood =
    /(?:^|[^A-Z_])YANDEX_ADS_MAVEN\s*=\s*['"]https:\/\/maven\.yandex\.net\/['"]/m.test(src) ||
    /url\s+['"]https:\/\/maven\.yandex\.net\/['"]/.test(src);

  const assignsBad =
    /(?:^|[^A-Z_])YANDEX_ADS_MAVEN\s*=\s*['"]https:\/\/ads\.maven\.yandex\.net\/['"]/m.test(src) ||
    /url\s+['"]https:\/\/ads\.maven\.yandex\.net\/['"]/.test(src);

  if (assignsBad) {
    errors.push(
      `plugin still uses ${BAD_URL} as active Maven URL — EAS TLS fails. Use ${GOOD_URL}`,
    );
  }
  if (!assignsGood) {
    errors.push(`plugin must inject ${GOOD_URL} (missing ${GOOD_HOST})`);
  }
  if (src.includes(BAD_HOST) && !/LEGACY|migrate|legacy/i.test(src)) {
    warnings.push(`mentions ${BAD_HOST} without migrate/LEGACY comment — prefer migration helper`);
  }

  return { errors, warnings };
}

function verifyApp(root) {
  const name = path.basename(root);
  const pkgPath = path.join(root, 'package.json');
  const appJsonPath = path.join(root, 'app.json');
  const pluginPath = path.join(root, 'plugins', 'withYandexAdsMaven.js');

  const pkg = readJson(pkgPath);
  if (!pkg) {
    return { name, root, skip: true, reason: 'no package.json' };
  }
  if (!hasYandexDep(pkg)) {
    return { name, root, skip: true, reason: 'no yandex-mobile-ads' };
  }

  const errors = [];
  const warnings = [];

  if (!fs.existsSync(pluginPath)) {
    errors.push('missing plugins/withYandexAdsMaven.js');
  } else {
    const src = fs.readFileSync(pluginPath, 'utf8');
    const checked = checkPluginSource(src);
    errors.push(...checked.errors);
    warnings.push(...checked.warnings);
  }

  const appJson = readJson(appJsonPath);
  if (!appJson) {
    errors.push('missing or invalid app.json');
  } else if (!pluginListed(appJson)) {
    errors.push('withYandexAdsMaven not listed in app.json expo.plugins');
  }

  return { name, root, skip: false, errors, warnings, ok: errors.length === 0 };
}

function discoverApps() {
  const bases = [];
  if (ROOT_OVERRIDE) {
    return [path.resolve(ROOT_OVERRIDE)];
  }
  if (!ALL) {
    return [process.cwd()];
  }
  const candidates = ['D:/mobile-apps', 'C:/mobile-apps', path.resolve(__dirname, '../../..')];
  const mobileApps = candidates.find((p) => fs.existsSync(p));
  if (mobileApps) {
    for (const ent of fs.readdirSync(mobileApps, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      if (ent.name.startsWith('.') || ent.name === 'mobile-apps-factory' || ent.name === '_factory') {
        continue;
      }
      const root = path.join(mobileApps, ent.name);
      if (fs.existsSync(path.join(root, 'package.json'))) bases.push(root);
    }
  }
  return bases;
}

function main() {
  const roots = discoverApps();
  let failed = 0;
  let checked = 0;

  for (const root of roots) {
    const result = verifyApp(root);
    if (result.skip) {
      if (!ALL) {
        console.log(`skip ${result.name}: ${result.reason}`);
      }
      continue;
    }
    checked += 1;
    if (result.ok) {
      console.log(`ok  ${result.name}: ${GOOD_URL}`);
      for (const w of result.warnings) console.log(`  warn: ${w}`);
    } else {
      failed += 1;
      console.error(`FAIL ${result.name}:`);
      for (const e of result.errors) console.error(`  - ${e}`);
      for (const w of result.warnings) console.error(`  warn: ${w}`);
    }
  }

  if (ALL) {
    console.log(`\nChecked ${checked} Yandex apps; ${failed} failed.`);
  }

  if (failed > 0) {
    console.error(
      `\nFix: copy mobile-apps-factory/templates/plugins/withYandexAdsMaven.js (v1.0.2+) — host must be ${GOOD_URL}`,
    );
    process.exit(1);
  }
  if (!ALL && checked === 0 && !ROOT_OVERRIDE) {
    // cwd without yandex is fine
    process.exit(0);
  }
  process.exit(0);
}

main();
