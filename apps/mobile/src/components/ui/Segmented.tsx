import { Pressable, StyleSheet, Text, View } from "react-native";
import { haptic } from "../../lib/feedback";
import { minTouch, type, useTheme } from "../../theme";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  const p = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[s.wrap, { backgroundColor: p.fill }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) {
                haptic.select();
                onChange(o.value);
              }
            }}
            style={[s.seg, on && { backgroundColor: p.dark ? "#636366" : "#FFFFFF", shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: on ? 2 : 0 }]}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit style={[type.subhead, { color: p.label, fontWeight: on ? "600" : "400" }]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: "row", borderRadius: 9, padding: 2 },
  seg: { flex: 1, minHeight: minTouch - 8, borderRadius: 7, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
});
