import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { getBanners, getHome, getProducts } from "@/services/productService";
import { getSubCategories } from "@/services/categoryService";
import { getPaymentConfig } from "@/services/checkoutService";
import { AppHeader } from "@/components/layout/AppHeader";
import { ErrorState } from "@/components/ui/EmptyState";
import { HomeAnnouncementBar } from "@/components/home/HomeAnnouncementBar";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { HomeCategoryStrip } from "@/components/home/HomeCategoryStrip";
import { SpecialOffersGrid } from "@/components/home/SpecialOffersGrid";
import { EditorialCampaignBanner } from "@/components/home/EditorialCampaignBanner";
import { TrendingCardsGrid } from "@/components/home/TrendingCardsGrid";
import { HomeProductRail } from "@/components/home/HomeProductRail";
import { ForYouSection, type GenderFilter } from "@/components/home/ForYouSection";
import { HomePerksStrip } from "@/components/home/HomePerksStrip";
import { HomeNotificationsSheet } from "@/components/home/HomeNotificationsSheet";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { PopupCampaignModal } from "@/components/home/PopupCampaignModal";
import { colors, spacing } from "@/theme";
import type { Banner, Category, HomeSection, Product } from "@/types/models";

const FOR_YOU_PAGE_SIZE = 12;

function dedupeProducts(list: Product[]): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const item of list) {
    const id = item?._id || item?.slug;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [dismissedAnnouncementKey, setDismissedAnnouncementKey] = useState<string | null>(null);
  const [dismissedPopupId, setDismissedPopupId] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // "FOR YOU" interactive gender filter & pagination state matching website Products.jsx
  const [activeGender, setActiveGender] = useState<GenderFilter>("all");
  const [extraProducts, setExtraProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [isSwitchingFilter, setIsSwitchingFilter] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreLockRef = useRef(false);

  const homeQuery = useQuery({
    queryKey: queryKeys.home("mobile"),
    queryFn: () => getHome("mobile"),
    staleTime: 30_000,
  });

  const bannersFallbackQuery = useQuery({
    queryKey: queryKeys.banners("mobile"),
    queryFn: () => getBanners("mobile"),
    staleTime: 30_000,
    enabled: Boolean(homeQuery.data) && !(homeQuery.data?.sections?.some((s) => s.type === "hero_banner" && s.data?.banners?.length)),
  });

  const arrivalsQuery = useQuery({
    queryKey: queryKeys.products.list({ limit: FOR_YOU_PAGE_SIZE, page: 1, sort: "-createdAt" }),
    queryFn: () => getProducts({ limit: FOR_YOU_PAGE_SIZE, page: 1, sort: "-createdAt" }),
  });

  const picksQuery = useQuery({
    queryKey: queryKeys.products.list({ limit: 8, sort: "-discountPercent" }),
    queryFn: () => getProducts({ limit: 8, sort: "-discountPercent" }),
  });

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories.subcategories,
    queryFn: getSubCategories,
  });

  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });

  const currency = paymentConfigQuery.data?.currency || "UGX";
  const initialArrivals = useMemo(
    () => (arrivalsQuery.data?.products || []) as Product[],
    [arrivalsQuery.data?.products]
  );

  // Sync initial "FOR YOU" pagination bounds once page-1 feed arrives or refreshes
  useEffect(() => {
    if (activeGender !== "all" || !arrivalsQuery.data) return;
    const pagination = arrivalsQuery.data.pagination;
    const pages = pagination?.pages ?? arrivalsQuery.data.pages ?? 1;
    const total = pagination?.total ?? arrivalsQuery.data.total ?? null;
    if (total != null) setTotalCount(total);
    if (page === 1) {
      setHasMore(pages > 1 || initialArrivals.length >= FOR_YOU_PAGE_SIZE);
    }
  }, [activeGender, arrivalsQuery.data, initialArrivals.length, page]);

  const sections = useMemo(
    () => (Array.isArray(homeQuery.data?.sections) ? homeQuery.data.sections : []) as HomeSection[],
    [homeQuery.data?.sections]
  );

  const findSection = useCallback(
    (key?: string | null, type?: string | null) =>
      (key ? sections.find((s) => s.key === key) : undefined) ||
      (type ? sections.find((s) => s.type === type) : undefined),
    [sections]
  );

  const heroSection = findSection("hero-main", "hero_banner");
  const categoriesSection = findSection("categories-highlight", "category_highlights");
  const specialOffersSection = findSection("special-offers", "special_offers");
  const bestsellersSection =
    findSection("bestsellers-banner") ||
    findSection("bestsellers", "promotional_campaign");
  const trendingSection =
    findSection("trending-now", "trending_cards") ||
    findSection(null, "trending_cards");
  const newArrivalsSection =
    findSection("new-arrivals-banner") ||
    findSection("new-arrivals");
  const clearanceSection =
    findSection("clearance-sale-banner") ||
    findSection("clearance-sale");
  const forYouSection =
    findSection("for-you", "recommended_products") ||
    findSection("top-picks", "recommended_products");
  const topPicksSection =
    sections.find(
      (s) =>
        s.key !== forYouSection?.key &&
        s.type === "recommended_products" &&
        (s.data?.products?.length || 0) > 0
    ) || findSection("top-picks");
  const brandStatementSection =
    findSection("brand-statement", "custom_marketing") ||
    findSection(null, "custom_marketing");
  const flashSaleSection = findSection(null, "flash_sale");
  const featuredCollectionSection = findSection(null, "featured_collection");

  const heroBanners = useMemo(() => {
    const fromSection = heroSection?.data?.banners || [];
    if (fromSection.length > 0) return fromSection as Banner[];
    return (bannersFallbackQuery.data?.banners || []) as Banner[];
  }, [bannersFallbackQuery.data?.banners, heroSection?.data?.banners]);

  const categories = useMemo(() => {
    const cmsCats = categoriesSection?.data?.categories || [];
    if (cmsCats.length > 0) return cmsCats;
    return ((categoriesQuery.data?.categories || []) as Category[]).slice(0, 10);
  }, [categoriesQuery.data?.categories, categoriesSection?.data?.categories]);

  const topPicksProducts = useMemo(() => {
    const cmsProducts = topPicksSection?.data?.products || [];
    if (cmsProducts.length > 0) return cmsProducts as Product[];
    return (picksQuery.data?.products || []) as Product[];
  }, [picksQuery.data?.products, topPicksSection?.data?.products]);

  const flashSaleProducts = (flashSaleSection?.data?.flashSale?.products || []) as Product[];
  const featuredCollectionProducts = (featuredCollectionSection?.data?.collection?.products || []) as Product[];

  const baseForYouProducts = useMemo(() => {
    if (initialArrivals.length > 0) return initialArrivals;
    return (forYouSection?.data?.products || []) as Product[];
  }, [forYouSection?.data?.products, initialArrivals]);

  const displayedForYouProducts = useMemo(() => {
    if (activeGender === "all") {
      return extraProducts.length > 0
        ? dedupeProducts([...baseForYouProducts, ...extraProducts])
        : baseForYouProducts;
    }
    return filteredProducts ?? [];
  }, [activeGender, baseForYouProducts, extraProducts, filteredProducts]);

  const handleGenderChange = useCallback(
    async (nextGender: GenderFilter) => {
      if (nextGender === activeGender) return;
      setActiveGender(nextGender);
      setPage(1);

      if (nextGender === "all") {
        setFilteredProducts(null);
        setExtraProducts([]);
        const pages = arrivalsQuery.data?.pagination?.pages ?? arrivalsQuery.data?.pages ?? 1;
        const total = arrivalsQuery.data?.pagination?.total ?? arrivalsQuery.data?.total ?? null;
        setTotalCount(total);
        setHasMore(pages > 1 || baseForYouProducts.length >= FOR_YOU_PAGE_SIZE);
        return;
      }

      setIsSwitchingFilter(true);
      setHasMore(true);

      try {
        const res = await getProducts({
          gender: nextGender,
          limit: FOR_YOU_PAGE_SIZE,
          page: 1,
          sort: "-createdAt",
        });
        const items = Array.isArray(res?.products) ? res.products : [];
        const totalPages = res?.pagination?.pages ?? res?.pages ?? 1;
        const total = res?.pagination?.total ?? res?.total ?? null;
        setFilteredProducts(items);
        setTotalCount(total);
        setHasMore(items.length >= FOR_YOU_PAGE_SIZE && totalPages > 1);
      } catch {
        setFilteredProducts([]);
        setHasMore(false);
      } finally {
        setIsSwitchingFilter(false);
      }
    },
    [activeGender, arrivalsQuery.data, baseForYouProducts.length]
  );

  const handleLoadMore = useCallback(async () => {
    if (
      loadMoreLockRef.current ||
      isLoadingMore ||
      isSwitchingFilter ||
      !hasMore
    ) {
      return;
    }

    loadMoreLockRef.current = true;
    setIsLoadingMore(true);
    const nextPage = page + 1;

    try {
      const params: Record<string, string | number | boolean> = {
        limit: FOR_YOU_PAGE_SIZE,
        page: nextPage,
        sort: "-createdAt",
      };
      if (activeGender !== "all") {
        params.gender = activeGender;
      }

      const res = await getProducts(params);
      const newItems = Array.isArray(res?.products) ? res.products : [];

      if (newItems.length === 0) {
        setHasMore(false);
      } else {
        if (activeGender === "all") {
          setExtraProducts((prev) =>
            dedupeProducts([...prev, ...newItems]).filter(
              (item) =>
                !baseForYouProducts.some(
                  (baseItem) => (baseItem._id || baseItem.slug) === (item._id || item.slug)
                )
            )
          );
        } else {
          setFilteredProducts((prev) => dedupeProducts([...(prev || []), ...newItems]));
        }

        setPage(nextPage);
        const totalPages = res?.pagination?.pages ?? res?.pages ?? 1;
        const total = res?.pagination?.total ?? res?.total ?? null;
        if (total != null) setTotalCount(total);
        if (nextPage >= totalPages || newItems.length < FOR_YOU_PAGE_SIZE) {
          setHasMore(false);
        }
      }
    } catch {
      // Preserve current items silently; user can retry via Load More button
    } finally {
      setIsLoadingMore(false);
      loadMoreLockRef.current = false;
    }
  }, [activeGender, baseForYouProducts, hasMore, isLoadingMore, isSwitchingFilter, page]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 380) {
        handleLoadMore();
      }
    },
    [handleLoadMore]
  );

  const handleRefresh = useCallback(() => {
    setPage(1);
    setExtraProducts([]);
    if (activeGender !== "all") {
      setActiveGender("all");
      setFilteredProducts(null);
    }
    homeQuery.refetch();
    if (bannersFallbackQuery.isEnabled) {
      bannersFallbackQuery.refetch();
    }
    arrivalsQuery.refetch();
    picksQuery.refetch();
    categoriesQuery.refetch();
  }, [activeGender, arrivalsQuery, bannersFallbackQuery, categoriesQuery, homeQuery, picksQuery]);

  const refreshing =
    homeQuery.isRefetching ||
    arrivalsQuery.isRefetching ||
    picksQuery.isRefetching ||
    categoriesQuery.isRefetching;

  const isColdLoading =
    homeQuery.isLoading && !homeQuery.data && arrivalsQuery.isLoading;

  const hasFatalError =
    homeQuery.isError &&
    !homeQuery.data &&
    arrivalsQuery.isError &&
    !arrivalsQuery.data;

  const announcement = homeQuery.data?.announcement;
  const announcementKey = announcement?._id || announcement?.message || "default";
  const showAnnouncement =
    announcement?.dismissible === false ||
    dismissedAnnouncementKey !== announcementKey;

  const popup = homeQuery.data?.popup;
  const popupKey = popup?._id || popup?.key || "home-popup";
  const showPopup = Boolean(popup) && dismissedPopupId !== popupKey;

  return (
    <View style={styles.screen}>
      {showAnnouncement ? (
        <HomeAnnouncementBar
          message={announcement?.message}
          dismissible={Boolean(announcement?.dismissible)}
          onDismiss={() => setDismissedAnnouncementKey(announcementKey)}
        />
      ) : null}

      <AppHeader
        showNotifications
        hasNotificationDot={Boolean(announcement?.message) || flashSaleProducts.length > 0}
        onNotificationsPress={() => setNotificationsOpen(true)}
      />

      {isColdLoading ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          <HomeSkeleton />
        </ScrollView>
      ) : hasFatalError ? (
        <ErrorState
          title="Could not load storefront"
          description="Check your connection and pull down or tap retry."
          onRetry={handleRefresh}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={200}
          removeClippedSubviews={Platform.OS === "android"}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.brandInk}
              onRefresh={handleRefresh}
            />
          }
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing["3xl"] },
          ]}
        >
          {/* 1. Hero Campaign Showcase & Black Day Sale Member Strip */}
          <HeroCarousel banners={heroBanners} section={heroSection} />

          {/* 2. Shop by Category & Department Navigation Strip */}
          {categoriesSection?.isActive !== false ? (
            <HomeCategoryStrip
              title={categoriesSection?.title || "Shop by Category"}
              subtitle={categoriesSection?.subtitle}
              categories={categories}
            />
          ) : null}

          {/* 3. Special Offers (Price-Point Editorial Grid) */}
          <SpecialOffersGrid section={specialOffersSection} />

          {/* 4. Best Sellers Full-Width Banner */}
          <EditorialCampaignBanner section={bestsellersSection} variant="bestsellers" />

          {/* 5. Trending Now Editorial Cards */}
          <TrendingCardsGrid section={trendingSection} />

          {/* 6. Flash Sale Rail (when backend populates an active flash sale) */}
          {flashSaleProducts.length > 0 ? (
            <HomeProductRail
              title={
                flashSaleSection?.data?.flashSale?.title ||
                flashSaleSection?.title ||
                "Flash Sale"
              }
              subtitle={
                flashSaleSection?.data?.flashSale?.subtitle ||
                flashSaleSection?.subtitle
              }
              badgeText="LIMITED DROP"
              ctaHref={flashSaleSection?.ctaLink || "/shop/all"}
              products={flashSaleProducts}
              currency={currency}
            />
          ) : null}

          {/* 7. Featured Collection Rail (when backend populates a collection) */}
          {featuredCollectionProducts.length > 0 ? (
            <HomeProductRail
              title={
                featuredCollectionSection?.data?.collection?.title ||
                featuredCollectionSection?.data?.collection?.name ||
                featuredCollectionSection?.title ||
                "Featured Collection"
              }
              subtitle={featuredCollectionSection?.subtitle}
              ctaHref="/shop/all"
              products={featuredCollectionProducts}
              currency={currency}
            />
          ) : null}

          {/* 8. New Arrivals Full-Width Banner */}
          <EditorialCampaignBanner section={newArrivalsSection} variant="new_arrivals" />

          {/* 9. Top Picks / Discounts Rail */}
          {topPicksProducts.length > 0 ? (
            <HomeProductRail
              title={topPicksSection?.title || "Top Picks You'll Love"}
              subtitle={topPicksSection?.subtitle || "High-value picks from the live catalog"}
              ctaLabel="Shop Offers"
              ctaHref={topPicksSection?.ctaLink || "/shop/all"}
              products={topPicksProducts}
              currency={currency}
            />
          ) : null}

          {/* 10. Last Chances Clearance Sale Banner */}
          <EditorialCampaignBanner section={clearanceSection} variant="clearance" />

          {/* 11. FOR YOU Curated Product Grid with Gender Switcher & Pagination */}
          <ForYouSection
            title={forYouSection?.title || "FOR YOU"}
            eyebrow={forYouSection?.subtitle}
            products={displayedForYouProducts}
            currency={currency}
            activeGender={activeGender}
            onSelectGender={handleGenderChange}
            isSwitchingFilter={isSwitchingFilter}
            isLoadingMore={isLoadingMore}
            hasMore={hasMore}
            totalCount={totalCount}
            onLoadMore={handleLoadMore}
          />

          {/* 12. Brand Statement Banner */}
          <EditorialCampaignBanner section={brandStatementSection} variant="statement" />

          {/* 13. Customer Trust Perks Strip */}
          <HomePerksStrip />
        </ScrollView>
      )}

      <PopupCampaignModal
        popup={popup}
        visible={showPopup}
        onDismiss={() => setDismissedPopupId(popupKey)}
      />

      <HomeNotificationsSheet
        visible={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        announcementMessage={announcement?.message}
        hasFlashSale={flashSaleProducts.length > 0}
        flashSaleTitle={
          flashSaleSection?.data?.flashSale?.title || flashSaleSection?.title
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    gap: spacing.lg,
    paddingBottom: spacing["4xl"],
  },
});
