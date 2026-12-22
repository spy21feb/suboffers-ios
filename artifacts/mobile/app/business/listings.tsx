import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BusinessListingInput,
  getGetBusinessDashboardQueryKey,
  getGetListingsQueryKey,
  useCreateBusinessListing,
  useGetCategories,
  useGetBusinessDashboard,
  useGetBusinessListing,
  useGetCities,
  useGetTags,
  useUpdateBusinessListing,
} from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, LoadingState, Screen } from '@/components/AppUI';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Category, City, Offer, OfferTag } from '@/lib/models';
import {
  buildBusinessListingInput,
  getMissingBusinessListingFields,
  saveBusinessListing,
} from '@/lib/business-flows';

interface BusinessListingResponse { listing?: Offer }
interface BusinessDashboardResponse { business?: { is_active?: boolean } }

export default function BusinessListingsScreen() {
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const editingId = Number(editId) || 0;
  const { user } = useAppContext();
  const colors = useColors();
  const queryClient = useQueryClient();
  const dashboardQuery = useGetBusinessDashboard({ query: { enabled: user?.role === 'business' } });
  const listingQuery = useGetBusinessListing(editingId, { query: { enabled: editingId > 0 } });
  const citiesQuery = useGetCities();
  const categoriesQuery = useGetCategories();
  const tagsQuery = useGetTags();
  const [permission, requestPermission] = ImagePicker.useMediaLibraryPermissions();
  const create = useCreateBusinessListing();
  const update = useUpdateBusinessListing();
  const [image, setImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [picker, setPicker] = useState<'city' | 'category' | null>(null);
  const [cityId, setCityId] = useState('');
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [likeValue, setLikeValue] = useState('');
  const listing = apiData<BusinessListingResponse>(listingQuery.data)?.listing;
  const dashboard = apiData<BusinessDashboardResponse>(dashboardQuery.data);
  const cities = apiData<{ cities?: City[] }>(citiesQuery.data)?.cities ?? [];
  const categories = apiData<{ categories?: Category[] }>(categoriesQuery.data)?.categories ?? [];
  const tagSuggestions = apiData<{ tags?: OfferTag[] }>(tagsQuery.data)?.tags ?? [];
  const pickerItems = picker === 'city'
    ? cities.map((item) => ({ value: String(item.id), label: item.name }))
    : categories.map((item) => ({ value: item.key, label: item.label }));

  const loadedListing = useMemo(() => listing, [listing]);

  const pickImage = async () => {
    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.86,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled) setImage(result.assets[0]);
  };

  const submit = async () => {
    const finalTitle = title.trim() || loadedListing?.title || '';
    const finalCategory = category || loadedListing?.category?.key || '';
    const finalCityId = cityId || String(loadedListing?.city?.id ?? '');
    const finalAddress = address.trim() || loadedListing?.address || '';
    const finalDescription = description.trim() || loadedListing?.description || '';
    const finalStartDate = startDate.trim() || loadedListing?.start_date || '';
    const finalEndDate = endDate.trim() || loadedListing?.end_date || '';
    const finalTags = tags.trim() || loadedListing?.tags?.map((tag) => tag.name).join(', ') || '';
    const finalLikeValue = likeValue.trim() || String(loadedListing?.like_value ?? '0.25');
    const missingFields = getMissingBusinessListingFields({
      title: finalTitle,
      category: finalCategory,
      city_id: Number(finalCityId),
      address: finalAddress,
      description: finalDescription,
      start_date: finalStartDate,
      end_date: finalEndDate,
    });
    if (missingFields.length) {
      Alert.alert('Complete the required fields', 'Add a title, category, city, address, description, and start and end times.');
      return;
    }
    const fields: Omit<BusinessListingInput, 'image'> = {
      title: finalTitle,
      category: finalCategory,
      city_id: Number(finalCityId),
      address: finalAddress,
      description: finalDescription,
      tags_csv: finalTags,
      start_date: finalStartDate,
      end_date: finalEndDate,
      like_value: Number(finalLikeValue) || 0.25,
    };
    try {
      const imageBlob = image
        ? (Platform.OS === 'web'
            ? image.file ?? await fetch(image.uri).then((response) => response.blob())
            : new File(image.uri)) as unknown as Blob
        : undefined;
      const body = buildBusinessListingInput(fields, imageBlob);
      const outcome = await saveBusinessListing({
        editingId,
        body,
        create: (data) => create.mutateAsync({ data }),
        update: (id, data) => update.mutateAsync({ id, data }),
        invalidate: async () => {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: getGetBusinessDashboardQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey() }),
          ]);
        },
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(outcome === 'updated' ? 'Offer updated' : 'Offer created', 'Your business listing has been saved.');
      router.replace('/business');
    } catch (error) {
      Alert.alert('Could not save offer', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  if (!user || user.role !== 'business') {
    return (
      <Screen>
        <AppHeader title="Your offers" subtitle="Business account access is required." />
        <EmptyState title="Sign in as a business" message="Only registered businesses can create or edit listings." icon="briefcase" />
        <ActionButton label="Business sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { next: '/business/listings' } })} />
      </Screen>
    );
  }

  if (listingQuery.isLoading || dashboardQuery.isLoading) {
    return <Screen><LoadingState label="Loading listing tools…" /></Screen>;
  }
  if (editingId && listingQuery.isError) {
    return <Screen><AppHeader title="Edit offer" /><EmptyState title="Could not load this offer" message="Return to your business workspace and try again." icon="alert-circle" /></Screen>;
  }
  const activeBusiness = Boolean(dashboard?.business?.is_active);
  if (!activeBusiness) {
    return (
      <Screen>
        <AppHeader title="Create an offer" subtitle="Business activation is required first." />
        <EmptyState title="Waiting for approval" message="You can review existing offers, but new listings are enabled after admin approval." icon="clock" />
        <ActionButton label="Back to business" icon="arrow-left" secondary onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen scroll={false} contentStyle={{ paddingHorizontal: 0, paddingTop: 0 }}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[styles.page, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={22}
      >
        <AppHeader
          title={editingId ? 'Edit offer' : 'Create an offer'}
          subtitle="Share a current offer with people nearby."
          right={
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()}>
              <Feather name="x" size={21} color={colors.foreground} />
            </Pressable>
          }
        />
        <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Field label="Offer title" value={title || loadedListing?.title || ''} onChangeText={setTitle} placeholder="A clear, short offer name" colors={colors} />
          <View style={styles.selectorRow}>
            <SelectorField label="Category" value={category ? categories.find((item) => item.key === category)?.label ?? category : loadedListing?.category?.label ?? 'Choose category'} onPress={() => setPicker('category')} colors={colors} />
            <SelectorField label="City" value={cityId ? cities.find((item) => String(item.id) === cityId)?.name ?? cityId : loadedListing?.city?.name ?? 'Choose city'} onPress={() => setPicker('city')} colors={colors} />
          </View>
          <Field label="Address" value={address || loadedListing?.address || ''} onChangeText={setAddress} placeholder="Business address" colors={colors} />
          <Field label="Description" value={description || loadedListing?.description || ''} onChangeText={setDescription} placeholder="Explain what the customer gets" multiline colors={colors} />
          <Field label="Tags" value={tags || loadedListing?.tags?.map((tag) => tag.name).join(', ') || ''} onChangeText={setTags} placeholder="Family friendly, 20% off" colors={colors} />
          {tagSuggestions.length ? (
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Suggestions: {tagSuggestions.map((tag) => tag.name).join(', ')}
            </Text>
          ) : null}
          <Field label="Starts (IST)" value={startDate || loadedListing?.start_date || ''} onChangeText={setStartDate} placeholder="YYYY-MM-DD HH:MM" colors={colors} />
          <Field label="Ends (IST)" value={endDate || loadedListing?.end_date || ''} onChangeText={setEndDate} placeholder="YYYY-MM-DD HH:MM" colors={colors} />
          <Field label="njoyMoney per like (₹)" value={likeValue || String(loadedListing?.like_value ?? '0.25')} onChangeText={setLikeValue} placeholder="0.25" keyboardType="decimal-pad" colors={colors} />
          <Pressable
            accessibilityRole="button"
            onPress={() => void pickImage()}
            style={[styles.imagePicker, { backgroundColor: colors.secondary }]}
          >
            {image ? (
              <Image source={{ uri: image.uri }} style={styles.previewImage} />
            ) : loadedListing?.image_url ? (
              <Image source={{ uri: loadedListing.image_url }} style={styles.previewImage} />
            ) : (
              <Feather name="image" size={20} color={colors.primary} />
            )}
            <Text style={[styles.imagePickerText, { color: colors.secondaryForeground }]}>
              {image ? 'Change image' : loadedListing?.image_url ? 'Replace current image' : 'Add an offer image (optional)'}
            </Text>
          </Pressable>
          <ActionButton
            label={editingId ? 'Save offer' : 'Create offer'}
            icon="check"
            loading={create.isPending || update.isPending}
            onPress={() => void submit()}
            testID="save-business-listing"
          />
        </View>
      </KeyboardAwareScrollViewCompat>

      <Modal visible={Boolean(picker)} transparent animationType="slide" onRequestClose={() => setPicker(null)}>
        <View style={[styles.modalScrim, { backgroundColor: colors.scrim }]}>
          <View style={[styles.pickerSheet, { backgroundColor: colors.background }]}>
            <Text style={[styles.pickerTitle, { color: colors.foreground }]}>Choose {picker}</Text>
            <FlatList
              data={pickerItems}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => {
                const { label, value } = item;
                return (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (picker === 'city') setCityId(value);
                      else setCategory(value);
                      setPicker(null);
                    }}
                    style={[styles.pickerItem, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.foreground }]}>{label}</Text>
                    <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
                  </Pressable>
                );
              }}
              ListEmptyComponent={<LoadingState label="Loading choices…" />}
            />
            <ActionButton label="Close" icon="x" secondary onPress={() => setPicker(null)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function SelectorField({
  label,
  value,
  onPress,
  colors,
}: {
  label: string;
  value: string;
  onPress: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.selectorField, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.selectorValue}>
        <Text style={[styles.fieldValue, { color: colors.foreground }]} numberOfLines={1}>{value}</Text>
        <Feather name="chevron-down" size={15} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType = 'default',
  colors,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'decimal-pad';
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[
          styles.fieldInput,
          multiline && styles.multilineInput,
          { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 25, paddingBottom: 34, gap: 17 },
  form: { borderWidth: 1, borderRadius: 20, padding: 15, gap: 13 },
  field: { gap: 6 },
  fieldLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
  fieldInput: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 11, fontFamily: 'Poppins_400Regular', fontSize: 12 },
  multilineInput: { minHeight: 96, paddingTop: 10, textAlignVertical: 'top' },
  selectorRow: { flexDirection: 'row', gap: 9 },
  selectorField: { flex: 1, minHeight: 60, borderWidth: 1, borderRadius: 12, padding: 9, justifyContent: 'center', gap: 5 },
  selectorValue: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 },
  fieldValue: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 11 },
  hint: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 15, marginTop: -7 },
  imagePicker: { minHeight: 59, borderRadius: 13, padding: 9, flexDirection: 'row', alignItems: 'center', gap: 11 },
  previewImage: { width: 45, height: 40, borderRadius: 8 },
  imagePickerText: { fontFamily: 'Poppins_500Medium', fontSize: 11 },
  modalScrim: { flex: 1, justifyContent: 'flex-end' },
  pickerSheet: { maxHeight: '72%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 13 },
  pickerTitle: { fontFamily: 'Poppins_700Bold', fontSize: 19 },
  pickerItem: { minHeight: 47, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerItemText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
});
