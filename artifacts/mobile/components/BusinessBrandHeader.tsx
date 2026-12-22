import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

const nepokidLogo = require('../assets/images/nepokid.png');

export function BusinessBrandHeader() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
          paddingTop: insets.top + 5,
        },
      ]}
    >
      <View style={styles.brandRow}>
        <Image
          source={nepokidLogo}
          contentFit="contain"
          style={styles.logo}
          accessibilityLabel="SubOffers mascot"
        />
        <View style={styles.brandCopy}>
          <Text style={[styles.brandTitle, { color: colors.primary }]}>SubOffers</Text>
          <Text style={[styles.brandTagline, { color: colors.mutedForeground }]}>
            CELEBRATE LIFE
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 58,
    paddingHorizontal: 14,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'flex-end',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 43, height: 43 },
  brandCopy: { gap: 1 },
  brandTitle: { fontFamily: 'Poppins_700Bold', fontSize: 19, lineHeight: 23 },
  brandTagline: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 9,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
});
