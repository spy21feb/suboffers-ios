import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { login } from '@workspace/api-client-react';
import { ActionButton, AppHeader, Screen } from '@/components/AppUI';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { User } from '@/lib/models';
import { normalizeGoogleRole, safeGoogleDestination } from '@/lib/google-auth';
import { establishVisitorSession } from '@/lib/visitor-flows';

export default function LoginScreen() {
  const colors = useColors();
  const { next, as } = useLocalSearchParams<{ next?: string | string[]; as?: string | string[] }>();
  const { setSession } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const mutation = useMutation({ mutationFn: (body: Parameters<typeof login>[0]) => login(body) });
  const role = normalizeGoogleRole(Array.isArray(as) ? as[0] : as);
  const nextValue = Array.isArray(next) ? next[0] : next;
  const destination = safeGoogleDestination(nextValue, role);

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Complete the form', 'Enter your email and password to continue.');
      return;
    }
    try {
      await establishVisitorSession<User>({
        request: () => mutation.mutateAsync({
          email: email.trim(),
          password,
          device_label: 'SubOffers Mobile',
        }),
        saveSession: setSession,
        missingSessionMessage: 'The server did not return a valid sign-in session.',
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(destination as never);
    } catch (error) {
      Alert.alert(
        'Sign in failed',
        error instanceof Error ? error.message : 'Please check your details and try again.',
      );
    }
  };

  return (
    <Screen scroll={false} contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[styles.content, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <AppHeader
          eyebrow={role === 'business' ? 'Business account' : 'Welcome back'}
          title={role === 'business' ? 'Business sign-in' : 'Sign in to SubOffers'}
          subtitle={role === 'business' ? 'Manage your offers and claims.' : 'Your local finds and claims are waiting.'}
          right={
            <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()}>
              <Feather name="x" size={22} color={colors.foreground} />
            </Pressable>
          }
        />
        <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <GoogleSignInButton role={role} next={destination} />
          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerLabel, { color: colors.mutedForeground }]}>Or use your email</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>
          <Text style={[styles.label, { color: colors.foreground }]}>Email address</Text>
          <TextInput
            accessibilityLabel="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
            testID="login-email"
          />
          <Text style={[styles.label, { color: colors.foreground }]}>Password</Text>
          <View style={[styles.passwordWrap, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <TextInput
              accessibilityLabel="Password"
              autoComplete="current-password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={() => void submit()}
              returnKeyType="go"
              placeholder="Enter your password"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.passwordInput, { color: colors.foreground }]}
              testID="login-password"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              onPress={() => setShowPassword((value) => !value)}
              style={styles.passwordToggle}
            >
              <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.mutedForeground} />
            </Pressable>
          </View>
          <ActionButton
            label="Sign in"
            icon="arrow-right"
            loading={mutation.isPending}
            onPress={() => void submit()}
            testID="login-submit"
          />
          {role === 'visitor' ? (
            <View style={styles.registerRow}>
              <Text style={[styles.registerCopy, { color: colors.mutedForeground }]}>New to SubOffers?</Text>
              <Link href="/register" asChild>
                <Pressable accessibilityRole="link">
                  <Text style={[styles.linkText, { color: colors.primary }]}>Create an account</Text>
                </Pressable>
              </Link>
            </View>
          ) : null}
        </View>
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 32, gap: 24 },
  formCard: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 11 },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, marginTop: 4 },
  input: { minHeight: 50, borderWidth: 1, borderRadius: 13, paddingHorizontal: 13, fontFamily: 'Poppins_400Regular', fontSize: 14 },
  passwordWrap: { minHeight: 50, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  passwordInput: { flex: 1, minHeight: 48, paddingHorizontal: 13, fontFamily: 'Poppins_400Regular', fontSize: 14 },
  passwordToggle: { width: 35, height: 42, alignItems: 'center', justifyContent: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 3 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 5, paddingVertical: 4 },
  registerCopy: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  linkText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
});
