import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Card, SectionTitle } from "../../src/components/ui";
import type { TranslationKey } from "../../src/i18n";
import { MADHABS, MEAT_POLICIES } from "../../src/lib/settings";
import { useSettings } from "../../src/state/SettingsContext";
import { colors } from "../../src/theme";

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.choice, selected && s.choiceOn]}
    >
      <Text style={[s.choiceText, selected && { color: "#fff" }]}>{(selected ? "✓ " : "") + label}</Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { t, settings, update } = useSettings();
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      <SectionTitle>{t("settings.madhab")}</SectionTitle>
      <View style={s.wrap}>
        {MADHABS.map((m) => (
          <Choice key={m} label={t(`settings.madhab.${m}` as TranslationKey)} selected={settings.madhab === m} onPress={() => update("madhab", m)} />
        ))}
      </View>
      <Text style={s.hint}>{t("settings.madhabHint")}</Text>

      <SectionTitle>{t("settings.meat")}</SectionTitle>
      <View style={s.wrap}>
        {MEAT_POLICIES.map((m) => (
          <Choice key={m} label={t(`settings.meat.${m}` as TranslationKey)} selected={settings.meatPolicy === m} onPress={() => update("meatPolicy", m)} />
        ))}
      </View>
      <Text style={s.hint}>{t(`settings.meatHint.${settings.meatPolicy}` as TranslationKey)}</Text>

      <Card>
        <View style={s.switchRow}>
          <Text style={s.switchLabel} accessibilityRole="header">{t("settings.strict")}</Text>
          <Switch
            value={settings.strict}
            onValueChange={(v) => update("strict", v)}
            accessibilityLabel={t("settings.strict")}
            trackColor={{ true: colors.primary }}
          />
        </View>
        <Text style={s.hint}>{t("settings.strictHint")}</Text>
      </Card>

      <SectionTitle>{t("settings.language")}</SectionTitle>
      <View style={s.wrap}>
        <Choice label="Türkçe" selected={settings.language === "tr"} onPress={() => update("language", "tr")} />
        <Choice label="Deutsch" selected={settings.language === "de"} onPress={() => update("language", "de")} />
      </View>

      <Pressable accessibilityRole="button" style={s.about} onPress={() => router.push("/about")}>
        <Text style={s.aboutText}>{t("settings.about")} ›</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { minHeight: 44, paddingHorizontal: 14, justifyContent: "center", borderRadius: 10, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: "#fff" },
  choiceOn: { backgroundColor: colors.primary },
  choiceText: { fontSize: 15, fontWeight: "600", color: colors.primary },
  hint: { fontSize: 13, color: colors.muted },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  switchLabel: { fontSize: 17, fontWeight: "700", color: colors.text },
  about: { marginTop: 16, minHeight: 48, justifyContent: "center" },
  aboutText: { fontSize: 16, color: colors.primary, fontWeight: "600" },
});
