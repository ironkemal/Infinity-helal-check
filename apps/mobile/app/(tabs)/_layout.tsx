import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { Platform, type ColorValue, StyleSheet, View } from "react-native";
import { useSettings } from "../../src/state/SettingsContext";
import { hairline, useTheme, type IconName } from "../../src/theme";

function icon(name: IconName, focused: IconName) {
  // eslint-disable-next-line react/display-name
  return ({ color, focused: f }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={f ? focused : name} color={color as string} size={26} />
  );
}

export default function TabsLayout() {
  const { t } = useSettings();
  const p = useTheme();
  const ios = Platform.OS === "ios";
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.tint,
        tabBarInactiveTintColor: p.tertiaryLabel,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "500" },
        tabBarStyle: {
          position: ios ? "absolute" : "relative",
          backgroundColor: ios ? "transparent" : p.dark ? "rgba(28,28,30,0.96)" : "rgba(249,249,249,0.96)",
          borderTopColor: p.separator,
          borderTopWidth: hairline,
          elevation: 0,
        },
        tabBarBackground: ios
          ? () => <BlurView tint={p.dark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"} intensity={80} style={StyleSheet.absoluteFill} />
          : () => <View style={[StyleSheet.absoluteFill, { backgroundColor: "transparent" }]} />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.scan"), tabBarIcon: icon("barcode-outline", "barcode") }} />
      <Tabs.Screen name="history" options={{ title: t("tabs.history"), tabBarIcon: icon("time-outline", "time") }} />
      <Tabs.Screen name="settings" options={{ title: t("tabs.settings"), tabBarIcon: icon("settings-outline", "settings") }} />
    </Tabs>
  );
}
