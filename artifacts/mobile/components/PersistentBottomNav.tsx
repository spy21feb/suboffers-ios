import { Feather } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

type NavItem = {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  href: string;
  match: (pathname: string) => boolean;
};

const visitorItems: NavItem[] = [
  {
    label: 'Browse',
    icon: 'home',
    href: '/',
    match: (pathname) =>
      pathname === '/' ||
      pathname.startsWith('/listing/') ||
      pathname.startsWith('/category/') ||
      pathname === '/tags',
  },
  {
    label: 'My Claims',
    icon: 'bookmark',
    href: '/(tabs)/claims',
    match: (pathname) => pathname === '/claims',
  },
  {
    label: 'Rewards',
    icon: 'gift',
    href: '/(tabs)/rewards',
    match: (pathname) => pathname === '/rewards',
  },
  {
    label: 'Account',
    icon: 'user',
    href: '/(tabs)/account',
    match: (pathname) => pathname === '/account',
  },
];

const businessItems: NavItem[] = [
  {
    label: 'Business',
    icon: 'briefcase',
    href: '/business',
    match: (pathname) => pathname === '/business' || pathname.startsWith('/business/'),
  },
  {
    label: 'Verify',
    icon: 'check-square',
    href: '/business/verify',
    match: (pathname) => pathname === '/business/verify',
  },
  {
    label: 'Claims',
    icon: 'credit-card',
    href: '/business/claims',
    match: (pathname) => pathname === '/business/claims',
  },
  {
    label: 'Browse',
    icon: 'home',
    href: '/',
    match: (pathname) =>
      pathname === '/' ||
      pathname.startsWith('/listing/') ||
      pathname.startsWith('/category/') ||
      pathname === '/tags',
  },
  {
    label: 'Account',
    icon: 'user',
    href: '/(tabs)/account',
    match: (pathname) => pathname === '/account',
  },
];

export function PersistentBottomNav() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { user } = useAppContext();
  const items = user?.role === 'business' ? businessItems : visitorItems;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: 'rgba(255, 255, 255, 0.96)',
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {items.map((item) => {
        const selected = item.match(pathname);
        const color = selected ? colors.primary : colors.mutedForeground;
        return (
          <Pressable
            key={item.label}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected }}
            onPress={() => router.navigate(item.href as never)}
            style={({ pressed }) => [
              styles.item,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather
              name={item.icon}
              size={21}
              color={color}
              style={selected ? styles.activeIcon : undefined}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color,
                  fontFamily: selected ? 'Poppins_600SemiBold' : 'Poppins_500Medium',
                },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  item: {
    minWidth: 58,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 3,
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
  activeIcon: { transform: [{ scale: 1.04 }] },
  label: { fontSize: 10, lineHeight: 14 },
});
