import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { api, ApiError } from "../../src/api";
import { Badge, Button, Card, SectionTitle, StatusBanner } from "../../src/components/ui";
import { HighlightedText } from "../../src/components/HighlightedText";
import { Disclaimer, VerdictView } from "../../src/components/VerdictView";
import { getCachedResult, putCachedResult, recordScan } from "../../src/db";
import type { TranslationKey } from "../../src/i18n";
import type { ResultData } from "../../src/lib/cache";
import { useSettings } from "../../src/state/SettingsContext";
import { colors, statusStyle, type VerdictStatusKey } from "../../src/theme";

const STATUSES: VerdictStatusKey[] = ["haram", "supheli", "temiz_gorunuyor", "veri_yok"];

export default function ResultScreen() {
  const { barcode = "" } = useLocalSearchParams<{ barcode: string }>();
  const { t, apiSettings } = useSettings();
  const router = useRouter();
  const [data, setData] = useState<ResultData | null>(null);
  const [cached, setCached] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [reload, setReload] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  const { madhab, meatPolicy, strict } = apiSettings;
  useEffect(() => {
    let alive = true;
    const settings = { madhab, meatPolicy, strict };
    (async () => {
      setLoading(true);
      setErrorKey(null);
      let hadCache = false;
      try {
        const c = await getCachedResult(barcode, settings);
        if (c && alive) {
          hadCache = true;
          setData(c.data);
          setCached(true);
          setLoading(false);
        }
      } catch {
        /* önbellek okunamadı: sunucudan dene */
      }
      try {
        const fresh = await api.getProduct(barcode, settings);
        if (!alive) return;
        setData(fresh);
        setCached(false);
        void putCachedResult(barcode, settings, fresh).catch(() => {});
        const verdict = fresh.kind === "found" ? fresh.product.verdict : fresh.data.verdict;
        const name = fresh.kind === "found" ? fresh.product.name : null;
        void recordScan(barcode, name, verdict).catch(() => {});
      } catch (e) {
        if (!alive) return;
        if (hadCache) return; // son bilinen sonuç "önbellek" rozetiyle kalır
        const kind = e instanceof ApiError ? e.kind : "server";
        setErrorKey(
          kind === "offline" ? "result.offline"
          : kind === "rate_limited" ? "result.rateLimited"
          : kind === "not_found" ? "result.notFound"
          : "result.serverError",
        );
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [barcode, madhab, meatPolicy, strict, reload]);

  const product = data?.kind === "found" ? data.product : null;
  const verdict = data ? (data.kind === "found" ? data.product.verdict : data.data.verdict) : null;
  const needsPhoto =
    !!data && (verdict?.status === "veri_yok" || !product?.ingredientsText?.trim());

  function openOcr() {
    router.push({ pathname: "/ocr", params: { barcode } });
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.barcode} accessibilityLabel={`${t("result.barcode")} ${barcode}`}>
        {t("result.barcode")}: {barcode}
      </Text>

      {loading && !data ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={s.muted}>{t("result.loading")}</Text>
        </View>
      ) : null}

      {errorKey && !data ? (
        <Card>
          <Text style={s.body}>{t(errorKey)}</Text>
          <Button label={t("common.retry")} onPress={() => setReload((n) => n + 1)} />
          <Button label={t("result.photo")} variant="secondary" onPress={openOcr} />
        </Card>
      ) : null}

      {data && verdict ? (
        <>
          {cached ? (
            <Card>
              <Badge label={t("result.cachedBadge")} color="#35607f" />
              <Text style={s.muted}>{t("result.cachedNote")}</Text>
            </Card>
          ) : null}

          {product ? (
            <View style={s.productRow}>
              {product.imageUrl ? (
                <Image source={{ uri: product.imageUrl }} style={s.image} accessibilityIgnoresInvertColors />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{product.name ?? t("result.unknownName")}</Text>
                {product.brand ? <Text style={s.muted}>{product.brand}</Text> : null}
              </View>
            </View>
          ) : (
            <Text style={s.muted}>{t("result.notFound")}</Text>
          )}

          <VerdictView verdict={verdict} />

          {product ? (
            <>
              <SectionTitle>{t("result.ingredients")}</SectionTitle>
              {product.ingredientsText ? (
                <HighlightedText text={product.ingredientsText} findings={verdict.findings} />
              ) : (
                <Text style={s.muted}>{t("result.noIngredients")}</Text>
              )}
            </>
          ) : null}

          {needsPhoto ? (
            <Card>
              <Text style={s.body}>{t("result.photoHint")}</Text>
              <Button label={t("result.photo")} onPress={openOcr} />
            </Card>
          ) : null}

          <Button label={t("result.report")} variant="secondary" onPress={() => setReportOpen(true)} />
          <Disclaimer />
        </>
      ) : null}

      <ReportModal visible={reportOpen} barcode={barcode} onClose={() => setReportOpen(false)} />
    </ScrollView>
  );
}

function ReportModal({ visible, barcode, onClose }: { visible: boolean; barcode: string; onClose: () => void }) {
  const { t } = useSettings();
  const [expected, setExpected] = useState<VerdictStatusKey | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ text: string; ok: boolean } | null>(null);

  async function submit() {
    if (!expected) return;
    setBusy(true);
    try {
      await api.report({ barcode, expected, message: message.trim() || undefined });
      setInfo({ text: t("report.sent"), ok: true });
      setMessage("");
      setExpected(null);
    } catch {
      setInfo({ text: t("report.failed"), ok: false });
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setInfo(null);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <View style={s.modalBg}>
        <View style={s.modal}>
          <Text style={s.name}>{t("report.title")}</Text>
          <Text style={s.body}>{t("report.expected")}</Text>
          {STATUSES.map((st) => (
            <Pressable
              key={st}
              accessibilityRole="radio"
              accessibilityState={{ selected: expected === st }}
              onPress={() => setExpected(st)}
              style={[s.opt, expected === st && { borderColor: statusStyle[st].bg, borderWidth: 3 }]}
            >
              <Text style={s.optText}>{(expected === st ? "✓ " : "") + t(`status.${st}`)}</Text>
            </Pressable>
          ))}
          <Text style={s.body}>{t("report.message")}</Text>
          <TextInput
            style={s.input}
            value={message}
            onChangeText={setMessage}
            placeholder={t("report.messagePlaceholder")}
            multiline
            maxLength={1000}
          />
          {info ? <Text style={{ color: info.ok ? colors.primary : colors.danger }}>{info.text}</Text> : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button style={{ flex: 1 }} variant="secondary" label={t("common.close")} onPress={close} />
            <Button style={{ flex: 1 }} label={t("common.send")} disabled={!expected || busy} onPress={() => void submit()} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  center: { alignItems: "center", gap: 8, padding: 24 },
  barcode: { fontSize: 13, color: colors.muted },
  productRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  image: { width: 80, height: 80, borderRadius: 8, backgroundColor: "#eee" },
  name: { fontSize: 18, fontWeight: "700", color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  body: { fontSize: 15, color: colors.text },
  modalBg: { flex: 1, backgroundColor: "#0008", justifyContent: "flex-end" },
  modal: { backgroundColor: "#fff", borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, gap: 8 },
  opt: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, justifyContent: "center" },
  optText: { fontSize: 15, fontWeight: "600", color: colors.text },
  input: { minHeight: 80, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, textAlignVertical: "top", fontSize: 15 },
});
