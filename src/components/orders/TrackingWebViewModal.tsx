import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { X } from "lucide-react-native";
import { colors, spacing, typography } from "@/theme";

type TrackingWebViewModalProps = {
  visible: boolean;
  url: string | null;
  title?: string;
  onClose: () => void;
};

export function TrackingWebViewModal({
  visible,
  url,
  title = "Live Delivery Tracking",
  onClose,
}: TrackingWebViewModalProps) {
  const insets = useSafeAreaInsets();

  if (!url) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close live tracking"
            style={styles.closeBtn}
          >
            <X size={20} color={colors.foreground} />
          </Pressable>
        </View>
        <WebView source={{ uri: url }} style={styles.webview} startInLoadingState />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15,
    color: colors.foreground,
    flex: 1,
  },
  closeBtn: {
    padding: 6,
  },
  webview: {
    flex: 1,
  },
});
