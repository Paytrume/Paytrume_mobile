import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { theme } from '@/theme';
import { errandTypeLabel, PILOT_AREA_CENTER } from '../errands.config';
import type { Errand } from '../errands.types';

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
 */
export const ErrandMap: React.FC<{
  errands: Errand[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
  height?: number;
}> = ({ errands, selectedId, onSelect, onOpen, height = 260 }) => {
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

  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={initialRegion}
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
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: { flex: 1 },
});
