import { Stack, router, useSegments } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { colors } from '../constants/theme';
import { AuthProvider, useAuth } from '../lib/auth';
import { LanguageProvider } from '../lib/i18n';
import {
  setupNotificationChannels,
  requestNotificationPermissions,
  addUserNotificationResponseListener,
  registerUserPushToken,
} from '../lib/notifications';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();

  // Initialize notifications after first paint so a native module failure cannot kill startup
  useEffect(() => {
    let responseSub: { remove?: () => void } | undefined;
    let cancelled = false;

    const timer = setTimeout(() => {
      void (async () => {
        try {
          await setupNotificationChannels();
          await requestNotificationPermissions();
          if (user?.id) {
            await registerUserPushToken(user.id);
          }
          if (cancelled) return;
          responseSub = addUserNotificationResponseListener(response => {
            const data = response?.notification?.request?.content?.data;
            if (data?.type === 'worker_assigned' || data?.type === 'follow_up_assigned') {
              router.push('/(tabs)/appointments' as any);
            } else if (data?.type === 'medicine_reminder' || data?.type === 'medicines_scheduled') {
              router.push('/prescription-scanner' as any);
            }
          });
        } catch (err) {
          console.warn('[User] Notification bootstrap skipped:', err);
        }
      })();
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      responseSub?.remove?.();
    };
  }, [user?.id]);

  useEffect(() => {
    if (loading) return;

    const rootSegment = segments[0] as string | undefined;
    const isInsideAuthenticatedScreens =
      rootSegment === '(tabs)' ||
      rootSegment === 'add-family-member' ||
      rootSegment === 'book-service' ||
      rootSegment === 'family-member-details' ||
      rootSegment === 'ai-triage' ||
      rootSegment === 'health-card' ||
      rootSegment === 'child-health-card' ||
      rootSegment === 'prescription-scanner';

    // If user is logged in and not in authenticated screens, go to tabs
    if (user && !isInsideAuthenticatedScreens) {
      router.replace('/(tabs)');
    }
    // If user is logged out and in authenticated screens, go to welcome screen
    else if (!user && isInsideAuthenticatedScreens) {
      router.replace('/');
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="add-family-member"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="book-service"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen name="family-member-details" />
        <Stack.Screen
          name="ai-triage"
          options={{
            presentation: 'card',
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="health-card"
          options={{
            presentation: 'card',
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="child-health-card"
          options={{
            presentation: 'card',
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="prescription-scanner"
          options={{
            presentation: 'card',
            animation: 'slide_from_right',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <RootLayoutNav />
      </LanguageProvider>
    </AuthProvider>
  );
}
