/**
 * Yandex Mobile Ads 8.7+ ships native AARs only from Yandex Maven
 * (no longer Maven Central). Expo CNG must inject that repo into Gradle.
 * Copy → app `plugins/withYandexAdsMaven.js` and list in app.json plugins
 * (before other ads plugins is fine).
 * @see https://ads.yandex.com/helpcenter/ru/dev/android/quick-start
 *
 * Official docs still show `https://ads.maven.yandex.net/` — that host is
 * **broken under strict TLS** (cert SAN is only `maven.yandex.net`). Node /
 * OpenSSL / EAS Linux Gradle → hostname mismatch. Same artifacts resolve at
 * `https://maven.yandex.net/` (302 → Yandex CDN). Windows curl/Schannel may
 * skip verify and “succeed” locally — do not trust that; EAS will fail.
 * Factory SSOT URL: `https://maven.yandex.net/` until Yandex fixes the cert
 * (or updates the quick-start). Gate: `scripts/verify-yandex-maven.js`.
 *
 * Expo SDK 54+ settings.gradle often has NO repositories block (only
 * includeBuild). Never append `allprojects {}` there — Settings does not
 * support it (Gradle: "Could not find method allprojects()").
 */
const {
  withProjectBuildGradle,
  withSettingsGradle,
  createRunOncePlugin,
} = require('@expo/config-plugins');

const YANDEX_ADS_MAVEN = 'https://maven.yandex.net/';
const LEGACY_YANDEX_ADS_MAVEN = 'https://ads.maven.yandex.net/';

const MAVEN_BLOCK_GROOVY = `        maven {
            url '${YANDEX_ADS_MAVEN}'
            content {
                includeGroup 'com.yandex.android'
                includeGroupAndSubgroups 'com.yandex.ads'
            }
        }`;

function migrateLegacyYandexMavenHost(contents) {
  if (!contents.includes('ads.maven.yandex.net')) return contents;
  return contents.split(LEGACY_YANDEX_ADS_MAVEN).join(YANDEX_ADS_MAVEN);
}

/** settings.gradle — only dependencyResolutionManagement; never allprojects. */
function ensureYandexMavenInSettings(contents) {
  contents = migrateLegacyYandexMavenHost(contents);
  if (contents.includes('maven.yandex.net')) return contents;

  if (/dependencyResolutionManagement[\s\S]*repositories\s*\{/.test(contents)) {
    return contents.replace(
      /(dependencyResolutionManagement[\s\S]*repositories\s*\{)/,
      `$1\n${MAVEN_BLOCK_GROOVY}`,
    );
  }

  return contents;
}

/** Root build.gradle — inject into allprojects.repositories (Expo default). */
function ensureYandexMavenInProject(contents) {
  contents = migrateLegacyYandexMavenHost(contents);
  if (contents.includes('maven.yandex.net')) return contents;

  if (/allprojects\s*\{\s*repositories\s*\{/.test(contents)) {
    return contents.replace(
      /allprojects\s*\{\s*repositories\s*\{/,
      `allprojects {\n    repositories {\n${MAVEN_BLOCK_GROOVY}`,
    );
  }

  return `${contents}\nallprojects {\n    repositories {\n${MAVEN_BLOCK_GROOVY}\n    }\n}\n`;
}

function withYandexAdsMaven(config) {
  config = withSettingsGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy') {
      cfg.modResults.contents = ensureYandexMavenInSettings(cfg.modResults.contents);
    }
    return cfg;
  });
  config = withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy') {
      cfg.modResults.contents = ensureYandexMavenInProject(cfg.modResults.contents);
    }
    return cfg;
  });
  return config;
}

module.exports = createRunOncePlugin(withYandexAdsMaven, 'withYandexAdsMaven', '1.0.2');
