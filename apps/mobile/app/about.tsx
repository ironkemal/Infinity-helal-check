import Constants from "expo-constants";
import { Linking, StyleSheet, Text, View } from "react-native";
import { GroupedScroll, ListRow, ListSection } from "../src/components/ui";
import { API_BASE_URL } from "../src/api";
import { Disclaimer } from "../src/components/VerdictView";
import { useSettings } from "../src/state/SettingsContext";
import { spacing, type, useTheme } from "../src/theme";

// Yasal sayfalar API Worker'ından sunulur (apps/api/src/legal.ts).
const PRIVACY_URL = `${API_BASE_URL}/privacy`;
const IMPRINT_URL = `${API_BASE_URL}/impressum`;

export default function AboutScreen() {
  const { t } = useSettings();
  const p = useTheme();
  const points = ["about.privacy1", "about.privacy2", "about.privacy3", "about.privacy4", "about.privacy5", "about.privacy6"] as const;
  return (
    <GroupedScroll contentStyle={{ paddingTop: spacing.sm }}>
      <ListSection>
        <ListRow title={t("app.name")} icon="checkmark-circle" value={`${t("about.version")} ${Constants.expoConfig?.version ?? "0.1.0"}`} />
      </ListSection>

      <ListSection header={t("about.privacyTitle")}>
        {points.map((k) => (
          <ListRow key={k} title={t(k)} icon="lock-closed" iconColor={p.green} />
        ))}
      </ListSection>

      <ListSection>
        <ListRow title={t("about.privacyPolicy")} icon="document-text" iconColor={p.blue} chevron onPress={() => void Linking.openURL(PRIVACY_URL)} />
        <ListRow title={t("about.imprint")} icon="business" iconColor={p.gray} chevron onPress={() => void Linking.openURL(IMPRINT_URL)} />
      </ListSection>

      <ListSection header={t("about.sources")}>
        <ListRow title={t("result.attribution")} icon="server" iconColor={p.orange} />
      </ListSection>

      <View style={s.dis}>
        <Text accessibilityRole="header" style={[type.footnote, { color: p.secondaryLabel, fontWeight: "600", marginHorizontal: spacing.xl }]}>
          {t("about.disclaimerTitle")}
        </Text>
        <Disclaimer />
      </View>
    </GroupedScroll>
  );
}

const s = StyleSheet.create({ dis: { gap: 4 } });
