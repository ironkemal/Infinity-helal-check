import type { VerdictT } from "@helal/contracts";
import { StyleSheet, Text, View } from "react-native";
import { pickText } from "../i18n";
import { groupOthers } from "../lib/madhabGroups";
import { ListSection } from "./ui";
import { useSettings } from "../state/SettingsContext";
import { spacing, type, useFindingStyle, useTheme } from "../theme";

type Finding = VerdictT["findings"][number];

/** "Neden şüpheli/haram?": her sorunlu bulgu için kısa sebep ve mezhep farkı. */
export function WhyBlock({ verdict }: { verdict: VerdictT }) {
  const { t, lang, settings } = useSettings();
  const p = useTheme();
  const fs = useFindingStyle();
  if (verdict.status !== "haram" && verdict.status !== "supheli") return null;
  const rows = verdict.findings.filter((f) => f.status === "haram" || f.status === "supheli");
  if (rows.length === 0) return null;
  return (
    <ListSection header={t(verdict.status === "haram" ? "why.headHaram" : "why.headSupheli")} footer={t("why.footnote")}>
      {rows.map((f: Finding, i) => {
        const groups = groupOthers(f.byMadhab, settings.madhab);
        return (
          <View key={`${f.ruleId}-${i}`} style={s.row} accessible>
            <Text style={[type.subhead, { color: p.label }]}>
              <Text style={{ fontWeight: "700", color: fs[f.status].color }}>{f.matchedText || pickText(f.name, lang)}</Text>
              {`: ${pickText(f.reason, lang)}`}
            </Text>
            {groups.map((g) => (
              <Text key={g.status} style={[type.footnote, { color: p.secondaryLabel }]}>
                {g.madhabs.map((m) => t(`settings.madhab.${m}`)).join(", ")}: {t(`why.${g.status}`)}
              </Text>
            ))}
          </View>
        );
      })}
    </ListSection>
  );
}

const s = StyleSheet.create({
  row: { padding: spacing.md, paddingHorizontal: spacing.lg, gap: 2 },
});
