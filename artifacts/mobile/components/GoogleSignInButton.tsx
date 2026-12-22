import { AntDesign } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import {
  createGoogleAuthUrl,
  parseGoogleCallback,
  safeGoogleDestination,
  type GoogleAuthRole,
} from '@/lib/google-auth';

export function GoogleSignInButton({
  role,
  next,
}: {
  role: GoogleAuthRole;
  next: string;
}) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const startGoogleSignIn = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Open SubOffers Mobile',
        'Google sign-in finishes through the native app. Use email sign-in in this browser preview.',
      );
      return;
    }

    const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
    if (!apiBaseUrl) {
      Alert.alert('Google sign-in unavailable', 'SubOffers sign-in is not configured in this app.');
      return;
    }

    setBusy(true);
    const destination = safeGoogleDestination(next, role);
    const callbackUrl = Linking.createURL('auth/google/complete', {
      queryParams: { role, next: destination },
    });

    try {
      const authUrl = createGoogleAuthUrl({
        apiBaseUrl,
        callbackUrl,
        role,
        next: destination,
      });
      const result = await WebBrowser.openAuthSessionAsync(authUrl, callbackUrl);
      if (result.type !== 'success' || !result.url) {
        Alert.alert(
          'Google sign-in cancelled',
          'You can try again or sign in with your email.',
        );
        return;
      }

      const code = parseGoogleCallback(result.url, callbackUrl);
      router.replace({
        pathname: '/auth/google/complete',
        params: { code, role, next: destination },
      });
    } catch (error) {
      Alert.alert(
        'Google sign-in failed',
        error instanceof Error ? error.message : 'Please try again or use email sign-in.',
      );
    } finally {
      setBusy(false);
      void Haptics.selectionAsync();
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      disabled={busy}
      onPress={() => void startGoogleSignIn()}
      testID="google-sign-in"
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: busy ? 0.65 : pressed ? 0.82 : 1,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View style={styles.buttonContent}>
          <AntDesign name="google" size={18} color={colors.primary} />
          <Text style={[styles.label, { color: colors.foreground }]}>Continue with Google</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buttonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
});
