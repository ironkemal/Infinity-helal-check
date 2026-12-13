import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { createApiClient, type DeviceKeyStore } from "./client";

const KEY = "helal_device_key";

const deviceKeyStore: DeviceKeyStore = {
  get: () => SecureStore.getItemAsync(KEY),
  set: (k) => SecureStore.setItemAsync(KEY, k),
  clear: () => SecureStore.deleteItemAsync(KEY),
};

export const API_BASE_URL: string =
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ??
  process.env.EXPO_PUBLIC_API_URL ??
  "https://helal-check-api.ironkemal30.workers.dev";

export const api = createApiClient({ baseUrl: API_BASE_URL, deviceKeyStore });
export { ApiError } from "./client";
