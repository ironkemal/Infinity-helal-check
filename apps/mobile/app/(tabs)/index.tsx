import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, LayoutAnimation, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScanFrame } from "../../src/components/ScanFrame";
import { EmptyState, PrimaryButton } from "../../src/components/ui";
import { haptic } from "../../src/lib/feedback";
import { isValidBarcode } from "../../src/lib/cache";
import { useSettings } from "../../src/state/SettingsContext";
import { radius, spacing, type, useTheme } from "../../src/theme";

const DEBOUNCE_MS = 3000;
const TAB_BAR = Platform.OS === "ios" ? 90 : 0;

export default function ScanScreen() {
  const { t } = useSettings();
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setTorch(false);
      };
    }, []),
  );
  const [permission, requestPermission] = useCameraPermissions();
  const last = useRef<{ code: string; at: number } | null>(null);
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [torch, setTorch] = useState(false);

  function open(code: string) {
    router.push({ pathname: "/result/[barcode]", params: { barcode: code } });
  }

  function onScanned({ data }: { data: string }) {
    const code = data.trim();
    const now = Date.now();
    if (!isValidBarcode(code)) return;
    if (last.current && last.current.code === code && now - last.current.at < DEBOUNCE_MS) return;
    last.current = { code, at: now };
    haptic.success();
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

  function toggleManual() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setManualOpen((v) => !v);
  }

  if (permission && !permission.granted) {
    return (
      <View style={[s.fill, { backgroundColor: p.secondarySystemBackground, justifyContent: "center", gap: spacing.lg, padding: spacing.xl }]}>
        <EmptyState icon="camera-outline" title={t("scan.permissionTitle")} body={t("scan.permissionBody")} />
        <PrimaryButton label={t("scan.grant")} onPress={() => void requestPermission()} />
        <ManualCard {...{ manual, setManual, manualError, setManualError, submitManual, t }} />
      </View>
    );
  }

  return (
    <View style={[s.fill, { backgroundColor: "#000" }]}>
      {permission?.granted && focused ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }}
          onBarcodeScanned={onScanned}
        />
      ) : null}
      <ScanFrame />

      <View style={[s.top, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={torch ? t("scan.torchOff") : t("scan.torchOn")}
          accessibilityState={{ selected: torch }}
          onPress={() => {
            haptic.select();
            setTorch((v) => !v);
          }}
          style={[s.circle, { backgroundColor: torch ? "#FFFFFF" : "rgba(60,60,67,0.6)" }]}
        >
          <Ionicons name={torch ? "flash" : "flash-off"} size={22} color={torch ? "#000" : "#fff"} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[s.bottom, { paddingBottom: insets.bottom + TAB_BAR + spacing.lg }]}
        pointerEvents="box-none"
      >
        {!manualOpen ? (
          <View style={s.pill} accessibilityLabel={t("scan.hint")}>
            <Text style={[type.subhead, { color: "#fff", textAlign: "center" }]}>{t("scan.hint")}</Text>
          </View>
        ) : null}
        {manualOpen ? (
          <ManualCard {...{ manual, setManual, manualError, setManualError, submitManual, t }} />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={manualOpen ? t("common.close") : t("scan.manualOpen")}
          onPress={toggleManual}
          style={s.pillBtn}
        >
          <Ionicons name={manualOpen ? "chevron-down" : "keypad"} size={18} color="#fff" />
          <Text style={[type.subhead, { color: "#fff", fontWeight: "600" }]}>{manualOpen ? t("common.close") : t("scan.manualOpen")}</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </View>
  );
}

function ManualCard({
  manual, setManual, manualError, setManualError, submitManual, t,
}: {
  manual: string;
  setManual: (v: string) => void;
  manualError: boolean;
  setManualError: (v: boolean) => void;
  submitManual: () => void;
  t: ReturnType<typeof useSettings>["t"];
}) {
  const p = useTheme();
  return (
    <View style={[s.card, { backgroundColor: p.groupedCard }]}>
      <Text style={[type.headline, { color: p.label }]}>{t("scan.manualTitle")}</Text>
      <View style={s.row}>
        <TextInput
          style={[s.input, type.body, { backgroundColor: p.fill, color: p.label }]}
          value={manual}
          onChangeText={(v) => {
            setManualError(false);
            setManual(v.replace(/\D/g, ""));
          }}
          placeholder={t("scan.manualPlaceholder")}
          placeholderTextColor={p.tertiaryLabel}
          keyboardType="number-pad"
          maxLength={14}
          accessibilityLabel={t("scan.manualPlaceholder")}
          onSubmitEditing={submitManual}
        />
        <PrimaryButton label={t("scan.manualGo")} onPress={submitManual} style={{ minHeight: 44 }} />
      </View>
      {manualError ? (
        <Text accessibilityLiveRegion="polite" style={[type.footnote, { color: p.red }]}>
          {t("scan.invalidBarcode")}
        </Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  top: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: spacing.lg, alignItems: "flex-end" },
  circle: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, gap: spacing.md, alignItems: "stretch" },
  pill: { alignSelf: "center", backgroundColor: "rgba(60,60,67,0.7)", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  pillBtn: { alignSelf: "center", minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, backgroundColor: "rgba(60,60,67,0.7)", borderRadius: 22 },
  card: { borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  input: { flex: 1, minHeight: 44, borderRadius: radius.sm, paddingHorizontal: spacing.md },
});
