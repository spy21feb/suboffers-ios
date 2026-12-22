import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useGetCategories, useGetListings } from '@workspace/api-client-react';
import {
  AppHeader,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  OfferCard,
  Screen,
} from '@/components/AppUI';
import { BrowseTopSection } from '@/components/BrowseTopSection';
import { CategoryArtwork } from '@/components/CategoryIcons';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Category, Offer } from '@/lib/models';
import { buildListingFilters } from '@/lib/tag-filters';

export default function CategoryScreen() {
  const colors = useColors();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { cityId } = useAppContext();
  const [activeKey, setActiveKey] = useState<string>(key || 'all');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    setActiveKey(key || 'all');
  }, [key]);

  const isAll = !activeKey || activeKey === 'all';
  const categoriesQuery = useGetCategories({ query: { staleTime: 60 * 60 * 1000 } });
  const query = useGetListings(
    buildListingFilters({
      cityId,
      category: isAll ? null : activeKey,
      tagId: null,
      search: searchText.trim().length >= 4 ? searchText.trim() : '',
    }),
  );

  const categories =
    apiData<{ categories?: Category[] }>(categoriesQuery.data)?.categories ?? [];
  const categoryItems = useMemo(
    () => [{ key: 'all', label: 'All Offers' }, ...categories],
    [categories],
  );
  const listings = apiData<{ listings?: Offer[] }>(query.data)?.listings ?? [];
  const categoryName = isAll
    ? 'All Offers'
    : listings.find((listing) => listing.category?.label)?.category?.label ??
      categories.find((category) => category.key === activeKey)?.label ??
      activeKey;

  const selectCategory = (nextKey: string) => {
    if (nextKey === activeKey) return;
    setActiveKey(nextKey);
    router.setParams({ key: nextKey });
    void Haptics.selectionAsync();
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <BrowseTopSection
        searchText={searchText}
        onSearchTextChange={setSearchText}
      />

      <View style={styles.topRow}>
        <IconButton icon="arrow-left" label="Go back" onPress={() => router.back()} />
      </View>

      {/* Categories menu above Explore category */}
      {categoryItems.length > 0 ? (
        <FlatList
          data={categoryItems}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.key}
          style={styles.categoryMenu}
          contentContainerStyle={styles.categoryMenuList}
          renderItem={({ item }) => {
            const selected = item.key === activeKey;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Browse ${item.label}`}
                accessibilityState={{ selected }}
                onPress={() => selectCategory(item.key)}
                style={({ pressed }) => [
                  styles.categoryMenuItem,
                  {
                    opacity: pressed ? 0.72 : 1,
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.categoryMenuRing,
                    {
                      borderColor: colors.primary,
                      backgroundColor: selected ? colors.tagChipActiveBg : 'transparent',
                    },
                  ]}
                >
                  <CategoryArtwork categoryKey={item.key} size={42} />
                </View>
                <Text
                  style={[
                    styles.categoryMenuLabel,
                    {
                      color: selected ? colors.primary : colors.foreground,
                      fontFamily: selected ? 'Poppins_700Bold' : 'Poppins_600SemiBold',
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
      ) : null}

      <AppHeader
        eyebrow="Explore category"
        title={categoryName || 'Offers'}
        subtitle={
          isAll
            ? 'Browse all active offers around you.'
            : 'Browse offers in this category.'
        }
        right={
          <View
            style={[
              styles.categoryBadge,
              { borderColor: colors.primary, backgroundColor: 'transparent' },
            ]}
          >
            <CategoryArtwork categoryKey={isAll ? 'all' : activeKey} size={36} />
          </View>
        }
      />

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          message="This category could not be loaded."
          onRetry={() => void query.refetch()}
        />
      ) : listings.length ? (
        listings.map((offer) => (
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
        ))
      ) : (
        <EmptyState
          title="No offers in this category"
          message="Try another category or city."
          icon="tag"
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', marginLeft: -10, marginBottom: -8 },
  categoryMenu: { flexGrow: 0 },
  categoryMenuList: { gap: 14, paddingHorizontal: 2, paddingVertical: 4 },
  categoryMenuItem: {
    width: 78,
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
  },
  categoryMenuRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryMenuLabel: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  categoryBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
