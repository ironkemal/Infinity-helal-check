import type { VerdictT } from "@helal/contracts";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { pickText } from "../i18n";
import { useSettings } from "../state/SettingsContext";
import { spacing, type, useFindingStyle, useTheme } from "../theme";
import { WhyBlock } from "./WhyBlock";
import { IconSquare, ListRow, ListSection, StatusBadge, StatusHero } from "./ui";

export function VerdictView({ verdict, between }: { verdict: VerdictT; between?: ReactNode }) {
  const { t, lang } = useSettings();
  const p = useTheme();
  const fs = useFindingStyle();
  const cert = verdict.certificate;
  const certIcon = cert.signal === "yok" ? "ribbon-outline" : "ribbon";
  const anyUnreviewed = verdict.findings.some((f) => !f.reviewed);
  return (
    <View style={{ gap: spacing.xl }}>
      <StatusHero status={verdict.status} label={t(`status.${verdict.status}`)} sub={t(`status.sub.${verdict.status}`)} />
      {between}
      <WhyBlock verdict={verdict} />

      <ListSection header={t("result.findings")} footer={anyUnreviewed ? `* ${t("result.notReviewed")}` : undefined}>
        {verdict.findings.length === 0 ? (
          <ListRow title={t("result.noFindings")} icon="checkmark" iconColor={p.green} />
        ) : (
          verdict.findings.map((f, i) => {
            const v = fs[f.status];
            return (
              <View key={`${f.ruleId}-${i}`} style={s.finding} accessible>
                <IconSquare icon={v.icon} color={v.color} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={s.head}>
                    <Text style={[type.headline, { color: p.label, flex: 1 }]}>
                      {pickText(f.name, lang)}
                      {f.code ? ` (${f.code})` : ""}
                      {!f.reviewed ? " *" : ""}
                    </Text>
                    <StatusBadge label={t(`finding.status.${f.status}`)} color={v.color} />
                  </View>
                  <Text style={[type.footnote, { color: p.secondaryLabel }]}>
                    {t("result.matched")}: <Text style={{ fontWeight: "700", color: p.label }}>{f.matchedText}</Text>
                  </Text>
                  <Text style={[type.subhead, { color: p.label }]}>{pickText(f.reason, lang)}</Text>
                  {f.note ? <Text style={[type.footnote, { color: p.secondaryLabel, fontStyle: "italic" }]}>{pickText(f.note, lang)}</Text> : null}
                </View>
              </View>
            );
          })
        )}
      </ListSection>

      <ListSection header={t("result.certificate")} footer={`${t("result.rulesVersion")}: ${verdict.rulesVersion}`}>
        <ListRow
          title={t(`result.certificate.${cert.signal}`)}
          subtitle={cert.detail ?? undefined}
          icon={certIcon}
          iconColor={cert.signal === "yok" ? p.gray : p.green}
        />
      </ListSection>
    </View>
  );
}

export function Disclaimer() {
  const { t } = useSettings();
  const p = useTheme();
  return (
    <View style={{ gap: 6, marginHorizontal: spacing.xl }}>
      <Text style={[type.footnote, { color: p.secondaryLabel }]}>{t("result.attribution")}</Text>
      <Text style={[type.footnote, { color: p.secondaryLabel, fontWeight: "600" }]}>{t("result.disclaimer")}</Text>
    </View>
  );
}


const s = StyleSheet.create({
  finding: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, alignItems: "flex-start" },
  head: { flexDirection: "row", gap: 8, alignItems: "center" },
});
