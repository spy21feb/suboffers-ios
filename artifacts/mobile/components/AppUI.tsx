import { Feather, Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useAppContext } from '@/context/AppContext';
import { Offer, OfferTag } from '@/lib/models';

export function Screen({
  children,
  refreshing,
  onRefresh,
  scroll = true,
  contentStyle,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  contentStyle?: object;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { user } = useAppContext();
  const hasBusinessHeader =
    user?.role === 'business' &&
    pathname !== '/login' &&
    pathname !== '/register' &&
    pathname !== '/auth/google/complete';
  const paddingBottom = insets.bottom + (Platform.OS === 'web' ? 34 : 24);
  return (
    <SafeAreaView
      edges={hasBusinessHeader ? ['left', 'right'] : ['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {scroll ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            ) : undefined
          }
          contentContainerStyle={[
            styles.screenContent,
            { paddingBottom: paddingBottom + 76 },
            contentStyle,
          ]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1, paddingBottom }, contentStyle]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

export function AppHeader({
  title,
  eyebrow,
  subtitle,
  right,
}: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        {eyebrow ? (
          <Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow}</Text>
        ) : null}
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function SectionHeading({
  title,
  eyebrow,
  action,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingCopy}>
        {eyebrow ? (
          <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>{eyebrow}</Text>
        ) : null}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      </View>
      {action}
    </View>
  );
}

export function TagFilter({
  tags,
  selectedTagId,
  loading,
  error,
  onSelect,
  onRetry,
}: {
  tags: OfferTag[];
  selectedTagId: number | null;
  loading: boolean;
  error: boolean;
  onSelect: (tagId: number | null) => void;
  onRetry: () => void;
}) {
  const colors = useColors();
  const renderChip = (tag: OfferTag | null) => {
    const selected = tag ? selectedTagId === Number(tag.id) : selectedTagId === null;
    const label = tag?.name ?? 'All tags';
    return (
      <Pressable
        key={tag ? `tag-${tag.id}` : 'tag-all'}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onPress={() => onSelect(tag ? Number(tag.id) : null)}
        testID={tag ? `tag-filter-${tag.id}` : 'tag-filter-all'}
        style={({ pressed }) => [
          styles.tagFilterChip,
          {
            backgroundColor: selected ? colors.tagChipActiveBg : 'transparent',
            borderColor: selected ? colors.primary : colors.tagChipBorder,
            opacity: pressed ? 0.72 : 1,
          },
        ]}
      >
        <Feather
          name={tag ? 'percent' : 'sliders'}
          size={13}
          color={selected ? colors.primary : colors.foreground}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.tagFilterChipText,
            { color: selected ? colors.primary : colors.foreground },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.tagFilter}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tagFilterRow}
        accessibilityLabel="Offer tag filters"
      >
        {renderChip(null)}
        {tags.map((tag) => renderChip(tag))}
      </ScrollView>
      {loading ? (
        <View style={styles.tagFilterStatus} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.tagFilterHint, { color: colors.mutedForeground }]}>Loading tags…</Text>
        </View>
      ) : error ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading offer tags"
          onPress={onRetry}
          style={styles.tagFilterStatus}
          testID="tag-filter-retry"
        >
          <Feather name="rotate-cw" size={13} color={colors.primary} />
          <Text style={[styles.tagFilterHint, { color: colors.primary }]}>
            Tags could not load. Tap to retry.
          </Text>
        </Pressable>
      ) : tags.length === 0 ? (
        <Text style={[styles.tagFilterHint, { color: colors.mutedForeground }]}>
          No tags are available for these filters.
        </Text>
      ) : null}
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  icon,
  secondary = false,
  disabled = false,
  loading = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Feather>['name'];
  secondary?: boolean;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
}) {
  const colors = useColors();
  const backgroundColor = secondary ? colors.secondary : colors.primary;
  const foregroundColor = secondary ? colors.secondaryForeground : colors.primaryForeground;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.actionButton,
        { backgroundColor, opacity: disabled ? 0.48 : pressed ? 0.84 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foregroundColor} />
      ) : (
        <>
          {icon ? <Feather name={icon} size={17} color={foregroundColor} /> : null}
          <Text style={[styles.actionText, { color: foregroundColor }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Feather name={icon} size={20} color={colors.foreground} />
    </Pressable>
  );
}

export function OfferCard({
  offer,
  onPress,
  compact = false,
}: {
  offer: Offer;
  onPress: () => void;
  compact?: boolean;
}) {
  const colors = useColors();
  const category = offer.category?.label ?? 'Local offer';
  const image = offer.image_url || undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View offer: ${offer.title}${offer.tags?.length ? `. Tags: ${offer.tags.map((tag) => tag.name).join(', ')}` : ''}`}
      onPress={onPress}
      testID={`offer-card-${offer.id}`}
      style={({ pressed }) => [
        styles.offerCard,
        compact ? styles.offerCardCompact : null,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.992 : 1 }],
        },
      ]}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          contentFit="cover"
          transition={180}
          style={compact ? styles.offerImageCompact : styles.offerImage}
        />
      ) : (
        <View
          style={[
            compact ? styles.offerImageCompact : styles.offerImage,
            styles.offerImageFallback,
            { backgroundColor: colors.secondary },
          ]}
        >
          <Ionicons name="pricetag-outline" size={compact ? 24 : 30} color={colors.primary} />
        </View>
      )}
      <View style={compact ? styles.offerDetailsCompact : styles.offerDetails}>
        <View style={styles.offerMeta}>
          <Text style={[styles.offerCategory, { color: colors.primary }]} numberOfLines={1}>
            {category}
          </Text>
          {offer.city?.name && !compact ? (
            <Text style={[styles.offerCity, { color: colors.mutedForeground }]} numberOfLines={1}>
              {offer.city.name}
            </Text>
          ) : null}
        </View>
        <Text
          style={[compact ? styles.offerTitleCompact : styles.offerTitle, { color: colors.foreground }]}
          numberOfLines={2}
        >
          {offer.title}
        </Text>
        {offer.business?.name ? (
          <Text style={[styles.offerBusiness, { color: colors.mutedForeground }]} numberOfLines={1}>
            {offer.business.name}
          </Text>
        ) : null}
        {offer.tags?.length && !compact ? (
          <View style={styles.offerTagRow}>
            {offer.tags.slice(0, 3).map((tag) => (
              <View
                key={tag.id}
                testID={`offer-tag-${tag.id}`}
                style={[styles.offerTag, { backgroundColor: colors.secondary }]}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.offerTagText, { color: colors.secondaryForeground }]}
                >
                  {tag.name}
                </Text>
              </View>
            ))}
            {offer.tags.length > 3 ? (
              <View style={[styles.offerTag, { backgroundColor: colors.muted }]}>
                <Text style={[styles.offerTagText, { color: colors.mutedForeground }]}>
                  +{offer.tags.length - 3}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={styles.offerFooter}>
          <View style={styles.offerSocial}>
            <Feather name="heart" size={13} color={colors.primary} />
            <Text style={[styles.offerCount, { color: colors.mutedForeground }]}>
              {offer.likes_count ?? 0}
            </Text>
          </View>
          {offer.is_featured ? (
            <View style={[styles.featuredTag, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.featuredText, { color: colors.secondaryForeground }]}>Featured</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function LoadingState({ label = 'Loading offers…' }: { label?: string }) {
  const colors = useColors();
  return (
    <View style={styles.stateBox} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.stateText, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Feather name="wifi-off" size={22} color={colors.primary} />
      <Text style={[styles.stateTitle, { color: colors.foreground }]}>Couldn’t load this</Text>
      <Text style={[styles.stateText, { color: colors.mutedForeground }]}>{message}</Text>
      <ActionButton label="Try again" icon="rotate-cw" onPress={onRetry} secondary />
    </View>
  );
}

export function EmptyState({
  title,
  message,
  icon = 'search',
}: {
  title: string;
  message: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
}) {
  const colors = useColors();
  return (
    <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Feather name={icon} size={24} color={colors.primary} />
      <Text style={[styles.stateTitle, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.stateText, { color: colors.mutedForeground }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: {
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 540 : undefined,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'web' ? 67 : 8,
    gap: 18,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 2 },
  headerCopy: { flex: 1, gap: 3 },
  eyebrow: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase' },
  headerTitle: { fontFamily: 'Poppins_700Bold', fontSize: 27, lineHeight: 34 },
  headerSubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 13, lineHeight: 20, marginTop: 2 },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  sectionHeadingCopy: { flex: 1, gap: 2 },
  sectionEyebrow: { fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase' },
  sectionTitle: { fontFamily: 'Poppins_700Bold', fontSize: 20, lineHeight: 26 },
  tagFilter: { gap: 8 },
  tagFilterRow: { gap: 8, paddingRight: 12 },
  tagFilterChip: {
    minHeight: 36,
    maxWidth: 200,
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  tagFilterChipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  tagFilterStatus: { minHeight: 26, flexDirection: 'row', alignItems: 'center', gap: 7 },
  tagFilterHint: { fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 15 },
  actionButton: { minHeight: 48, borderRadius: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  actionText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  offerCard: { flex: 1, minWidth: 240, maxWidth: 420, borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  offerCardCompact: { minWidth: 0, maxWidth: undefined, borderRadius: 16, marginBottom: 0 },
  offerImage: { width: '100%', height: 158 },
  offerImageCompact: { width: '100%', height: 112 },
  offerImageFallback: { alignItems: 'center', justifyContent: 'center' },
  offerDetails: { padding: 14, gap: 5 },
  offerDetailsCompact: { padding: 10, gap: 4 },
  offerMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  offerCategory: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase' },
  offerCity: { maxWidth: '48%', fontFamily: 'Poppins_500Medium', fontSize: 11 },
  offerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, lineHeight: 22 },
  offerTitleCompact: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 18 },
  offerBusiness: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  offerTagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 },
  offerTag: { maxWidth: 145, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 4 },
  offerTagText: { fontFamily: 'Poppins_500Medium', fontSize: 9 },
  offerFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 },
  offerSocial: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  offerCount: { fontFamily: 'Poppins_500Medium', fontSize: 11 },
  featuredTag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  featuredText: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  stateBox: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  stateCard: { borderWidth: 1, borderRadius: 18, alignItems: 'center', gap: 9, padding: 22 },
  stateTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, textAlign: 'center' },
  stateText: { fontFamily: 'Poppins_400Regular', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
