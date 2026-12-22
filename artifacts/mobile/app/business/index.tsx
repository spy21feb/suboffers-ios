import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  getGetBusinessDashboardQueryKey,
  useDeleteBusinessListing,
  useGetBusinessDashboard,
} from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, OfferCard, Screen } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Offer } from '@/lib/models';

interface BusinessDashboardData {
  business?: { name?: string; is_active?: boolean; plan?: { label?: string; expires_at?: string } };
  summary?: { listings?: number; listing_limit?: number; claims?: number; verified?: number };
  listings?: Offer[];
}

function ToolRow({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.toolRow,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.78 : 1 },
      ]}
    >
      <View style={[styles.toolIcon, { backgroundColor: colors.secondary }]}>
        <Feather name={icon} size={17} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.toolTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.toolDetail, { color: colors.mutedForeground }]}>{detail}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function BusinessDashboardScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const queryClient = useQueryClient();
  const query = useGetBusinessDashboard({
    query: { enabled: user?.role === 'business' },
  });
  const deleteListing = useDeleteBusinessListing();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const data = apiData<BusinessDashboardData>(query.data);
  const business = data?.business ?? {};
  const listings = data?.listings ?? [];
  const summary = data?.summary ?? {};

  if (!user) {
    return (
      <Screen>
        <AppHeader title="Business tools" subtitle="Sign in with your business account to continue." />
        <EmptyState title="Business sign-in required" message="Use the business email and password connected to your SubOffers account." icon="briefcase" />
        <ActionButton label="Business sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { as: 'business', next: '/business' } })} />
      </Screen>
    );
  }

  if (user.role !== 'business') {
    return (
      <Screen>
        <AppHeader title="Business tools" subtitle="This workspace is for registered local businesses." />
        <EmptyState title="Visitor account detected" message="Sign out and sign in using your business account to manage offers." icon="briefcase" />
        <ActionButton label="Sign out" icon="log-out" onPress={() => router.replace('/(tabs)/account')} secondary />
      </Screen>
    );
  }

  const removeListing = (listing: Offer) => {
    Alert.alert(
      'Delete this offer?',
      'This removes the listing from your business account. The change cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(listing.id);
            try {
              await deleteListing.mutateAsync({ id: listing.id });
              await queryClient.invalidateQueries({ queryKey: getGetBusinessDashboardQueryKey() });
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              Alert.alert('Could not delete offer', error instanceof Error ? error.message : 'Please try again.');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader
        eyebrow="Business workspace"
        title={business.name || user.business_name || 'My Business'}
        subtitle="Manage offers and customer claims."
      />
      {query.isLoading ? (
        <LoadingState label="Loading your business…" />
      ) : query.isError ? (
        <ErrorState message="Your business workspace could not be loaded." onRetry={() => void query.refetch()} />
      ) : (
        <>
          <View style={[styles.statusBanner, { backgroundColor: business.is_active ? colors.success : colors.secondary }]}>
            <Feather name={business.is_active ? 'check-circle' : 'clock'} size={17} color={business.is_active ? colors.primaryForeground : colors.warning} />
            <Text style={[styles.statusText, { color: business.is_active ? colors.primaryForeground : colors.secondaryForeground }]}>
              {business.is_active ? 'Business active' : 'Waiting for admin approval'}
            </Text>
          </View>
          <View style={styles.stats}>
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>{summary.listings ?? 0}/{summary.listing_limit ?? 5}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Offers</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>{summary.claims ?? 0}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Claims</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>{summary.verified ?? 0}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Redeemed</Text>
            </View>
          </View>
          <View style={styles.tools}>
            <ToolRow icon="check-square" title="Verify a claim" detail="Scan or enter a visitor’s claim code." onPress={() => router.push('/business/verify')} />
            <ToolRow icon="credit-card" title="Claims and redemptions" detail="Review customer claims and status." onPress={() => router.push('/business/claims')} />
            <ToolRow icon="map-pin" title="Business profile" detail="Update contact and location details." onPress={() => router.push('/business/profile')} />
            <ToolRow icon="bell" title="Offer notifications" detail="Schedule an announcement request." onPress={() => router.push('/business/notifications')} />
            <ToolRow icon="layers" title="Plans and billing" detail="View plan details and request activation." onPress={() => router.push('/business/plans')} />
          </View>
          <View style={styles.listingsHeading}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Your offers</Text>
            <ActionButton
              label="Create offer"
              icon="plus"
              disabled={!business.is_active}
              onPress={() => router.push('/business/listings')}
              testID="create-business-offer"
            />
          </View>
          {!business.is_active ? (
            <Text style={[styles.pendingNote, { color: colors.mutedForeground }]}>
              New offers can be created after your business is activated.
            </Text>
          ) : null}
          {listings.length ? (
            <View>
              {listings.map((listing) => (
                <View key={listing.id} style={styles.listingWrap}>
                  <OfferCard
                    offer={listing}
                    onPress={() => router.push({ pathname: '/listing/[id]', params: { id: String(listing.id) } })}
                  />
                  <View style={styles.listingActions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/business/listings', params: { editId: String(listing.id) } })}
                      style={[styles.smallAction, { borderColor: colors.border }]}
                    >
                      <Feather name="edit-2" size={15} color={colors.primary} />
                      <Text style={[styles.smallActionText, { color: colors.primary }]}>Edit</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={deletingId === listing.id}
                      onPress={() => removeListing(listing)}
                      style={[styles.smallAction, { borderColor: colors.border }]}
                    >
                      <Feather name="trash-2" size={15} color={colors.destructive} />
                      <Text style={[styles.smallActionText, { color: colors.destructive }]}>
                        {deletingId === listing.id ? 'Deleting…' : 'Delete'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyState title="Your first offer starts here" message="Create a listing to share your business with nearby visitors." icon="tag" />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  statusBanner: { minHeight: 45, borderRadius: 13, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 9 },
  statusText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  stats: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, minHeight: 75, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center', gap: 2 },
  statNumber: { fontFamily: 'Poppins_700Bold', fontSize: 18 },
  statLabel: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  tools: { gap: 9 },
  toolRow: { minHeight: 68, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  toolIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  toolTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  toolDetail: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 15, marginTop: 2 },
  listingsHeading: { gap: 9 },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  pendingNote: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18 },
  listingWrap: { marginBottom: 6 },
  listingActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: -6, marginBottom: 12 },
  smallAction: { minHeight: 38, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallActionText: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
});
