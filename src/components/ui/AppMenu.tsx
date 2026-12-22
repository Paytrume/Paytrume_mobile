import { useRouter } from 'expo-router';
import { CreditCard, Lock, LogOut, Menu, Pencil, ShieldCheck, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../typography/Text';
import { useAuthStore } from '../../store/auth.store';
import { theme } from '../../theme';

/**
 * The top-right three-line menu (Anthony, 2026-12-21).
 *
 * Profile left the bottom bar: it and its related settings live in
 * this menu instead, reachable from the top right of every tab
 * screen. The Profile screen itself is unchanged and still carries
 * the same settings; the menu simply gives each one a direct door.
 * Logout mirrors the Profile screen's own logout exactly (confirm,
 * clear auth state, back to login).
 */
export const AppMenuButton: React.FC = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const logout = useAuthStore((s) => s.logout);
  const [open, setOpen] = useState(false);

  const go = (path: string) => {
    setOpen(false);
    // Let the modal close before navigating so it never sits over
    // the destination screen.
    requestAnimationFrame(() => router.push(path as never));
  };

  const handleLogout = () => {
    setOpen(false);
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const items: { icon: React.ReactNode; label: string; onPress: () => void; danger?: boolean }[] = [
    { icon: <User size={20} color={theme.colors.primary} />, label: 'Profile', onPress: () => go('/(tabs)/profile') },
    { icon: <Pencil size={20} color={theme.colors.primary} />, label: 'Personal Information', onPress: () => go('/(profile)/profile-edit') },
    { icon: <ShieldCheck size={20} color={theme.colors.primary} />, label: 'Identity Verification', onPress: () => go('/(profile)/profile-verification') },
    { icon: <CreditCard size={20} color={theme.colors.primary} />, label: 'Payment Methods', onPress: () => go('/(profile)/payment-methods') },
    { icon: <Lock size={20} color={theme.colors.primary} />, label: 'Security Settings', onPress: () => go('/(profile)/security-settings') },
    { icon: <LogOut size={20} color={theme.colors.state.error} />, label: 'Logout', onPress: handleLogout, danger: true },
  ];

  return (
    <>
      <TouchableOpacity onPress={() => setOpen(true)} style={styles.button} accessibilityRole='button' accessibilityLabel='Open menu'>
        <Menu size={24} color={theme.colors.text.primary} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType='fade' onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={[styles.card, { top: insets.top + 52, right: 16 }]}>
            {items.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                style={[styles.item, index < items.length - 1 && styles.itemDivider]}
                activeOpacity={0.7}
                onPress={item.onPress}
              >
                <View style={styles.itemIcon}>{item.icon}</View>
                <Text variant='body' color={item.danger ? theme.colors.state.error : undefined} style={styles.itemLabel}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    padding: 8,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  card: {
    position: 'absolute',
    width: 264,
    backgroundColor: theme.colors.background.primary,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  itemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },
  itemIcon: {
    width: 28,
    alignItems: 'flex-start',
  },
  itemLabel: {
    fontWeight: '500',
  },
});
