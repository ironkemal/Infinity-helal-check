import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Button } from "../../src/components/ui";
import { isValidBarcode } from "../../src/lib/cache";
import { useSettings } from "../../src/state/SettingsContext";
import { colors } from "../../src/theme";

const DEBOUNCE_MS = 3000;

export default function ScanScreen() {
  const { t } = useSettings();
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const [permission, requestPermission] = useCameraPermissions();
  const last = useRef<{ code: string; at: number } | null>(null);
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState(false);

  function open(code: string) {
    router.push({ pathname: "/result/[barcode]", params: { barcode: code } });
  }

  function onScanned({ data }: { data: string }) {
    const code = data.trim();
    const now = Date.now();
    if (!isValidBarcode(code)) return;
    if (last.current && last.current.code === code && now - last.current.at < DEBOUNCE_MS) return;
    last.current = { code, at: now };
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    open(code);
  }

  function submitManual() {
    const code = manual.trim();
    if (!isValidBarcode(code)) {
      setManualError(true);
      return;
    }
    setManualError(false);
    open(code);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        {!permission ? null : !permission.granted ? (
          <View style={s.perm}>
            <Text style={s.h}>{t("scan.permissionTitle")}</Text>
            <Text style={s.p}>{t("scan.permissionBody")}</Text>
            <Button label={t("scan.grant")} onPress={() => void requestPermission()} />
          </View>
        ) : (
          <View style={s.cameraBox} accessibilityLabel={t("scan.hint")}>
            {focused ? (
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }}
                onBarcodeScanned={onScanned}
              />
            ) : null}
            <View style={s.frame} pointerEvents="none" />
          </View>
        )}
        <Text style={s.hint}>{t("scan.hint")}</Text>

        <Text style={s.h}>{t("scan.manualTitle")}</Text>
        <View style={s.row}>
          <TextInput
            style={s.input}
            value={manual}
            onChangeText={(v) => setManual(v.replace(/\D/g, ""))}
            placeholder={t("scan.manualPlaceholder")}
            keyboardType="number-pad"
            maxLength={14}
            accessibilityLabel={t("scan.manualPlaceholder")}
            onSubmitEditing={submitManual}
          />
          <Button label={t("scan.manualGo")} onPress={submitManual} />
        </View>
        {manualError ? <Text style={s.error}>{t("scan.invalidBarcode")}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  cameraBox: { height: 320, borderRadius: 16, overflow: "hidden", backgroundColor: "#000", justifyContent: "center", alignItems: "center" },
  frame: { width: "80%", height: 120, borderWidth: 3, borderColor: "#ffffffcc", borderRadius: 12 },
  perm: { gap: 10, padding: 8 },
  h: { fontSize: 17, fontWeight: "700", color: colors.text },
  p: { fontSize: 15, color: colors.muted },
  hint: { textAlign: "center", color: colors.muted },
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: "#fff", fontSize: 16 },
  error: { color: colors.danger },
});
