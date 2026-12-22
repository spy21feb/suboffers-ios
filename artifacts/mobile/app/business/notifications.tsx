import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  getGetBusinessNotificationsQueryKey,
  useCancelBusinessNotification,
  useCreateBusinessNotification,
  useGetBusinessNotifications,
} from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, Screen } from '@/components/AppUI';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Offer } from '@/lib/models';

interface Notification {
  id: number;
  title: string;
  message: string;
  status: string;
  scheduled_at?: string;
  listing_title?: string;
  city_name?: string;
}
interface NotificationData {
  listings?: Array<Offer & { city_name?: string }>;
  notifications?: Notification[];
  is_business_active?: boolean;
}

export default function BusinessNotificationsScreen() {
  const colors = useColors();
  const { user } = useAppContext();
  const queryClient = useQueryClient();
  const query = useGetBusinessNotifications({ query: { enabled: user?.role === 'business' } });
  const create = useCreateBusinessNotification();
  const cancel = useCancelBusinessNotification();
  const data = apiData<NotificationData>(query.data);
  const [listingId, setListingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [showListings, setShowListings] = useState(false);

  const requestNotification = async () => {
    if (!listingId || !title.trim() || !message.trim() || !scheduledAt.trim()) {
      Alert.alert('Complete the request', 'Choose an offer and add a title, message, and scheduled time.');
      return;
    }
    try {
      await create.mutateAsync({
        data: {
          listing_id: listingId,
          title: title.trim(),
          message: message.trim(),
          scheduled_at: scheduledAt.trim(),
        },
      });
      await queryClient.invalidateQueries({ queryKey: getGetBusinessNotificationsQueryKey() });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTitle('');
      setMessage('');
      setScheduledAt('');
      setListingId(null);
      Alert.alert('Request sent', 'Your scheduled announcement is waiting for admin review.');
    } catch (error) {
      Alert.alert('Could not send request', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const cancelRequest = (item: Notification) => {
    Alert.alert('Cancel this request?', 'This cancels the pending scheduled announcement.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancel.mutateAsync({ id: item.id });
            await queryClient.invalidateQueries({ queryKey: getGetBusinessNotificationsQueryKey() });
          } catch (error) {
            Alert.alert('Could not cancel request', error instanceof Error ? error.message : 'Please try again.');
          }
        },
      },
    ]);
  };

  if (!user || user.role !== 'business') {
    return (
      <Screen>
        <AppHeader title="Offer notifications" />
        <EmptyState title="Business sign-in required" message="Sign in with your business account to manage announcements." icon="briefcase" />
        <ActionButton label="Business sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { next: '/business/notifications' } })} />
      </Screen>
    );
  }
  if (query.isLoading) return <Screen><LoadingState label="Loading notification requests…" /></Screen>;
  if (query.isError) return <Screen><AppHeader title="Offer notifications" /><ErrorState message="Notification requests could not be loaded." onRetry={() => void query.refetch()} /></Screen>;

  return (
    <Screen scroll={false} contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[styles.page, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={25}
      >
        <AppHeader title="Offer notifications" subtitle="Request a scheduled announcement for an active offer." />
        {data?.is_business_active ? (
          <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowListings((value) => !value)}
              style={[styles.listingSelector, { backgroundColor: colors.background, borderColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Offer</Text>
                <Text style={[styles.inputValue, { color: colors.foreground }]}>
                  {data?.listings?.find((item) => item.id === listingId)?.title ?? 'Choose an active offer'}
                </Text>
              </View>
              <Feather name="chevron-down" size={16} color={colors.mutedForeground} />
            </Pressable>
            {showListings ? (
              <View style={styles.listingOptions}>
                {(data?.listings ?? []).map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setListingId(item.id);
                      setShowListings(false);
                    }}
                    style={[styles.listingOption, { borderBottomColor: colors.border }]}
                  >
                    <Text style={[styles.inputValue, { color: colors.foreground }]}>{item.title}</Text>
                    <Text style={[styles.helper, { color: colors.mutedForeground }]}>{item.city_name ?? item.city?.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Field label="Notification title" value={title} onChangeText={setTitle} placeholder="Announcement title" colors={colors} />
            <Field label="Message" value={message} onChangeText={setMessage} placeholder="What should visitors know?" multiline colors={colors} />
            <Field label="Scheduled time (IST)" value={scheduledAt} onChangeText={setScheduledAt} placeholder="YYYY-MM-DD HH:MM" colors={colors} />
            <Text style={[styles.helper, { color: colors.mutedForeground }]}>Requests are reviewed before they are sent. No payment is collected.</Text>
            <ActionButton label="Request announcement" icon="send" loading={create.isPending} onPress={() => void requestNotification()} />
          </View>
        ) : (
          <EmptyState title="Business approval required" message="Your business needs admin approval before it can request notifications." icon="clock" />
        )}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Request history</Text>
        {data?.notifications?.length ? data.notifications.map((item) => (
          <View key={item.id} style={[styles.record, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.recordHeader}>
              <Text style={[styles.recordTitle, { color: colors.foreground }]}>{item.title}</Text>
              <Text style={[styles.status, { color: item.status === 'pending' ? colors.warning : colors.success }]}>{item.status}</Text>
            </View>
            <Text style={[styles.helper, { color: colors.mutedForeground }]}>{item.listing_title ?? ''}{item.city_name ? ` · ${item.city_name}` : ''}</Text>
            <Text style={[styles.recordMessage, { color: colors.foreground }]}>{item.message}</Text>
            <Text style={[styles.helper, { color: colors.mutedForeground }]}>Scheduled {item.scheduled_at ?? ''}</Text>
            {item.status === 'pending' ? (
              <Pressable accessibilityRole="button" onPress={() => cancelRequest(item)} style={styles.cancelRow}>
                <Feather name="x-circle" size={15} color={colors.destructive} />
                <Text style={[styles.cancelText, { color: colors.destructive }]}>Cancel request</Text>
              </Pressable>
            ) : null}
          </View>
        )) : <EmptyState title="No requests yet" message="Your scheduled announcement history will appear here." icon="bell" />}
      </KeyboardAwareScrollViewCompat>
    </Screen>
  );
}

function Field({
  label, value, onChangeText, placeholder, multiline = false, colors,
}: {
  label: string; value: string; onChangeText: (text: string) => void; placeholder: string; multiline?: boolean; colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.messageInput,
          { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 35, gap: 14 },
  form: { borderWidth: 1, borderRadius: 19, padding: 14, gap: 12 },
  listingSelector: { minHeight: 57, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  listingOptions: { borderRadius: 12, overflow: 'hidden' },
  listingOption: { minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
  field: { gap: 6 },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 11, fontFamily: 'Poppins_400Regular', fontSize: 12 },
  inputValue: { fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18 },
  messageInput: { minHeight: 82, paddingTop: 10, textAlignVertical: 'top' },
  helper: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 15 },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, marginTop: 4 },
  record: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 7 },
  recordHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  recordTitle: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  status: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  recordMessage: { fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18 },
  cancelRow: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 4 },
  cancelText: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
});
