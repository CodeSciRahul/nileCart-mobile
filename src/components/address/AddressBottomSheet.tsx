import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Briefcase, Building2, Check, Home, LocateFixed, MapPin, X } from "lucide-react-native";
import { createAddress, updateAddress } from "@/services/checkoutService";
import { queryKeys } from "@/constants/queryKeys";
import { useUiStore } from "@/store/uiStore";
import { colors, radius, spacing, textStyles, typography } from "@/theme";
import type { Address } from "@/types/models";

const ADDRESS_TYPES = [
  { label: "Home", value: "Home" as const, icon: Home },
  { label: "Work", value: "Work" as const, icon: Briefcase },
  { label: "Other", value: "Other" as const, icon: Building2 },
];

export type AddressBottomSheetProps = {
  visible: boolean;
  initialAddress?: Address | null;
  onClose: () => void;
  onSuccess?: (address?: Address) => void;
};

type FormErrors = {
  fullName?: string;
  mobileNumber?: string;
  pincode?: string;
  addressLine?: string;
  city?: string;
  state?: string;
};

export function AddressBottomSheet({
  visible,
  initialAddress = null,
  onClose,
  onSuccess,
}: AddressBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const showToast = useUiStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [pincode, setPincode] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [locality, setLocality] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("Uganda");
  const [addressType, setAddressType] = useState<"Home" | "Work" | "Other">("Home");
  const [isDefault, setIsDefault] = useState(false);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const isEditing = Boolean(initialAddress?._id);

  const resetForm = () => {
    setFullName("");
    setMobileNumber("");
    setPincode("");
    setAddressLine("");
    setLocality("");
    setCity("");
    setState("");
    setCountry("Uganda");
    setAddressType("Home");
    setIsDefault(false);
    setCoordinates(null);
    setIsLocating(false);
    setErrors({});
  };

  useEffect(() => {
    if (!visible) return;
    if (initialAddress) {
      setFullName(initialAddress.fullName || "");
      setMobileNumber(initialAddress.mobileNumber || "");
      setPincode(initialAddress.pincode || "");
      setAddressLine(initialAddress.addressLine || "");
      setLocality(initialAddress.locality || "");
      setCity(initialAddress.city || "");
      setState(initialAddress.state || "");
      setCountry(initialAddress.country || "Uganda");
      setAddressType(initialAddress.addressType || "Home");
      setIsDefault(Boolean(initialAddress.isDefault));
      setCoordinates(
        initialAddress.coordinates?.latitude != null &&
          initialAddress.coordinates?.longitude != null
          ? {
              latitude: initialAddress.coordinates.latitude,
              longitude: initialAddress.coordinates.longitude,
            }
          : null
      );
      setErrors({});
    } else {
      resetForm();
    }
  }, [visible, initialAddress]);

  const handleDetectLocation = async () => {
    if (isLocating) return;
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location Permission Required",
          "Please enable location permission in your device settings to auto-fill your delivery address.",
          [{ text: "OK" }]
        );
        return;
      }

      let pos: Location.LocationObject | null = null;
      try {
        pos = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Location request timed out")), 8000)
          ),
        ]);
      } catch {
        pos = await Location.getLastKnownPositionAsync();
      }

      if (!pos?.coords) {
        showToast(
          "Could not detect your current location. Please enter address manually.",
          "error"
        );
        return;
      }

      const geocoded = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      setCoordinates({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      if (!geocoded || geocoded.length === 0) {
        showToast("No address details found for current location.", "error");
        return;
      }

      const geo = geocoded[0];
      if (!geo) {
        showToast("No address details found for current location.", "error");
        return;
      }

      const streetParts = [geo.streetNumber, geo.street].filter(Boolean).join(" ");
      const resolvedAddressLine =
        streetParts || geo.name || geo.district || "";
      const resolvedLocality =
        geo.district ||
        (geo.name && geo.name !== geo.street ? geo.name : "") ||
        "";
      const resolvedCity = geo.city || geo.subregion || geo.district || "";
      const resolvedState = geo.region || geo.subregion || "";
      const resolvedPincode = geo.postalCode || "";
      const resolvedCountry = geo.country || "Uganda";

      if (resolvedAddressLine) setAddressLine(resolvedAddressLine);
      if (resolvedLocality) setLocality(resolvedLocality);
      if (resolvedCity) setCity(resolvedCity);
      if (resolvedState) setState(resolvedState);
      if (resolvedPincode) setPincode(resolvedPincode);
      if (resolvedCountry) setCountry(resolvedCountry);

      setErrors((prev) => {
        const next = { ...prev };
        if (resolvedAddressLine) delete next.addressLine;
        if (resolvedCity) delete next.city;
        if (resolvedState) delete next.state;
        if (resolvedPincode) delete next.pincode;
        return next;
      });

      showToast("Address populated from your location!", "success");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not fetch current location.";
      showToast(msg, "error");
    } finally {
      setIsLocating(false);
    }
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = "Full name is required (min 2 characters)";
    }

    const cleanMobile = mobileNumber.replace(/\D/g, "");
    if (!/^[0-9]{9,15}$/.test(cleanMobile)) {
      nextErrors.mobileNumber = "Enter a valid mobile number (9-15 digits)";
    }

    const cleanPin = pincode.trim();
    if (!/^[a-zA-Z0-9\-\s]{3,10}$/.test(cleanPin)) {
      nextErrors.pincode = "Enter a valid postal / pincode";
    }

    if (!addressLine.trim() || addressLine.trim().length < 5) {
      nextErrors.addressLine = "Street address is required (min 5 characters)";
    }

    if (!city.trim() || city.trim().length < 2) {
      nextErrors.city = "City is required";
    }

    if (!state.trim() || state.trim().length < 2) {
      nextErrors.state = "State / Region is required";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.replace(/\D/g, ""),
        pincode: pincode.trim(),
        addressLine: addressLine.trim(),
        locality: locality.trim() || undefined,
        city: city.trim(),
        state: state.trim(),
        country: country.trim() || "Uganda",
        ...(coordinates ? { coordinates } : {}),
        addressType,
        isDefault,
      };
      return initialAddress?._id
        ? updateAddress(initialAddress._id, payload)
        : createAddress(payload);
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      showToast(
        isEditing ? "Address updated successfully!" : "Address added successfully!",
        "success"
      );
      resetForm();
      onClose();
      onSuccess?.(data.address);
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Could not save address.";
      showToast(message, "error");
    },
  });

  const handleSubmit = () => {
    if (mutation.isPending) return;
    if (validate()) {
      mutation.mutate();
    }
  };

  const handleClose = () => {
    if (mutation.isPending) return;
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <Pressable
          style={styles.scrim}
          onPress={handleClose}
          accessibilityLabel="Close bottom sheet"
          accessibilityRole="button"
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoid}
        >
          <View style={styles.sheetContainer}>
            {/* Drag Handle Indicator */}
            <View style={styles.dragHandleContainer}>
              <View style={styles.dragHandle} />
            </View>

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.iconBox}>
                  <MapPin size={20} color={colors.brandInk} strokeWidth={2.2} />
                </View>
                <View style={styles.headerTextCol}>
                  <Text style={styles.title}>
                    {isEditing ? "Edit Address" : "Add New Address"}
                  </Text>
                  <Text style={styles.subtitle}>
                    We’ll use this for delivery and order updates.
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityLabel="Close"
                accessibilityRole="button"
                onPress={handleClose}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.closeBtn,
                  pressed && { opacity: 0.6 },
                ]}
              >
                <X size={20} color={colors.foreground} strokeWidth={2} />
              </Pressable>
            </View>

            {/* Scrollable Form */}
            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Detect Location Button */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Use current location"
                disabled={isLocating}
                onPress={handleDetectLocation}
                style={({ pressed }) => [
                  styles.detectLocationBtn,
                  pressed && { opacity: 0.85 },
                  isLocating && styles.detectLocationBtnLoading,
                ]}
              >
                <View style={styles.detectLocationIconWrap}>
                  {isLocating ? (
                    <ActivityIndicator size="small" color={colors.brandInk} />
                  ) : (
                    <LocateFixed size={18} color={colors.brandInk} strokeWidth={2.2} />
                  )}
                </View>
                <View style={styles.detectLocationTextWrap}>
                  <Text style={styles.detectLocationTitle}>
                    {isLocating ? "Detecting current location..." : "Use Current Location"}
                  </Text>
                  <Text style={styles.detectLocationSubtitle}>
                    Auto-fill address, city, state & postal code
                  </Text>
                </View>
              </Pressable>

              {/* Divider */}
              <View style={styles.orDivider}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>OR ENTER MANUALLY</Text>
                <View style={styles.orLine} />
              </View>

              {/* Full Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Full Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  value={fullName}
                  onChangeText={(text) => {
                    setFullName(text);
                    if (errors.fullName) setErrors((e) => ({ ...e, fullName: undefined }));
                  }}
                  placeholder="e.g. James Mukasa"
                  placeholderTextColor={colors.brandStone}
                  autoCapitalize="words"
                  style={[styles.input, errors.fullName ? styles.inputError : null]}
                />
                {errors.fullName ? (
                  <Text style={styles.errorText}>{errors.fullName}</Text>
                ) : null}
              </View>

              {/* Mobile Number & Pincode Grid */}
              <View style={styles.twoColRow}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>
                    Mobile Number <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    value={mobileNumber}
                    onChangeText={(text) => {
                      setMobileNumber(text);
                      if (errors.mobileNumber)
                        setErrors((e) => ({ ...e, mobileNumber: undefined }));
                    }}
                    placeholder="0772123456"
                    placeholderTextColor={colors.brandStone}
                    keyboardType="phone-pad"
                    style={[
                      styles.input,
                      errors.mobileNumber ? styles.inputError : null,
                    ]}
                  />
                  {errors.mobileNumber ? (
                    <Text style={styles.errorText}>{errors.mobileNumber}</Text>
                  ) : null}
                </View>

                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>
                    Pincode / Postal <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    value={pincode}
                    onChangeText={(text) => {
                      setPincode(text);
                      if (errors.pincode)
                        setErrors((e) => ({ ...e, pincode: undefined }));
                    }}
                    placeholder="256002"
                    placeholderTextColor={colors.brandStone}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      errors.pincode ? styles.inputError : null,
                    ]}
                  />
                  {errors.pincode ? (
                    <Text style={styles.errorText}>{errors.pincode}</Text>
                  ) : null}
                </View>
              </View>

              {/* Street Address */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Street Address / Plot <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  value={addressLine}
                  onChangeText={(text) => {
                    setAddressLine(text);
                    if (errors.addressLine)
                      setErrors((e) => ({ ...e, addressLine: undefined }));
                  }}
                  placeholder="Plot 15, Kampala Road, Nakasero"
                  placeholderTextColor={colors.brandStone}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  style={[
                    styles.input,
                    styles.textarea,
                    errors.addressLine ? styles.inputError : null,
                  ]}
                />
                {errors.addressLine ? (
                  <Text style={styles.errorText}>{errors.addressLine}</Text>
                ) : null}
              </View>

              {/* Locality */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Locality / Landmark</Text>
                <TextInput
                  value={locality}
                  onChangeText={setLocality}
                  placeholder="e.g. Ntinda, near shopping mall"
                  placeholderTextColor={colors.brandStone}
                  style={styles.input}
                />
              </View>

              {/* City & State Grid */}
              <View style={styles.twoColRow}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>
                    City <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    value={city}
                    onChangeText={(text) => {
                      setCity(text);
                      if (errors.city) setErrors((e) => ({ ...e, city: undefined }));
                    }}
                    placeholder="Kampala"
                    placeholderTextColor={colors.brandStone}
                    style={[styles.input, errors.city ? styles.inputError : null]}
                  />
                  {errors.city ? (
                    <Text style={styles.errorText}>{errors.city}</Text>
                  ) : null}
                </View>

                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>
                    State / Region <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    value={state}
                    onChangeText={(text) => {
                      setState(text);
                      if (errors.state) setErrors((e) => ({ ...e, state: undefined }));
                    }}
                    placeholder="Central Region"
                    placeholderTextColor={colors.brandStone}
                    style={[styles.input, errors.state ? styles.inputError : null]}
                  />
                  {errors.state ? (
                    <Text style={styles.errorText}>{errors.state}</Text>
                  ) : null}
                </View>
              </View>

              {/* Country */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Country</Text>
                <TextInput
                  value={country}
                  onChangeText={setCountry}
                  placeholder="Uganda"
                  placeholderTextColor={colors.brandStone}
                  style={styles.input}
                />
              </View>

              {/* Address Type Selector */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Address Type</Text>
                <View style={styles.typeRow}>
                  {ADDRESS_TYPES.map(({ label, value, icon: Icon }) => {
                    const isSelected = addressType === value;
                    return (
                      <Pressable
                        key={value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => setAddressType(value)}
                        style={[
                          styles.typeChip,
                          isSelected && styles.typeChipSelected,
                        ]}
                      >
                        <Icon
                          size={15}
                          color={isSelected ? colors.brandInk : colors.brandStone}
                          strokeWidth={isSelected ? 2.2 : 1.8}
                        />
                        <Text
                          style={[
                            styles.typeChipText,
                            isSelected && styles.typeChipTextSelected,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Default Address Checkbox Card */}
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isDefault }}
                onPress={() => setIsDefault(!isDefault)}
                style={styles.defaultCard}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    isDefault && styles.checkboxBoxActive,
                  ]}
                >
                  {isDefault && (
                    <Check size={14} color={colors.brandInk} strokeWidth={2.5} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.defaultTitle}>Make this my default address</Text>
                  <Text style={styles.defaultSub}>
                    Used automatically at checkout for faster orders
                  </Text>
                </View>
              </Pressable>
            </ScrollView>

            {/* Bottom Actions */}
            <View
              style={[
                styles.footer,
                { paddingBottom: Math.max(insets.bottom, spacing.md) },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                disabled={mutation.isPending}
                onPress={handleClose}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isEditing ? "Save Changes" : "Save Address"}
                disabled={mutation.isPending}
                onPress={handleSubmit}
                style={({ pressed }) => [
                  styles.submitBtn,
                  mutation.isPending && { opacity: 0.7 },
                  pressed && { opacity: 0.88 },
                ]}
              >
                {mutation.isPending ? (
                  <View style={styles.submitLoadingRow}>
                    <ActivityIndicator size="small" color={colors.brandInk} />
                    <Text style={styles.submitBtnText}>Saving...</Text>
                  </View>
                ) : (
                  <Text style={styles.submitBtnText}>
                    {isEditing ? "Save Changes" : "Save Address"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(22, 20, 17, 0.55)",
    justifyContent: "flex-end",
  },
  scrim: {
    ...StyleSheet.absoluteFill,
  },
  keyboardAvoid: {
    width: "100%",
    maxHeight: "90%",
  },
  sheetContainer: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
    maxHeight: "100%",
  },
  dragHandleContainer: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.amberBorder,
    backgroundColor: colors.brandCream,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
    marginRight: spacing.sm,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.brandAmber,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 17,
    color: colors.foreground,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.brandGray,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(22, 20, 17, 0.05)",
  },
  formScroll: {
    maxHeight: 520,
  },
  formContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  detectLocationBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.brandAmber,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  detectLocationBtnLoading: {
    opacity: 0.75,
  },
  detectLocationIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  detectLocationTextWrap: {
    flex: 1,
  },
  detectLocationTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    color: colors.brandInk,
  },
  detectLocationSubtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.brandInk,
    opacity: 0.85,
    marginTop: 1,
  },
  orDivider: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginVertical: 2,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  orText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10,
    color: colors.brandStone,
    letterSpacing: 1,
  },
  fieldGroup: {
    gap: 5,
  },
  twoColRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  label: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: colors.brandGray,
  },
  required: {
    color: colors.destructive,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.brandWhite,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: typography.fontFamily.regular,
    fontSize: 14,
    color: colors.foreground,
  },
  textarea: {
    minHeight: 74,
    paddingTop: 10,
  },
  inputError: {
    borderColor: colors.destructive,
    backgroundColor: "rgba(180, 35, 24, 0.02)",
  },
  errorText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.destructive,
    marginTop: 2,
  },
  typeRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  typeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.brandWhite,
  },
  typeChipSelected: {
    borderColor: colors.brandAmber,
    backgroundColor: colors.brandAmber,
  },
  typeChipText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.brandGray,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  typeChipTextSelected: {
    fontFamily: typography.fontFamily.bold,
    color: colors.brandInk,
  },
  defaultCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: radius.md,
    backgroundColor: "rgba(243, 239, 230, 0.5)",
    marginTop: spacing.xs,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.brandStone,
    backgroundColor: colors.brandWhite,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxBoxActive: {
    borderColor: colors.brandAmber,
    backgroundColor: colors.brandAmber,
  },
  defaultTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.foreground,
  },
  defaultSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.brandGray,
    marginTop: 1,
  },
  footer: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.brandWhite,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.brandGray,
  },
  submitBtn: {
    flex: 2,
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.brandAmber,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  submitLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  submitBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    color: colors.brandInk,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
