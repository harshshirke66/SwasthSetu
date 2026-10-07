import { Stack, router } from 'expo-router';
import { StatusBar } from 'react-native';
import React, { useEffect } from 'react';
import {
  setupWorkerNotificationChannels,
  requestWorkerNotificationPermissions,
  scheduleDailySyncReminder,
  addWorkerNotificationResponseListener,
} from '../lib/notifications';

export default function RootLayout() {
  useEffect(() => {
    // Initialize channels and request permissions
    setupWorkerNotificationChannels();
    requestWorkerNotificationPermissions();
    scheduleDailySyncReminder(18, 0);

    // Notification tap handler
    const sub = addWorkerNotificationResponseListener(response => {
      const data = response?.notification?.request?.content?.data;
      if (data?.type === 'high_risk_alert') {
        router.push('/(tabs)/cases' as any);
      }
    });

    return () => {
      sub.remove();
    };
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}