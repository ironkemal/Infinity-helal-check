import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { clearScans, listScans, type ScanRow } from "../../src/db";
import { Button } from "../../src/components/ui";
import { useSettings } from "../../src/state/SettingsContext";
import { colors, statusStyle, type VerdictStatusKey } from "../../src/theme";

function isStatus(s: string): s is VerdictStatusKey {
  return s in statusStyle;
}

export default function HistoryScreen() {
  const { t, lang } = useSettings();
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
    <FlatList
      data={rows}
      keyExtractor={(r) => r.barcode}
      contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
      ListEmptyComponent={<Text style={s.empty}>{t("history.empty")}</Text>}
      ListFooterComponent={rows.length ? <Button label={t("history.clear")} variant="secondary" onPress={confirmClear} /> : undefined}
      renderItem={({ item }) => {
        const st = isStatus(item.status) ? item.status : "veri_yok";
        const style = statusStyle[st];
        const label = t(`status.${st}`);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name ?? item.barcode}: ${label}`}
            style={s.item}
            onPress={() => router.push({ pathname: "/result/[barcode]", params: { barcode: item.barcode } })}
          >
            <Ionicons name={style.icon} size={30} color={style.bg} />
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>
                {item.name ?? t("history.unknownProduct")}
              </Text>
              <Text style={s.sub}>
                {item.barcode} · {new Date(item.scannedAt).toLocaleDateString(lang === "de" ? "de-DE" : "tr-TR")}
              </Text>
              <Text style={[s.status, { color: style.bg }]}>{label}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 16, fontWeight: "600", color: colors.text },
  sub: { fontSize: 12, color: colors.muted },
  status: { fontSize: 12, fontWeight: "800", marginTop: 2 },
});
