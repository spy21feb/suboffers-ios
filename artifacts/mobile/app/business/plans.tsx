import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { getGetBusinessDashboardQueryKey, useGetBusinessPlans, useRequestBusinessPlan } from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, Screen } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, formatMoney } from '@/lib/models';

interface Plan {
  plan_key: string;
  label: string;
  price_inr?: number | string | null;
  duration_months?: number;
  description?: string;
  promotion_included?: boolean;
}
interface PlansResponse {
  current?: { label?: string; expires_at?: string } | null;
  pending?: { label?: string; requested_at?: string } | null;
  plans?: Plan[];
  is_business_active?: boolean;
}

export default function BusinessPlansScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const queryClient = useQueryClient();
  const query = useGetBusinessPlans({ query: { enabled: user?.role === 'business' } });
  const request = useRequestBusinessPlan();
  const [requesting, setRequesting] = useState<string | null>(null);
  const data = apiData<PlansResponse>(query.data);

  const requestPlan = (plan: Plan) => {
    Alert.alert(
      `Request ${plan.label}?`,
      'This sends a request for review. No payment is collected in the app.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send request',
          onPress: async () => {
            setRequesting(plan.plan_key);
            try {
              await request.mutateAsync({ data: { plan_key: plan.plan_key } });
              await Promise.all([
                query.refetch(),
                queryClient.invalidateQueries({ queryKey: getGetBusinessDashboardQueryKey() }),
              ]);
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Request sent', 'The SubOffers team will review your plan request.');
            } catch (error) {
              Alert.alert('Could not send request', error instanceof Error ? error.message : 'Please try again.');
            } finally {
              setRequesting(null);
            }
          },
        },
      ],
    );
  };

  if (!user || user.role !== 'business') {
    return (
      <Screen>
        <AppHeader title="Plans & billing" />
        <EmptyState title="Business sign-in required" message="Sign in with your business account to view plan options." icon="briefcase" />
        <ActionButton label="Business sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { next: '/business/plans' } })} />
      </Screen>
    );
  }
  if (query.isLoading) return <Screen><LoadingState label="Loading plans…" /></Screen>;
  if (query.isError) return <Screen><AppHeader title="Plans & billing" /><ErrorState message="Business plans could not be loaded." onRetry={() => void query.refetch()} /></Screen>;

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title="Plans & billing" subtitle="Request a plan; payment is handled separately." />
      {data?.current ? (
        <View style={[styles.currentPlan, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.overline, { color: colors.secondaryForeground }]}>CURRENT PLAN</Text>
          <Text style={[styles.currentTitle, { color: colors.secondaryForeground }]}>{data.current.label}</Text>
          {data.current.expires_at ? <Text style={[styles.planDetail, { color: colors.secondaryForeground }]}>Active until {data.current.expires_at}</Text> : null}
        </View>
      ) : (
        <View style={[styles.currentPlan, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.currentTitle, { color: colors.secondaryForeground }]}>No active plan</Text>
          <Text style={[styles.planDetail, { color: colors.secondaryForeground }]}>New businesses receive a trial after activation.</Text>
        </View>
      )}
      {data?.pending ? (
        <View style={[styles.pendingPlan, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="clock" size={16} color={colors.warning} />
          <Text style={[styles.planDetail, { color: colors.foreground }]}>
            {data.pending.label} request is waiting for review.
          </Text>
        </View>
      ) : null}
      <View style={styles.planList}>
        {(data?.plans ?? []).map((plan) => (
          <View key={plan.plan_key} style={[styles.planCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.planHeading}>
              <Text style={[styles.planTitle, { color: colors.foreground }]}>{plan.label}</Text>
              <Text style={[styles.price, { color: colors.primary }]}>
                {plan.price_inr == null ? 'Ask sales' : formatMoney(plan.price_inr)}
              </Text>
            </View>
            <Text style={[styles.planDetail, { color: colors.mutedForeground }]}>
              {plan.duration_months ? `${plan.duration_months} month${plan.duration_months === 1 ? '' : 's'}` : 'Duration confirmed by sales'}
            </Text>
            {plan.description ? <Text style={[styles.planDetail, { color: colors.mutedForeground }]}>{plan.description}</Text> : null}
            {plan.promotion_included ? <Text style={[styles.promotionNote, { color: colors.success }]}>Homepage promotion included</Text> : null}
            {plan.plan_key !== 'free_trial' ? (
              <ActionButton
                label={data?.pending ? 'Request pending' : 'Request this plan'}
                icon="send"
                disabled={Boolean(data?.pending) || Boolean(requesting)}
                loading={requesting === plan.plan_key}
                onPress={() => requestPlan(plan)}
                secondary
              />
            ) : null}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  currentPlan: { borderRadius: 18, padding: 17, gap: 4 },
  overline: { fontFamily: 'Poppins_600SemiBold', fontSize: 9, letterSpacing: 1.4 },
  currentTitle: { fontFamily: 'Poppins_700Bold', fontSize: 19 },
  planDetail: { fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 17 },
  pendingPlan: { minHeight: 54, borderWidth: 1, borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 9 },
  planList: { gap: 11 },
  planCard: { borderWidth: 1, borderRadius: 18, padding: 15, gap: 10 },
  planHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  planTitle: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  price: { fontFamily: 'Poppins_700Bold', fontSize: 14 },
  promotionNote: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
});
