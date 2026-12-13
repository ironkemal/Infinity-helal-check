import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, statusStyle, type VerdictStatusKey } from "../theme";

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = variant === "primary" ? colors.primary : variant === "danger" ? colors.danger : colors.card;
  const fg = variant === "secondary" ? colors.primary : "#fff";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: variant === "secondary" ? colors.primary : bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function StatusBanner({ status, label }: { status: VerdictStatusKey; label: string }) {
  const s = statusStyle[status];
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
      style={[styles.banner, { backgroundColor: s.bg }]}
    >
      <Ionicons name={s.icon} size={44} color={s.fg} />
      <Text style={[styles.bannerText, { color: s.fg }]}>{label}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ label, color = colors.muted }: { label: string; color?: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.sectionTitle}>
      {children}
    </Text>
  );
}

export const styles = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  btnText: { fontSize: 16, fontWeight: "600", textAlign: "center" },
  banner: { borderRadius: 14, padding: 18, alignItems: "center", gap: 8 },
  bannerText: { fontSize: 20, fontWeight: "800", textAlign: "center", letterSpacing: 0.3 },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 6 },
  badge: { alignSelf: "flex-start", borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.text, marginTop: 8 },
});
