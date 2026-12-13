import type { VerdictT } from "@helal/contracts";
import { StyleSheet, Text, View } from "react-native";
import { pickText } from "../i18n";
import { useSettings } from "../state/SettingsContext";
import { colors, findingColor } from "../theme";
import { Badge, Card, SectionTitle, StatusBanner } from "./ui";

export function VerdictView({ verdict }: { verdict: VerdictT }) {
  const { t, lang } = useSettings();
  const cert = verdict.certificate;
  return (
    <View style={{ gap: 10 }}>
      <StatusBanner status={verdict.status} label={t(`status.${verdict.status}`)} />

      <SectionTitle>{t("result.findings")}</SectionTitle>
      {verdict.findings.length === 0 ? (
        <Text style={s.muted}>{t("result.noFindings")}</Text>
      ) : (
        verdict.findings.map((f, i) => (
          <Card key={`${f.ruleId}-${i}`}>
            <View style={s.row}>
              <Text style={[s.fname, { flex: 1 }]}>
                {pickText(f.name, lang)}
                {f.code ? ` (${f.code})` : ""}
              </Text>
              <Badge label={t(`finding.status.${f.status}`)} color={findingColor[f.status]} />
            </View>
            <Text style={s.muted}>
              {t("result.matched")}: <Text style={s.bold}>{f.matchedText}</Text>
            </Text>
            <Text style={s.body}>{pickText(f.reason, lang)}</Text>
            {f.note ? <Text style={[s.body, s.italic]}>{pickText(f.note, lang)}</Text> : null}
            {!f.reviewed ? <Text style={s.notReviewed}>{t("result.notReviewed")}</Text> : null}
          </Card>
        ))
      )}

      <SectionTitle>{t("result.certificate")}</SectionTitle>
      <Text style={s.body}>
        {t(`result.certificate.${cert.signal}`)}
        {cert.detail ? ` (${cert.detail})` : ""}
      </Text>

      <Text style={s.small}>
        {t("result.rulesVersion")}: {verdict.rulesVersion}
      </Text>
    </View>
  );
}

export function Disclaimer() {
  const { t } = useSettings();
  return (
    <View style={{ gap: 4, marginTop: 8 }}>
      <Text style={s.small}>{t("result.attribution")}</Text>
      <Text style={[s.small, s.bold]}>{t("result.disclaimer")}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  fname: { fontSize: 16, fontWeight: "700", color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  muted: { fontSize: 14, color: colors.muted },
  small: { fontSize: 12, color: colors.muted },
  bold: { fontWeight: "700" },
  italic: { fontStyle: "italic" },
  notReviewed: { fontSize: 12, color: "#8a5a00", fontWeight: "600" },
});
