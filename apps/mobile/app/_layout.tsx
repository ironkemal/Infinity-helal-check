import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SettingsProvider, useSettings } from "../src/state/SettingsContext";
import { colors } from "../src/theme";

function Nav() {
  const { t } = useSettings();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: "#fff",
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="result/[barcode]" options={{ title: t("result.title") }} />
      <Stack.Screen name="ocr" options={{ title: t("ocr.title") }} />
      <Stack.Screen name="about" options={{ title: t("about.title") }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SettingsProvider>
      <StatusBar style="light" />
      <Nav />
    </SettingsProvider>
  );
}
