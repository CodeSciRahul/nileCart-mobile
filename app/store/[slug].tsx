import { useLocalSearchParams } from "expo-router";
import { StoreScreen } from "@/features/store/StoreScreen";

export default function StoreRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const resolvedSlug = Array.isArray(slug) ? slug[0] : slug || "";
  return <StoreScreen slug={resolvedSlug} />;
}

