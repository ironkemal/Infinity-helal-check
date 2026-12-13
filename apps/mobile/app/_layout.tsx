import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SettingsProvider, useSettings } from "../src/state/SettingsContext";
import { useTheme } from "../src/theme";

function Nav() {
  const { t } = useSettings();
  const p = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: p.secondarySystemBackground },
        headerShadowVisible: false,
        headerTintColor: p.tint,
        headerTitleStyle: { color: p.label, fontWeight: "600" },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: p.secondarySystemBackground },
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
      <StatusBar style="auto" />
      <Nav />
    </SettingsProvider>
  );
}
