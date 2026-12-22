import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  getGetListingQueryKey,
  getGetListingsQueryKey,
  getGetMyClaimsQueryKey,
  getGetMyRewardsQueryKey,
  getGetFeaturedOffersQueryKey,
  useClaimListing,
  useGetListing,
  useLikeListing,
  useShareListing,
} from '@workspace/api-client-react';
import {
  ActionButton,
  AppHeader,
  ErrorState,
  LoadingState,
  Screen,
} from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Claim, Offer, shortDate } from '@/lib/models';
import { getClaimFromResponse } from '@/lib/visitor-flows';

interface ListingResponse {
  listing?: Offer;
}

export default function ListingDetailScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const listingId = Number(id);
  const { user } = useAppContext();
  const queryClient = useQueryClient();
  const [createdClaim, setCreatedClaim] = useState<Claim | null>(null);
  const query = useGetListing(listingId, { query: { enabled: listingId > 0 } });
  const claimMutation = useClaimListing();
  const likeMutation = useLikeListing();
  const shareMutation = useShareListing();
  const offer = apiData<ListingResponse>(query.data)?.listing;
  const claim = createdClaim ?? offer?.today_claim ?? null;

  const requireLogin = () => {
    router.push({ pathname: '/login', params: { next: `/listing/${listingId}` } });
  };

  const claimOffer = async () => {
    if (!user) return requireLogin();
    try {
      const result = await claimMutation.mutateAsync({ id: listingId });
      const nextClaim = getClaimFromResponse(result);
      setCreatedClaim(nextClaim);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: getGetMyClaimsQueryKey() });
      Alert.alert('Offer claimed', 'Your claim code is ready. Show it at the venue to redeem this offer.');
    } catch (error) {
      Alert.alert('Could not claim this offer', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const toggleLike = async () => {
    if (!user) return requireLogin();
    try {
      await likeMutation.mutateAsync({ id: listingId });
      void Haptics.selectionAsync();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetListingQueryKey(listingId) }),
        queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey() }),
      ]);
    } catch (error) {
      Alert.alert('Could not update your like', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const shareOffer = async () => {
    if (!offer) return;
    if (!user) return requireLogin();
    try {
      const origin = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://offer.saintsys.com')
        .replace(/\/api\/?$/, '')
        .replace(/\/+$/, '');
      const shareUrl = `${origin}/listing/${encodeURIComponent(String(listingId))}`;
      const details = [
        offer.title,
        offer.description?.trim(),
        offer.business?.name ? `at ${offer.business.name}` : undefined,
        shareUrl,
      ]
        .filter(Boolean)
        .join('\n');

      const result = await Share.share({
        title: `${offer.title} | SubOffers`,
        message: details,
        url: shareUrl,
      });
      if (result.action === Share.sharedAction) {
        await shareMutation.mutateAsync({ id: listingId, data: { platform: 'mobile' } });
        void Haptics.selectionAsync();
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetMyRewardsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetFeaturedOffersQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey() }),
        ]);
      }
    } catch (error) {
      Alert.alert('Could not share this offer', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  if (query.isLoading) {
    return (
      <Screen>
        <LoadingState label="Loading offer details…" />
      </Screen>
    );
  }
  if (query.isError || !offer) {
    return (
      <Screen>
        <AppHeader title="Offer details" />
        <ErrorState message="This offer could not be loaded." onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const canClaim = offer.can_claim !== false && !offer.claimed_today && !claim;

  return (
    <Screen>
      <AppHeader
        eyebrow={offer.category?.label}
        title={offer.title}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Feather name="arrow-left" size={19} color={colors.foreground} />
          </Pressable>
        }
      />
      {offer.image_url ? (
        <Image source={{ uri: offer.image_url }} contentFit="cover" transition={180} style={styles.heroImage} />
      ) : (
        <View style={[styles.heroFallback, { backgroundColor: colors.secondary }]}>
          <Ionicons name="pricetag-outline" size={42} color={colors.primary} />
        </View>
      )}
      <View style={styles.metaLine}>
        {offer.city?.name ? (
          <View style={styles.metaItem}>
            <Feather name="map-pin" size={14} color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{offer.city.name}</Text>
          </View>
        ) : null}
        {offer.business?.name ? (
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>by {offer.business.name}</Text>
        ) : null}
      </View>
      {offer.address ? (
        <View style={styles.metaItem}>
          <Feather name="map-pin" size={15} color={colors.primary} />
          <Text style={[styles.metaText, { color: colors.foreground }]}>{offer.address}</Text>
        </View>
      ) : null}
      <Text style={[styles.description, { color: colors.foreground }]}>{offer.description}</Text>
      {offer.start_date || offer.end_date ? (
        <View style={[styles.datePanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="calendar" size={16} color={colors.primary} />
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
            {shortDate(offer.start_date)}{offer.end_date ? ` — ${shortDate(offer.end_date)}` : ''}
          </Text>
        </View>
      ) : null}
      {offer.tags?.length ? (
        <View style={styles.tagRow} accessibilityLabel="Offer tags">
          {offer.tags.map((tag) => (
            <View key={tag.id} style={[styles.tag, { backgroundColor: colors.secondary }]} testID={`listing-tag-${tag.id}`}>
              <Text style={[styles.tagText, { color: colors.secondaryForeground }]}>{tag.name}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.engageRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={offer.liked_by_me ? 'Unlike this offer' : 'Like this offer'}
          onPress={() => void toggleLike()}
          disabled={likeMutation.isPending}
          testID="like-offer"
          style={[styles.engageButton, { borderColor: colors.border }]}
        >
          <Feather name="heart" size={17} color={offer.liked_by_me ? colors.primary : colors.mutedForeground} />
          <Text style={[styles.engageText, { color: colors.foreground }]}>
            {offer.liked_by_me ? 'Liked' : 'Like'} · {offer.likes_count ?? 0}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share this offer"
          onPress={() => void shareOffer()}
          disabled={shareMutation.isPending}
          testID="share-offer"
          style={[styles.engageButton, { borderColor: colors.border }]}
        >
          <Feather name="share-2" size={17} color={colors.mutedForeground} />
          <Text style={[styles.engageText, { color: colors.foreground }]}>Share</Text>
        </Pressable>
      </View>

      {claim ? (
        <View style={[styles.claimPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.claimPanelTitle, { color: colors.foreground }]}>Your claim is ready</Text>
          {claim.qr_url ? (
            <Image source={{ uri: claim.qr_url }} contentFit="contain" style={styles.claimQr} />
          ) : null}
          {claim.claim_code ? (
            <>
              <Text style={[styles.claimCodeLabel, { color: colors.mutedForeground }]}>SHOW THIS CODE AT THE VENUE</Text>
              <Text selectable style={[styles.claimCode, { color: colors.primary }]}>{claim.claim_code}</Text>
            </>
          ) : null}
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>You can find this claim in My Claims.</Text>
        </View>
      ) : canClaim ? (
        <ActionButton
          label={user ? 'Claim this offer' : 'Sign in to claim this offer'}
          icon="gift"
          loading={claimMutation.isPending}
          onPress={() => void claimOffer()}
          testID="claim-offer"
        />
      ) : (
        <View style={[styles.unavailable, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.unavailableText, { color: colors.secondaryForeground }]}>
            {offer.can_claim === false ? 'This offer is no longer available.' : 'You already claimed this offer today.'}
          </Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  backButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  heroImage: { width: '100%', height: 230, borderRadius: 20 },
  heroFallback: { height: 200, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  metaLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  metaText: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18 },
  description: { fontFamily: 'Poppins_400Regular', fontSize: 14, lineHeight: 23 },
  datePanel: { minHeight: 47, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 9 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tag: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { fontFamily: 'Poppins_500Medium', fontSize: 10 },
  engageRow: { flexDirection: 'row', gap: 10 },
  engageButton: { minHeight: 45, flex: 1, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  engageText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  claimPanel: { borderWidth: 1, borderRadius: 18, alignItems: 'center', padding: 18, gap: 9 },
  claimPanelTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  claimQr: { width: 140, height: 140 },
  claimCodeLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 9, letterSpacing: 1 },
  claimCode: { fontFamily: 'Poppins_700Bold', fontSize: 25, letterSpacing: 3 },
  unavailable: { borderRadius: 14, padding: 14 },
  unavailableText: { fontFamily: 'Poppins_500Medium', fontSize: 13, textAlign: 'center' },
});
