import type { Ionicons } from "@expo/vector-icons";
import { useMemo, type ComponentProps } from "react";
import { Platform, StyleSheet, useColorScheme, type TextStyle } from "react-native";

export type VerdictStatusKey = "haram" | "supheli" | "temiz_gorunuyor" | "veri_yok";
export type FindingKey = "haram" | "supheli" | "bilgi" | "temiz";
export type IconName = ComponentProps<typeof Ionicons>["name"];

export interface Palette {
  dark: boolean;
  systemBackground: string;
  secondarySystemBackground: string; // grouped background
  tertiarySystemBackground: string;
  groupedCard: string; // cell background on grouped bg
  label: string;
  secondaryLabel: string;
  tertiaryLabel: string;
  separator: string;
  fill: string;
  tint: string;
  onTint: string;
  red: string;
  orange: string;
  green: string;
  gray: string;
  blue: string;
  overlay: string;
}

export const lightPalette: Palette = {
  dark: false,
  systemBackground: "#FFFFFF",
  secondarySystemBackground: "#F2F2F7",
  tertiarySystemBackground: "#FFFFFF",
  groupedCard: "#FFFFFF",
  label: "#000000",
  secondaryLabel: "#6C6C70",
  tertiaryLabel: "#8E8E93",
  separator: "rgba(60,60,67,0.29)",
  fill: "rgba(120,120,128,0.12)",
  tint: "#0E8F6A",
  onTint: "#FFFFFF",
  red: "#FF3B30",
  orange: "#FF9500",
  green: "#34C759",
  gray: "#8E8E93",
  blue: "#007AFF",
  overlay: "rgba(0,0,0,0.4)",
};

export const darkPalette: Palette = {
  dark: true,
  systemBackground: "#000000",
  secondarySystemBackground: "#000000",
  tertiarySystemBackground: "#2C2C2E",
  groupedCard: "#1C1C1E",
  label: "#FFFFFF",
  secondaryLabel: "#AEAEB2",
  tertiaryLabel: "#8E8E93",
  separator: "rgba(84,84,88,0.65)",
  fill: "rgba(120,120,128,0.36)",
  tint: "#2FD39A",
  onTint: "#00241A",
  red: "#FF453A",
  orange: "#FF9F0A",
  green: "#30D158",
  gray: "#98989D",
  blue: "#0A84FF",
  overlay: "rgba(0,0,0,0.6)",
};

export function useTheme(): Palette {
  return useColorScheme() === "dark" ? darkPalette : lightPalette;
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 } as const;
export const radius = { sm: 10, md: 12, lg: 16, xl: 22 } as const;
export const hairline = StyleSheet.hairlineWidth;
export const minTouch = 44;

const fontFamily = Platform.select({ ios: "System", default: undefined });

function ty(size: number, weight: TextStyle["fontWeight"], lineHeight: number, letterSpacing = 0): TextStyle {
  return { fontFamily, fontSize: size, fontWeight: weight, lineHeight, letterSpacing };
}

export const type = {
  largeTitle: ty(34, "700", 41, 0.37),
  title1: ty(28, "700", 34, 0.36),
  title2: ty(22, "700", 28, 0.35),
  title3: ty(20, "600", 25, 0.38),
  headline: ty(17, "600", 22, -0.41),
  body: ty(17, "400", 22, -0.41),
  callout: ty(16, "400", 21, -0.32),
  subhead: ty(15, "400", 20, -0.24),
  footnote: ty(13, "400", 18, -0.08),
  caption: ty(12, "400", 16, 0),
} as const;

export interface StatusVisual {
  color: string; // main accent
  tint: string; // soft background
  icon: IconName;
}

export function useStatusStyle() {
  const p = useTheme();
  return useMemo(() => statusStyles(p), [p]);
}

export function statusStyles(p: Palette): Record<VerdictStatusKey, StatusVisual> {
  const a = p.dark ? 0.22 : 0.14;
  return {
    haram: { color: p.red, tint: rgba(p.red, a), icon: "close-circle" },
    supheli: { color: p.orange, tint: rgba(p.orange, a), icon: "alert-circle" },
    temiz_gorunuyor: { color: p.green, tint: rgba(p.green, a), icon: "checkmark-circle" },
    veri_yok: { color: p.gray, tint: rgba(p.gray, a), icon: "help-circle" },
  };
}

export function findingStyles(p: Palette): Record<FindingKey, StatusVisual> {
  const a = p.dark ? 0.3 : 0.2;
  return {
    haram: { color: p.red, tint: rgba(p.red, a), icon: "close-circle" },
    supheli: { color: p.orange, tint: rgba(p.orange, a), icon: "alert-circle" },
    bilgi: { color: p.blue, tint: rgba(p.blue, a), icon: "information-circle" },
    temiz: { color: p.green, tint: rgba(p.green, a), icon: "checkmark-circle" },
  };
}

export function useFindingStyle() {
  const p = useTheme();
  return useMemo(() => findingStyles(p), [p]);
}

export function rgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
