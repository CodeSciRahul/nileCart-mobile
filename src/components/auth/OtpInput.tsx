import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { OTP_LENGTH } from "@/constants";
import { colors, radius, typography } from "@/theme";

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  hasError?: boolean;
  onComplete?: (code: string) => void;
};

/**
 * 6-digit segmented OTP input matching website OtpInput with single-field
 * OS autofill (`oneTimeCode` / `one-time-code`) and paste support on iOS & Android.
 */
export function OtpInput({
  value,
  onChange,
  disabled = false,
  autoFocus = false,
  hasError = false,
  onComplete,
}: Props) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, [autoFocus, disabled]);

  const handleChangeText = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(digitsOnly);
    if (digitsOnly.length === OTP_LENGTH) {
      onComplete?.(digitsOnly);
    }
  };

  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);

  return (
    <Pressable
      accessibilityRole="none"
      onPress={() => {
        if (!disabled) {
          inputRef.current?.focus();
        }
      }}
      style={styles.container}
    >
      <View style={styles.boxesRow} pointerEvents="none">
        {Array.from({ length: OTP_LENGTH }, (_, index) => {
          const digit = value[index] || "";
          const isCurrent = focused && index === activeIndex && !disabled;

          return (
            <View
              key={index}
              style={[
                styles.box,
                Boolean(digit) && styles.boxFilled,
                isCurrent && styles.boxFocused,
                hasError && styles.boxError,
                disabled && styles.boxDisabled,
              ]}
            >
              <Text
                style={[
                  styles.digit,
                  hasError && styles.digitError,
                  !digit && isCurrent && styles.cursorBar,
                ]}
              >
                {digit || (isCurrent ? "|" : "")}
              </Text>
            </View>
          );
        })}
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        caretHidden
        selectionColor="transparent"
        underlineColorAndroid="transparent"
        accessibilityLabel={`One-time ${OTP_LENGTH}-digit verification code`}
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    alignSelf: "center",
    width: "100%",
  },
  boxesRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  box: {
    flex: 1,
    maxWidth: 48,
    height: 54,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.input,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  boxFilled: {
    borderColor: colors.brandAmber,
    backgroundColor: colors.brandWhite,
  },
  boxFocused: {
    borderColor: colors.ring,
    backgroundColor: colors.brandWhite,
  },
  boxError: {
    borderColor: colors.destructiveBorder,
    backgroundColor: colors.destructiveLight,
  },
  boxDisabled: {
    opacity: 0.6,
  },
  digit: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.foreground,
    includeFontPadding: false,
  },
  digitError: {
    color: colors.destructive,
  },
  cursorBar: {
    fontFamily: typography.fontFamily.regular,
    color: colors.brandAmber,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.005,
    color: "transparent",
    fontSize: 1,
  },
});
