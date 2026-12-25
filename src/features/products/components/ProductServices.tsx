import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Location from "expo-location";
import {
  AlertCircle,
  CheckCircle2,
  LocateFixed,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import {
  checkDeliveryAvailability,
  type DeliveryCheckResponse,
} from "@/services/checkoutService";
import { triggerHaptic } from "@/utils/haptics";
import { formatCurrency } from "@/utils/format";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  productId?: string;
  sellerId?: string;
};

export function ProductServices({ productId, sellerId }: Props) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<DeliveryCheckResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [pinError, setPinError] = useState("");

  const handleCheckLocation = async () => {
    const clean = query.trim();
    if (clean.length < 2) {
      triggerHaptic("warning");
      setPinError("Enter a city, area, or postal code (e.g. Kampala, Ntinda)");
      setResult(null);
      return;
    }

    setPinError("");
    setChecking(true);
    try {
      const res = await checkDeliveryAvailability({
        query: clean,
        productId,
        sellerId,
      });
      triggerHaptic(res.serviceable ? "light" : "warning");
      setResult(res);
    } catch (err) {
      triggerHaptic("error");
      setPinError(
        err instanceof Error ? err.message : "Could not check delivery availability."
      );
      setResult(null);
    } finally {
      setChecking(false);
    }
  };

  const handleUseGps = async () => {
    setPinError("");
    setChecking(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setPinError("Location permission denied. Type your area or city instead.");
        setChecking(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const res = await checkDeliveryAvailability({
        query: "Current GPS location",
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        productId,
        sellerId,
      });
      triggerHaptic(res.serviceable ? "light" : "warning");
      setResult(res);
      if (res.locationLabel) setQuery(res.locationLabel);
    } catch (err) {
      setPinError(
        err instanceof Error ? err.message : "Unable to detect current location."
      );
    } finally {
      setChecking(false);
    }
  };

  const handleChangeLocation = () => {
    triggerHaptic("selection");
    setResult(null);
    setPinError("");
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Delivery &amp; Services</Text>
        <Pressable
          onPress={handleUseGps}
          disabled={checking}
          hitSlop={8}
          style={({ pressed }) => [styles.gpsBtn, pressed && styles.pressed]}
        >
          <LocateFixed size={13} color={colors.brandAmber} />
          <Text style={styles.gpsText}>Use GPS</Text>
        </Pressable>
      </View>

      <View style={styles.pincodeCard}>
        {result ? (
          <View style={styles.checkedRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.pinMatchedRow}>
                {result.serviceable ? (
                  <CheckCircle2 size={14} color={colors.success} />
                ) : (
                  <AlertCircle size={14} color={colors.warning} />
                )}
                <Text style={styles.pinMatchedTitle}>
                  {result.serviceable ? "Delivering to " : "Not serviceable: "}
                  <Text style={styles.pinBold}>{result.locationLabel || query}</Text>
                </Text>
              </View>

              {result.serviceable ? (
                <>
                  <Text style={styles.etaText}>
                    {result.estimatedDeliveryText} · {result.deliveryType || "Tookan"}
                  </Text>
                  <Text style={styles.codHint}>
                    {result.regionName ? `${result.regionName} zone` : "Tookan coverage"}
                    {result.activeRiders && result.activeRiders > 0
                      ? ` · ${result.activeRiders} active couriers`
                      : ""}
                    {" · "}COD &amp; Free shipping over{" "}
                    {formatCurrency(result.freeShippingThreshold ?? 999)}
                  </Text>
                </>
              ) : (
                <Text style={styles.unavailableText}>
                  {result.message || "Outside active Tookan delivery zone."}
                </Text>
              )}
            </View>
            <Pressable
              onPress={handleChangeLocation}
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
              value={query}
              onChangeText={(text) => {
                setQuery(text);
                if (pinError) setPinError("");
              }}
              placeholder="Area, city, or postal code (e.g. Kampala)"
              placeholderTextColor={colors.textSecondary}
              returnKeyType="done"
              onSubmitEditing={handleCheckLocation}
              editable={!checking}
              style={styles.input}
            />
            <Pressable
              onPress={handleCheckLocation}
              disabled={checking}
              hitSlop={8}
              style={({ pressed }) => [styles.checkBtn, pressed && styles.pressed]}
            >
              <GradientSurface
                colors={gradients.primaryCta}
                direction="horizontal"
                borderRadius={radius.full}
              />
              {checking ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Text style={styles.checkBtnText}>Check</Text>
              )}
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15,
    color: colors.foreground,
  },
  gpsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  gpsText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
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
    minWidth: 0,
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    color: colors.foreground,
    paddingVertical: 6,
  },
  checkBtn: {
    minWidth: 64,
    alignItems: "center",
    justifyContent: "center",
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
    flex: 1,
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
  unavailableText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.warning,
    marginTop: 2,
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
