import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Platform, ScrollView, View } from "react-native";
import { clearScans, listScans, type ScanRow } from "../../src/db";
import { EmptyState, LargeTitleHeader, ListRow, ListSection, SecondaryButton, StatusDot } from "../../src/components/ui";
import { useSettings } from "../../src/state/SettingsContext";
import { spacing, useTheme, type VerdictStatusKey } from "../../src/theme";

const STATUS_KEYS: VerdictStatusKey[] = ["haram", "supheli", "temiz_gorunuyor", "veri_yok"];
function isStatus(s: string): s is VerdictStatusKey {
  return (STATUS_KEYS as string[]).includes(s);
}

function relativeTime(ts: number, lang: "tr" | "de"): string {
  const locale = lang === "de" ? "de-DE" : "tr-TR";
  const diff = ts - Date.now();
  const abs = Math.abs(diff);
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (abs < 60_000) return rtf.format(0, "second");
    if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), "minute");
    if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), "hour");
    if (abs < 7 * 86_400_000) return rtf.format(Math.round(diff / 86_400_000), "day");
  } catch {
    /* Intl.RelativeTimeFormat yoksa tarihe düş */
  }
  return new Date(ts).toLocaleDateString(locale);
}

export default function HistoryScreen() {
  const { t, lang } = useSettings();
  const p = useTheme();
  const router = useRouter();
  const [rows, setRows] = useState<ScanRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listScans()
        .then((r) => alive && setRows(r))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  function confirmClear() {
    Alert.alert(t("history.clear"), t("history.clearConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("history.clear"),
        style: "destructive",
        onPress: () => void clearScans().then(() => setRows([])),
      },
    ]);
  }

  return (
    <ScrollView
      style={{ backgroundColor: p.secondarySystemBackground }}
      contentContainerStyle={{ paddingBottom: 32 + (Platform.OS === "ios" ? 90 : 0), gap: spacing.xl, flexGrow: 1 }}
    >
      <LargeTitleHeader title={t("tabs.history")} />
      {rows.length === 0 ? (
        <EmptyState icon="time-outline" title={t("history.empty")} />
      ) : (
        <>
          <ListSection>
            {rows.map((item) => {
              const key = isStatus(item.status) ? item.status : "veri_yok";
              const label = t(`status.${key}`);
              return (
                <ListRow
                  key={item.barcode}
                  leading={<StatusDot status={key} />}
                  title={item.name ?? t("history.unknownProduct")}
                  subtitle={`${label} · ${item.barcode}`}
                  value={relativeTime(item.scannedAt, lang)}
                  chevron
                  accessibilityLabel={`${item.name ?? item.barcode}: ${label}, ${relativeTime(item.scannedAt, lang)}`}
                  onPress={() => router.push({ pathname: "/result/[barcode]", params: { barcode: item.barcode } })}
                />
              );
            })}
          </ListSection>
          <View style={{ marginHorizontal: spacing.lg }}>
            <SecondaryButton label={t("history.clear")} destructive icon="trash-outline" onPress={confirmClear} />
          </View>
        </>
      )}
    </ScrollView>
  );
}
