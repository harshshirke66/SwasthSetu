import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';

// In Expo SDK 53+, Android remote push was removed from Expo Go client.
// We lazily load expo-notifications only when NOT running in Expo Go on Android.
const isExpoGoAndroid = isRunningInExpoGo() && Platform.OS === 'android';

let Notifications: typeof import('expo-notifications') | null = null;

if (!isExpoGoAndroid) {
  try {
    Notifications = require('expo-notifications');
    // Configure foreground notification behavior for ASHA Worker
    Notifications?.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (err) {
    console.warn('[Notifications] Could not load expo-notifications module:', err);
  }
} else {
  console.log(
    '[SwasthyaSetu] Running in Expo Go on Android. Native push notifications are disabled here and will activate in standalone APK builds.'
  );
}

/**
 * Initialize Android notification channels for ASHA Worker App
 */
export async function setupWorkerNotificationChannels(): Promise<void> {
  if (!Notifications || isExpoGoAndroid || Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync('high-risk-alerts', {
      name: 'गंभीर मरीज अलर्ट (High-Risk Patient Alerts)',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
      lightColor: '#DC2626',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });

    await Notifications.setNotificationChannelAsync('worker-sync-reminders', {
      name: 'दैनिक सिंक व विजिट रिमाइंडर (Sync Reminders)',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0D9488',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });
  } catch (err) {
    console.warn('Failed to setup worker channels:', err);
  }
}

/**
 * Request notification permissions from worker
 */
export async function requestWorkerNotificationPermissions(): Promise<boolean> {
  if (!Notifications || isExpoGoAndroid) return false;

  try {
    await setupWorkerNotificationChannels();
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (err) {
    console.warn('Failed to get worker notification permissions:', err);
    return false;
  }
}

/**
 * Retrieve Expo Push Token for ASHA Worker
 */
export async function getWorkerExpoPushToken(): Promise<string | null> {
  if (!Notifications || isExpoGoAndroid) return null;

  try {
    const permitted = await requestWorkerNotificationPermissions();
    if (!permitted) return null;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId ??
      '96dcd2f0-8f4b-410f-ac4b-9a418743f65f';

    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch (err) {
    console.warn('Could not get worker push token:', err);
    return null;
  }
}

/**
 * Fire an immediate high-priority alert when a patient has critical vitals
 * (e.g. BP >= 140/90, SpO2 < 94%, Severe maternal symptoms)
 */
export async function triggerHighRiskAlertNotification(
  patientName: string,
  reason: string,
  extraData?: Record<string, unknown>
): Promise<string | null> {
  if (!Notifications || isExpoGoAndroid) {
    console.log(`[High-Risk Alert (Expo Go Emulated)]: ${patientName} - ${reason}`);
    return null;
  }

  try {
    await requestWorkerNotificationPermissions();
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'उच्च जोखिम मरीज चेतावनी (High Risk Alert)',
        body: `मरीज ${patientName}: ${reason}। कृपया तुरंत PHC चिकित्सा अधिकारी को सूचित करें।`,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: {
          type: 'high_risk_alert',
          patientName,
          reason,
          ...(extraData || {}),
        },
      },
      trigger: null, // deliver immediately
    });
  } catch (err) {
    console.warn('Failed to send high-risk alert notification:', err);
    return null;
  }
}

/**
 * Schedule daily evening sync reminder (default 18:00 / 6:00 PM)
 */
export async function scheduleDailySyncReminder(
  hour: number = 18,
  minute: number = 0
): Promise<string | null> {
  if (!Notifications || isExpoGoAndroid) return null;

  try {
    const permitted = await requestWorkerNotificationPermissions();
    if (!permitted) return null;

    return await Notifications.scheduleNotificationAsync({
      identifier: 'daily_worker_sync_reminder',
      content: {
        title: 'दैनिक डेटा सिंक रिमाइंडर',
        body: 'आज के स्वास्थ्य सर्वेक्षण और विजिट रिकॉर्ड को पोर्टल पर अपलोड करना न भूलें।',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        data: { type: 'sync_reminder' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: 'worker-sync-reminders',
      },
    });
  } catch (err) {
    console.warn('Failed to schedule sync reminder:', err);
    return null;
  }
}

/**
 * Test push alert for ASHA worker (fires in 2 seconds)
 */
export async function testWorkerNotification(): Promise<boolean> {
  if (!Notifications || isExpoGoAndroid) {
    return false;
  }

  try {
    const permitted = await requestWorkerNotificationPermissions();
    if (!permitted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'SwasthyaSetu कार्यकर्ता अलर्ट सक्रिय',
        body: 'उच्च जोखिम मरीज सूचनाएं और आपातकालीन अलर्ट आपके फोन पर चालू हैं।',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { test: true },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
      },
    });
    return true;
  } catch (err) {
    console.warn('Test worker notification failed:', err);
    return false;
  }
}

/**
 * Safe listener helper so root layout doesn't need to import expo-notifications directly
 */
export function addWorkerNotificationResponseListener(
  callback: (response: any) => void
): { remove: () => void } {
  if (!Notifications || isExpoGoAndroid) {
    return { remove: () => {} };
  }
  try {
    return Notifications.addNotificationResponseReceivedListener(callback);
  } catch {
    return { remove: () => {} };
  }
}
