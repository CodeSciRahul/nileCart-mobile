import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  CheckCircle2,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import { getEstimatedDelivery } from "@/utils/product";

export function ProductServices() {
  const [pincode, setPincode] = useState("");
  const [checkedPin, setCheckedPin] = useState<string | null>(null);
  const [pinError, setPinError] = useState("");

  const handleCheckPin = () => {
    const clean = pincode.trim();
    if (clean.length < 4) {
      triggerHaptic("warning");
      setPinError("Enter a valid postal or delivery pincode");
      setCheckedPin(null);
      return;
    }
    triggerHaptic("light");
    setPinError("");
    setCheckedPin(clean);
  };

  const handleChangePin = () => {
    triggerHaptic("selection");
    setCheckedPin(null);
    setPinError("");
  };

  const estimate = checkedPin ? getEstimatedDelivery(checkedPin) : null;

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Delivery & Services</Text>

      <View style={styles.pincodeCard}>
        {checkedPin && estimate ? (
          <View style={styles.checkedRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.pinMatchedRow}>
                <CheckCircle2 size={14} color={colors.success} />
                <Text style={styles.pinMatchedTitle}>
                  Delivering to <Text style={styles.pinBold}>{checkedPin}</Text>
                </Text>
              </View>
              <Text style={styles.etaText}>
                {estimate.text}
                {estimate.express ? " · Express Dispatch" : " · Standard Shipping"}
              </Text>
              <Text style={styles.codHint}>
                Cash on Delivery & Online Payment available
              </Text>
            </View>
            <Pressable
              onPress={handleChangePin}
              hitSlop={8}
              style={({ pressed }) => [styles.changePinBtn, pressed && styles.pressed]}
            >
              <Text style={styles.changePinText}>Change</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.inputWrap}>
            <MapPin size={16} color={colors.brandAmber} />
            <TextInput
              value={pincode}
              onChangeText={(text) => {
                setPincode(text);
                if (pinError) setPinError("");
              }}
              placeholder="Enter delivery pincode / postal code"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              maxLength={8}
              returnKeyType="done"
              onSubmitEditing={handleCheckPin}
              style={styles.input}
            />
            <Pressable
              onPress={handleCheckPin}
              hitSlop={8}
              style={({ pressed }) => [styles.checkBtn, pressed && styles.pressed]}
            >
              <GradientSurface
                colors={gradients.primaryCta}
                direction="horizontal"
                borderRadius={radius.full}
              />
              <Text style={styles.checkBtnText}>Check</Text>
            </Pressable>
          </View>
        )}
      </View>

      {pinError ? <Text style={styles.errorText}>{pinError}</Text> : null}

      <View style={styles.trustGrid}>
        <View style={styles.trustTile}>
          <View style={styles.trustIcon}>
            <Truck size={15} color={colors.brandInk} strokeWidth={1.9} />
          </View>
          <Text style={styles.trustLabel}>Fast Dispatch</Text>
          <Text style={styles.trustSub}>Ships within 24 hrs</Text>
        </View>

        <View style={styles.trustTile}>
          <View style={styles.trustIcon}>
            <RotateCcw size={15} color={colors.brandInk} strokeWidth={1.9} />
          </View>
          <Text style={styles.trustLabel}>7-Day Return</Text>
          <Text style={styles.trustSub}>Easy exchanges</Text>
        </View>

        <View style={styles.trustTile}>
          <View style={styles.trustIcon}>
            <ShieldCheck size={15} color={colors.brandInk} strokeWidth={1.9} />
          </View>
          <Text style={styles.trustLabel}>100% Genuine</Text>
          <Text style={styles.trustSub}>Verified quality</Text>
        </View>

        <View style={styles.trustTile}>
          <View style={styles.trustIcon}>
            <Lock size={15} color={colors.brandInk} strokeWidth={1.9} />
          </View>
          <Text style={styles.trustLabel}>Secure Pack</Text>
          <Text style={styles.trustSub}>Protected checkout</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    borderRadius: radius["2xl"],
    backgroundColor: colors.card,
    padding: spacing.lg,
    ...shadows.card,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15,
    color: colors.foreground,
    marginBottom: 10,
  },
  pincodeCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    color: colors.foreground,
    paddingVertical: 6,
  },
  checkBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    overflow: "hidden",
  },
  checkBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    color: colors.primaryForeground,
  },
  checkedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  pinMatchedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  pinMatchedTitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12.5,
    color: colors.foreground,
  },
  pinBold: {
    fontFamily: typography.fontFamily.bold,
  },
  etaText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.success,
    marginTop: 2,
  },
  codHint: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  changePinBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    ...shadows.xs,
  },
  changePinText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  errorText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.error,
    marginBottom: 8,
    marginLeft: 2,
  },
  trustGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  trustTile: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: "flex-start",
    gap: 3,
  },
  trustIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.amberMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  trustLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  trustSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
});
