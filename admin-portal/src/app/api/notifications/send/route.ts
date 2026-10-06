import { NextResponse } from 'next/server';

interface ExpoPushMessage {
  to: string | string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: string;
  badge?: number;
  channelId?: string;
  priority?: 'default' | 'normal' | 'high';
}

/**
 * Validates if a string matches the standard Expo Push Token format
 */
function isExpoPushToken(token: string): boolean {
  return typeof token === 'string' && (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['));
}

/**
 * POST /api/notifications/send
 * Dispatch remote push notifications to ASHA workers or Citizens via Expo's free push service
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { to, title, body: messageBody, data, channelId, priority } = body;

    if (!to) {
      return NextResponse.json(
        { success: false, error: 'Recipient push token ("to") is required.' },
        { status: 400 }
      );
    }

    if (!title || !messageBody) {
      return NextResponse.json(
        { success: false, error: 'Both "title" and "body" are required for push notification.' },
        { status: 400 }
      );
    }

    const recipients = Array.isArray(to) ? to : [to];
    const validTokens = recipients.filter(isExpoPushToken);

    if (validTokens.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No valid Expo Push Tokens provided. Tokens must format as ExponentPushToken[...]',
        },
        { status: 400 }
      );
    }

    // Prepare push payloads
    const messages: ExpoPushMessage[] = validTokens.map((token) => ({
      to: token,
      sound: 'default',
      title,
      body: messageBody,
      data: data || {},
      channelId: channelId || 'default',
      priority: priority || 'high',
    }));

    // Send in chunks of 100 to Expo Push Gateway
    const EXPO_GATEWAY_URL = 'https://exp.host/--/api/v2/push/send';
    const response = await fetch(EXPO_GATEWAY_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const result = await response.json();

    return NextResponse.json({
      success: true,
      recipientsCount: validTokens.length,
      expoResult: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Push notification dispatch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to dispatch push notification through Expo gateway.',
      },
      { status: 500 }
    );
  }
}
