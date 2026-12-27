const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

/**
 * Preserves SafeHer AI custom Android manifest attributes and SDK 58 R8/ProGuard
 * keep rules (Reanimated, TurboModules, RoomDatabase for react-native-maps)
 * across `expo prebuild` and EAS builds without hardcoding credentials.
 */
module.exports = function withSafeHerAndroid(config) {
  config = withAndroidManifest(config, (conf) => {
    const app = conf.modResults.manifest.application?.[0];
    if (app) {
      app.$ = app.$ || {};
      app.$['android:enableOnBackInvokedCallback'] = 'false';

      const googleKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      if (googleKey && googleKey.trim()) {
        app['meta-data'] = app['meta-data'] || [];
        const existing = app['meta-data'].find(
          (item) => item.$?.['android:name'] === 'com.google.android.geo.API_KEY'
        );
        if (existing) {
          existing.$['android:value'] = googleKey.trim();
        } else {
          app['meta-data'].push({
            $: {
              'android:name': 'com.google.android.geo.API_KEY',
              'android:value': googleKey.trim(),
            },
          });
        }
      }
    }
    return conf;
  });

  config = withDangerousMod(config, [
    'android',
    async (conf) => {
      const proguardPath = path.join(conf.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      if (fs.existsSync(proguardPath)) {
        let content = fs.readFileSync(proguardPath, 'utf8');
        const rules = [
          '-keep class com.swmansion.reanimated.** { *; }',
          '-keep class com.facebook.react.turbomodule.** { *; }',
          '-keep class * extends androidx.room.RoomDatabase { *; }',
        ];
        const missing = rules.filter((r) => !content.includes(r));
        if (missing.length > 0) {
          content = `${content.trimEnd()}\n\n# SafeHer AI SDK 58 R8/ProGuard keep rules\n${missing.join('\n')}\n`;
          fs.writeFileSync(proguardPath, content, 'utf8');
        }
      }
      return conf;
    },
  ]);

  return config;
};
