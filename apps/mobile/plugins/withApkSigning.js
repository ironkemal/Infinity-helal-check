// APK'yı v1 (JAR) + v2 + v3 şemalarıyla imzalatır.
// Bazı üretici kurulum ekranları (ör. Xiaomi/HyperOS) yalnız v2 imzalı APK'yı reddedebiliyor.
const { withAppBuildGradle } = require("expo/config-plugins");

module.exports = function withApkSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (!src.includes("enableV1Signing")) {
      src = src.replace(
        /(signingConfigs\s*\{\s*debug\s*\{[^}]*?keyPassword\s+'android')/,
        "$1\n            enableV1Signing true\n            enableV2Signing true\n            enableV3Signing true",
      );
      if (!src.includes("enableV1Signing")) {
        throw new Error("withApkSigning: signingConfigs.debug bulunamadı");
      }
    }
    cfg.modResults.contents = src;
    return cfg;
  });
};
