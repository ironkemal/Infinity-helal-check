import type { VerdictT } from "@helal/contracts";
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api, ApiError } from "../src/api";
import { ScanFrame } from "../src/components/ScanFrame";
import { Card, GroupedScroll, ListRow, ListSection, PrimaryButton, SecondaryButton, SegmentedControl } from "../src/components/ui";
import { Disclaimer, VerdictView } from "../src/components/VerdictView";
import { haptic, useReducedMotion } from "../src/lib/feedback";
import { analyzeLocally, type DeclaredLabel } from "../src/lib/localAnalyze";
import { useSettings } from "../src/state/SettingsContext";
import { radius, spacing, type, useTheme } from "../src/theme";

type Step = "camera" | "recognizing" | "edit";

/** @react-native-ml-kit/text-recognition yalnızca geliştirme/üretim derlemesinde vardır. */
async function recognize(uri: string): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require("@react-native-ml-kit/text-recognition") as {
    default: { recognize(uri: string): Promise<{ text: string }> };
  };
  const res = await mod.default.recognize(uri);
  return res.text;
}

export default function OcrScreen() {
  const p = useTheme();
  const { barcode, name, reason } = useLocalSearchParams<{ barcode?: string; name?: string; reason?: string }>();
  const router = useRouter();
  const nodata = reason === "nodata";
  const verify = reason === "verify";
  const [torch, setTorch] = useState(false);
  const reduced = useReducedMotion();
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bounce, reduced]);
  const { t, apiSettings, lang } = useSettings();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [step, setStep] = useState<Step>("camera");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<VerdictT | null>(null);
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [declared, setDeclared] = useState<DeclaredLabel>("none");
  const [contribMsg, setContribMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function capture() {
    if (!camera.current) return;
    setNotice(null);
    haptic.success();
    setStep("recognizing");
    let recognizedText = "";
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.7, skipProcessing: true });
      const recognized = await recognize(photo.uri);
      recognizedText = recognized.trim();
      setText(recognizedText);
      if (!recognizedText) setNotice(t("ocr.failed"));
    } catch (e) {
      const missing = e instanceof Error && /Cannot find module|native module|null/i.test(e.message);
      setNotice(missing ? t("ocr.moduleMissing") : t("ocr.failed"));
    }
    setTorch(false);
    setStep("edit");
    if (recognizedText.length >= 3) void runAnalyze(recognizedText);
  }

  async function runAnalyze(override?: string, decl: DeclaredLabel = declared) {
    const value = (override ?? text).trim();
    if (value.length < 3) {
      setNotice(t("ocr.tooShort"));
      return;
    }
    setBusy(true);
    setNotice(null);
    setContribMsg(null);
    try {
      setVerdict(await api.analyze(value, apiSettings, barcode, decl));
      setLocal(false);
    } catch (e) {
      if (e instanceof ApiError && e.kind === "offline") {
        try {
          setVerdict(analyzeLocally(value, apiSettings, decl));
          setLocal(true);
        } catch {
          setNotice(t("ocr.analyzeFailed"));
        }
      } else {
        setNotice(e instanceof ApiError && e.kind === "rate_limited" ? t("result.rateLimited") : t("ocr.analyzeFailed"));
      }
    } finally {
      setBusy(false);
    }
  }

  async function contribute() {
    if (!barcode) {
      setContribMsg({ text: t("ocr.noBarcode"), ok: false });
      return;
    }
    setBusy(true);
    try {
      const r = await api.contribute({ barcode, ingredientsText: text.trim(), lang });
      setContribMsg({
        text: r.status === "onaylandi" ? t("ocr.contributedConfirmed") : t("ocr.contributedPending"),
        ok: true,
      });
    } catch {
      setContribMsg({ text: t("ocr.contributeFailed"), ok: false });
    } finally {
      setBusy(false);
    }
  }

  if (step !== "edit") {
    return (
      <View style={{ flex: 1, backgroundColor: p.secondarySystemBackground, padding: spacing.lg, gap: spacing.md }}>
        {nodata || verify ? (
          <Card style={{ marginHorizontal: 0 }}>
            <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
              <Ionicons name={verify ? "shield-checkmark" : "camera"} size={28} color={p.orange} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.headline, { color: p.label }]}>{verify ? t("ocr.verifyTitle") : t("ocr.nodataTitle")}</Text>
                <Text style={[type.subhead, { color: p.secondaryLabel }]}>{verify ? t("ocr.verifyBody") : t("ocr.nodataBody")}</Text>
                {name || barcode ? (
                  <Text numberOfLines={1} style={[type.footnote, { color: p.tertiaryLabel }]}>
                    {[name, barcode].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}
              </View>
            </View>
          </Card>
        ) : (
          <Text style={[type.subhead, { color: p.secondaryLabel, marginHorizontal: spacing.xs }]}>{t("ocr.instructions")}</Text>
        )}
        {!permission ? null : !permission.granted ? (
          <Card style={{ marginHorizontal: 0 }}>
            <Text style={[type.subhead, { color: p.label }]}>{t("scan.permissionBody")}</Text>
            <PrimaryButton label={t("scan.grant")} onPress={() => void requestPermission()} />
          </Card>
        ) : (
          <View style={s.cameraBox}>
            <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} />
            <ScanFrame width="88%" height={200} />
            {nodata ? (
              <>
                <Animated.View
                  pointerEvents="none"
                  style={[s.arrow, { transform: [{ translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, 14] }) }] }]}
                >
                  <Ionicons name="arrow-down" size={44} color="#fff" />
                </Animated.View>
                <View pointerEvents="none" style={s.pill}>
                  <Text style={[type.subhead, { color: "#fff", fontWeight: "600" }]}>{t("ocr.hintPill")}</Text>
                </View>
              </>
            ) : null}
            {step === "recognizing" ? (
              <View style={s.overlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={[type.subhead, { color: "#fff" }]}>{t("ocr.recognizing")}</Text>
              </View>
            ) : null}
          </View>
        )}
        {nodata ? (
          <View style={s.controls}>
            <Pressable
              onPress={() => setTorch((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={torch ? t("scan.torchOff") : t("scan.torchOn")}
              accessibilityState={{ selected: torch }}
              style={[s.side, { backgroundColor: torch ? p.tint : p.fill }]}
            >
              <Ionicons name={torch ? "flash" : "flash-off"} size={22} color={torch ? p.onTint : p.label} />
            </Pressable>
            <Pressable
              onPress={() => void capture()}
              disabled={!permission?.granted || step === "recognizing"}
              accessibilityRole="button"
              accessibilityLabel={t("ocr.shutter")}
              style={({ pressed }) => [s.shutter, { borderColor: p.tint, opacity: !permission?.granted ? 0.4 : pressed ? 0.7 : 1 }]}
            >
              <View style={[s.shutterInner, { backgroundColor: p.tint }]} />
            </Pressable>
            <View style={s.side} />
          </View>
        ) : (
          <PrimaryButton label={t("ocr.capture")} icon="camera" disabled={!permission?.granted} loading={step === "recognizing"} onPress={() => void capture()} />
        )}
        <SecondaryButton label={t("ocr.manual")} icon="create-outline" onPress={() => setStep("edit")} />
        {nodata ? (
          <Pressable onPress={() => router.replace("/")} accessibilityRole="button" style={s.cancel}>
            <Text style={[type.body, { color: p.tint }]}>{t("ocr.cancel")}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <GroupedScroll contentStyle={{ paddingTop: spacing.sm }}>
        <ListSection header={t("ocr.editLabel")} footer={notice ?? undefined}>
          <TextInput
            style={[type.body, s.input, { color: p.label }]}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={5000}
            placeholderTextColor={p.tertiaryLabel}
            accessibilityLabel={t("ocr.editLabel")}
          />
        </ListSection>
        <ListSection header={t("ocr.declared")}>
          <View style={{ padding: spacing.md }}>
            <SegmentedControl
              label={t("ocr.declared")}
              value={declared}
              onChange={(v) => {
                setDeclared(v);
                if (text.trim().length >= 3 && (verdict || busy === false)) void runAnalyze(undefined, v);
              }}
              options={[
                { value: "none", label: t("ocr.declared.none") },
                { value: "vegetarian", label: t("ocr.declared.vegetarian") },
                { value: "vegan", label: t("ocr.declared.vegan") },
              ]}
            />
          </View>
        </ListSection>
        <View style={{ marginHorizontal: spacing.lg, gap: spacing.sm }}>
          <PrimaryButton label={t("ocr.analyze")} icon="search" loading={busy} onPress={() => void runAnalyze()} />
          <SecondaryButton label={t("ocr.retake")} icon="camera-reverse-outline" onPress={() => { setVerdict(null); setStep("camera"); }} />
        </View>

        {verdict ? (
          <View style={{ gap: spacing.xl }}>
            {local ? (
              <Card>
                <Text style={[type.subhead, { color: p.label }]}>{t("ocr.localNote")}</Text>
              </Card>
            ) : null}
            <VerdictView
              verdict={verdict}
              between={
                !local ? (
                  <View style={{ marginHorizontal: spacing.lg, gap: spacing.sm }}>
                    <PrimaryButton label={t("ocr.saveAll")} icon="cloud-upload" loading={busy} onPress={() => void contribute()} />
                    <Text
                      accessibilityLiveRegion="polite"
                      style={[type.footnote, { color: contribMsg ? (contribMsg.ok ? p.green : p.red) : p.secondaryLabel, textAlign: "center" }]}
                    >
                      {contribMsg?.text ?? t("ocr.contributeHint")}
                    </Text>
                  </View>
                ) : null
              }
            />
            <Disclaimer />
          </View>
        ) : null}
      </GroupedScroll>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  cameraBox: { height: 380, borderRadius: radius.xl, overflow: "hidden", backgroundColor: "#000" },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", gap: 8 },
  arrow: { position: "absolute", top: 28, left: 0, right: 0, alignItems: "center" },
  pill: { position: "absolute", bottom: 22, alignSelf: "center", backgroundColor: "rgba(0,0,0,0.65)", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl },
  side: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  shutter: { width: 78, height: 78, borderRadius: 39, borderWidth: 4, alignItems: "center", justifyContent: "center" },
  shutterInner: { width: 60, height: 60, borderRadius: 30 },
  cancel: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.lg },
  input: { minHeight: 160, padding: spacing.lg, textAlignVertical: "top" },
});
