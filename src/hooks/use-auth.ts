// hooks/use-auth.ts
import { useEffect } from 'react';
import { useAuthStore } from '../store/auth.store';

/**
 * Root auth gate, backed by the real auth store (this replaces the
 * old mock that always reported a signed-in user). On mount it
 * hydrates the store from the device: when the last sign-in chose
 * "keep me signed in", the persisted session is restored and the app
 * opens signed in; otherwise the app starts at the sign-in screens.
 */
export const useAuth = () => {
  const token = useAuthStore((s) => s.token);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return { isAuthenticated: !!token, isLoading: !isHydrated };
};
