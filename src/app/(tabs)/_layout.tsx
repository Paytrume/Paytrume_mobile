import { Tabs, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { ListTodo, Clock3, LayoutDashboard, Store, Wrench } from 'lucide-react-native';
import { FloatingActionButton } from '../../components/ui/FloatingActionButton';
import { getLastSection, isLandingSection, setLastSection } from '../../features/navigation/last-section';
import { theme } from '../../theme';
// Moe must NOT be imported statically: MoeHost -> useMoeAudio ->
// expo-audio evaluates requireNativeModule('ExpoAudio') (and expo-asset)
// at module load, BEFORE any flag check, so a native-module problem
// crashes startup even with Moe off (build 16). Config is pure JS;
// the host is required only when the flag is exactly 'true'.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MOE } = require('../../features/moe/config');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const MoeHost = MOE.enabled ? require('../../features/moe/MoeHost').MoeHost : null;

/**
 * Bottom-bar button with the approved highlight (Anthony, 2026-12-25):
 * the active tab is a filled Paytrume-orange pill (colors.primary)
 * with a white icon and label, exactly as in the approved home-screen
 * preview; inactive tabs stay plain grey on the bar. The tint colours
 * in screenOptions pair with this — white when focused, grey when not.
 *
 * Why the pill rendered WHITE in build 25 (diagnosed 2026-12-25):
 * Expo Router 56 ships its own fork of React Navigation's bottom
 * tabs, and its BottomTabItem hands a custom tabBarButton the
 * focused state as the 'aria-selected' prop — it does NOT pass
 * accessibilityState.selected, which is what this button originally
 * read. Focused was therefore always undefined, the orange pill
 * style never applied, and the active tab showed only its white
 * tinted icon and label against the white bar: a blank tab. The
 * button now reads 'aria-selected' first (the accessibility label
 * likewise arrives as 'aria-label'), keeping accessibilityState as
 * a fallback.
 */
const PillTabBarButton: React.FC<{
  children?: React.ReactNode;
  onPress?: ((event: any) => void) | null;
  onLongPress?: ((event: any) => void) | null;
  testID?: string;
  accessibilityLabel?: string;
  'aria-label'?: string;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
  'aria-selected'?: boolean;
  style?: any;
}> = (props) => {
  const { children, onPress, onLongPress, testID, style } = props;
  const focused = props['aria-selected'] ?? props.accessibilityState?.selected ?? false;
  return (
    <Pressable
      onPress={onPress ?? undefined}
      onLongPress={onLongPress ?? undefined}
      testID={testID}
      accessibilityLabel={props.accessibilityLabel ?? props['aria-label']}
      accessibilityRole='button'
      accessibilityState={{ selected: focused }}
      style={[style, styles.tabButton, focused && styles.tabButtonActive]}
    >
      {children}
    </Pressable>
  );
};

export default function TabsLayout() {
  const router = useRouter();
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const landingApplied = useRef(false);

  // Remembered landing (Anthony, 2026-12-21): once per tabs mount,
  // if the user last left off in Shop, Services or Errands, open
  // there instead of the Dashboard. First run (nothing stored) stays
  // on the Dashboard.
  useEffect(() => {
    if (landingApplied.current || !rootNavigationState?.key) return;
    landingApplied.current = true;
    let cancelled = false;
    (async () => {
      const last = await getLastSection();
      if (!cancelled && last) {
        router.replace(`/(tabs)/${last}`);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootNavigationState?.key]);

  // Track the last activity section visited so the next open lands
  // there. Only Shop, Services and Errands count; Dashboard, History
  // and Profile visits leave the remembered section untouched.
  const currentTab = segments[segments.length - 1];
  useEffect(() => {
    if (isLandingSection(currentTab)) {
      void setLastSection(currentTab);
    }
  }, [currentTab]);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        initialRouteName='index'
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          // Paired with PillTabBarButton: the focused tab's icon and
          // label are white on the filled Paytrume-orange pill; inactive
          // tabs are grey.
          tabBarActiveTintColor: theme.colors.white,
          tabBarInactiveTintColor: theme.colors.text.tertiary,
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarShowLabel: true,
          tabBarButton: (props) => <PillTabBarButton {...props} />,
        }}
      >
        {/* Bottom bar (Anthony, 2026-12-21), left to right: Shop,
            Services, Dashboard in the centre, Errands, History.
            Profile is out of the bar — it lives in the top-right
            three-line menu (see components/ui/AppMenu). */}
        <Tabs.Screen
          name='marketplace'
          options={{
            title: 'Shop',
            tabBarIcon: ({ color, size }) => <Store size={size} color={color} />,
          }}
        />
        <Tabs.Screen name='services' options={{ title: 'Services', tabBarIcon: ({ color, size }) => <Wrench size={size} color={color} /> }} />
        <Tabs.Screen
          name='index'
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name='errands'
          options={{
            title: 'Errands',
            tabBarIcon: ({ color, size }) => <ListTodo size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name='history'
          options={{
            title: 'History',
            tabBarIcon: ({ color, size }) => <Clock3 size={size} color={color} />,
          }}
        />
        {/* Profile: route kept (the top-right menu and in-app links
            still navigate here), hidden from the bottom bar. */}
        <Tabs.Screen name='profile' options={{ href: null }} />
      </Tabs>

      {/* FAB only shows within tabs layout */}
      <FloatingActionButton />
      {/* Moe: OFF unless EXPO_PUBLIC_VOICE_ASSISTANT_ENABLED is exactly
          'true', and hidden until the authenticated backend returns a
          valid multi-capability set. Nothing is guessed in the app. */}
      {MoeHost ? <MoeHost /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: theme.colors.background.primary,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    paddingTop: 8,
    paddingBottom: 8,
    height: 70,
  },
  tabBarLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  tabButton: {
    borderRadius: 999,
    marginHorizontal: 3,
    paddingVertical: 5,
  },
  tabButtonActive: {
    backgroundColor: theme.colors.primary,
  },
});
