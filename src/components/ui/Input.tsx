import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  InteractionManager,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { colors, radius, spacing, typography } from "@/theme";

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
    autoFocus = false,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const innerRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  useImperativeHandle(ref, () => innerRef.current as TextInput, []);

  // Defer autoFocus until navigation/modal transitions complete so Fabric does not drop IME focus.
  useEffect(() => {
    if (!autoFocus || !editable) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const task = InteractionManager.runAfterInteractions(() => {
      timer = setTimeout(() => {
        innerRef.current?.focus();
      }, 150);
    });
    return () => {
      task.cancel();
      if (timer) clearTimeout(timer);
    };
  }, [autoFocus, editable]);

  const focusInput = () => {
    if (!editable) return;
    innerRef.current?.focus();
  };

  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        accessibilityRole="none"
        onPress={focusInput}
        style={[
          styles.field,
          focused && styles.fieldFocused,
          !editable && styles.fieldDisabled,
          error ? styles.fieldError : null,
          fieldStyle,
        ]}
      >
        {leftSlot ? (
          <View pointerEvents="none" style={styles.leftSlot}>
            {leftSlot}
          </View>
        ) : null}
        <TextInput
          ref={innerRef}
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
      </Pressable>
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
    minWidth: 0,
    minHeight: 48,
    alignSelf: "stretch",
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.md,
    color: colors.foreground,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm + 2,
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
