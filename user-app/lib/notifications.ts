import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';

// In Expo SDK 53+, Android remote push was removed from Expo Go client.
// Load expo-notifications lazily so a native init failure cannot kill app startup.
const isExpoGoAndroid = isRunningInExpoGo() && Platform.OS === 'android';

let Notifications: typeof import('expo-notifications') | null = null;
let loadAttempted = false;

function getNotifications(): typeof import('expo-notifications') | null {
  if (isExpoGoAndroid) return null;
  if (loadAttempted) return Notifications;
  loadAttempted = true;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-notifications') as typeof import('expo-notifications');
    Notifications = mod;
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (err) {
    console.warn('[Notifications] Could not load expo-notifications:', err);
    Notifications = null;
  }

  return Notifications;
}

/**
 * Initialize Android channels
 */
export async function setupNotificationChannels(): Promise<void> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid || Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync('medicine-reminders', {
      name: 'दवाई अलार्म (Medicine Reminders)',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0D9488',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });

    await Notifications.setNotificationChannelAsync('health-alerts', {
      name: 'स्वास्थ्य अपडेट व अपॉइंटमेंट (Health Alerts)',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#2563EB',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });
  } catch (err) {
    console.warn('Failed to setup notification channels:', err);
  }
}

/**
 * Request notification permissions from user
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) return false;

  try {
    await setupNotificationChannels();
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (err) {
    console.warn('Failed to get notification permissions:', err);
    return false;
  }
}

/**
 * Retrieve Expo Push Token for remote cloud notifications
 */
export async function getExpoPushTokenAsync(): Promise<string | null> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) return null;

  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return null;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId ??
      '1af6f9bf-2489-4e89-b69b-64a3d9069826';

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    return tokenData.data;
  } catch (err) {
    console.warn('Expo Push Token could not be retrieved:', err);
    return null;
  }
}

/**
 * Obtain Expo push token and POST it to admin-portal so remote pushes can reach this device.
 */
export async function registerUserPushToken(userId: string): Promise<string | null> {
  if (!userId || isExpoGoAndroid) return null;

  try {
    const token = await getExpoPushTokenAsync();
    if (!token) return null;

    const { getApiBaseUrl } = await import('./api');
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/api/user/push-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, token }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      console.warn('[Push] Failed to register user token:', data?.error || res.status);
      return null;
    }
    console.log('[Push] User Expo token registered');
    return token;
  } catch (err) {
    console.warn('[Push] registerUserPushToken error:', err);
    return null;
  }
}

/**
 * Parse time string (e.g. "08:30 AM", "2:00 PM", "20:00") into hour (0-23) & minute (0-59)
 */
export function parseTimeToHourMinute(timeStr: string): { hour: number; minute: number } {
  const clean = timeStr.trim().toUpperCase();
  const isPM = clean.includes('PM');
  const isAM = clean.includes('AM');
  const numbersOnly = clean.replace(/[^0-9:]/g, '');
  const parts = numbersOnly.split(':');
  let hour = parseInt(parts[0], 10) || 8;
  const minute = parseInt(parts[1], 10) || 0;

  if (isPM && hour < 12) hour += 12;
  if (isAM && hour === 12) hour = 0;

  return { hour: Math.min(Math.max(hour, 0), 23), minute: Math.min(Math.max(minute, 0), 59) };
}

/**
 * Schedule daily repeating local notifications for a medicine
 */
export async function scheduleMedicineReminders(medicine: {
  id: string;
  name: string;
  dosage?: string;
  scheduledTimes?: string[];
  instructions?: string;
}): Promise<string[]> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) {
    console.log(`[Medicine Reminder (Expo Go Emulated)]: ${medicine.name} scheduled`);
    return [];
  }

  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      console.warn('Notification permission not granted, skipping schedule');
      return [];
    }

    // First cancel any existing alarms for this medicine
    await cancelMedicineReminders(medicine.id);

    const times = medicine.scheduledTimes && medicine.scheduledTimes.length > 0
      ? medicine.scheduledTimes
      : ['08:30 AM', '08:30 PM'];

    const scheduledIds: string[] = [];

    for (const timeStr of times) {
      const { hour, minute } = parseTimeToHourMinute(timeStr);
      const identifier = `med_${medicine.id}_${hour}_${minute}`;

      const id = await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title: `दवाई का समय: ${medicine.name}`,
          body: `खुराक: ${medicine.dosage || '1 खुराक'}${medicine.instructions ? ` · ${medicine.instructions}` : ''}। कृपया समय पर लें।`,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          data: {
            type: 'medicine_reminder',
            medicineId: medicine.id,
            medicineName: medicine.name,
            dosage: medicine.dosage,
            time: timeStr,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: 'medicine-reminders',
        },
      });

      scheduledIds.push(id);
    }

    return scheduledIds;
  } catch (err) {
    console.warn('Failed to schedule medicine reminders:', err);
    return [];
  }
}

/**
 * Cancel all alarms for a specific medicine
 */
export async function cancelMedicineReminders(medicineId: string): Promise<void> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) return;

  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of all) {
      if (
        item.identifier.startsWith(`med_${medicineId}_`) ||
        item.content?.data?.medicineId === medicineId
      ) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch (err) {
    console.warn('Failed to cancel medicine reminders:', err);
  }
}

/**
 * Send an immediate on-device notification (for scan verification, appointment confirmation, etc.)
 */
export async function triggerInstantNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
  channelId: 'medicine-reminders' | 'health-alerts' = 'health-alerts'
): Promise<string | null> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) {
    console.log(`[Instant Notification (Expo Go Emulated)]: ${title} - ${body}`);
    return null;
  }

  try {
    await requestNotificationPermissions();
    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        data: data || {},
      },
      trigger: null, // deliver immediately
    });
  } catch (err) {
    console.warn('Failed to trigger instant notification:', err);
    return null;
  }
}

/**
 * Quick diagnostic test notification (fires in 2 seconds)
 */
export async function testPushNotification(): Promise<boolean> {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) {
    return false;
  }

  try {
    const permitted = await requestNotificationPermissions();
    if (!permitted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'SwasthSetu नोटिफिकेशन सक्रिय',
        body: 'दवाई अलार्म और स्वास्थ्य अलर्ट चालू हैं। आपकी सूचनाएं समय पर प्राप्त होंगी।',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        data: { test: true },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
      },
    });
    return true;
  } catch (err) {
    console.warn('Test notification failed:', err);
    return false;
  }
}

/**
 * Safe listener helper so root layout doesn't need to import expo-notifications directly
 */
export function addUserNotificationResponseListener(
  callback: (response: any) => void
): { remove: () => void } {
  const Notifications = getNotifications();
  if (!Notifications || isExpoGoAndroid) {
    return { remove: () => {} };
  }
  try {
    return Notifications.addNotificationResponseReceivedListener(callback);
  } catch {
    return { remove: () => {} };
  }
}
