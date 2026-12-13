import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, TextInput, View } from "react-native";
import { api, ApiError } from "../../src/api";
import { HighlightedText } from "../../src/components/HighlightedText";
import { Disclaimer, VerdictView } from "../../src/components/VerdictView";
import { Card, GroupedScroll, ListRow, ListSection, PrimaryButton, SecondaryButton, Sheet, StatusBadge } from "../../src/components/ui";
import { getCachedResult, putCachedResult, recordScan } from "../../src/db";
import type { TranslationKey } from "../../src/i18n";
import type { ResultData } from "../../src/lib/cache";
import { useSettings } from "../../src/state/SettingsContext";
import { radius, spacing, type, useStatusStyle, useTheme, type VerdictStatusKey } from "../../src/theme";

const STATUSES: VerdictStatusKey[] = ["haram", "supheli", "temiz_gorunuyor", "veri_yok"];

export default function ResultScreen() {
  const { barcode = "" } = useLocalSearchParams<{ barcode: string }>();
  const { t, apiSettings } = useSettings();
  const router = useRouter();
  const p = useTheme();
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
    <GroupedScroll contentStyle={{ paddingTop: spacing.sm }}>
      {loading && !data ? (
        <View style={s.center} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={p.tint} />
          <Text style={[type.subhead, { color: p.secondaryLabel }]}>{t("result.loading")}</Text>
        </View>
      ) : null}

      {errorKey && !data ? (
        <Card>
          <Text style={[type.body, { color: p.label }]}>{t(errorKey)}</Text>
          <PrimaryButton label={t("common.retry")} icon="refresh" onPress={() => setReload((n) => n + 1)} />
          <SecondaryButton label={t("result.photo")} icon="camera" onPress={openOcr} />
        </Card>
      ) : null}

      {data && verdict ? (
        <>
          {cached ? (
            <Card>
              <StatusBadge label={t("result.cachedBadge")} color={p.blue} />
              <Text style={[type.footnote, { color: p.secondaryLabel }]}>{t("result.cachedNote")}</Text>
            </Card>
          ) : null}

          <VerdictView
            verdict={verdict}
            between={
          <Card style={s.productRow}>
              {product?.imageUrl ? (
                <Image source={{ uri: product.imageUrl }} style={[s.image, { backgroundColor: p.fill }]} accessibilityIgnoresInvertColors />
              ) : null}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.headline, { color: p.label }]}>{product ? (product.name ?? t("result.unknownName")) : t("result.notFound")}</Text>
                {product?.brand ? <Text style={[type.subhead, { color: p.secondaryLabel }]}>{product.brand}</Text> : null}
                <Text style={[type.footnote, { color: p.tertiaryLabel }]} accessibilityLabel={`${t("result.barcode")} ${barcode}`}>
                  {t("result.barcode")}: {barcode}
                </Text>
              </View>
            </Card>
              }
          />

          {product ? (
            <ListSection header={t("result.ingredients")}>
              <View style={{ padding: spacing.lg }}>
                {product.ingredientsText ? (
                  <HighlightedText text={product.ingredientsText} findings={verdict.findings} />
                ) : (
                  <Text style={[type.subhead, { color: p.secondaryLabel }]}>{t("result.noIngredients")}</Text>
                )}
              </View>
            </ListSection>
          ) : null}

          {needsPhoto ? (
            <Card>
              <Text style={[type.subhead, { color: p.label }]}>{t("result.photoHint")}</Text>
              <PrimaryButton label={t("result.photo")} icon="camera" onPress={openOcr} />
            </Card>
          ) : null}

          <View style={{ marginHorizontal: spacing.lg }}>
            <SecondaryButton label={t("result.report")} icon="flag-outline" onPress={() => setReportOpen(true)} />
          </View>
          <Disclaimer />
        </>
      ) : null}

      <ReportModal visible={reportOpen} barcode={barcode} onClose={() => setReportOpen(false)} />
    </GroupedScroll>
  );
}

function ReportModal({ visible, barcode, onClose }: { visible: boolean; barcode: string; onClose: () => void }) {
  const { t } = useSettings();
  const p = useTheme();
  const sv = useStatusStyle();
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
    <Sheet visible={visible} onClose={close} title={t("report.title")} closeLabel={t("common.close")}>
      <ListSection header={t("report.expected")}>
        {STATUSES.map((st) => (
          <ListRow
            key={st}
            title={t(`status.${st}`)}
            leading={<Ionicons name={sv[st].icon} size={28} color={sv[st].color} />}
            checked={expected === st}
            role="radio"
            onPress={() => setExpected(st)}
          />
        ))}
      </ListSection>
      <ListSection header={t("report.message")}>
        <TextInput
          style={[type.body, s.input, { color: p.label }]}
          value={message}
          onChangeText={setMessage}
          placeholder={t("report.messagePlaceholder")}
          placeholderTextColor={p.tertiaryLabel}
          accessibilityLabel={t("report.message")}
          multiline
          maxLength={1000}
        />
      </ListSection>
      {info ? (
        <Text accessibilityLiveRegion="polite" style={[type.subhead, { color: info.ok ? p.green : p.red, marginHorizontal: spacing.xl }]}>
          {info.text}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", gap: spacing.sm, marginHorizontal: spacing.lg }}>
        <SecondaryButton style={{ flex: 1 }} label={t("common.close")} onPress={close} />
        <PrimaryButton style={{ flex: 1 }} label={t("common.send")} disabled={!expected} loading={busy} onPress={() => void submit()} />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  center: { alignItems: "center", gap: 8, padding: 40 },
  productRow: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  image: { width: 72, height: 72, borderRadius: radius.md },
  input: { minHeight: 96, padding: spacing.lg, textAlignVertical: "top" },
});
