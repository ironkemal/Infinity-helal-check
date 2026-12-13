import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

export type VerdictStatusKey = "haram" | "supheli" | "temiz_gorunuyor" | "veri_yok";
type IconName = ComponentProps<typeof Ionicons>["name"];

export const colors = {
  bg: "#f5f6f4",
  card: "#ffffff",
  text: "#1b1f1d",
  muted: "#5b645f",
  border: "#dfe3df",
  primary: "#1f6f4a",
  danger: "#b3261e",
};

export const statusStyle: Record<VerdictStatusKey, { bg: string; fg: string; icon: IconName }> = {
  haram: { bg: "#b3261e", fg: "#ffffff", icon: "close-circle" },
  supheli: { bg: "#c75f00", fg: "#ffffff", icon: "alert-circle" },
  temiz_gorunuyor: { bg: "#1b7a3d", fg: "#ffffff", icon: "checkmark-circle" },
  veri_yok: { bg: "#5f6368", fg: "#ffffff", icon: "help-circle" },
};

export const findingColor: Record<"haram" | "supheli" | "bilgi" | "temiz", string> = {
  haram: "#b3261e",
  supheli: "#c75f00",
  bilgi: "#35607f",
  temiz: "#1b7a3d",
};

export const highlightBg: Record<"haram" | "supheli" | "bilgi" | "temiz", string> = {
  haram: "#f9d4d1",
  supheli: "#ffe0bf",
  bilgi: "#d5e6f3",
  temiz: "#d4efdc",
};
