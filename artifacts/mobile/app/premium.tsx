import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useGetPremiumStatus, useRequestPremium } from '@workspace/api-client-react';
import {
  ActionButton,
  AppHeader,
  ErrorState,
  IconButton,
  LoadingState,
  Screen,
  SectionHeading,
} from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { shortDate } from '@/lib/models';
import {
  canRequestPremium,
  extractPremiumStatus,
  premiumStatusMessage,
  premiumStatusTitle,
} from '@/lib/premium';

const BENEFITS = [
  'Minimum 5% discount at selected stores',
  'Five complimentary ₹100 vouchers for selected outlets',
  'A free neckband worth ₹1,000 with the plan',
  '12 months of validity from activation',
];

export default function PremiumScreen() {
  const colors = useColors();
  const { user, ready } = useAppContext();
  const [confirmed, setConfirmed] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const statusQuery = useGetPremiumStatus({
    query: { enabled: ready && user?.role === 'visitor' },
  });
  const requestPremium = useRequestPremium();
  const premium = extractPremiumStatus(statusQuery.data);
  const status = premium?.status ?? 'unknown';
  const waitingForReview = status === 'pending' || requestSent;
  const isActive = status === 'active';
  const requestAvailable = canRequestPremium(status) && !requestSent;

  const submitRequest = async () => {
    if (!confirmed || !requestAvailable || requestPremium.isPending) return;
    setRequestError(null);
    try {
      await requestPremium.mutateAsync({ data: { confirm_request: true } });
      setRequestSent(true);
      setConfirmed(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await statusQuery.refetch();
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'Could not send your request. Please try again.',
      );
    }
  };

  const isVisitor = user?.role === 'visitor';
  const isBusiness = user?.role === 'business';
  const statusColor =
    isActive ? colors.success : waitingForReview ? colors.warning : colors.primary;
  const statusIcon =
    isActive ? 'check-circle' : waitingForReview ? 'clock' : status === 'declined' ? 'x-circle' : 'star';

  return (
    <Screen
      refreshing={isVisitor && statusQuery.isRefetching}
      onRefresh={isVisitor ? () => void statusQuery.refetch() : undefined}
    >
      <AppHeader
        eyebrow="SubOffers membership"
        title="Premium"
        subtitle="More value at selected local stores."
        right={
          <IconButton
            icon="arrow-left"
            label="Back to offers"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)');
            }}
            testID="premium-back"
          />
        }
      />

      <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.secondary }]}>
          <Feather name="star" size={22} color={colors.secondaryForeground} />
        </View>
        <Text style={[styles.heroEyebrow, { color: colors.secondary }]}>12-month membership</Text>
        <Text style={[styles.heroPrice, { color: colors.primaryForeground }]}>₹999</Text>
        <Text style={[styles.heroDescription, { color: colors.primaryForeground }]}>
          Valid for 12 months from activation. Membership starts only after approval.
        </Text>
      </View>

      <View style={[styles.benefitCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SectionHeading title="Membership benefits" />
        {BENEFITS.map((benefit) => (
          <View key={benefit} style={styles.benefitRow}>
            <View style={[styles.benefitCheck, { backgroundColor: colors.successBackground }]}>
              <Feather name="check" size={14} color={colors.success} />
            </View>
            <Text style={[styles.benefitText, { color: colors.foreground }]}>{benefit}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SectionHeading title="Your membership status" />

        {!ready ? (
          <LoadingState label="Loading your account…" />
        ) : !user ? (
          <>
            <View style={styles.statusHeading}>
              <Feather name="user" size={19} color={colors.primary} />
              <Text style={[styles.statusTitle, { color: colors.foreground }]}>
                Sign in to request Premium
              </Text>
            </View>
            <Text style={[styles.statusMessage, { color: colors.mutedForeground }]}>
              Sign in with a visitor account to check your membership status or send a request.
            </Text>
            <ActionButton
              label="Sign in to request"
              icon="log-in"
              onPress={() => router.push({ pathname: '/login', params: { next: '/premium' } })}
              testID="premium-sign-in"
            />
            <ActionButton
              label="Create a visitor account"
              icon="user-plus"
              secondary
              onPress={() => router.push({ pathname: '/register', params: { next: '/premium' } })}
              testID="premium-register"
            />
          </>
        ) : isBusiness ? (
          <>
            <View style={styles.statusHeading}>
              <Feather name="briefcase" size={19} color={colors.primary} />
              <Text style={[styles.statusTitle, { color: colors.foreground }]}>
                Visitor membership only
              </Text>
            </View>
            <Text style={[styles.statusMessage, { color: colors.mutedForeground }]}>
              Premium activation requests are available only to visitor accounts. Business accounts can manage their offers and plans in Business tools.
            </Text>
            <ActionButton
              label="Open Business tools"
              icon="briefcase"
              secondary
              onPress={() => router.push('/business')}
              testID="premium-business-tools"
            />
          </>
        ) : statusQuery.isLoading ? (
          <LoadingState label="Checking your membership…" />
        ) : statusQuery.isError || !premium ? (
          <ErrorState
            message={
              statusQuery.error instanceof Error
                ? statusQuery.error.message
                : 'Your membership status could not be loaded.'
            }
            onRetry={() => void statusQuery.refetch()}
          />
        ) : (
          <>
            <View style={styles.statusHeading}>
              <Feather name={statusIcon} size={19} color={statusColor} />
              <Text style={[styles.statusTitle, { color: colors.foreground }]}>
                {waitingForReview ? 'Request under review' : premiumStatusTitle(status)}
              </Text>
            </View>
            <Text style={[styles.statusMessage, { color: colors.mutedForeground }]}>
              {waitingForReview
                ? 'The Sales team will review your request. Premium starts only after approval.'
                : premiumStatusMessage(status)}
              {isActive && premium?.expires_at
                ? ` Valid through ${shortDate(premium.expires_at)}.`
                : ''}
            </Text>
            {isActive && premium?.membership_number ? (
              <Text style={[styles.memberNumber, { color: colors.primary }]}>
                Member number · {premium.membership_number}
              </Text>
            ) : null}
            {requestAvailable ? (
              <>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: confirmed }}
                  accessibilityLabel="Confirm Premium request for ₹999"
                  testID="premium-request-confirm"
                  onPress={() => setConfirmed((value) => !value)}
                  style={styles.confirmRow}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: confirmed ? colors.primary : colors.border,
                        backgroundColor: confirmed ? colors.primary : colors.background,
                      },
                    ]}
                  >
                    {confirmed ? <Feather name="check" size={13} color={colors.primaryForeground} /> : null}
                  </View>
                  <Text style={[styles.confirmText, { color: colors.foreground }]}>
                    I’d like to request Premium activation for ₹999.
                  </Text>
                </Pressable>
                {requestError ? (
                  <Text accessibilityRole="alert" style={[styles.requestError, { color: colors.destructive }]}>
                    {requestError}
                  </Text>
                ) : null}
                <ActionButton
                  label="Send request to Sales"
                  icon="send"
                  loading={requestPremium.isPending}
                  disabled={!confirmed}
                  onPress={() => void submitRequest()}
                  testID="premium-request-submit"
                />
              </>
            ) : null}
          </>
        )}
      </View>

      <View style={[styles.reviewNote, { backgroundColor: colors.secondary }]}>
        <Feather name="info" size={16} color={colors.secondaryForeground} />
        <Text style={[styles.reviewText, { color: colors.secondaryForeground }]}>
          This sends a request for review only. No payment is collected in this flow, and Premium starts only after approval.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: 22, padding: 20, gap: 6, overflow: 'hidden' },
  heroIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  heroEyebrow: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase' },
  heroPrice: { fontFamily: 'Poppins_700Bold', fontSize: 36, lineHeight: 43 },
  heroDescription: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18, opacity: 0.9 },
  benefitCard: { borderWidth: 1, borderRadius: 19, padding: 16, gap: 14 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  benefitCheck: { width: 26, height: 26, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18 },
  statusCard: { borderWidth: 1, borderRadius: 19, padding: 16, gap: 13 },
  statusHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  statusTitle: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  statusMessage: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 19 },
  memberNumber: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, letterSpacing: 0.5 },
  confirmRow: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 46 },
  checkbox: { width: 22, height: 22, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  confirmText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18 },
  requestError: { fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18 },
  reviewNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 15, padding: 13 },
  reviewText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 11, lineHeight: 17 },
});
