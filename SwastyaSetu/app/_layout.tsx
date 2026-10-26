import { Stack, router } from 'expo-router';
import { StatusBar } from 'react-native';
import React, { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  setupWorkerNotificationChannels,
  requestWorkerNotificationPermissions,
  scheduleDailySyncReminder,
  addWorkerNotificationResponseListener,
  registerWorkerPushToken,
} from '../lib/notifications';

export default function RootLayout() {
  useEffect(() => {
    let sub: { remove?: () => void } | undefined;
    let cancelled = false;

    // Defer native notification setup so a module failure cannot kill first paint.
    const timer = setTimeout(() => {
      void (async () => {
        try {
          await setupWorkerNotificationChannels();
          await requestWorkerNotificationPermissions();
          await scheduleDailySyncReminder(18, 0);

          try {
            const raw = await AsyncStorage.getItem('current_worker');
            if (raw) {
              const worker = JSON.parse(raw);
              const id = worker?.id || worker?.workerId;
              if (id) await registerWorkerPushToken(id);
            }
          } catch (tokenErr) {
            console.warn('[Worker] Push token register skipped:', tokenErr);
          }

          if (cancelled) return;
          sub = addWorkerNotificationResponseListener(response => {
            const data = response?.notification?.request?.content?.data;
            if (
              data?.type === 'high_risk_alert' ||
              data?.type === 'visit_assigned' ||
              data?.type === 'follow_up_assigned'
            ) {
              router.push('/(tabs)/cases' as any);
            }
          });
        } catch (err) {
          console.warn('[Worker] Notification bootstrap skipped:', err);
        }
      })();
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      sub?.remove?.();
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