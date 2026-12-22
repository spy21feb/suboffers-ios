import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  getGetBusinessDashboardQueryKey,
  useGetBusinessProfile,
  useUpdateBusinessProfile,
} from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, Screen } from '@/components/AppUI';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData } from '@/lib/models';

interface BusinessProfile {
  business_name?: string;
  contact_person?: string;
  business_category?: string;
  phone?: string;
  phone2?: string;
  business_address?: string;
  business_city?: string;
  business_country?: string;
  business_map_url?: string;
  subscription_type?: string;
}
interface ProfileResponse {
  profile?: BusinessProfile;
  available_fields?: string[];
  is_business_active?: boolean;
}

export default function BusinessProfileScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const queryClient = useQueryClient();
  const query = useGetBusinessProfile({ query: { enabled: user?.role === 'business' } });
  const mutation = useUpdateBusinessProfile();
  const data = apiData<ProfileResponse>(query.data);
  const profile = data?.profile ?? {};
  const available = new Set(data?.available_fields ?? []);
  const [values, setValues] = useState<BusinessProfile>({});

  const update = (key: keyof BusinessProfile, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  const valueFor = (key: keyof BusinessProfile) =>
    values[key] === undefined ? String(profile[key] ?? '') : String(values[key] ?? '');
  const field = (
    key: keyof BusinessProfile,
    label: string,
    required = false,
    visible = true,
    keyboardType: 'default' | 'phone-pad' | 'url' = 'default',
  ) => visible ? (
    <View key={key} style={styles.field}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}{required ? ' · Required' : ''}</Text>
      <TextInput
        value={valueFor(key)}
        onChangeText={(text) => update(key, text)}
        autoCapitalize={key === 'business_map_url' ? 'none' : undefined}
        keyboardType={keyboardType}
        placeholder={label}
        placeholderTextColor={colors.mutedForeground}
        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
      />
    </View>
  ) : null;

  const save = async () => {
    const businessName = valueFor('business_name').trim();
    const phone = valueFor('phone').trim();
    if (!businessName || !phone) {
      Alert.alert('Complete required details', 'Business name and primary phone are required.');
      return;
    }
    try {
      await mutation.mutateAsync({ data: values as Record<string, unknown> });
      await Promise.all([
        query.refetch(),
        queryClient.invalidateQueries({ queryKey: getGetBusinessDashboardQueryKey() }),
      ]);
      Alert.alert('Profile saved', 'Your business details have been updated.');
    } catch (error) {
      Alert.alert('Could not save profile', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  if (!user || user.role !== 'business') {
    return (
      <Screen>
        <AppHeader title="Business profile" />
        <EmptyState title="Business sign-in required" message="Sign in with your business account to edit these details." icon="briefcase" />
        <ActionButton label="Business sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { next: '/business/profile' } })} />
      </Screen>
    );
  }
  if (query.isLoading) return <Screen><LoadingState label="Loading business profile…" /></Screen>;
  if (query.isError) return <Screen><AppHeader title="Business profile" /><ErrorState message="Your profile could not be loaded." onRetry={() => void query.refetch()} /></Screen>;

  return (
    <Screen scroll={false} contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[styles.page, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <AppHeader
          title="Business profile"
          subtitle={data?.is_business_active ? 'Your business is active.' : 'Admin approval is required to publish new offers.'}
          right={<Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()}><Feather name="x" size={21} color={colors.foreground} /></Pressable>}
        />
        <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {field('contact_person', 'Contact person', false, available.has('contact_person'))}
          {field('business_name', 'Business name', true)}
          {field('business_category', 'Business category', false, available.has('business_category'))}
          {field('phone', 'Primary phone', true, true, 'phone-pad')}
          {field('phone2', 'Alternate phone', false, available.has('phone2'), 'phone-pad')}
          {field('business_address', 'Business address', false, available.has('business_address'))}
          {field('business_city', 'Business city', false, available.has('business_city'))}
          {field('business_country', 'Country', false, available.has('business_country'))}
          {field('business_map_url', 'Google Maps link', false, available.has('business_map_url'), 'url')}
          {profile.subscription_type ? (
            <View style={[styles.planInfo, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.label, { color: colors.secondaryForeground }]}>Plan</Text>
              <Text style={[styles.planText, { color: colors.secondaryForeground }]}>{profile.subscription_type} · managed by SubOffers</Text>
            </View>
          ) : null}
          <ActionButton label="Save profile" icon="check" loading={mutation.isPending} onPress={() => void save()} testID="save-business-profile" />
        </View>
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 25, paddingBottom: 36, gap: 18 },
  form: { borderWidth: 1, borderRadius: 20, padding: 15, gap: 13 },
  field: { gap: 6 },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
  input: { minHeight: 47, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontFamily: 'Poppins_400Regular', fontSize: 13 },
  planInfo: { padding: 12, borderRadius: 13, gap: 4 },
  planText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
});
