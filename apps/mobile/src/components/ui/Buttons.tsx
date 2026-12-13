import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { haptic } from "../../lib/feedback";
import { minTouch, radius, rgba, type IconName, type, useTheme } from "../../theme";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  destructive?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({ label, onPress, disabled, loading, icon, destructive, style }: Props) {
  const p = useTheme();
  const bg = destructive ? p.red : p.tint;
  const fg = destructive ? "#FFFFFF" : p.onTint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={() => {
        haptic.press();
        onPress();
      }}
      style={({ pressed }) => [
        s.base,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
      <Text style={[type.headline, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, disabled, icon, destructive, style }: Props) {
  const p = useTheme();
  const c = destructive ? p.red : p.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.base,
        { backgroundColor: rgba(c, pressed ? 0.24 : 0.14), opacity: disabled ? 0.4 : 1 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={20} color={c} /> : null}
      <Text style={[type.headline, { color: c }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radius.md + 2,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: minTouch,
  },
});
