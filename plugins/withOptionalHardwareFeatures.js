const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Play Console blocks review when implied hardware features stay required:
 * - android.hardware.screen.portrait ← app.json "orientation": "portrait"
 * - android.hardware.wifi ← ACCESS_WIFI_STATE (ads / NetInfo)
 *
 * Mark both optional so Phone / Tablet / Desktop / Android XR are not filtered out.
 * Job-specific extras (e.g. camera.flash) may be appended in the app copy.
 *
 * Wire in app.json plugins (after splash plugins is fine):
 *   "./plugins/withOptionalHardwareFeatures.js"
 *
 * Native change → new EAS AAB (OTA not enough).
 */
const OPTIONAL_FEATURES = [
  'android.hardware.screen.portrait',
  'android.hardware.wifi',
];

function upsertOptionalFeature(manifest, name) {
  if (!manifest['uses-feature']) {
    manifest['uses-feature'] = [];
  }
  const list = manifest['uses-feature'];
  const existing = list.find((f) => f?.$?.['android:name'] === name);
  if (existing) {
    existing.$['android:required'] = 'false';
    return;
  }
  list.push({
    $: {
      'android:name': name,
      'android:required': 'false',
    },
  });
}

function withOptionalHardwareFeatures(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    for (const name of OPTIONAL_FEATURES) {
      upsertOptionalFeature(manifest, name);
    }
    return cfg;
  });
}

module.exports = withOptionalHardwareFeatures;
