import { forwardRef, useState } from "react";
import { Pressable, StyleSheet, type TextInput } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { Input, type InputProps } from "@/components/ui/Input";
import { colors, radius } from "@/theme";

export type PasswordInputProps = Omit<InputProps, "secureTextEntry" | "rightSlot">;

export const PasswordInput = forwardRef<TextInput, PasswordInputProps>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);

    return (
      <Input
        ref={ref}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={!visible}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? "Hide password" : "Show password"}
            accessibilityState={{ selected: visible }}
            hitSlop={8}
            onPress={() => setVisible((prev) => !prev)}
            style={({ pressed }) => [styles.toggleBtn, pressed && styles.pressed]}
          >
            {visible ? (
              <EyeOff size={18} color={colors.brandGray} />
            ) : (
              <Eye size={18} color={colors.brandGray} />
            )}
          </Pressable>
        }
        {...props}
      />
    );
  }
);

const styles = StyleSheet.create({
  toggleBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    backgroundColor: colors.inkMuted,
  },
});

