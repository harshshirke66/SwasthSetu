/**
 * Server-side Expo Push helpers.
 * Tokens are stored on User.expoPushToken / Worker.expoPushToken after apps register them.
 */

export type PushPayload = {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
  priority?: 'default' | 'normal' | 'high';
  sound?: string;
};

function isExpoPushToken(token: string): boolean {
  return (
    typeof token === 'string' &&
    (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
  );
}

export async function sendExpoPush(
  tokens: string | string[],
  payload: PushPayload
): Promise<{ success: boolean; recipientsCount: number; error?: string; expoResult?: unknown }> {
  const recipients = (Array.isArray(tokens) ? tokens : [tokens]).filter(isExpoPushToken);

  if (recipients.length === 0) {
    return { success: false, recipientsCount: 0, error: 'No valid Expo push tokens' };
  }

  const messages = recipients.map((to) => ({
    to,
    sound: payload.sound ?? 'default',
    title: payload.title,
    body: payload.body,
    data: payload.data || {},
    channelId: payload.channelId,
    priority: payload.priority || 'high',
  }));

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const expoResult = await response.json();
    if (!response.ok) {
      console.error('[Push] Expo gateway error:', expoResult);
      return {
        success: false,
        recipientsCount: recipients.length,
        error: 'Expo gateway rejected the request',
        expoResult,
      };
    }

    console.log(`[Push] Sent to ${recipients.length} device(s): ${payload.title}`);
    return { success: true, recipientsCount: recipients.length, expoResult };
  } catch (error: any) {
    console.error('[Push] Dispatch failed:', error?.message || error);
    return { success: false, recipientsCount: 0, error: error?.message || 'Push failed' };
  }
}

export async function sendPushToWorkerToken(
  token: string | null | undefined,
  payload: PushPayload
) {
  if (!token) {
    return { success: false, recipientsCount: 0, error: 'Worker has no push token' };
  }
  return sendExpoPush(token, {
    ...payload,
    channelId: payload.channelId || 'high-risk-alerts',
  });
}

export async function sendPushToUserToken(
  token: string | null | undefined,
  payload: PushPayload
) {
  if (!token) {
    return { success: false, recipientsCount: 0, error: 'User has no push token' };
  }
  return sendExpoPush(token, {
    ...payload,
    channelId: payload.channelId || 'health-alerts',
  });
}
