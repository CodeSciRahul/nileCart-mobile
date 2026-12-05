import { useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  HelpCircle,
  Mail,
  MapPin,
  Package,
  Phone,
  Shield,
  Tag,
  User,
} from "lucide-react-native";
import { colors, radius, spacing, textStyles, typography } from "@/theme";

const TOPICS: Array<{
  title: string;
  body: string;
  href: Href;
  icon: typeof Package;
}> = [
  {
    title: "Track an order",
    body: "Sign in to view live order status and delivery updates.",
    href: "/account/orders",
    icon: Package,
  },
  {
    title: "Manage addresses",
    body: "Add, edit, or set default shipping addresses for checkout.",
    href: "/account/addresses",
    icon: MapPin,
  },
  {
    title: "Coupons & offers",
    body: "See promo codes available on your account.",
    href: "/account/coupons" as Href,
    icon: Tag,
  },
  {
    title: "Account & security",
    body: "Update your profile, password, or account preferences.",
    href: "/account/profile",
    icon: User,
  },
];

const FAQS = [
  {
    q: "How long does shipping take?",
    a: "Orders are dispatched within 24 hours. Metro and express areas typically arrive within 2–3 business days, while standard regions deliver within 4–5 business days.",
  },
  {
    q: "What is your return & refund policy?",
    a: "Nilescart offers a hassle-free 7-day return & exchange policy on unused items with original tags intact. Prepaid online refunds are returned automatically to your original payment method.",
  },
  {
    q: "When can I cancel an order?",
    a: "Cash on Delivery orders can be cancelled before shipment directly from Order Details. Pending online orders that fail or are cancelled automatically release reserved stock.",
  },
  {
    q: "Are online payments secure?",
    a: "Yes. Online card, mobile money, and bank transfer payments are processed over encrypted Flutterwave checkout sessions and verified authoritatively by our server before confirmation.",
  },
  {
    q: "How do I receive order notifications?",
    a: "Order placement, payment confirmation, retry reminders, and delivery status updates are sent directly to your registered account email.",
  },
];

export default function HelpRoute() {
  const insets = useSafeAreaInsets();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openPolicy, setOpenPolicy] = useState<"privacy" | "terms" | null>(null);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing["2xl"] },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.kicker}>Support</Text>
      <Text style={styles.heading}>Help & Contact</Text>
      <Text style={styles.lead}>
        Answers, customer support, and store policies — wired directly to your
        orders, addresses, and account tools.
      </Text>

      {/* Quick Account Links */}
      <View style={styles.topicsGrid}>
        {TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <Pressable
              key={topic.title}
              onPress={() => router.push(topic.href)}
              style={styles.topicCard}
            >
              <View style={styles.topicTop}>
                <View style={styles.topicIcon}>
                  <Icon size={16} color={colors.foreground} />
                </View>
                <ChevronRight size={15} color={colors.textSecondary} />
              </View>
              <Text style={styles.topicTitle}>{topic.title}</Text>
              <Text style={styles.topicBody}>{topic.body}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Contact Channels */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Contact Support</Text>
        <Text style={styles.sectionSub}>
          Reach our care team anytime for order, shipping, or payment questions.
        </Text>

        <View style={styles.contactButtons}>
          <Pressable
            onPress={() => void Linking.openURL("mailto:support@nilescart.com")}
            style={styles.contactRow}
          >
            <Mail size={16} color={colors.brandAmber} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>Email Support</Text>
              <Text style={styles.contactVal}>support@nilescart.com</Text>
            </View>
            <ChevronRight size={16} color={colors.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() => void Linking.openURL("tel:18001234567")}
            style={styles.contactRow}
          >
            <Phone size={16} color={colors.brandAmber} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>Customer Care Line</Text>
              <Text style={styles.contactVal}>1800-123-4567</Text>
            </View>
            <ChevronRight size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      {/* FAQs */}
      <View style={styles.card}>
        <View style={styles.faqHeaderRow}>
          <HelpCircle size={17} color={colors.foreground} />
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        </View>

        {FAQS.map((item, idx) => {
          const expanded = openFaq === idx;
          return (
            <View
              key={item.q}
              style={[
                styles.faqItem,
                idx === FAQS.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <Pressable
                onPress={() => setOpenFaq(expanded ? null : idx)}
                style={styles.faqQuestionRow}
              >
                <Text style={styles.faqQuestion}>{item.q}</Text>
                {expanded ? (
                  <ChevronUp size={16} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={16} color={colors.textSecondary} />
                )}
              </Pressable>
              {expanded ? (
                <Text style={styles.faqAnswer}>{item.a}</Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Policies: Privacy Policy & Terms */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Legal & Store Policies</Text>

        <Pressable
          onPress={() =>
            setOpenPolicy((p) => (p === "privacy" ? null : "privacy"))
          }
          style={styles.policyRow}
        >
          <Shield size={16} color={colors.foreground} />
          <Text style={styles.policyTitle}>Privacy Policy</Text>
          {openPolicy === "privacy" ? (
            <ChevronUp size={16} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={16} color={colors.textSecondary} />
          )}
        </Pressable>
        {openPolicy === "privacy" ? (
          <Text style={styles.policyBody}>
            Nilescart collects only the account, shipping address, and order details necessary to fulfill purchases, verify payments, and send order status updates. Sensitive payment processing is handled by encrypted payment providers, and authentication tokens remain stored securely on your device. You may deactivate your account anytime under Account → Delete Account.
          </Text>
        ) : null}

        <Pressable
          onPress={() => setOpenPolicy((p) => (p === "terms" ? null : "terms"))}
          style={[styles.policyRow, { borderBottomWidth: 0 }]}
        >
          <FileText size={16} color={colors.foreground} />
          <Text style={styles.policyTitle}>Terms & Conditions</Text>
          {openPolicy === "terms" ? (
            <ChevronUp size={16} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={16} color={colors.textSecondary} />
          )}
        </Pressable>
        {openPolicy === "terms" ? (
          <Text style={styles.policyBody}>
            All listed prices include applicable taxes unless noted otherwise. Product availability and coupon eligibility are validated by the backend server at checkout. Unused items with intact tags qualify for 7-day easy returns. By placing an order on Nilescart, you agree to fair use and verified payment terms.
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  kicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2,
  },
  heading: { ...textStyles.sectionTitle },
  lead: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.xs,
  },
  topicsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  topicCard: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  topicTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topicIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  topicTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13.5,
    color: colors.foreground,
    marginTop: 2,
  },
  topicBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 15.5,
    color: colors.foreground,
  },
  sectionSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  contactButtons: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  contactLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  contactVal: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  faqHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  faqItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm + 2,
  },
  faqQuestionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  faqQuestion: {
    flex: 1,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  faqAnswer: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textSecondary,
    marginTop: spacing.xs + 2,
  },
  policyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  policyTitle: {
    flex: 1,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  policyBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textSecondary,
    paddingBottom: spacing.sm,
  },
});

