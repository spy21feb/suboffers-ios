import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  useGetMe,
  useGetPremiumStatus,
  useLogout,
  useUpdateProfile,
} from '@workspace/api-client-react';
import {
  ActionButton,
  AppHeader,
  EmptyState,
  LoadingState,
  Screen,
  SectionHeading,
} from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, User } from '@/lib/models';
import { extractPremiumStatus, premiumStatusMessage } from '@/lib/premium';

interface CurrentUserResponse { user?: User }

function MenuRow({
  title,
  subtitle,
  icon,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.78 : 1 },
      ]}
    >
      <View style={[styles.menuIcon, { backgroundColor: colors.secondary }]}>
        <Feather name={icon} size={17} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.menuSubtitle, { color: colors.mutedForeground }]}>{subtitle}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function AccountScreen() {
  const colors = useColors();
  const { user, ready, setUser, signOut } = useAppContext();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState('');
  const meQuery = useGetMe({ query: { enabled: Boolean(user) } });
  const premiumQuery = useGetPremiumStatus({
    query: { enabled: user?.role === 'visitor' },
  });
  const updateProfile = useUpdateProfile();
  const logout = useLogout();
  const profile = apiData<CurrentUserResponse>(meQuery.data)?.user ?? user;
  const premium = extractPremiumStatus(premiumQuery.data);

  const savePhone = async () => {
    if (!phone.trim()) {
      Alert.alert('Add your phone number', 'Enter a phone number before saving.');
      return;
    }
    try {
      const response = await updateProfile.mutateAsync({ data: { phone: phone.trim() } });
      const updated = apiData<CurrentUserResponse>(response)?.user;
      if (updated) await setUser(updated);
      setPhone('');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Phone number saved', 'Your account details are up to date.');
      await meQuery.refetch();
    } catch (error) {
      Alert.alert('Could not save your phone', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const doLogout = async () => {
    try {
      await logout.mutateAsync();
    } catch {
      // Clear the local session even if the server is temporarily unreachable.
    }
    await signOut();
    queryClient.clear();
    router.replace('/(tabs)');
  };

  const openBusinessRegistration = async () => {
    const base = process.env.EXPO_PUBLIC_API_BASE_URL;
    if (!base) {
      Alert.alert('Business registration unavailable', 'Open the SubOffers website to register your business.');
      return;
    }
    try {
      await Linking.openURL(`${base.replace(/\/+$/, '')}/register?as=business`);
    } catch {
      Alert.alert('Could not open the website', 'Please try again later.');
    }
  };

  if (!ready) {
    return (
      <Screen>
        <LoadingState label="Loading your account…" />
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <AppHeader eyebrow="Your local account" title="Account" subtitle="Sign in to keep your offers and rewards close." />
        <EmptyState title="Make the most of SubOffers" message="Sign in to claim offers, track rewards, and manage your account." icon="user" />
        <ActionButton label="Sign in" icon="log-in" onPress={() => router.push('/login')} />
        <ActionButton label="Create a visitor account" icon="user-plus" secondary onPress={() => router.push('/register')} />
        <MenuRow title="Business owner?" subtitle="Register your business on the SubOffers website." icon="briefcase" onPress={() => void openBusinessRegistration()} />
      </Screen>
    );
  }

  return (
    <Screen refreshing={meQuery.isRefetching} onRefresh={() => void meQuery.refetch()}>
      <AppHeader eyebrow={profile?.role === 'business' ? 'Business account' : 'Your local account'} title="Account" />
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: colors.secondary }]}>
          <Ionicons name={profile?.role === 'business' ? 'storefront-outline' : 'person-outline'} size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.profileName, { color: colors.foreground }]}>
            {profile?.business_name || profile?.display_name || 'SubOffers member'}
          </Text>
          <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{profile?.email ?? ''}</Text>
          <Text style={[styles.profileRole, { color: colors.primary }]}>
            {profile?.role === 'business' ? 'Business account' : 'Visitor account'}
          </Text>
        </View>
      </View>

      {profile?.role === 'business' ? (
        <MenuRow
          title="My Business"
          subtitle="Manage listings, claims, and your profile."
          icon="briefcase"
          onPress={() => router.push('/business')}
        />
      ) : (
        <>
          <View style={[styles.phoneCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <SectionHeading title="Phone number" />
            <Text style={[styles.menuSubtitle, { color: colors.mutedForeground }]}>
              {profile?.phone || 'Add a phone number to keep your account complete.'}
            </Text>
            <TextInput
              accessibilityLabel="Phone number"
              autoComplete="tel"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              placeholder={profile?.phone || '+91 98765 43210'}
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
              testID="account-phone"
            />
            <ActionButton
              label="Save phone"
              icon="check"
              loading={updateProfile.isPending}
              onPress={() => void savePhone()}
              secondary
              testID="save-phone"
            />
          </View>
          <View style={[styles.premiumCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.premiumHeading}>
              <View style={[styles.menuIcon, { backgroundColor: colors.secondary }]}>
                <Feather name="star" size={17} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: colors.foreground }]}>SubOffers Premium</Text>
                <Text style={[styles.menuSubtitle, { color: colors.mutedForeground }]}>
                  {premiumQuery.isLoading
                    ? 'Checking your membership…'
                    : premiumQuery.isError || !premium
                      ? 'View membership details and try again.'
                      : premiumStatusMessage(premium.status)}
                </Text>
              </View>
            </View>
            {premium?.membership_number ? (
              <Text style={[styles.memberNumber, { color: colors.primary }]}>{premium.membership_number}</Text>
            ) : null}
            <ActionButton
              label="View Premium"
              icon="arrow-up-right"
              onPress={() => router.push('/premium')}
              secondary
              testID="account-premium-details"
            />
          </View>
        </>
      )}

      {profile?.role !== 'business' ? (
        <>
          <MenuRow title="My claims" subtitle="View active and expired offer codes." icon="bookmark" onPress={() => router.push('/(tabs)/claims')} />
          <MenuRow title="My rewards" subtitle="Track njoyMoney and redemption activity." icon="gift" onPress={() => router.push('/(tabs)/rewards')} />
        </>
      ) : null}
      <ActionButton label="Sign out" icon="log-out" onPress={() => void doLogout()} secondary testID="sign-out" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileCard: { borderWidth: 1, borderRadius: 18, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 13 },
  avatar: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontFamily: 'Poppins_600SemiBold', fontSize: 15 },
  profileEmail: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 2 },
  profileRole: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, marginTop: 4 },
  menuRow: { minHeight: 74, borderWidth: 1, borderRadius: 17, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 11 },
  menuIcon: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  menuTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  menuSubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 17, marginTop: 2 },
  phoneCard: { borderWidth: 1, borderRadius: 18, padding: 15, gap: 11 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 13, paddingHorizontal: 13, fontFamily: 'Poppins_400Regular', fontSize: 14 },
  premiumCard: { borderWidth: 1, borderRadius: 18, padding: 15, gap: 13 },
  premiumHeading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  memberNumber: { fontFamily: 'Poppins_700Bold', fontSize: 18, letterSpacing: 1.5 },
});
