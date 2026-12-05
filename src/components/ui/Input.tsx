import { forwardRef, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { colors, radius, shadows, spacing, typography } from "@/theme";

export type InputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  fieldStyle?: StyleProp<ViewStyle>;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
};

export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    hint,
    error,
    containerStyle,
    fieldStyle,
    leftSlot,
    rightSlot,
    style,
    editable = true,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          focused && styles.fieldFocused,
          !editable && styles.fieldDisabled,
          error ? styles.fieldError : null,
          fieldStyle,
        ]}
      >
        {leftSlot ? <View style={styles.leftSlot}>{leftSlot}</View> : null}
        <TextInput
          ref={ref}
          editable={editable}
          placeholderTextColor={colors.mutedForeground}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            rest.multiline && styles.inputMultiline,
            !editable && styles.inputDisabled,
            style,
          ]}
          {...rest}
        />
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  label: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    marginBottom: spacing.xs + 2,
  },
  field: {
    minHeight: 50,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceWarm,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md + 2,
  },
  fieldFocused: {
    borderWidth: 1.5,
    borderColor: colors.ring,
    backgroundColor: colors.brandWhite,
    ...shadows.xs,
  },
  fieldDisabled: {
    backgroundColor: colors.surface,
    opacity: 0.75,
  },
  fieldError: {
    borderColor: colors.destructive,
  },
  leftSlot: {
    marginRight: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  rightSlot: {
    marginLeft: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.md,
    color: colors.foreground,
    paddingVertical: spacing.md,
    includeFontPadding: false,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  inputDisabled: {
    color: colors.mutedForeground,
  },
  error: {
    marginTop: spacing.xs,
    color: colors.error,
    fontSize: typography.size.xs,
    fontFamily: typography.fontFamily.medium,
  },
  hint: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: typography.size.xs,
    fontFamily: typography.fontFamily.regular,
  },
});
