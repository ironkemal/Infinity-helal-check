import type { VerdictT } from "@helal/contracts";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { api, ApiError } from "../src/api";
import { ScanFrame } from "../src/components/ScanFrame";
import { Card, GroupedScroll, ListRow, ListSection, PrimaryButton, SecondaryButton } from "../src/components/ui";
import { Disclaimer, VerdictView } from "../src/components/VerdictView";
import { analyzeLocally } from "../src/lib/localAnalyze";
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
  const { barcode } = useLocalSearchParams<{ barcode?: string }>();
  const { t, apiSettings, lang } = useSettings();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [step, setStep] = useState<Step>("camera");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<VerdictT | null>(null);
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [contribMsg, setContribMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function capture() {
    if (!camera.current) return;
    setNotice(null);
    setStep("recognizing");
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.7, skipProcessing: true });
      const recognized = await recognize(photo.uri);
      setText(recognized.trim());
      if (!recognized.trim()) setNotice(t("ocr.failed"));
    } catch (e) {
      const missing = e instanceof Error && /Cannot find module|native module|null/i.test(e.message);
      setNotice(missing ? t("ocr.moduleMissing") : t("ocr.failed"));
    }
    setStep("edit");
  }

  async function runAnalyze() {
    const value = text.trim();
    if (value.length < 3) {
      setNotice(t("ocr.tooShort"));
      return;
    }
    setBusy(true);
    setNotice(null);
    setContribMsg(null);
    try {
      setVerdict(await api.analyze(value, apiSettings, barcode));
      setLocal(false);
    } catch (e) {
      if (e instanceof ApiError && e.kind === "offline") {
        try {
          setVerdict(analyzeLocally(value, apiSettings));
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
      await api.contribute({ barcode, ingredientsText: text.trim(), lang });
      setContribMsg({ text: t("ocr.contributed"), ok: true });
    } catch {
      setContribMsg({ text: t("ocr.contributeFailed"), ok: false });
    } finally {
      setBusy(false);
    }
  }

  if (step !== "edit") {
    return (
      <View style={{ flex: 1, backgroundColor: p.secondarySystemBackground, padding: spacing.lg, gap: spacing.md }}>
        <Text style={[type.subhead, { color: p.secondaryLabel, marginHorizontal: spacing.xs }]}>{t("ocr.instructions")}</Text>
        {!permission ? null : !permission.granted ? (
          <Card style={{ marginHorizontal: 0 }}>
            <Text style={[type.subhead, { color: p.label }]}>{t("scan.permissionBody")}</Text>
            <PrimaryButton label={t("scan.grant")} onPress={() => void requestPermission()} />
          </Card>
        ) : (
          <View style={s.cameraBox}>
            <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" />
            <ScanFrame width="88%" height={220} />
            {step === "recognizing" ? (
              <View style={s.overlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={[type.subhead, { color: "#fff" }]}>{t("ocr.recognizing")}</Text>
              </View>
            ) : null}
          </View>
        )}
        <PrimaryButton label={t("ocr.capture")} icon="camera" disabled={!permission?.granted} loading={step === "recognizing"} onPress={() => void capture()} />
        <SecondaryButton label={t("ocr.manual")} icon="create-outline" onPress={() => setStep("edit")} />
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
            <VerdictView verdict={verdict} />
            {!local ? (
              <ListSection
                footer={contribMsg?.text ?? t("ocr.contributeHint")}
              >
                <ListRow title={t("ocr.contribute")} icon="cloud-upload" onPress={busy ? undefined : () => void contribute()} chevron />
              </ListSection>
            ) : null}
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
  input: { minHeight: 160, padding: spacing.lg, textAlignVertical: "top" },
});
