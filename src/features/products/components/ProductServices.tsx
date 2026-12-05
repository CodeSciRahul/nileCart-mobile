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
import { colors, radius, typography } from "@/theme";
import { getEstimatedDelivery } from "@/utils/product";

export function ProductServices() {
  const [pincode, setPincode] = useState("");
  const [checkedPin, setCheckedPin] = useState<string | null>(null);
  const [pinError, setPinError] = useState("");

  const handleCheckPin = () => {
    const clean = pincode.trim();
    if (clean.length < 4) {
      setPinError("Enter a valid postal or delivery pincode");
      setCheckedPin(null);
      return;
    }
    setPinError("");
    setCheckedPin(clean);
  };

  const handleChangePin = () => {
    setCheckedPin(null);
    setPinError("");
  };

  const estimate = checkedPin ? getEstimatedDelivery(checkedPin) : null;

  return (
    <View style={styles.container}>
      {/* Delivery Pincode Estimator */}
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
              style={styles.changePinBtn}
            >
              <Text style={styles.changePinText}>Change</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.inputWrap}>
            <MapPin size={16} color={colors.textSecondary} />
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
              style={styles.checkBtn}
            >
              <Text style={styles.checkBtnText}>Check</Text>
            </Pressable>
          </View>
        )}
      </View>

      {pinError ? <Text style={styles.errorText}>{pinError}</Text> : null}

      {/* Website 4-Tile Micro Trust Badges */}
      <View style={styles.trustGrid}>
        <View style={styles.trustTile}>
          <Truck size={18} color={colors.foreground} strokeWidth={1.8} />
          <Text style={styles.trustLabel}>Fast Dispatch</Text>
          <Text style={styles.trustSub}>Ships within 24 hrs</Text>
        </View>

        <View style={styles.trustTile}>
          <RotateCcw size={18} color={colors.foreground} strokeWidth={1.8} />
          <Text style={styles.trustLabel}>7-Day Return</Text>
          <Text style={styles.trustSub}>Easy exchanges</Text>
        </View>

        <View style={styles.trustTile}>
          <ShieldCheck size={18} color={colors.foreground} strokeWidth={1.8} />
          <Text style={styles.trustLabel}>100% Genuine</Text>
          <Text style={styles.trustSub}>Verified quality</Text>
        </View>

        <View style={styles.trustTile}>
          <Lock size={18} color={colors.foreground} strokeWidth={1.8} />
          <Text style={styles.trustLabel}>Secure Pack</Text>
          <Text style={styles.trustSub}>Protected checkout</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15,
    color: colors.foreground,
    marginBottom: 10,
  },
  pincodeCard: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    paddingVertical: 4,
  },
  checkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  checkBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.primaryForeground,
  },
  checkedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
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
    width: "48.8%",
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: "flex-start",
    gap: 3,
  },
  trustLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
    marginTop: 2,
  },
  trustSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
});
