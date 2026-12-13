import type { ExpoConfig } from "expo/config";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? "https://helal-check-api.example.workers.dev";

const config: ExpoConfig = {
  name: "Helal Check",
  slug: "infinity-helal-check",
  version: "0.1.0",
  scheme: "helalcheck",
  orientation: "portrait",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  android: {
    package: "com.infinitymade.helalcheck",
    versionCode: 1,
    permissions: ["CAMERA"],
    blockedPermissions: ["RECORD_AUDIO"],
  },
  ios: {
    bundleIdentifier: "com.infinitymade.helalcheck",
    supportsTablet: false,
  },
  plugins: [
    "expo-router",
    "expo-sqlite",
    "expo-secure-store",
    "expo-localization",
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
