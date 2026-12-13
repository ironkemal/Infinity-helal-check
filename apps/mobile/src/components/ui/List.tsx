import { Ionicons } from "@expo/vector-icons";
import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { hairline, minTouch, radius, spacing, type, useTheme, type IconName } from "../../theme";

/** iOS "inset grouped" bölüm: üstte başlık, yuvarlak kart, altta dipnot. */
export function ListSection({ header, footer, children }: { header?: string; footer?: string; children: ReactNode }) {
  const p = useTheme();
  const items = Children.toArray(children).filter((c) => isValidElement(c));
  return (
    <View>
      {header ? (
        <Text accessibilityRole="header" style={[type.footnote, s.header, { color: p.secondaryLabel }]}>
          {header.toUpperCase()}
        </Text>
      ) : null}
      <View style={[s.card, { backgroundColor: p.groupedCard }]}>
        {items.map((c, i) => (
          <Fragment key={i}>
            {i > 0 ? <View style={[s.sep, { backgroundColor: p.separator }]} /> : null}
            {c}
          </Fragment>
        ))}
      </View>
      {footer ? <Text style={[type.footnote, s.footer, { color: p.secondaryLabel }]}>{footer}</Text> : null}
    </View>
  );
}

export function IconSquare({ icon, color, size = 30 }: { icon: IconName; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.23, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={icon} size={size * 0.6} color="#FFFFFF" />
    </View>
  );
}

interface RowProps {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: IconName;
  iconColor?: string;
  leading?: ReactNode;
  chevron?: boolean;
  checked?: boolean;
  switchValue?: boolean;
  onSwitch?: (v: boolean) => void;
  onPress?: () => void;
  destructive?: boolean;
  accessibilityLabel?: string;
  role?: "button" | "radio" | "switch";
  children?: ReactNode;
}

export function ListRow(props: RowProps) {
  const p = useTheme();
  const { title, subtitle, value, icon, iconColor, leading, chevron, checked, onPress, onSwitch, switchValue, destructive } = props;
  const isSwitch = onSwitch !== undefined;
  const body = (
    <>
      {leading ?? (icon ? <IconSquare icon={icon} color={iconColor ?? p.tint} /> : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.body, { color: destructive ? p.red : p.label }]}>{title}</Text>
        {subtitle ? <Text style={[type.footnote, { color: p.secondaryLabel }]}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={[type.body, { color: p.secondaryLabel }]}>{value}</Text> : null}
      {checked ? <Ionicons name="checkmark" size={22} color={p.tint} /> : null}
      {isSwitch ? (
        <Switch
          value={!!switchValue}
          onValueChange={onSwitch}
          accessibilityLabel={props.accessibilityLabel ?? title}
          trackColor={{ true: p.green, false: p.fill }}
          ios_backgroundColor={p.fill}
        />
      ) : null}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={p.tertiaryLabel} /> : null}
    </>
  );
  if (!onPress) {
    return (
      <View style={s.row} accessible={!isSwitch}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={props.role ?? "button"}
      accessibilityLabel={props.accessibilityLabel ?? [title, value, subtitle].filter(Boolean).join(", ")}
      accessibilityState={checked !== undefined ? { selected: checked } : undefined}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && { backgroundColor: p.fill }]}
    >
      {body}
    </Pressable>
  );
}

const s = StyleSheet.create({
  header: { marginHorizontal: spacing.lg + spacing.lg, marginBottom: 6 },
  footer: { marginHorizontal: spacing.lg + spacing.lg, marginTop: 6 },
  card: { marginHorizontal: spacing.lg, borderRadius: radius.lg, overflow: "hidden" },
  sep: { height: hairline, marginLeft: spacing.lg },
  row: { minHeight: minTouch + 4, paddingHorizontal: spacing.lg, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: spacing.md },
});
