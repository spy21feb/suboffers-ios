import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useGetBusinessCoupons } from '@workspace/api-client-react';
import { AppHeader, EmptyState, ErrorState, LoadingState, Screen } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Claim } from '@/lib/models';

interface BusinessClaim extends Claim {
  visitor_name?: string;
  visitor_phone?: string;
  listing_title?: string;
  verified_by_name?: string;
}

export default function BusinessClaimsScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const [status, setStatus] = useState<'all' | 'pending' | 'verified'>('all');
  const query = useGetBusinessCoupons({ status }, { query: { enabled: user?.role === 'business' } });
  const claims = apiData<{ coupons?: BusinessClaim[] }>(query.data)?.coupons ?? [];

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title="Claims & coupons" subtitle="See how customers are using your offers." />
      <View style={[styles.segment, { backgroundColor: colors.secondary }]}>
        {(['all', 'pending', 'verified'] as const).map((key) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: status === key }}
            onPress={() => setStatus(key)}
            style={[styles.segmentItem, status === key && { backgroundColor: colors.card }]}
          >
            <Text style={[styles.segmentText, { color: status === key ? colors.foreground : colors.mutedForeground }]}>
              {key === 'verified' ? 'Redeemed' : key[0].toUpperCase() + key.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
      {query.isLoading ? (
        <LoadingState label="Loading claims…" />
      ) : query.isError ? (
        <ErrorState message="Business claims could not be loaded." onRetry={() => void query.refetch()} />
      ) : claims.length ? (
        <View style={styles.claimList}>
          {claims.map((claim, index) => (
            <View key={`${claim.id ?? index}`} style={[styles.claimCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.claimHeading}>
                <Text style={[styles.claimTitle, { color: colors.foreground }]} numberOfLines={2}>
                  {claim.listing_title ?? claim.listing?.title ?? 'Offer claim'}
                </Text>
                <Text style={[styles.status, { color: claim.status === 'verified' ? colors.success : colors.warning }]}>
                  {claim.status === 'verified' ? 'Redeemed' : 'Pending'}
                </Text>
              </View>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                {claim.visitor_name ?? 'Visitor'} · {claim.visitor_phone ?? ''}
              </Text>
              {claim.claim_code ? (
                <Text style={[styles.code, { color: colors.primary }]}>{claim.claim_code}</Text>
              ) : null}
              {claim.status !== 'verified' && claim.claim_code ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/business/verify', params: { code: claim.claim_code } })}
                  style={[styles.verifyButton, { backgroundColor: colors.secondary }]}
                >
                  <Text style={[styles.verifyText, { color: colors.secondaryForeground }]}>Verify this claim</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : (
        <EmptyState title="No claims yet" message="Customer offer claims will show here." icon="credit-card" />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { borderRadius: 14, padding: 4, flexDirection: 'row' },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
  claimList: { gap: 10 },
  claimCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  claimHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  claimTitle: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  status: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  meta: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  code: { fontFamily: 'Poppins_700Bold', fontSize: 18, letterSpacing: 2 },
  verifyButton: { minHeight: 39, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  verifyText: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
});
