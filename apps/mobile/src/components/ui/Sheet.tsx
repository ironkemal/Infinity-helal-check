import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, spacing, type, useTheme } from "../../theme";

/** Alttan açılan, tutamaçlı sayfa (iOS sheet). */
export function Sheet({ visible, onClose, title, children, closeLabel }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; closeLabel: string }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={[s.backdrop, { backgroundColor: p.overlay }]} onPress={onClose} accessibilityLabel={closeLabel} accessibilityRole="button" />
        <View style={[s.sheet, { backgroundColor: p.secondarySystemBackground, paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={[s.grab, { backgroundColor: p.separator }]} />
          <Text accessibilityRole="header" style={[type.headline, { color: p.label, textAlign: "center", marginBottom: spacing.md }]}>
            {title}
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.lg }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1 },
  sheet: { maxHeight: "88%", borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingTop: 8 },
  grab: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, marginBottom: spacing.sm },
});
