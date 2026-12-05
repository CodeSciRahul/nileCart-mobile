import { StyleSheet, Text, View } from "react-native";
import { AlertCircle, PackageOpen } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  icon?: React.ReactNode;
  dashed?: boolean;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  icon,
  dashed = false,
}: Props) {
  return (
    <View
      style={[styles.wrap, dashed && styles.wrapDashed]}
      accessibilityRole="summary"
    >
      <View style={styles.iconBox}>
        <GradientSurface
          colors={gradients.amberSoftWash}
          direction="diagonal"
          borderRadius={radius.full}
        />
        {icon ?? <PackageOpen size={28} color={colors.brandInk} strokeWidth={1.65} />}
      </View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} style={styles.button} />
      ) : null}
      {secondaryActionLabel && onSecondaryAction ? (
        <Button
          title={secondaryActionLabel}
          variant="outline"
          onPress={onSecondaryAction}
          style={styles.secondaryBtn}
        />
      ) : null}
    </View>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "Please check your connection and try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      actionLabel={onRetry ? "Try again" : undefined}
      onAction={onRetry}
      icon={<AlertCircle size={28} color={colors.destructive} strokeWidth={1.75} />}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
    paddingVertical: spacing["4xl"],
    gap: spacing.sm,
  },
  wrapDashed: {
    flex: 0,
    margin: spacing.lg,
    borderRadius: radius["2xl"],
    backgroundColor: colors.card,
    ...shadows.card,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    overflow: "hidden",
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.foreground,
    textAlign: "center",
    letterSpacing: -0.25,
  },
  description: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.mutedForeground,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 300,
  },
  button: {
    marginTop: spacing.md,
    minWidth: 184,
  },
  secondaryBtn: {
    marginTop: spacing.xs,
    minWidth: 184,
  },
});
