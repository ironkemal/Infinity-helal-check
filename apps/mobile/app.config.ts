import type { ExpoConfig } from "expo/config";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? "https://helal-check-api.ironkemal30.workers.dev";

const config: ExpoConfig = {
  name: "Helal Scan",
  slug: "helal-scan",
  version: process.env.APP_VERSION_NAME ?? "1.0.0",
  scheme: "helalscan",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  android: {
    package: "com.infinitymade.helalscan",
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#1E9E4F" },
    // Play her yüklemede daha büyük bir sayı ister; CI (android-aab.yml) çalışma numarasını verir.
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 1),
    permissions: ["CAMERA"],
    blockedPermissions: ["RECORD_AUDIO"],
  },
  ios: {
    bundleIdentifier: "com.infinitymade.helalscan",
    supportsTablet: false,
  },
  plugins: [
    [
      "expo-build-properties",
      {
        android: {
          // Kullanılmayan kod ve kaynakları at (APK küçülür).
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
        },
      },
    ],
    "expo-router",
    "expo-sqlite",
    "expo-secure-store",
    "expo-localization",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        imageWidth: 200,
        backgroundColor: "#F2F2F7",
        dark: { image: "./assets/adaptive-icon.png", backgroundColor: "#000000" },
      },
    ],
    [
      "expo-camera",
      {
        cameraPermission:
          "Barkod ve içindekiler etiketini taramak için kamera gerekir. / Die Kamera wird zum Scannen von Barcodes und Zutatenlisten benötigt.",
        recordAudioAndroid: false,
      },
    ],
  ],
  extra: { apiBaseUrl },
};

export default config;
