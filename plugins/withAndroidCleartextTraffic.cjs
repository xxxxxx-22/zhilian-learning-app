const { AndroidConfig, withAndroidManifest } = require('@expo/config-plugins');

// Allow plain-HTTP backends (LAN IP of the practice server) in release APKs.
module.exports = function withAndroidCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    app.$['android:usesCleartextTraffic'] = 'true';
    return modConfig;
  });
};
