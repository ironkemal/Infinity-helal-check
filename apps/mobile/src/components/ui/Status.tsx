import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "../../lib/feedback";
import { radius, rgba, spacing, type, useStatusStyle, type VerdictStatusKey } from "../../theme";

/** Büyük sonuç kartı: ikon + metin (yalnızca renge dayanmaz). */
export function StatusHero({ status, label, sub }: { status: VerdictStatusKey; label: string; sub?: string }) {
  const st = useStatusStyle()[status];
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      anim.setValue(1);
      return;
    }
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8, tension: 70 }).start();
  }, [status, reduced, anim]);
  return (
    <Animated.View
      accessible
      accessibilityRole="header"
      accessibilityLabel={sub ? `${label}. ${sub}` : label}
      style={[
        s.hero,
        {
          backgroundColor: st.tint,
          borderColor: rgba(st.color, 0.4),
          opacity: anim,
          transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
        },
      ]}
    >
      <Ionicons name={st.icon} size={64} color={st.color} />
      <Text style={[type.title2, { color: st.color, textAlign: "center", fontSize: 28 }]}>{label}</Text>
      {sub ? <Text style={[type.subhead, { color: st.color, textAlign: "center" }]}>{sub}</Text> : null}
    </Animated.View>
  );
}

export function StatusBadge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[s.badge, { backgroundColor: rgba(color, 0.16) }]}>
      <Text style={[type.caption, { color, fontWeight: "700" }]}>{label}</Text>
    </View>
  );
}

export function StatusDot({ status }: { status: VerdictStatusKey }) {
  const st = useStatusStyle()[status];
  return (
    <View style={[s.dot, { backgroundColor: st.tint }]}>
      <Ionicons name={st.icon} size={26} color={st.color} />
    </View>
  );
}

const s = StyleSheet.create({
  hero: { marginHorizontal: spacing.lg, borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth * 2, paddingVertical: 28, paddingHorizontal: spacing.xl, alignItems: "center", gap: spacing.sm },
  badge: { alignSelf: "flex-start", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
