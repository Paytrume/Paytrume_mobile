// Registers a REAL on-screen control with Moe while its screen is focused.
// Highlight draws a burnt-orange ring for 4s and never taps; onTap is the
// screen's own handler, passed in by the screen (never invented here, and
// money controls must not be wrapped with onTap — core's money gate also
// refuses to execute them). Flag off: registers nothing, renders children
// in a plain View. Tabs stay mounted in expo-router, hence useFocusEffect:
// a hidden tab must not claim its buttons are on screen.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MOE_ENABLED } = require('./config');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const registry = require('./registry');

export function MoeTarget({ id, onTap, style, children }:
    { id: string; onTap?: () => void; style?: ViewStyle; children: React.ReactNode }) {
  const [lit, setLit] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapRef = useRef(onTap);
  const hasTap = typeof onTap === 'function';
  // Latest handler without writing a ref during render (React Compiler /
  // react-hooks/refs): sync after commit, before the focus registration
  // below reads it. Highlight still never taps; money stays confirm-only.
  useEffect(() => { tapRef.current = onTap; }, [onTap]);
  useFocusEffect(useCallback(() => {
    if (!MOE_ENABLED) return undefined;
    return registry.registerMoeElement(id, {
      highlight: async () => { setLit(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setLit(false), 4000); },
      ...(hasTap ? { onTap: async () => { if (tapRef.current) tapRef.current(); } } : {}),
    });
  }, [id, hasTap]));
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <View style={[style, lit && { borderWidth: 3, borderColor: '#B34A1A', borderRadius: 12 }]}>{children}</View>;
}

/** Focus-scoped rows + scroll for a list screen; flag off registers nothing.
 * Rows/scroll are recreated by callers each render, so depending on them
 * directly (array-literal deps, no caller deps list) re-registers the
 * focused rows whenever they change — the registry always holds the
 * latest visible rows, and cleanup unregisters on blur/unmount. */
export function useMoeList(rows: { id: string; onTap: () => void }[],
    scroll?: (direction: string) => void) {
  useFocusEffect(useCallback(() => {
    if (!MOE_ENABLED) return undefined;
    const offRows = registry.registerMoeRows(rows);
    const offScreen = scroll ? registry.registerMoeScreen({ scroll: async (d: string) => scroll(d) }) : undefined;
    return () => { offRows(); if (offScreen) offScreen(); };
  }, [rows, scroll]));
}
