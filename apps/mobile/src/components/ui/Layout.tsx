import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, spacing, type, useTheme, type IconName } from "../../theme";

/** iOS-benzeri büyük başlık (Android'de de aynı görünüm). */
export function LargeTitleHeader({ title, right }: { title: string; right?: ReactNode }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
      <Text accessibilityRole="header" style={[type.largeTitle, { color: p.label, flex: 1 }]} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/** Gruplu arka planlı kaydırılabilir ekran. */
export function GroupedScroll({
  children,
  title,
  contentStyle,
  bottomInset = 0,
}: {
  children: ReactNode;
  title?: string;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: number;
}) {
  const p = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: p.secondarySystemBackground }}
      contentContainerStyle={[{ paddingBottom: 32 + bottomInset, gap: spacing.xl }, contentStyle]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      {title ? <LargeTitleHeader title={title} /> : null}
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = useTheme();
  return (
    <View style={[{ backgroundColor: p.groupedCard, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, marginHorizontal: spacing.lg }, style]}>
      {children}
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  const p = useTheme();
  return (
    <View style={s.empty} accessible accessibilityLabel={body ? `${title}. ${body}` : title}>
      <Ionicons name={icon} size={56} color={p.tertiaryLabel} />
      <Text style={[type.title3, { color: p.label, textAlign: "center" }]}>{title}</Text>
      {body ? <Text style={[type.subhead, { color: p.secondaryLabel, textAlign: "center" }]}>{body}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, flexDirection: "row", alignItems: "center" },
  empty: { alignItems: "center", gap: spacing.sm, paddingHorizontal: 40, paddingVertical: 48 },
});
