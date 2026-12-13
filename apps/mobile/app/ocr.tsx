import type { VerdictT } from "@helal/contracts";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { api, ApiError } from "../src/api";
import { Button } from "../src/components/ui";
import { Disclaimer, VerdictView } from "../src/components/VerdictView";
import { analyzeLocally } from "../src/lib/localAnalyze";
import { useSettings } from "../src/state/SettingsContext";
import { colors } from "../src/theme";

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
      <View style={{ flex: 1, padding: 16, gap: 12 }}>
        <Text style={s.p}>{t("ocr.instructions")}</Text>
        {!permission ? null : !permission.granted ? (
          <>
            <Text style={s.p}>{t("scan.permissionBody")}</Text>
            <Button label={t("scan.grant")} onPress={() => void requestPermission()} />
          </>
        ) : (
          <View style={s.cameraBox}>
            <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" />
            {step === "recognizing" ? (
              <View style={s.overlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={{ color: "#fff" }}>{t("ocr.recognizing")}</Text>
              </View>
            ) : null}
          </View>
        )}
        <Button label={t("ocr.capture")} disabled={step === "recognizing" || !permission?.granted} onPress={() => void capture()} />
        <Button label={t("ocr.manual")} variant="secondary" onPress={() => setStep("edit")} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Text style={s.label}>{t("ocr.editLabel")}</Text>
        <TextInput
          style={s.input}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={5000}
          accessibilityLabel={t("ocr.editLabel")}
        />
        {notice ? <Text style={s.error}>{notice}</Text> : null}
        <Button label={t("ocr.analyze")} disabled={busy} onPress={() => void runAnalyze()} />
        <Button label={t("ocr.retake")} variant="secondary" onPress={() => { setVerdict(null); setStep("camera"); }} />

        {busy ? <ActivityIndicator color={colors.primary} /> : null}

        {verdict ? (
          <View style={{ gap: 10 }}>
            {local ? <Text style={s.p}>{t("ocr.localNote")}</Text> : null}
            <VerdictView verdict={verdict} />
            {!local ? (
              <>
                <Text style={s.small}>{t("ocr.contributeHint")}</Text>
                <Button label={t("ocr.contribute")} disabled={busy} onPress={() => void contribute()} />
                {contribMsg ? <Text style={{ color: contribMsg.ok ? colors.primary : colors.danger }}>{contribMsg.text}</Text> : null}
              </>
            ) : null}
            <Disclaimer />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  p: { fontSize: 15, color: colors.text },
  small: { fontSize: 12, color: colors.muted },
  label: { fontSize: 15, fontWeight: "700", color: colors.text },
  error: { color: colors.danger },
  cameraBox: { height: 360, borderRadius: 16, overflow: "hidden", backgroundColor: "#000" },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#0009", alignItems: "center", justifyContent: "center", gap: 8 },
  input: { minHeight: 160, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, backgroundColor: "#fff", textAlignVertical: "top", fontSize: 15 },
});
