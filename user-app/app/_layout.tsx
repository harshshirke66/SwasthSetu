import { Stack, router, useSegments } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { colors } from '../constants/theme';
import { AuthProvider, useAuth } from '../lib/auth';
import { LanguageProvider } from '../lib/i18n';
import { setupNotificationChannels, requestNotificationPermissions } from '../lib/notifications';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();

  // Initialize notifications on mount
  useEffect(() => {
    setupNotificationChannels();
    requestNotificationPermissions();

    // Listen for notification tap
    const responseSub = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data?.type === 'medicine_reminder' || data?.type === 'medicines_scheduled') {
        router.push('/prescription-scanner' as any);
      }
    });

    return () => {
      responseSub.remove();
    };
  }, []);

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
