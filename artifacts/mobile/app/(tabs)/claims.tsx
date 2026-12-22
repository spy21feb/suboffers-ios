import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useGetMyClaims } from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, Screen } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Claim } from '@/lib/models';

export default function ClaimsScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const [filter, setFilter] = useState<'active' | 'expired'>('active');
  const query = useGetMyClaims({ query: { enabled: Boolean(user) } });
  const claims = apiData<{ claims?: Claim[] }>(query.data)?.claims ?? [];
  const { active, expired } = useMemo(() => ({
    active: claims.filter((claim) => !claim.is_expired),
    expired: claims.filter((claim) => Boolean(claim.is_expired)),
  }), [claims]);
  const visible = filter === 'active' ? active : expired;

  if (!user) {
    return (
      <Screen>
        <AppHeader title="My claims" subtitle="Your saved offer codes stay here." />
        <EmptyState title="Sign in to see your claims" message="Claim an offer and keep its redemption code close." icon="credit-card" />
        <ActionButton label="Sign in" icon="log-in" onPress={() => router.push('/login')} />
      </Screen>
    );
  }

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title="My claims" subtitle="Your offer codes, all in one place." />
      <View style={[styles.segment, { backgroundColor: colors.secondary }]}>
        {(['active', 'expired'] as const).map((key) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === key }}
            onPress={() => setFilter(key)}
            testID={`claims-filter-${key}`}
            style={[
              styles.segmentItem,
              filter === key && { backgroundColor: colors.card },
            ]}
          >
            <Text style={[styles.segmentText, { color: filter === key ? colors.foreground : colors.mutedForeground }]}>
              {key === 'active' ? `Active · ${active.length}` : `Expired · ${expired.length}`}
            </Text>
          </Pressable>
        ))}
      </View>
      {query.isLoading ? (
        <LoadingState label="Loading your claims…" />
      ) : query.isError ? (
        <ErrorState message="Your claims could not be loaded." onRetry={() => void query.refetch()} />
      ) : visible.length ? (
        <View style={styles.claimList}>
          {visible.map((claim, index) => (
            <View
              key={`${claim.id ?? claim.claim_code ?? 'claim'}-${index}`}
              style={[styles.claimCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.claimTop}>
                {claim.qr_url ? (
                  <Image source={{ uri: claim.qr_url }} contentFit="contain" style={styles.qr} />
                ) : (
                  <View style={[styles.qrFallback, { backgroundColor: colors.secondary }]}>
                    <Feather name="grid" size={24} color={colors.primary} />
                  </View>
                )}
                <View style={styles.claimSummary}>
                  <Text style={[styles.claimTitle, { color: colors.foreground }]} numberOfLines={2}>
                    {claim.listing?.title ?? 'Claimed offer'}
                  </Text>
                  <Text style={[styles.claimMeta, { color: colors.mutedForeground }]}>
                    {claim.listing?.city ?? 'Local offer'}
                  </Text>
                  <View style={[styles.status, { backgroundColor: claim.status === 'verified' ? colors.successBackground : colors.secondary }]}>
                    <Text style={[styles.statusText, { color: claim.status === 'verified' ? colors.success : colors.warning }]}>
                      {claim.status === 'verified' ? 'Redeemed' : filter === 'expired' ? 'Expired' : 'Ready to use'}
                    </Text>
                  </View>
                </View>
              </View>
              {claim.claim_code ? (
                <View style={[styles.codeRow, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>CLAIM CODE</Text>
                  <Text selectable style={[styles.code, { color: colors.foreground }]}>{claim.claim_code}</Text>
                </View>
              ) : null}
              {claim.listing?.id ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/listing/[id]', params: { id: String(claim.listing?.id) } })}
                  style={styles.viewOffer}
                >
                  <Text style={[styles.viewOfferText, { color: colors.primary }]}>View offer</Text>
                  <Feather name="arrow-up-right" size={15} color={colors.primary} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          title={filter === 'active' ? 'No active claims yet' : 'No expired claims'}
          message={filter === 'active' ? 'Browse local offers and claim one to save its code here.' : 'Expired offers will appear here.'}
          icon="bookmark"
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { borderRadius: 14, padding: 4, flexDirection: 'row' },
  segmentItem: { flex: 1, minHeight: 41, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  claimList: { gap: 12 },
  claimCard: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 14 },
  claimTop: { flexDirection: 'row', gap: 13 },
  qr: { width: 84, height: 84, borderRadius: 12 },
  qrFallback: { width: 84, height: 84, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  claimSummary: { flex: 1, gap: 5, justifyContent: 'center' },
  claimTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, lineHeight: 20 },
  claimMeta: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  status: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, marginTop: 2 },
  statusText: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  codeRow: { borderRadius: 12, padding: 12, gap: 3 },
  codeLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 9, letterSpacing: 1 },
  code: { fontFamily: 'Poppins_700Bold', fontSize: 20, letterSpacing: 2 },
  viewOffer: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-end' },
  viewOfferText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
});
