import React, { useState } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/typography/Text';
import { theme } from '@/theme';

interface Props {
  images: string[];
  height: number;
  borderRadius?: number;
}

/**
 * Swipeable photo gallery for a listing (Anthony, 2026-12-21 —
 * listings carry at least five photos). Horizontal paging with dots
 * and a position counter; falls back to the plain "No photo"
 * placeholder when a listing has no photos at all (possible for
 * listings created before photos were required).
 */
export const ListingPhotoGallery: React.FC<Props> = ({ images, height, borderRadius = 12 }) => {
  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <View style={[styles.placeholder, { height, borderRadius }]}>
        <Text variant='small' color={theme.colors.text.tertiary}>
          No photo
        </Text>
      </View>
    );
  }

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== activeIndex && index >= 0 && index < images.length) setActiveIndex(index);
  };

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          nestedScrollEnabled
          style={{ height }}
        >
          {images.map((uri, index) => (
            <Image key={`${uri}-${index}`} source={{ uri }} style={{ width, height, borderRadius }} resizeMode='cover' />
          ))}
        </ScrollView>
      )}
      {images.length > 1 && (
        <>
          <View style={styles.counter}>
            <Text variant='small' color={theme.colors.white} style={styles.counterText}>
              {activeIndex + 1} / {images.length}
            </Text>
          </View>
          <View style={styles.dots} pointerEvents='none'>
            {images.map((_, index) => (
              <View key={index} style={[styles.dot, index === activeIndex && styles.dotActive]} />
            ))}
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: theme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  counter: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  counterText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dots: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  dotActive: {
    backgroundColor: theme.colors.white,
  },
});
