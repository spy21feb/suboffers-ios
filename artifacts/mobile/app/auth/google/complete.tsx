import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { exchangeGoogleSession } from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, LoadingState, Screen } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import {
  exchangeGoogleCodeOnce,
  normalizeGoogleRole,
  safeGoogleDestination,
} from '@/lib/google-auth';

export default function GoogleSignInCompleteScreen() {
  const colors = useColors();
  const { setSession } = useAppContext();
  const params = useLocalSearchParams<{
    code?: string | string[];
    role?: string | string[];
    next?: string | string[];
  }>();
  const handled = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const code = Array.isArray(params.code) ? params.code[0] : params.code;
  const roleValue = Array.isArray(params.role) ? params.role[0] : params.role;
  const nextValue = Array.isArray(params.next) ? params.next[0] : params.next;
  const role = normalizeGoogleRole(roleValue);
  const destination = safeGoogleDestination(nextValue, role);

  useEffect(() => {
    if (handled.current) return;
    if (!code) {
      setError('The Google sign-in link is missing or expired. Please try again.');
      return;
    }

    handled.current = true;
    // Remove the one-time code from the visible route before exchanging it.
    router.replace({
      pathname: '/auth/google/complete',
      params: { role, next: destination },
    });

    void exchangeGoogleCodeOnce({
      code,
      role,
      exchange: (oneTimeCode) => exchangeGoogleSession({ code: oneTimeCode }),
      saveSession: setSession,
    })
      .then(() => {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace(destination as never);
      })
      .catch((cause) => {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not finish Google sign-in. Please try again.',
        );
      });
  }, [code, destination, role, setSession]);

  return (
    <Screen>
      <AppHeader eyebrow="Google sign-in" title={error ? 'Could not sign in' : 'Finishing sign-in'} />
      {error ? (
        <>
          <EmptyState title="Your account is unchanged" message={error} icon="user-x" />
          <ActionButton
            label={role === 'business' ? 'Try business sign-in again' : 'Try sign-in again'}
            icon="rotate-cw"
            onPress={() =>
              router.replace({
                pathname: '/login',
                params: { as: role, next: destination },
              })
            }
            testID="google-sign-in-retry"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/(tabs)')}
            style={styles.homeAction}
          >
            <Feather name="home" size={16} color={colors.mutedForeground} />
            <Text style={[styles.homeText, { color: colors.mutedForeground }]}>Return to offers</Text>
          </Pressable>
        </>
      ) : (
        <View accessibilityLiveRegion="polite">
          <LoadingState label="Connecting your SubOffers account…" />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  homeAction: { alignSelf: 'center', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  homeText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
});
