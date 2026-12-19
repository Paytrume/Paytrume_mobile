// src/app/(tabs)/index.tsx
import { useCustomersStore } from '@/store/customers.store';
import { useNotificationsStore } from '@/store/notifications.store';
import { useTransactionsStore } from '@/store/transactions.store';
import { useRouter } from 'expo-router';
import { Bell, Briefcase, PackagePlus } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Dimensions, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { Extrapolate, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Text } from '../../components/typography/Text';
import { Screen } from '../../components/ui/Screen';
import SkeletonCard from '../../components/ui/SkeletonCard';
import { ErrandMapCard } from '../../features/errands/components/ErrandMapCard';
import { registerForPushNotifications } from '../../services/notification';
import { useAuthStore } from '../../store/auth.store';
import { theme } from '../../theme';

//images
import { registerDevice } from '@/services/api';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.8;
const CARD_SPACING = 16;
// Slimmer balance cards (dashboard rearrangement, 2026-12-19): reduced
// height so the errand map sits higher on the welcome screen.
const CARD_HEIGHT = 124;

interface BalanceCard {
  id: string;
  title: string;
  amount: string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
}

// Create a separate component for the balance card
const BalanceCardItem: React.FC<{ item: BalanceCard; index: number; scrollX: any; onPress: () => void }> = ({ item, index, scrollX, onPress }) => {
  const inputRange = [(index - 1) * (CARD_WIDTH + CARD_SPACING), index * (CARD_WIDTH + CARD_SPACING), (index + 1) * (CARD_WIDTH + CARD_SPACING)];

  const animatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(scrollX.value, inputRange, [0.9, 1, 0.9], Extrapolate.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.7, 1, 0.7], Extrapolate.CLAMP);
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  return (
    <Animated.View style={[styles.card, animatedStyle, { borderColor: item.color }]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        <View style={styles.cardHeader}>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.cardTitle}>
            {item.title}
          </Text>
          <View style={[styles.cardIcon, { backgroundColor: `${item.color}15` }]}>{item.icon}</View>
        </View>
        <Text variant='h1' style={styles.cardAmount}>
          {item.amount}
        </Text>
        <Text variant='body' color={theme.colors.primary} style={styles.cardSubtitle}>
          {item.subtitle}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const NotificationBell = () => {
  const router = useRouter();

  const unreadCount = useNotificationsStore((state) => state.unreadCount);

  return (
    <TouchableOpacity
      onPress={() => router.push('/notifications')}
      style={{
        padding: 8,
      }}
    >
      <Bell size={24} />

      {unreadCount > 0 && (
        <View
          style={{
            position: 'absolute',
            right: 5,
            top: 5,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: theme.colors.primary,
          }}
        />
      )}
    </TouchableOpacity>
  );
};

export default function HomeScreen() {
  const router = useRouter();
  const scrollX = useSharedValue(0);
  const { user } = useAuthStore();
  const { userBalance, isLoading: balLoad, balanceCards } = useCustomersStore();
  const { fetchTransactions } = useTransactionsStore();
  const { fetchUnreadNotifications } = useNotificationsStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [, setInitialLoad] = useState(true);

  // Fetch balances on mount
  useEffect(() => {
    const loadData = async () => {
      await userBalance();
      await registerToken();
      await fetchUnreadNotifications();
      setInitialLoad(false);
    };
    loadData();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    try {
      await userBalance();
    } finally {
      setIsRefreshing(false);
    }
  };

  async function registerToken() {
    try {
      const token = await registerForPushNotifications();
      await registerDevice({ expoPushToken: token });
    } catch (err) {
      console.log(err);
    }
  }

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleBalanceCardPress = useCallback(
    async (item: BalanceCard) => {
      // The 'Available to Withdraw' card (id '2' in customers.store) opens
      // the withdrawal screen; every other card opens Recent Transactions.
      if (item.id === '2') {
        router.push('/payout');
        return;
      }
      try {
        await fetchTransactions();
        router.push('/(wallet)/recent-transactions');
      } catch (error) {
        console.error('Error navigating to transactions:', error);
      }
    },
    [fetchTransactions, router],
  );

  const renderBalanceCard = ({ item, index }: { item: BalanceCard; index: number }) => <BalanceCardItem item={item} index={index} scrollX={scrollX} onPress={() => handleBalanceCardPress(item)} />;

  return (
    <Screen style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text variant='body' color={theme.colors.text.secondary}>
              Welcome back,
            </Text>
            <Text variant='h2' style={styles.userName}>
              {user?.includes('undefined') ? 'Buddy 😁' : user}
            </Text>
          </View>
          <NotificationBell />
        </View>

        {/* Balance Cards Carousel */}
        {balLoad ? (
          <View style={styles.skeletonCarouselContainer}>
            <SkeletonCard width={CARD_WIDTH} height={CARD_HEIGHT} borderRadius={16} />
          </View>
        ) : (
          <Animated.FlatList
            data={balanceCards}
            renderItem={renderBalanceCard}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={CARD_WIDTH + CARD_SPACING}
            decelerationRate='fast'
            contentContainerStyle={styles.carouselContainer}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
          />
        )}

        {/* Errand map — open errands near the user, with a Post an errand button */}
        <ErrandMapCard />

        {/* Sell in the Shop — list directly from the dashboard */}
        <View style={styles.listingCard}>
          <Text variant='h3'>Sell in the Shop</Text>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.listingCardBody}>
            Add to your store without leaving this screen.
          </Text>
          <View style={styles.listingButtonsRow}>
            <TouchableOpacity style={styles.listingButton} activeOpacity={0.8} onPress={() => router.push({ pathname: '/create-listing', params: { kind: 'product' } })}>
              <PackagePlus size={20} color={theme.colors.primary} />
              <Text variant='body' color={theme.colors.primary} style={styles.listingButtonText}>
                List a Product
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.listingButton} activeOpacity={0.8} onPress={() => router.push({ pathname: '/create-listing', params: { kind: 'service' } })}>
              <Briefcase size={20} color={theme.colors.primary} />
              <Text variant='body' color={theme.colors.primary} style={styles.listingButtonText}>
                List a Service
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Links came off the dashboard (2026-12-19): the links
            list now lives under History, where the Links tab's content
            moved when the Errands tab took its bottom-menu slot. */}

        {/* Bottom Padding */}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  userName: {
    marginTop: 4,
  },
  searchButton: {
    padding: 8,
  },
  carouselContainer: {
    paddingLeft: 24,
    gap: CARD_SPACING,
    paddingRight: 48,
    marginBottom: 32,
  },
  skeletonCarouselContainer: {
    paddingLeft: 24,
    gap: CARD_SPACING,
    paddingRight: 48,
    marginBottom: 32,
    justifyContent: 'center',
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: theme.colors.background.primary,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardSubtitle: {
    fontWeight: '500',
  },
  cardAmount: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 14,
  },
  listingCard: {
    marginHorizontal: 24,
    marginBottom: 32,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 16,
    backgroundColor: theme.colors.background.primary,
  },
  listingCardBody: {
    marginTop: 6,
    marginBottom: 16,
  },
  listingButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  listingButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: `${theme.colors.primary}10`,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}40`,
  },
  listingButtonText: {
    fontWeight: '600',
  },
  recentLinksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  filtersContainer: {
    marginBottom: 16,
  },
  filtersContent: {
    paddingHorizontal: 24,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.background.secondary,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: `${theme.colors.primary}15`,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  filterTextActive: {
    fontWeight: '600',
  },
  linksList: {
    paddingHorizontal: 24,
  },
  linkItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 10,
    marginBottom: 12,
  },
  linkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  linkStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  linkStatusIcon: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkInfo: {
    flex: 1,
  },
  linkTitle: {
    fontWeight: '500',
    marginBottom: 4,
  },
  linkRight: {
    alignItems: 'flex-end',
  },
  linkAmount: {
    fontWeight: '600',
    marginBottom: 4,
  },
  linkStatus: {
    fontSize: 11,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 24,
  },
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  image: {
    width: width * 0.3,
    height: width * 0.3,
  },
  loadingContainer: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
