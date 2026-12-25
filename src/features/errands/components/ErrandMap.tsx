import Constants from 'expo-constants';
import { LocateFixed, RefreshCw } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { Text } from '@/components/typography/Text';
import { getCurrentPosition } from '@/services/location';
import { theme } from '@/theme';
import { errandTypeLabel, PILOT_AREA_CENTER } from '../errands.config';
import type { Errand } from '../errands.types';

/**
 * Whether the native map may be mounted on this device.
 *
 * On Android, react-native-maps uses the Google Maps SDK, which hard-
 * crashes the whole app the moment a MapView initialises when the app
 * was built without a Google Maps API key (the
 * com.google.android.geo.API_KEY manifest meta-data that Expo writes
 * from app.json `android.config.googleMaps.apiKey`). app.json carries
 * NO key yet, so on Android the native MapView must not mount at all —
 * mounting it on the dashboard crashed the app on sign-in (the
 * dashboard is the first screen after sign-in, and the seeded example
 * errands mean the map card always has pins to show). The fallback
 * below renders instead. iPhone uses Apple Maps (PROVIDER_DEFAULT),
 * which needs no key, so the real map stays there.
 *
 * The gate reads the key back out of the Expo config, so the day a
 * key is added to app.json the real Android map returns on its own —
 * no code change and no hard-coded flag.
 */
const googleMapsApiKey = Constants.expoConfig?.android?.config?.googleMaps?.apiKey;
const nativeMapAvailable = Platform.OS !== 'android' || Boolean(googleMapsApiKey);

/**
 * The errand map — open errands as pins (Google Maps on Android, Apple
 * Maps on iPhone, same as MOWA). Tapping a pin selects the errand;
 * tapping its callout opens it. The list and the map stay in sync
 * through the shared selected id: selecting in the list highlights the
 * pin and centres the map on it, and picking an errand up removes it
 * from the open list, so its pin goes too.
 *
 * Pins are Paytrume burnt orange — green is MOWA's colour, never used
 * here. The selected pin uses the darker Paytrume shade.
 *
 * On Android without a Google Maps API key the native map is replaced
 * by a list fallback with the same errands and the same select/open
 * behaviour, in Paytrume colours (see nativeMapAvailable above).
 */
export const ErrandMap: React.FC<{
  errands: Errand[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onOpen: (id: string) => void;
  height?: number;
  /** Show the floating map controls (refresh + recenter). Default on. */
  controls?: boolean;
  /** Rounded corners (cards) vs square full-bleed edges. Default on. */
  rounded?: boolean;
  /** Extra work for the refresh button (the view refit always runs). */
  onRefresh?: () => void;
}> = ({ errands, selectedId, onSelect, onOpen, height = 260, controls = true, rounded = true, onRefresh }) => {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    const selected = errands.find((e) => e.id === selectedId);
    if (selected) {
      mapRef.current?.animateToRegion(
        { ...selected.coordinate, latitudeDelta: 0.03, longitudeDelta: 0.03 },
        400,
      );
    }
  }, [selectedId, errands]);

  const initialRegion: Region = {
    ...PILOT_AREA_CENTER,
    latitudeDelta: 0.09,
    longitudeDelta: 0.09,
  };

  // Map controls, modelled on the MOWA map's floating round buttons
  // but in Paytrume colours: refresh above my-location, stacked
  // vertically. They originally sat at the bottom right, as on MOWA,
  // but on the Errands browse screen the floating plus button lives
  // at the bottom right and overlapped them (Anthony's build 25
  // phone check, 2026-12-25), so they moved to the LEFT side,
  // vertically centred — clear of the open-count chip at the top
  // left and of the Apple Maps legal label at the bottom left.
  // Refresh refits the view so every open errand pin is in
  // frame. My-location centres on the phone's real GPS position
  // (expo-location, wired 2026-12-21) and clears the selection; only
  // when permission is denied or GPS is unavailable does it fall back
  // to the default pilot-area view. There are no zoom buttons: zoom
  // is pinch-only.
  const handleRefresh = () => {
    onRefresh?.();
    if (errands.length > 1) {
      mapRef.current?.fitToCoordinates(
        errands.map((e) => e.coordinate),
        { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true },
      );
    } else if (errands.length === 1) {
      mapRef.current?.animateToRegion({ ...errands[0].coordinate, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 400);
    } else {
      mapRef.current?.animateToRegion(initialRegion, 400);
    }
  };

  const handleRecenter = async () => {
    onSelect(null);
    const me = await getCurrentPosition();
    if (me) {
      mapRef.current?.animateToRegion({ ...me, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 400);
    } else {
      // Permission denied or no GPS fix: the pilot-area fallback, so
      // the button always lands somewhere sensible and never fails.
      mapRef.current?.animateToRegion(initialRegion, 400);
    }
  };

  if (!nativeMapAvailable) {
    return (
      <View style={[styles.wrap, styles.fallback, { height }, !rounded && styles.wrapSquare]}>
        <Text variant='small' color={theme.colors.text.secondary}>
          Map view is not available on Android yet — the errands are listed here instead.
        </Text>
        <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
          {errands.map((errand) => {
            const selected = errand.id === selectedId;
            return (
              <TouchableOpacity
                key={errand.id}
                style={[styles.fallbackRow, selected && styles.fallbackRowSelected]}
                activeOpacity={0.8}
                onPress={() => onSelect(errand.id)}
              >
                <View style={[styles.fallbackDot, selected && styles.fallbackDotSelected]} />
                <View style={styles.fallbackText}>
                  <Text variant='body'>{errand.title}</Text>
                  <Text variant='small' color={theme.colors.text.secondary}>
                    {errandTypeLabel(errand.type)} · {errand.areaLabel}
                  </Text>
                </View>
                <TouchableOpacity activeOpacity={0.8} onPress={() => onOpen(errand.id)} hitSlop={8}>
                  <Text variant='small' color={theme.colors.primary} style={styles.fallbackOpen}>
                    Open
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { height }, !rounded && styles.wrapSquare]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={initialRegion}
        zoomControlEnabled={false}
        zoomEnabled
        showsUserLocation
      >
        {errands.map((errand) => (
          <Marker
            key={errand.id}
            coordinate={errand.coordinate}
            title={errand.title}
            description={`${errandTypeLabel(errand.type)} · ${errand.areaLabel}`}
            pinColor={errand.id === selectedId ? theme.colors.primaryDark : theme.colors.primary}
            onPress={() => onSelect(errand.id)}
            onCalloutPress={() => onOpen(errand.id)}
          />
        ))}
      </MapView>

      {controls && (
        <>
          {/* Open-count chip, top left of the map. */}
          <View style={styles.countChip} pointerEvents='none'>
            <Text variant='small' color={theme.colors.white} style={styles.countChipText}>
              {errands.length} open
            </Text>
          </View>
          {/* Refresh + my-location, round buttons stacked on the
              LEFT side of the map, vertically centred, refresh on
              top — moved from the bottom right, where the floating
              plus button overlapped them (Anthony, 2026-12-25). The
              container spans the map's full height to centre the
              stack; box-none keeps it from blocking map pans
              outside the buttons themselves. */}
          <View style={styles.controls} pointerEvents='box-none'>
            <TouchableOpacity style={styles.controlButton} activeOpacity={0.8} onPress={handleRefresh} accessibilityRole='button' accessibilityLabel='Refresh map — show all open errands'>
              <RefreshCw size={22} color={theme.colors.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.controlButton} activeOpacity={0.8} onPress={() => void handleRecenter()} accessibilityRole='button' accessibilityLabel='My location — centre the map on my position, or the pilot area when location is off'>
              <LocateFixed size={22} color={theme.colors.primaryDark} />
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  wrapSquare: {
    borderRadius: 0,
  },
  map: { flex: 1 },
  fallback: {
    backgroundColor: theme.colors.background.modal,
    padding: 12,
    gap: 8,
  },
  fallbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: theme.colors.background.primary,
    marginBottom: 8,
  },
  fallbackRowSelected: {
    borderColor: theme.colors.primary,
  },
  fallbackDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.primary,
  },
  fallbackDotSelected: {
    backgroundColor: theme.colors.primaryDark,
  },
  fallbackText: { flex: 1, gap: 2 },
  fallbackOpen: { fontWeight: '700' },
  countChip: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  countChipText: { fontWeight: '700' },
  controls: {
    position: 'absolute',
    left: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    gap: 10,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
});
