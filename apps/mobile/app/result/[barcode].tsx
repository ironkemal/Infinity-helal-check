import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Animated, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api, ApiError } from "../../src/api";
import { WhyBlock } from "../../src/components/WhyBlock";
import { MADHABS } from "../../src/lib/settings";
import { HighlightedText } from "../../src/components/HighlightedText";
import { Card, GroupedScroll, IconSquare, ListRow, ListSection, PrimaryButton, SecondaryButton, SegmentedControl, Sheet, StatusBadge, StatusHero } from "../../src/components/ui";
import { getCachedResult, putCachedResult, recordScan } from "../../src/db";
import { pickText, type TranslationKey } from "../../src/i18n";
import { needsIngredientsPhoto, shouldGoToOcr } from "../../src/lib/nodata";
import type { ResultData } from "../../src/lib/cache";
import { useSettings } from "../../src/state/SettingsContext";
import { radius, spacing, type, useFindingStyle, useStatusStyle, useTheme, type VerdictStatusKey } from "../../src/theme";

const STATUSES: VerdictStatusKey[] = ["haram", "supheli", "temiz_gorunuyor", "veri_yok"];

export default function ResultScreen() {
  const { barcode = "" } = useLocalSearchParams<{ barcode: string }>();
  const { t, lang, update, apiSettings } = useSettings();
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
  const needsPhoto = !!data && needsIngredientsPhoto(data);
  const redirected = useRef(false);
  useEffect(() => {
    if (!data || redirected.current || !shouldGoToOcr(data)) return;
    redirected.current = true;
    router.replace({
      pathname: "/ocr",
      params: { barcode, name: product?.name ?? "", reason: "nodata" },
    });
  }, [data, barcode, product?.name, router]);

  const fs = useFindingStyle();
  const findings = verdict?.findings ?? [];
  const infos = findings;
  const texts = product?.ingredientsTexts ?? [];
  const langEntry = texts.find((x) => x.lang === lang);
  const langOk = !!langEntry || (texts.length === 0 && (!product?.ingredientsLang || product.ingredientsLang === lang));
  const shownText = langEntry?.text ?? product?.ingredientsText ?? null;
  // Vurgu aralıkları yalnızca kararın verildiği metne aittir.
  const isVerdictText = !!shownText && shownText === product?.ingredientsText;

  function openOcr() {
    router.push({ pathname: "/ocr", params: { barcode, name: product?.name ?? "" } });
  }

  return (
    <GroupedScroll contentStyle={{ paddingTop: spacing.sm }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ width: 96 }}>
              <SegmentedControl
                label={t("settings.language")}
                options={[{ value: "tr", label: "TR" }, { value: "de", label: "DE" }]}
                value={lang}
                onChange={(v) => update("language", v)}
              />
            </View>
          ),
        }}
      />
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

          <StatusHero status={verdict.status} label={t(`status.${verdict.status}`)} sub={t(`status.sub.${verdict.status}`)} />

          {needsPhoto ? (
            <View style={{ marginHorizontal: spacing.lg }}>
              <PrimaryButton label={t("result.photoIngredients")} icon="camera" onPress={openOcr} />
            </View>
          ) : null}

          {product?.source === "provisional" ? (
            <View
              accessibilityRole="alert"
              style={[s.provisional, { backgroundColor: "rgba(255,204,0,0.18)", borderColor: "#FFCC00" }]}
            >
              <Text style={[type.footnote, { color: p.label }]}>
                {t("result.provisionalNote").replace("{n}", String(product.confirmations ?? 1))}
              </Text>
              <SecondaryButton
                label={t("result.verifyByPhoto")}
                icon="camera"
                onPress={() => router.push({ pathname: "/ocr", params: { barcode, name: product.name ?? "", reason: "verify" } })}
              />
            </View>
          ) : product?.source === "community" ? (
            <Text style={[type.footnote, { color: p.tertiaryLabel, textAlign: "center" }]}>
              {t("result.communityVerified")}
            </Text>
          ) : null}

          <View style={s.productRow}>
            {product?.imageUrl ? (
              <Image source={{ uri: product.imageUrl }} style={[s.image, { backgroundColor: p.fill }]} accessibilityIgnoresInvertColors />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={2} style={[type.headline, { color: p.label }]}>
                {product ? (product.name ?? t("result.unknownName")) : t("result.notFound")}
              </Text>
              {product?.brand ? (
                <Text numberOfLines={1} style={[type.footnote, { color: p.secondaryLabel }]}>{product.brand}</Text>
              ) : null}
            </View>
          </View>

          <WhyBlock verdict={verdict} />
          <MadhabChooser />

          <Collapsible title={t("result.details")}>
            {product ? (
              <View style={{ padding: spacing.lg, gap: spacing.sm }}>
                <Text style={[type.footnote, { color: p.secondaryLabel, fontWeight: "600" }]}>{t("result.ingredients")}</Text>
                {shownText ? (
                  <>
                    {!langOk ? (
                      <Text style={[type.footnote, { color: p.orange, fontStyle: "italic" }]}>{t("result.langMissing")}</Text>
                    ) : null}
                    {isVerdictText ? (
                      <HighlightedText text={shownText} findings={verdict.findings} />
                    ) : (
                      <Text style={[type.callout, { color: p.label, lineHeight: 26 }]}>{shownText}</Text>
                    )}
                  </>
                ) : (
                  <Text style={[type.subhead, { color: p.secondaryLabel }]}>{t("result.noIngredients")}</Text>
                )}
                <Text style={[type.footnote, { color: p.tertiaryLabel }]} accessibilityLabel={`${t("result.barcode")} ${barcode}`}>
                  {t("result.barcode")}: {barcode}
                </Text>
              </View>
            ) : null}

            {infos.length > 0 ? (
              <>
                <Divider />
                {infos.map((f, i) => {
                  const v = fs[f.status];
                  return (
                    <ListRow
                      key={`${f.ruleId}-${i}`}
                      icon={v.icon}
                      iconColor={v.color}
                      title={`${pickText(f.name, lang)}${f.code ? ` (${f.code})` : ""}${!f.reviewed ? " *" : ""}`}
                      subtitle={pickText(f.reason, lang)}
                    />
                  );
                })}
              </>
            ) : null}

            <Divider />
            <ListRow
              title={t(`result.certificate.${verdict.certificate.signal}`)}
              subtitle={verdict.certificate.detail ?? undefined}
              icon={verdict.certificate.signal === "yok" ? "ribbon-outline" : "ribbon"}
              iconColor={verdict.certificate.signal === "yok" ? p.gray : p.green}
            />
            <View style={{ padding: spacing.lg, gap: 6 }}>
              {verdict.findings.some((f) => !f.reviewed) ? (
                <Text style={[type.footnote, { color: p.secondaryLabel }]}>* {t("result.notReviewed")}</Text>
              ) : null}
              <Text style={[type.footnote, { color: p.secondaryLabel }]}>
                {product?.attribution ?? t("result.attribution")} · {t("result.rulesVersion")}: {verdict.rulesVersion}
              </Text>
              <Text style={[type.footnote, { color: p.secondaryLabel, fontWeight: "600" }]}>{t("result.disclaimer")}</Text>
            </View>
          </Collapsible>

          <Pressable
            onPress={() => setReportOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t("result.report")}
            style={s.reportBtn}
          >
            <Text style={[type.subhead, { color: p.tint }]}>{t("result.report")}</Text>
          </Pressable>
        </>
      ) : null}

      <ReportModal visible={reportOpen} barcode={barcode} onClose={() => setReportOpen(false)} />
    </GroupedScroll>
  );
}

function MadhabChooser() {
  const { t, settings, update } = useSettings();
  const p = useTheme();
  const [open, setOpen] = useState(false);
  const label = t(`settings.madhab.${settings.madhab}`);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t("madhab.mine")}: ${label}`}
        style={s.chooser}
      >
        <Text style={[type.subhead, { color: p.secondaryLabel }]}>{t("madhab.mine")}: </Text>
        <Text style={[type.subhead, { color: p.tint, fontWeight: "600" }]}>{label}</Text>
        <Ionicons name="chevron-down" size={14} color={p.tint} style={{ marginLeft: 3 }} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={t("madhab.pick")} closeLabel={t("common.close")}>
        <ListSection footer={t("settings.madhabHint")}>
          {MADHABS.map((m) => (
            <ListRow
              key={m}
              title={t(`settings.madhab.${m}`)}
              checked={settings.madhab === m}
              role="radio"
              onPress={() => {
                update("madhab", m);
                setOpen(false);
              }}
            />
          ))}
        </ListSection>
      </Sheet>
    </>
  );
}

function Divider() {
  const p = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.separator, marginLeft: spacing.lg }} />;
}

/** Varsayılan kapalı, chevron ve yumuşak geçişli açılır bölüm. */
function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const p = useTheme();
  const [open, setOpen] = useState(false);
  const rot = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  function toggle() {
    const next = !open;
    setOpen(next);
    Animated.timing(rot, { toValue: next ? 1 : 0, duration: 180, useNativeDriver: true }).start();
    fade.setValue(0);
    if (next) Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }
  return (
    <ListSection>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        style={s.collHead}
      >
        <Text style={[type.headline, { color: p.label, flex: 1 }]}>{title}</Text>
        <Animated.View style={{ transform: [{ rotate: rot.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}>
          <Ionicons name="chevron-down" size={20} color={p.tertiaryLabel} />
        </Animated.View>
      </Pressable>
      {open ? <Animated.View style={{ opacity: fade }}>{children}</Animated.View> : null}
    </ListSection>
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
  provisional: { marginHorizontal: spacing.lg, padding: spacing.md, gap: spacing.sm, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  center: { alignItems: "center", gap: 8, padding: 40 },
  productRow: { flexDirection: "row", gap: spacing.md, alignItems: "center", marginHorizontal: spacing.xl },
  image: { width: 44, height: 44, borderRadius: radius.sm },
  chooser: { flexDirection: "row", alignItems: "center", justifyContent: "center", minHeight: 44 },
  collHead: { flexDirection: "row", alignItems: "center", padding: spacing.lg, minHeight: 48 },
  reportBtn: { alignSelf: "center", paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 44, justifyContent: "center" },
  input: { minHeight: 96, padding: spacing.lg, textAlignVertical: "top" },
});
