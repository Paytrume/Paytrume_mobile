// src/components/ui/FloatingActionButton.tsx
import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Plus } from 'lucide-react-native';
import { theme } from '../../theme';
import { useRouter } from 'expo-router';

export const FloatingActionButton = () => {
  const router = useRouter();

  return (
    <TouchableOpacity style={styles.fab} onPress={() => router.push('/create-link')} activeOpacity={0.8}>
      <Plus size={32} color='#FFFFFF' />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    // Raised clear of the bottom bar (Anthony, 2026-12-25): the bar
    // is 70 tall, and at bottom: 30 the button sat over its right end
    // and obstructed the History tab. bottom: 88 puts the whole
    // button above the bar with visible space between them.
    bottom: 88,
    right: 16,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 999,
  },
});
