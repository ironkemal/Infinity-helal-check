import type { ExpoConfig } from "expo/config";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? "https://helal-check-api.ironkemal30.workers.dev";

const config: ExpoConfig = {
  name: "Halal Check",
  slug: "infinity-helal-check",
  version: "0.1.1",
  scheme: "helalcheck",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  android: {
    package: "com.infinitymade.helalcheck",
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#1E9E4F" },
    // CI çalıştırma numarası (Play her yüklemede daha büyük sayı ister); yerelde 1.
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 1),
    permissions: ["CAMERA"],
    blockedPermissions: ["RECORD_AUDIO"],
  },
  ios: {
    bundleIdentifier: "com.infinitymade.helalcheck",
    supportsTablet: false,
  },
  plugins: [
    "./plugins/withAppUpdate",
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
