import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { registerVisitor } from '@workspace/api-client-react';
import { ActionButton, AppHeader, Screen } from '@/components/AppUI';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { safeGoogleDestination } from '@/lib/google-auth';
import { User } from '@/lib/models';
import { establishVisitorSession } from '@/lib/visitor-flows';

export default function RegisterScreen() {
  const colors = useColors();
  const { next } = useLocalSearchParams<{ next?: string | string[] }>();
  const { setSession } = useAppContext();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const mutation = useMutation({
    mutationFn: (body: Parameters<typeof registerVisitor>[0]) => registerVisitor(body),
  });
  const nextValue = Array.isArray(next) ? next[0] : next;
  const destination = safeGoogleDestination(nextValue, 'visitor');

  const submit = async () => {
    if (!name.trim() || !phone.trim() || !email.trim() || password.length < 6) {
      Alert.alert(
        'Check your details',
        'Enter your name, phone, and email, and choose a password with at least 6 characters.',
      );
      return;
    }
    try {
      await establishVisitorSession<User>({
        request: () => mutation.mutateAsync({
          display_name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          password,
          device_label: 'SubOffers Mobile',
        }),
        saveSession: setSession,
        missingSessionMessage: 'The server did not return a valid account session.',
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert(
        'Could not create account',
        error instanceof Error ? error.message : 'Please try again.',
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
          eyebrow="Get started"
          title="Create your account"
          subtitle="Save claims and keep your local rewards together."
          right={
            <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()}>
              <Feather name="x" size={22} color={colors.foreground} />
            </Pressable>
          }
        />
        <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <GoogleSignInButton role="visitor" next={destination} />
          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerLabel, { color: colors.mutedForeground }]}>Or register with email</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>
          <Text style={[styles.label, { color: colors.foreground }]}>Your name</Text>
          <TextInput
            accessibilityLabel="Your name"
            autoComplete="name"
            value={name}
            onChangeText={setName}
            placeholder="Full name"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
            testID="register-name"
          />
          <Text style={[styles.label, { color: colors.foreground }]}>Phone number</Text>
          <TextInput
            accessibilityLabel="Phone number"
            autoComplete="tel"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98765 43210"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
            testID="register-phone"
          />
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
            testID="register-email"
          />
          <Text style={[styles.label, { color: colors.foreground }]}>Password</Text>
          <TextInput
            accessibilityLabel="Password"
            autoComplete="new-password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void submit()}
            placeholder="At least 6 characters"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
            testID="register-password"
          />
          <Text style={[styles.note, { color: colors.mutedForeground }]}>
            Your phone number is shared with a business when you claim its offer.
          </Text>
          <ActionButton
            label="Create account"
            icon="arrow-right"
            loading={mutation.isPending}
            onPress={() => void submit()}
            testID="register-submit"
          />
          <View style={styles.registerRow}>
            <Text style={[styles.registerCopy, { color: colors.mutedForeground }]}>Already have an account?</Text>
            <Link href="/login" asChild>
              <Pressable accessibilityRole="link">
                <Text style={[styles.linkText, { color: colors.primary }]}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 32, gap: 22 },
  formCard: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 9 },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, marginTop: 4 },
  input: { minHeight: 49, borderWidth: 1, borderRadius: 13, paddingHorizontal: 13, fontFamily: 'Poppins_400Regular', fontSize: 14 },
  note: { fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 17 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 3 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 5, paddingVertical: 4 },
  registerCopy: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  linkText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
});
