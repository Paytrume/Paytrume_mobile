// src/app/_layout.tsx (simplified)
import { Stack } from 'expo-router';
import { useAuth } from '../hooks/use-auth';

export default function Layout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  // Swipe-back is disabled on this root stack. This Stack is the only
  // stack navigator in the app (the (tabs) layout is a tab navigator,
  // which has no back gesture), and every route — onboarding, the (auth)
  // group, the (tabs) group and every top-level screen — lives in it.
  // With the iOS edge-swipe gesture enabled (the default), swiping back
  // from the root (tabs) screen popped it and exposed whatever sat
  // underneath in the stack history, which could be the (auth) group —
  // the logged-out / lockout state — locking the user out. Turning the
  // gesture off here, and explicitly on the root, (auth) and (tabs)
  // screens below, means no swipe path from the root screen can reach
  // the (auth) lockout state: swipe-back stops at the root screen.
  // gestureEnabled only controls the gesture; the in-app back buttons
  // (router.back()) on screens such as payout keep working as before.
  return (
    <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name='(auth)' options={{ gestureEnabled: false }} />
      ) : (
        <Stack.Screen name='(tabs)' options={{ gestureEnabled: false }} />
      )}
      <Stack.Screen name='index' options={{ gestureEnabled: false }} />
      <Stack.Screen name='create-link' />
    </Stack>
  );
}
