import { Feather, Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useGetCities } from '@workspace/api-client-react';
import { ActionButton, AppHeader, LoadingState } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, City } from '@/lib/models';

const nepokidLogo = require('../assets/images/nepokid.png');

export function BrowseTopSection({
  searchText,
  onSearchTextChange,
}: {
  searchText: string;
  onSearchTextChange: (value: string) => void;
}) {
  const colors = useColors();
  const { cityId, setCityId, user } = useAppContext();
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const cityQuery = useGetCities({ query: { staleTime: 60 * 60 * 1000 } });
  const cities = apiData<{ cities?: City[] }>(cityQuery.data)?.cities ?? [];
  const selectedCity = cities.find((city) => String(city.id) === cityId);

  const selectCity = async (city: City | null) => {
    await setCityId(city ? String(city.id) : null);
    setCityPickerOpen(false);
  };

  return (
    <>
      {user?.role !== 'business' ? (
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <View style={styles.brandRow}>
            <Image
              source={nepokidLogo}
              contentFit="contain"
              style={styles.brandLogo}
              accessibilityLabel="SubOffers mascot"
            />
            <View style={styles.brandCopy}>
              <Text style={[styles.brandTitle, { color: colors.primary }]}>SubOffers</Text>
              <Text style={[styles.brandTagline, { color: colors.mutedForeground }]}>
                CELEBRATE LIFE
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose city"
            onPress={() => setCityPickerOpen(true)}
            style={({ pressed }) => [styles.locationTrigger, { opacity: pressed ? 0.72 : 1 }]}
          >
            <View style={styles.locationCopy}>
              <Text style={[styles.locationLabel, { color: colors.mutedForeground }]}>
                Browsing in
              </Text>
              <Text
                style={[styles.locationCity, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {selectedCity?.name ?? 'All cities'}
              </Text>
            </View>
            <View style={styles.locationPin}>
              <Ionicons name="location-outline" size={21} color={colors.primary} />
            </View>
          </Pressable>
        </View>
      ) : null}

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Feather name="search" size={18} color={colors.mutedForeground} />
        <TextInput
          value={searchText}
          onChangeText={onSearchTextChange}
          returnKeyType="search"
          placeholder="Search offers (4+ characters)"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Search offers"
          testID="offer-search-input"
          style={[styles.searchInput, { color: colors.foreground }]}
        />
        {searchText.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => onSearchTextChange('')}
          >
            <Feather name="x-circle" size={18} color={colors.mutedForeground} />
          </Pressable>
        ) : null}
      </View>

      {user?.role !== 'business' ? (
        <Modal
          visible={cityPickerOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setCityPickerOpen(false)}
        >
        <View style={[styles.modalScrim, { backgroundColor: colors.scrim }]}>
          <View style={[styles.citySheet, { backgroundColor: colors.background }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.handle }]} />
            <AppHeader title="Choose a city" subtitle="See offers around you." />
            <Pressable
              accessibilityRole="button"
              onPress={() => void selectCity(null)}
              style={[styles.cityRow, { borderColor: colors.border }]}
            >
              <Text style={[styles.cityName, { color: colors.foreground }]}>All cities</Text>
              {!cityId ? <Feather name="check" size={18} color={colors.primary} /> : null}
            </Pressable>
            {cityQuery.isLoading ? (
              <LoadingState label="Loading cities…" />
            ) : (
              <FlatList
                data={cities}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void selectCity(item)}
                    testID={`city-${item.id}`}
                    style={[styles.cityRow, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.cityName, { color: colors.foreground }]}>
                      {item.name}
                    </Text>
                    {String(item.id) === cityId ? (
                      <Feather name="check" size={18} color={colors.primary} />
                    ) : null}
                  </Pressable>
                )}
              />
            )}
            <ActionButton
              label="Close"
              icon="x"
              onPress={() => setCityPickerOpen(false)}
              secondary
            />
          </View>
        </View>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  brandLogo: { width: 46, height: 46 },
  brandCopy: { gap: 1 },
  brandTitle: { fontFamily: 'Poppins_700Bold', fontSize: 19, lineHeight: 23 },
  brandTagline: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 9,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
  locationTrigger: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: 160 },
  locationCopy: { alignItems: 'flex-end', flexShrink: 1 },
  locationLabel: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 13 },
  locationCity: { fontFamily: 'Poppins_700Bold', fontSize: 13, lineHeight: 17 },
  locationPin: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: { flex: 1, minHeight: 46, fontFamily: 'Poppins_400Regular', fontSize: 13 },
  modalScrim: { flex: 1, justifyContent: 'flex-end' },
  citySheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    gap: 14,
  },
  sheetHandle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 4 },
  cityRow: {
    minHeight: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
  },
  cityName: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
});
