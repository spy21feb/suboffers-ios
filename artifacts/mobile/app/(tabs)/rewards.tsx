import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useGetMyRewards, useRedeemReward } from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, Screen, SectionHeading } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, formatMoney, Offer } from '@/lib/models';
import { submitRewardRedemption } from '@/lib/visitor-flows';

interface RewardsData {
  wallet?: { balance?: number | string };
  shares_used?: number;
  shares_left?: number;
  active_listings?: Array<Offer & { business_name?: string }>;
  ledger?: Array<{ amount?: number | string; description?: string; created_at?: string }>;
  redemptions?: Array<{ amount?: number | string; listing_title?: string; created_at?: string }>;
}

export default function RewardsScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const [selectedListing, setSelectedListing] = useState<number | null>(null);
  const query = useGetMyRewards({ query: { enabled: Boolean(user) } });
  const redeem = useRedeemReward();
  const data = apiData<RewardsData>(query.data);
  const balance = Number(data?.wallet?.balance ?? 0);
  const offers = data?.active_listings ?? [];

  const performRedeem = async () => {
    try {
      const submitted = await submitRewardRedemption(
        selectedListing,
        (input) => redeem.mutateAsync(input),
      );
      if (!submitted) return;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSelectedListing(null);
      await query.refetch();
      Alert.alert('Reward requested', 'The business will be notified about your ₹100 redemption.');
    } catch (error) {
      Alert.alert('Could not redeem', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  if (!user) {
    return (
      <Screen>
        <AppHeader title="Rewards" subtitle="Turn likes into real value." />
        <EmptyState title="Sign in to track rewards" message="Your reward balance and activity will show here." icon="gift" />
        <ActionButton label="Sign in" icon="log-in" onPress={() => router.push('/login')} />
      </Screen>
    );
  }

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title="Rewards" subtitle="Earn njoyMoney when you like offers." />
      {query.isLoading ? (
        <LoadingState label="Loading your rewards…" />
      ) : query.isError ? (
        <ErrorState message="Your rewards could not be loaded." onRetry={() => void query.refetch()} />
      ) : !data?.wallet ? (
        <EmptyState title="Rewards are not available yet" message="The rewards account could not be found for this profile." icon="gift" />
      ) : (
        <>
          <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
            <Text style={[styles.balanceEyebrow, { color: colors.rewardEyebrow }]}>YOUR REWARD BALANCE</Text>
            <Text style={[styles.balanceValue, { color: colors.primaryForeground }]}>{formatMoney(balance)}</Text>
            <View style={[styles.progressTrack, { backgroundColor: colors.rewardTrack }]}>
              <View style={[styles.progressFill, { width: `${Math.min(100, balance)}%`, backgroundColor: colors.rewardAccent }]} />
            </View>
            <Text style={[styles.balanceHint, { color: colors.primaryForeground }]}>
              {balance >= 100 ? 'You have enough for a ₹100 reward.' : `${formatMoney(Math.max(0, 100 - balance))} until your first redemption.`}
            </Text>
          </View>

          <View style={[styles.shareInfo, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="share-2" size={18} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.shareTitle, { color: colors.foreground }]}>Daily share allowance</Text>
              <Text style={[styles.shareHint, { color: colors.mutedForeground }]}>
                {data.shares_left ?? 0} shares left today · {data.shares_used ?? 0} used
              </Text>
            </View>
          </View>

          {balance >= 100 ? (
            <View style={styles.redeemSection}>
              <SectionHeading title="Redeem ₹100" />
              <Text style={[styles.sectionHint, { color: colors.mutedForeground }]}>
                Choose an active offer to apply the reward.
              </Text>
              {offers.length ? offers.map((offer) => (
                <Pressable
                  key={offer.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: selectedListing === offer.id }}
                  onPress={() => setSelectedListing(offer.id)}
                  style={[
                    styles.offerChoice,
                    { backgroundColor: colors.card, borderColor: selectedListing === offer.id ? colors.primary : colors.border },
                  ]}
                >
                  <View style={[styles.radio, { borderColor: selectedListing === offer.id ? colors.primary : colors.border }]}>
                    {selectedListing === offer.id ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.offerChoiceTitle, { color: colors.foreground }]} numberOfLines={2}>{offer.title}</Text>
                    <Text style={[styles.shareHint, { color: colors.mutedForeground }]}>{offer.business_name ?? offer.business?.name ?? 'Local business'}</Text>
                  </View>
                </Pressable>
              )) : (
                <EmptyState title="No active offers" message="There are no available listings to redeem against right now." icon="tag" />
              )}
              <ActionButton
                label="Redeem reward"
                icon="gift"
                disabled={!selectedListing || redeem.isPending}
                loading={redeem.isPending}
                onPress={() => Alert.alert('Redeem ₹100?', 'This sends a reward request to the selected business.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Redeem', onPress: () => void performRedeem() },
                ])}
                testID="redeem-reward"
              />
            </View>
          ) : null}

          {data.ledger?.length ? (
            <View style={styles.activitySection}>
              <SectionHeading title="Reward activity" />
              {data.ledger.slice(0, 8).map((item, index) => (
                <View key={`${item.created_at ?? 'ledger'}-${index}`} style={[styles.activityRow, { borderBottomColor: colors.border }]}>
                  <View style={[styles.activityIcon, { backgroundColor: colors.secondary }]}>
                    <Feather name="heart" size={15} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.activityTitle, { color: colors.foreground }]}>{item.description ?? 'Reward activity'}</Text>
                    <Text style={[styles.shareHint, { color: colors.mutedForeground }]}>{item.created_at ?? ''}</Text>
                  </View>
                  <Text style={[styles.activityAmount, { color: colors.success }]}>+{formatMoney(item.amount)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceCard: { borderRadius: 22, padding: 22, gap: 10 },
  balanceEyebrow: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: 1.5 },
  balanceValue: { fontFamily: 'Poppins_700Bold', fontSize: 38, lineHeight: 48 },
  progressTrack: { height: 7, borderRadius: 8, overflow: 'hidden', marginTop: 3 },
  progressFill: { height: 7, borderRadius: 8 },
  balanceHint: { fontFamily: 'Poppins_500Medium', fontSize: 11, marginTop: 2 },
  shareInfo: { minHeight: 68, borderWidth: 1, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  shareTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  shareHint: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 2 },
  redeemSection: { gap: 10 },
  sectionHint: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: -5 },
  offerChoice: { minHeight: 68, borderWidth: 1.5, borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 9, height: 9, borderRadius: 5 },
  offerChoiceTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, lineHeight: 18 },
  activitySection: { gap: 5 },
  activityRow: { minHeight: 58, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 10 },
  activityIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  activityTitle: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  activityAmount: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
});
