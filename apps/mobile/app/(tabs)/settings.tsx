import { useRouter } from "expo-router";
import { Platform, View } from "react-native";
import { GroupedScroll, ListRow, ListSection, SegmentedControl } from "../../src/components/ui";
import type { TranslationKey } from "../../src/i18n";
import { MADHABS, MEAT_POLICIES } from "../../src/lib/settings";
import { useSettings } from "../../src/state/SettingsContext";
import { spacing, useTheme } from "../../src/theme";

export default function SettingsScreen() {
  const { t, settings, update } = useSettings();
  const p = useTheme();
  const router = useRouter();
  return (
    <GroupedScroll title={t("tabs.settings")} bottomInset={Platform.OS === "ios" ? 90 : 0}>
      <ListSection header={t("settings.madhab")} footer={t("settings.madhabHint")}>
        {MADHABS.map((m) => (
          <ListRow
            key={m}
            title={t(`settings.madhab.${m}` as TranslationKey)}
            checked={settings.madhab === m}
            role="radio"
            onPress={() => update("madhab", m)}
          />
        ))}
      </ListSection>

      <ListSection header={t("settings.meat")} footer={t(`settings.meatHint.${settings.meatPolicy}` as TranslationKey)}>
        {MEAT_POLICIES.map((m) => (
          <ListRow
            key={m}
            title={t(`settings.meat.${m}` as TranslationKey)}
            checked={settings.meatPolicy === m}
            role="radio"
            onPress={() => update("meatPolicy", m)}
          />
        ))}
      </ListSection>

      <ListSection footer={t("settings.strictHint")}>
        <ListRow
          title={t("settings.strict")}
          icon="shield-checkmark"
          iconColor={p.orange}
          switchValue={settings.strict}
          onSwitch={(v) => update("strict", v)}
        />
      </ListSection>

      <ListSection header={t("settings.language")}>
        <View style={{ padding: spacing.md }}>
          <SegmentedControl
            label={t("settings.language")}
            value={settings.language}
            onChange={(v) => update("language", v)}
            options={[
              { value: "tr", label: "Türkçe" },
              { value: "de", label: "Deutsch" },
            ]}
          />
        </View>
      </ListSection>

      <ListSection>
        <ListRow title={t("settings.about")} icon="information" iconColor={p.blue} chevron onPress={() => router.push("/about")} />
      </ListSection>
    </GroupedScroll>
  );
}
