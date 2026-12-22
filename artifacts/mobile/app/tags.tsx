import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useGetListings, useGetTags } from '@workspace/api-client-react';
import {
  AppHeader,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  OfferCard,
  Screen,
  TagFilter,
} from '@/components/AppUI';
import { BrowseTopSection } from '@/components/BrowseTopSection';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Offer, OfferTag } from '@/lib/models';
import { buildListingFilters, buildTagFilters } from '@/lib/tag-filters';

export default function TagsScreen() {
  const colors = useColors();
  const { cityId } = useAppContext();
  const params = useLocalSearchParams<{ tagId?: string; tagName?: string }>();
  const [searchText, setSearchText] = useState('');
  const initialTagId =
    params.tagId && Number.isFinite(Number(params.tagId))
      ? Number(params.tagId)
      : null;

  const [selectedTagId, setSelectedTagId] = useState<number | null>(initialTagId);

  useEffect(() => {
    setSelectedTagId(initialTagId);
  }, [initialTagId]);

  const tagsQuery = useGetTags(buildTagFilters(cityId, null), {
    query: { staleTime: 5 * 60 * 1000 },
  });
  const offersQuery = useGetListings(
    buildListingFilters({
      cityId,
      category: null,
      tagId: selectedTagId,
      search: searchText.trim().length >= 4 ? searchText.trim() : '',
    }),
    { query: { placeholderData: (previous) => previous } },
  );

  const availableTags = apiData<{ tags?: OfferTag[] }>(tagsQuery.data)?.tags ?? [];
  const listings = apiData<{ listings?: Offer[] }>(offersQuery.data)?.listings ?? [];
  const activeTag = availableTags.find((tag) => Number(tag.id) === selectedTagId);
  const title =
    activeTag?.name ??
    (selectedTagId !== null && params.tagName ? params.tagName : 'All tags');

  const chooseTag = (tagId: number | null) => {
    setSelectedTagId(tagId);
    void Haptics.selectionAsync();
  };

  const refresh = () => Promise.all([tagsQuery.refetch(), offersQuery.refetch()]);

  return (
    <Screen refreshing={offersQuery.isRefetching} onRefresh={() => void refresh()}>
      <BrowseTopSection
        searchText={searchText}
        onSearchTextChange={setSearchText}
      />

      <View style={styles.topRow}>
        <IconButton icon="arrow-left" label="Go back" onPress={() => router.back()} />
      </View>

      <AppHeader
        eyebrow="Explore tags"
        title={title}
        subtitle={
          selectedTagId !== null
            ? 'Offers matching this tag.'
            : 'Browse offers across all available tags.'
        }
      />

      <TagFilter
        tags={availableTags}
        selectedTagId={selectedTagId}
        loading={tagsQuery.isLoading}
        error={tagsQuery.isError}
        onSelect={chooseTag}
        onRetry={() => void tagsQuery.refetch()}
      />

      {offersQuery.isFetching && !offersQuery.isLoading ? (
        <View style={styles.updatingRow} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.updatingText, { color: colors.mutedForeground }]}>
            Updating offers…
          </Text>
        </View>
      ) : null}

      {offersQuery.isLoading ? (
        <LoadingState />
      ) : offersQuery.isError ? (
        <ErrorState
          message="Tag offers could not be loaded."
          onRetry={() => void offersQuery.refetch()}
        />
      ) : listings.length ? (
        <View style={styles.list}>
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
      ) : (
        <EmptyState
          title="No offers for this tag"
          message="Try selecting All tags or another tag to see more deals."
          icon="tag"
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', marginLeft: -10, marginBottom: -8 },
  updatingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  updatingText: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  list: { gap: 2 },
});
