import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { ListTodo, User, LayoutDashboard, Clock3, Store, Wrench } from 'lucide-react-native';
import { FloatingActionButton } from '../../components/ui/FloatingActionButton';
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

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.text.tertiary,
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarShowLabel: true,
        }}
      >
        <Tabs.Screen
          name='index'
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name='marketplace'
          options={{
            title: 'Shop',
            tabBarIcon: ({ color, size }) => <Store size={size} color={color} />,
          }}
        />
        <Tabs.Screen name='services' options={{ title: 'Services', tabBarIcon: ({ color, size }) => <Wrench size={size} color={color} /> }} />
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
        <Tabs.Screen
          name='profile'
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        />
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
});
