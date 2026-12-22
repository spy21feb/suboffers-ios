import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  useGetCategories,
  useGetCities,
  useGetFeaturedOffers,
  useGetHeroSlides,
  useGetListings,
  useGetTags,
} from '@workspace/api-client-react';
import {
  ActionButton,
  AppHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  OfferCard,
  Screen,
  SectionHeading,
  TagFilter,
} from '@/components/AppUI';
import { CategoryArtwork } from '@/components/CategoryIcons';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Category, City, HeroSlide, Offer, OfferTag } from '@/lib/models';
import {
  buildFeaturedFilters,
  buildListingFilters,
  buildTagFilters,
  reconcileSelectedTag,
} from '@/lib/tag-filters';

const nepokidLogo = require('../../assets/images/nepokid.png');
const ROTATING_WORDS = ['Mobile', 'Cakes', 'Travels', 'Dining', 'Shopping', 'Hotels'];
const PREMIUM_BENEFITS = [
  'Get a minimum 5% discount on all selected stores',
  'Get 5 complimentary ₹100 vouchers to redeem at selected outlets',
  'Get a neckband worth ₹1,000 free with this plan',
  '12 months validity from activation date',
];

export default function BrowseScreen() {
  const colors = useColors();
  const { cityId, setCityId, user } = useAppContext();
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null);
  const [tagResetNotice, setTagResetNotice] = useState<string | null>(null);
  const [listView, setListView] = useState<'list' | 'grid'>('list');
  const [rotatingWordIndex, setRotatingWordIndex] = useState(0);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);

  const heroCardWidth = Math.min(Dimensions.get('window').width - 48, 360);

  const cityQuery = useGetCities({ query: { staleTime: 60 * 60 * 1000 } });
  const categoryQuery = useGetCategories({ query: { staleTime: 60 * 60 * 1000 } });
  const heroQuery = useGetHeroSlides(
    cityId ? { city_id: Number(cityId) } : undefined,
    { query: { staleTime: 5 * 60 * 1000 } },
  );
  const tagsQuery = useGetTags(buildTagFilters(cityId, selectedCategory), {
    query: { staleTime: 5 * 60 * 1000 },
  });
  const featuredQuery = useGetFeaturedOffers(
    buildFeaturedFilters(cityId, selectedTagId),
  );
  const offersQuery = useGetListings(
    buildListingFilters({ cityId, category: selectedCategory, tagId: selectedTagId, search }),
    { query: { placeholderData: (previous) => previous } },
  );

  const cities = apiData<{ cities?: City[] }>(cityQuery.data)?.cities ?? [];
  const categories =
    apiData<{ categories?: Category[] }>(categoryQuery.data)?.categories ?? [];
  const heroSlides =
    apiData<{ slides?: HeroSlide[] }>(heroQuery.data)?.slides ?? [];
  const availableTags =
    apiData<{ tags?: OfferTag[] }>(tagsQuery.data)?.tags ?? [];
  const featured =
    apiData<{ listings?: Offer[] }>(featuredQuery.data)?.listings ?? [];
  const listings = apiData<{ listings?: Offer[] }>(offersQuery.data)?.listings ?? [];
  const selectedCity = cities.find((city) => String(city.id) === cityId);

  const categoryItems = useMemo(
    () => [
      { key: '__all__', label: 'All Offers' },
      ...categories,
    ],
    [categories],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setRotatingWordIndex((current) => (current + 1) % ROTATING_WORDS.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!tagsQuery.isSuccess || selectedTagId === null) return;
    const result = reconcileSelectedTag(selectedTagId, availableTags);
    if (result.invalidated) {
      setSelectedTagId(result.selectedTagId);
      setTagResetNotice('That tag is unavailable for this city or category. Showing all tags.');
    }
  }, [availableTags, selectedTagId, tagsQuery.isSuccess]);

  const handleSearchChange = (text: string) => {
    setSearchText(text);
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      setSearch('');
    } else if (trimmed.length >= 4) {
      setSearch(trimmed);
    }
  };

  const applySearch = () => {
    const trimmed = searchText.trim();
    setSearch(trimmed);
    void Haptics.selectionAsync();
  };

  const chooseCity = async (city: City | null) => {
    const nextCityId = city ? String(city.id) : null;
    if (nextCityId !== cityId) {
      setTagResetNotice(
        selectedTagId !== null ? 'Tag filter cleared after changing city.' : null,
      );
      setSelectedTagId(null);
    }
    await setCityId(city ? String(city.id) : null);
    setCityPickerOpen(false);
    void Haptics.selectionAsync();
  };

  const chooseCategory = (categoryKey: string | null) => {
    void Haptics.selectionAsync();
    router.push({
      pathname: '/category/[key]',
      params: { key: categoryKey ?? 'all' },
    });
  };

  const chooseTag = (tagId: number | null) => {
    void Haptics.selectionAsync();
    const matchedTag =
      tagId !== null
        ? availableTags.find((tag) => Number(tag.id) === tagId)
        : undefined;
    router.push({
      pathname: '/tags',
      params:
        tagId !== null
          ? { tagId: String(tagId), ...(matchedTag?.name ? { tagName: matchedTag.name } : {}) }
          : {},
    });
  };

  const handleHeroScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (heroCardWidth + 12));
    if (index >= 0 && index < heroSlides.length) {
      setActiveHeroIndex(index);
    }
  };

  const selectNearestCity = async (latitude: number, longitude: number) => {
    const locatedCities = cities.filter(
      (city) => city.latitude != null && city.longitude != null,
    );
    if (!locatedCities.length) {
      Alert.alert(
        'Choose your city',
        'Your current city is not mapped yet. Please select one from the list.',
      );
      return;
    }
    const distanceKm = (city: City) => {
      const radians = (degrees: number) => (degrees * Math.PI) / 180;
      const latitudeDelta = radians(Number(city.latitude) - latitude);
      const longitudeDelta = radians(Number(city.longitude) - longitude);
      const haversine =
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(radians(latitude)) *
          Math.cos(radians(Number(city.latitude))) *
          Math.sin(longitudeDelta / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    };
    const nearest = locatedCities.reduce((best, city) =>
      distanceKm(city) < distanceKm(best) ? city : best,
    );
    if (distanceKm(nearest) > Number(nearest.coverage_radius_km ?? 25)) {
      Alert.alert(
        'Choose your city',
        'There are no mapped SubOffers cities near you yet. Please select a city manually.',
      );
      return;
    }
    await chooseCity(nearest);
  };

  const useCurrentLocation = async () => {
    if (Platform.OS === 'web') {
      if (!navigator.geolocation) {
        Alert.alert('Location unavailable', 'Choose a city manually to see local offers.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => void selectNearestCity(coords.latitude, coords.longitude),
        () => Alert.alert('Location not enabled', 'Choose a city manually to see local offers.'),
        { enableHighAccuracy: false, timeout: 10000 },
      );
      return;
    }
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Location not enabled', 'Choose a city manually to see local offers.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await selectNearestCity(position.coords.latitude, position.coords.longitude);
    } catch {
      Alert.alert('Could not find your location', 'You can still select a city manually.');
    }
  };

  const refresh = () =>
    Promise.all([
      cityQuery.refetch(),
      categoryQuery.refetch(),
      heroQuery.refetch(),
      tagsQuery.refetch(),
      featuredQuery.refetch(),
      offersQuery.refetch(),
    ]);

  const listingRows = useMemo(() => {
    const rows: Offer[][] = [];
    for (let i = 0; i < listings.length; i += 2) {
      rows.push(listings.slice(i, i + 2));
    }
    return rows;
  }, [listings]);

  return (
    <Screen refreshing={offersQuery.isRefetching} onRefresh={() => void refresh()}>
      {/* Visitor city header. Business accounts use the shared brand-only header. */}
      {user?.role !== 'business' ? (
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <View style={styles.brandRow}>
          <Image
            source={nepokidLogo}
            contentFit="contain"
            style={styles.brandLogo}
            accessibilityLabel="SubOffers mascot"
          />
          <View style={styles.brandCopy}>
            <Text style={[styles.brandTitle, { color: colors.primary }]}>SubOffers</Text>
            <Text style={[styles.brandTagline, { color: colors.mutedForeground }]}>
              CELEBRATE LIFE
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose city"
          testID="city-picker-open"
          onPress={() => setCityPickerOpen(true)}
          style={({ pressed }) => [
            styles.locationTrigger,
            { opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <View style={styles.locationCopy}>
            <Text style={[styles.locationLabel, { color: colors.mutedForeground }]}>
              Browsing in
            </Text>
            <Text
              style={[styles.locationCity, { color: colors.foreground }]}
              numberOfLines={1}
            >
              {selectedCity?.name ?? 'All cities'}
            </Text>
          </View>
          <View style={styles.locationPin}>
            <Ionicons name="location-outline" size={21} color={colors.primary} />
          </View>
        </Pressable>
        </View>
      ) : null}

      {/* Clean Search Bar */}
      <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="search" size={18} color={colors.mutedForeground} />
        <TextInput
          value={searchText}
          onChangeText={handleSearchChange}
          onSubmitEditing={applySearch}
          returnKeyType="search"
          placeholder="Search offers (4+ characters)"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Search offers"
          testID="offer-search-input"
          style={[styles.searchInput, { color: colors.foreground }]}
        />
        {searchText.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => {
              setSearchText('');
              setSearch('');
            }}
          >
            <Feather name="x-circle" size={18} color={colors.mutedForeground} />
          </Pressable>
        ) : null}
      </View>

      {/* Centered Discover Hero Heading + Dashed Tag Chips */}
      <View style={styles.discoverHeader}>
        <Text style={[styles.discoverEyebrow, { color: colors.primary }]}>Discover</Text>
        <Text style={[styles.discoverTitle, { color: colors.foreground }]}>
          <Text style={[styles.discoverRotatingWord, { color: colors.primary }]}>
            {ROTATING_WORDS[rotatingWordIndex]}
          </Text>{' '}
          Offers Around the Clock
        </Text>
      </View>

      <View style={styles.tagSection}>
        <TagFilter
          tags={availableTags}
          selectedTagId={selectedTagId}
          loading={tagsQuery.isLoading}
          error={tagsQuery.isError}
          onSelect={chooseTag}
          onRetry={() => void tagsQuery.refetch()}
        />
        {tagResetNotice ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.tagResetNotice, { color: colors.mutedForeground }]}
          >
            {tagResetNotice}
          </Text>
        ) : null}
      </View>

      {/* Live Admin-Managed Hero Carousel */}
      {heroSlides.length > 0 ? (
        <View style={styles.heroSection}>
          <FlatList
            data={heroSlides}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={heroCardWidth + 12}
            snapToAlignment="start"
            onMomentumScrollEnd={handleHeroScroll}
            keyExtractor={(item, index) => `hero-${item.id ?? item.hero_setting_id ?? index}`}
            contentContainerStyle={styles.heroList}
            renderItem={({ item }) => {
              const hasListing = Number(item.id) > 0;
              return (
                <Pressable
                  accessibilityRole={hasListing ? 'button' : 'none'}
                  accessibilityLabel={item.listing_title ?? 'Featured highlight'}
                  disabled={!hasListing}
                  onPress={() => {
                    if (hasListing) {
                      router.push({
                        pathname: '/listing/[id]',
                        params: { id: String(item.id) },
                      });
                    }
                  }}
                  style={({ pressed }) => [
                    styles.heroCard,
                    {
                      width: heroCardWidth,
                      backgroundColor: colors.heroCardBg,
                      borderColor: colors.heroCardBorder,
                      opacity: pressed && hasListing ? 0.92 : 1,
                    },
                  ]}
                >
                  <View style={styles.heroTop}>
                    {item.badge1_text ? (
                      <View style={[styles.heroBadge, { backgroundColor: colors.heroBadgeBg }]}>
                        <Text
                          style={[styles.heroBadgeText, { color: colors.heroBadgeText }]}
                          numberOfLines={1}
                        >
                          {item.badge1_text}
                        </Text>
                      </View>
                    ) : null}
                    {item.listing_title ? (
                      <Text
                        style={[styles.heroTitle, { color: colors.foreground }]}
                        numberOfLines={2}
                      >
                        {item.listing_title}
                      </Text>
                    ) : null}
                    {item.listing_description ? (
                      <Text
                        style={[styles.heroSubtitle, { color: colors.mutedForeground }]}
                        numberOfLines={2}
                      >
                        {item.listing_description}
                      </Text>
                    ) : null}
                  </View>

                  {item.image_url ? (
                    <View style={styles.heroImageWrap}>
                      <Image
                        source={{ uri: item.image_url }}
                        contentFit="cover"
                        transition={200}
                        style={styles.heroImage}
                      />
                      {item.badge2_text ? (
                        <View style={styles.heroBottomBadge}>
                          <Text style={styles.heroBottomBadgeText} numberOfLines={1}>
                            {item.badge2_text}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {hasListing ? (
                    <View style={styles.heroFooter}>
                      <Text style={[styles.heroCta, { color: colors.primary }]}>
                        Grab this offer
                      </Text>
                      <Feather name="arrow-right" size={14} color={colors.primary} />
                    </View>
                  ) : null}
                </Pressable>
              );
            }}
          />
          {heroSlides.length > 1 ? (
            <View style={styles.heroDots}>
              {heroSlides.map((_, index) => (
                <View
                  key={`dot-${index}`}
                  style={[
                    styles.heroDot,
                    {
                      width: index === activeHeroIndex ? 20 : 6,
                      backgroundColor:
                        index === activeHeroIndex ? colors.primary : colors.border,
                    },
                  ]}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Explore Categories — Attractive Transparent Icons */}
      {categoryQuery.isLoading ? (
        <LoadingState label="Finding categories…" />
      ) : categories.length ? (
        <View style={styles.categorySection}>
          <SectionHeading title="Explore categories" />
          <FlatList
            data={categoryItems}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEnabled={categoryItems.length > 0}
            keyExtractor={(item) => item.key}
            contentContainerStyle={styles.categoryList}
            renderItem={({ item }) => {
              const isAll = item.key === '__all__';
              const isSelected = isAll
                ? selectedCategory === null
                : selectedCategory === item.key;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isAll ? 'Browse all categories' : `Browse ${item.label}`}
                  accessibilityState={{ selected: isSelected }}
                  testID={isAll ? 'category-all' : `category-${item.key}`}
                  onPress={() => chooseCategory(isAll ? null : item.key)}
                  style={({ pressed }) => [
                    styles.categoryItem,
                    {
                      opacity: pressed ? 0.72 : 1,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.categoryIconRing,
                      {
                        backgroundColor: 'transparent',
                        borderColor: colors.primary,
                        borderWidth: 2,
                      },
                    ]}
                  >
                    <CategoryArtwork
                      categoryKey={isAll ? 'all' : item.key}
                      size={44}
                    />
                  </View>
                  <Text
                    style={[
                      styles.categoryLabel,
                      {
                        color: isSelected ? colors.primary : colors.foreground,
                        fontFamily: isSelected ? 'Poppins_700Bold' : 'Poppins_600SemiBold',
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      ) : null}

      {/* Good Things Nearby — with Grid / List View Toggle */}
      <View style={styles.offersSection}>
        <SectionHeading
          eyebrow={search ? 'Results' : 'Discover'}
          title={search ? 'Search results' : 'Good things nearby'}
          action={
            <View
              style={[
                styles.viewToggle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Grid view"
                accessibilityState={{ selected: listView === 'grid' }}
                onPress={() => {
                  setListView('grid');
                  void Haptics.selectionAsync();
                }}
                style={[
                  styles.viewToggleBtn,
                  listView === 'grid' ? { backgroundColor: colors.toggleActiveBg } : null,
                ]}
              >
                <Feather
                  name="grid"
                  size={15}
                  color={listView === 'grid' ? colors.toggleActiveText : colors.mutedForeground}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="List view"
                accessibilityState={{ selected: listView === 'list' }}
                onPress={() => {
                  setListView('list');
                  void Haptics.selectionAsync();
                }}
                style={[
                  styles.viewToggleBtn,
                  listView === 'list' ? { backgroundColor: colors.toggleActiveBg } : null,
                ]}
              >
                <Feather
                  name="list"
                  size={15}
                  color={listView === 'list' ? colors.toggleActiveText : colors.mutedForeground}
                />
              </Pressable>
            </View>
          }
        />

        {offersQuery.isFetching && !offersQuery.isLoading ? (
          <View style={styles.offersLoading} accessibilityLiveRegion="polite">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.tagFilterNotice, { color: colors.mutedForeground }]}>
              Updating offers…
            </Text>
          </View>
        ) : null}

        {offersQuery.isLoading ? (
          <LoadingState />
        ) : offersQuery.isError ? (
          <ErrorState
            message={
              offersQuery.error instanceof Error
                ? offersQuery.error.message
                : 'Please check your connection.'
            }
            onRetry={() => void offersQuery.refetch()}
          />
        ) : listings.length ? (
          listView === 'grid' ? (
            <View style={styles.offerGrid}>
              {listingRows.map((row, rowIndex) => (
                <View key={`row-${rowIndex}`} style={styles.offerGridRow}>
                  {row.map((offer) => (
                    <View key={offer.id} style={styles.offerGridCell}>
                      <OfferCard
                        offer={offer}
                        compact
                        onPress={() =>
                          router.push({
                            pathname: '/listing/[id]',
                            params: { id: String(offer.id) },
                          })
                        }
                      />
                    </View>
                  ))}
                  {row.length === 1 ? <View style={styles.offerGridCell} /> : null}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.offerList}>
              {listings.map((offer) => (
                <OfferCard
                  key={offer.id}
                  offer={offer}
                  onPress={() =>
                    router.push({
                      pathname: '/listing/[id]',
                      params: { id: String(offer.id) },
                    })
                  }
                />
              ))}
            </View>
          )
        ) : (
          <EmptyState
            title="No offers found"
            message={
              search
                ? selectedTagId !== null
                  ? 'Try another search or select All tags to see more results.'
                  : 'Try a different search or clear your filters.'
                : selectedTagId !== null
                  ? 'No offers match this tag. Choose All tags or another city.'
                  : selectedCategory
                    ? 'Try another category or city to find more offers.'
                    : 'Choose another city to find more local deals.'
            }
            icon="tag"
          />
        )}
      </View>

      {/* What's Trending Now (Featured Carousel) */}
      {featured.length ? (
        <View style={styles.featuredSection}>
          <SectionHeading
            eyebrow="Your neighborhood board"
            title="What’s Trending Now"
          />
          <FlatList
            data={featured.slice(0, 8)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => `featured-${item.id}`}
            contentContainerStyle={styles.featuredList}
            renderItem={({ item }) => (
              <View style={styles.featuredCard}>
                <OfferCard
                  offer={item}
                  onPress={() =>
                    router.push({
                      pathname: '/listing/[id]',
                      params: { id: String(item.id) },
                    })
                  }
                />
              </View>
            )}
          />
        </View>
      ) : null}

      {/* Luxury Plum & Gold Premium Membership Card */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open SubOffers Premium membership details, ₹999 for 12 months"
        testID="premium-home-entry"
        onPress={() => router.push('/premium')}
        style={({ pressed }) => [
          styles.premiumOuter,
          { opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] },
        ]}
      >
        <LinearGradient
          colors={[colors.premiumBgStart, colors.premiumBgMid, colors.premiumBgEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.premiumGradient}
        >
          <View style={[styles.premiumFrame, { borderColor: colors.premiumBorder }]}>
            <View style={styles.premiumHeader}>
              <View>
                <Text style={[styles.premiumKicker, { color: colors.premiumGold }]}>
                  SUBOFFERS MEMBERSHIP
                </Text>
                <Text style={[styles.premiumTitle, { color: colors.premiumText }]}>
                  Premium
                </Text>
              </View>
              <View
                style={[
                  styles.premiumBadge,
                  {
                    backgroundColor: colors.premiumBadgeBg,
                    borderColor: colors.premiumBorder,
                  },
                ]}
              >
                <Text style={[styles.premiumBadgeText, { color: colors.premiumGold }]}>
                  Special offer
                </Text>
              </View>
            </View>

            <View style={styles.premiumBenefits}>
              {PREMIUM_BENEFITS.map((benefit) => (
                <View key={benefit} style={styles.premiumBenefitRow}>
                  <Feather name="check" size={14} color={colors.premiumGold} />
                  <Text style={[styles.premiumBenefitText, { color: colors.premiumText }]}>
                    {benefit}
                  </Text>
                </View>
              ))}
            </View>

            <View style={[styles.premiumFooter, { borderTopColor: colors.premiumBorder }]}>
              <View>
                <Text style={[styles.premiumPrice, { color: colors.premiumText }]}>₹999</Text>
                <Text style={[styles.premiumTerm, { color: colors.premiumGold }]}>
                  12 months validity
                </Text>
              </View>
              <View style={[styles.premiumCta, { backgroundColor: colors.premiumGold }]}>
                <Text style={[styles.premiumCtaText, { color: colors.premiumBgMid }]}>
                  View plan
                </Text>
                <Feather name="chevron-right" size={15} color={colors.premiumBgMid} />
              </View>
            </View>
          </View>
        </LinearGradient>
      </Pressable>

      {/* City Picker Modal */}
      <Modal
        visible={cityPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCityPickerOpen(false)}
      >
        <View style={[styles.modalScrim, { backgroundColor: colors.scrim }]}>
          <View style={[styles.citySheet, { backgroundColor: colors.background }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.handle }]} />
            <AppHeader title="Choose a city" subtitle="See offers around you." />
            <ActionButton
              label="Use my location"
              icon="navigation"
              onPress={() => void useCurrentLocation()}
              secondary
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseCity(null)}
              style={[styles.cityRow, { borderColor: colors.border }]}
            >
              <Text style={[styles.cityName, { color: colors.foreground }]}>All cities</Text>
              {!cityId ? <Feather name="check" size={18} color={colors.primary} /> : null}
            </Pressable>
            <FlatList
              data={cities}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void chooseCity(item)}
                  testID={`city-${item.id}`}
                  style={[styles.cityRow, { borderColor: colors.border }]}
                >
                  <Text style={[styles.cityName, { color: colors.foreground }]}>{item.name}</Text>
                  {String(item.id) === cityId ? (
                    <Feather name="check" size={18} color={colors.primary} />
                  ) : null}
                </Pressable>
              )}
              ListEmptyComponent={<LoadingState label="Loading cities…" />}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setCityPickerOpen(false)}
              style={styles.sheetClose}
            >
              <MaterialCommunityIcons name="close" size={20} color={colors.mutedForeground} />
              <Text style={[styles.sheetCloseText, { color: colors.mutedForeground }]}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  brandLogo: { width: 46, height: 46 },
  brandCopy: { gap: 1 },
  brandTitle: { fontFamily: 'Poppins_700Bold', fontSize: 19, lineHeight: 23 },
  brandTagline: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 9,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
  locationTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 160,
  },
  locationCopy: { alignItems: 'flex-end', flexShrink: 1 },
  locationLabel: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 13 },
  locationCity: { fontFamily: 'Poppins_700Bold', fontSize: 13, lineHeight: 17 },
  locationPin: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: { flex: 1, minHeight: 46, fontFamily: 'Poppins_400Regular', fontSize: 13 },
  discoverHeader: { alignItems: 'center', gap: 3, marginTop: 2 },
  discoverEyebrow: { fontFamily: 'Poppins_500Medium', fontSize: 16, lineHeight: 22 },
  discoverTitle: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 18,
    lineHeight: 25,
    textAlign: 'center',
  },
  discoverRotatingWord: { fontFamily: 'Poppins_700Bold' },
  tagSection: { gap: 8 },
  tagResetNotice: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 15 },
  heroSection: { gap: 10 },
  heroList: { gap: 12, paddingRight: 12 },
  heroCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
  },
  heroTop: { gap: 6 },
  heroBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  heroBadgeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  heroTitle: { fontFamily: 'Poppins_700Bold', fontSize: 20, lineHeight: 26 },
  heroSubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18 },
  heroImageWrap: {
    position: 'relative',
    width: '100%',
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
  },
  heroImage: { width: '100%', height: '100%' },
  heroBottomBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    backgroundColor: 'rgba(20, 20, 22, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  heroBottomBadgeText: {
    color: '#ffffff',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 10,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroCta: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  heroDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroDot: { height: 6, borderRadius: 3 },
  categorySection: { gap: 12 },
  categoryList: { gap: 14, paddingHorizontal: 2, paddingVertical: 4 },
  categoryItem: {
    width: 78,
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
  },
  categoryIconRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  offersSection: { gap: 12 },
  viewToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    padding: 3,
    borderWidth: 1,
    borderRadius: 12,
  },
  viewToggleBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerList: { gap: 2 },
  offerGrid: { gap: 10 },
  offerGridRow: { flexDirection: 'row', gap: 10 },
  offerGridCell: { flex: 1 },
  offersLoading: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 8 },
  tagFilterNotice: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  featuredSection: { gap: 12 },
  featuredList: { gap: 12 },
  featuredCard: { width: 278 },
  premiumOuter: { borderRadius: 18, overflow: 'hidden' },
  premiumGradient: { padding: 7, borderRadius: 18 },
  premiumFrame: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 18,
    gap: 14,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  premiumKicker: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 9,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  premiumTitle: { fontFamily: 'Poppins_700Bold', fontSize: 24, lineHeight: 30 },
  premiumBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  premiumBadgeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  premiumBenefits: { gap: 8 },
  premiumBenefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  premiumBenefitText: {
    flex: 1,
    fontFamily: 'Poppins_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  premiumFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  premiumPrice: { fontFamily: 'Poppins_700Bold', fontSize: 24, lineHeight: 28 },
  premiumTerm: { fontFamily: 'Poppins_500Medium', fontSize: 10 },
  premiumCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  premiumCtaText: { fontFamily: 'Poppins_700Bold', fontSize: 12 },
  modalScrim: { flex: 1, justifyContent: 'flex-end' },
  citySheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    gap: 14,
  },
  sheetHandle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 4 },
  cityRow: {
    minHeight: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
  },
  cityName: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  sheetClose: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 8,
  },
  sheetCloseText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
});
