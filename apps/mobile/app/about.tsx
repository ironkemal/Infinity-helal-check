import Constants from "expo-constants";
import { Linking, ScrollView, StyleSheet, Text } from "react-native";
import { Button, SectionTitle } from "../src/components/ui";
import { Disclaimer } from "../src/components/VerdictView";
import { useSettings } from "../src/state/SettingsContext";
import { colors } from "../src/theme";

// TODO: yayımlanan gerçek adreslerle değiştirin (Cloudflare Pages).
const PRIVACY_URL = "https://example.com/privacy";
const IMPRINT_URL = "https://example.com/impressum";

export default function AboutScreen() {
  const { t } = useSettings();
  const points = ["about.privacy1", "about.privacy2", "about.privacy3", "about.privacy4", "about.privacy5", "about.privacy6"] as const;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
      <Text style={s.title}>{t("app.name")}</Text>
      <Text style={s.p}>
        {t("about.version")}: {Constants.expoConfig?.version ?? "0.1.0"}
      </Text>

      <SectionTitle>{t("about.privacyTitle")}</SectionTitle>
      {points.map((k) => (
        <Text key={k} style={s.p}>
          • {t(k)}
        </Text>
      ))}
      <Button label={t("about.privacyPolicy")} variant="secondary" onPress={() => void Linking.openURL(PRIVACY_URL)} />
      <Button label={t("about.imprint")} variant="secondary" onPress={() => void Linking.openURL(IMPRINT_URL)} />

      <SectionTitle>{t("about.sources")}</SectionTitle>
      <Text style={s.p}>{t("result.attribution")}</Text>

      <SectionTitle>{t("about.disclaimerTitle")}</SectionTitle>
      <Disclaimer />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  p: { fontSize: 15, color: colors.text, lineHeight: 21 },
});
