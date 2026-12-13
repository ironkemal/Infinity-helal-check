import { StyleSheet, View } from "react-native";

const DIM = "rgba(0,0,0,0.55)";

/** Dimmed surroundings + rounded frame with corner brackets. Pointer-transparent. */
export function ScanFrame({ width = "82%", height = 170, color = "#FFFFFF" }: { width?: `${number}%` | number; height?: number; color?: string }) {
  const corner = { position: "absolute" as const, width: 36, height: 36, borderColor: color, borderWidth: 4 };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={{ flex: 1, backgroundColor: DIM }} />
      <View style={{ flexDirection: "row", height }}>
        <View style={{ flex: 1, backgroundColor: DIM }} />
        <View style={{ width, aspectRatio: undefined }}>
          <View style={[corner, { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 22 }]} />
          <View style={[corner, { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 22 }]} />
          <View style={[corner, { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 22 }]} />
          <View style={[corner, { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 22 }]} />
        </View>
        <View style={{ flex: 1, backgroundColor: DIM }} />
      </View>
      <View style={{ flex: 1, backgroundColor: DIM }} />
    </View>
  );
}
