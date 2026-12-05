import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProductDetailScreen } from "@/features/products/ProductDetailScreen";
import { colors } from "@/theme";

export default function ProductRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const resolvedSlug = Array.isArray(slug) ? slug[0] : slug || "";

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ProductDetailScreen slug={resolvedSlug} />
    </SafeAreaView>
  );
}
