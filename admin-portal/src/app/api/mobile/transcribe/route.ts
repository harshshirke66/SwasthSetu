import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

function jsonError(error: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { success: false, error, ...extra },
    { status, headers: corsHeaders() }
  );
}

async function fileFromRequest(request: Request): Promise<{
  blob: Blob;
  filename: string;
  language: string;
}> {
  const contentType = request.headers.get('content-type') || '';

  // Preferred path from mobile app: JSON + base64 (RN FormData is unreliable)
  if (contentType.includes('application/json')) {
    const body = await request.json();
    const audioBase64 = String(body?.audioBase64 || '').trim();
    const language = String(body?.language || 'hi').slice(0, 8);
    const mimeType = String(body?.mimeType || 'audio/mp4');
    const filename = String(body?.filename || 'recording.m4a');

    if (!audioBase64) {
      throw Object.assign(new Error('No audioBase64 provided'), { status: 400 });
    }

    const buffer = Buffer.from(audioBase64, 'base64');
    if (buffer.length < 200) {
      throw Object.assign(new Error('Audio too short / empty recording'), { status: 400 });
    }

    const bytes = new Uint8Array(buffer);
    const blob = new Blob([bytes], { type: mimeType });
    return { blob, filename, language };
  }

  // Multipart fallback (web / curl)
  const formData = await request.formData();
  const file = formData.get('file');
  const language = ((formData.get('language') as string) || 'hi').slice(0, 8);

  if (!file || typeof file === 'string') {
    throw Object.assign(new Error('No audio file provided'), { status: 400 });
  }

  const filename =
    (typeof File !== 'undefined' && file instanceof File && file.name) || 'recording.m4a';

  return { blob: file as Blob, filename, language };
}

export async function POST(request: Request) {
  try {
    const { blob, filename, language } = await fileFromRequest(request);

    const groqKey = process.env.GROQ_API_KEY || process.env.GROQ_WHISPER_KEY;
    if (!groqKey) {
      return jsonError(
        'GROQ_API_KEY missing on Vercel. Settings → Environment Variables → add GROQ_API_KEY → Redeploy.',
        500
      );
    }

    const groqFormData = new FormData();
    groqFormData.append('file', blob, filename);
    groqFormData.append('model', 'whisper-large-v3-turbo');
    if (language && language !== 'auto') {
      groqFormData.append('language', language);
    }
    groqFormData.append('response_format', 'json');
    groqFormData.append(
      'prompt',
      'Clinical vitals for ASHA visit: BP, temperature, pulse, SpO2, weight, symptoms, pregnancy, follow-up in Hindi, Marathi or English.'
    );

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      body: groqFormData,
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Groq Whisper error:', res.status, errText);
      return jsonError('Whisper transcription failed', res.status, { details: errText });
    }

    const result = await res.json();
    const text = String(result.text || '').trim();

    return NextResponse.json(
      {
        success: true,
        text,
      },
      { headers: corsHeaders() }
    );
  } catch (error: any) {
    console.error('Transcription route error:', error);
    const status = typeof error?.status === 'number' ? error.status : 500;
    return jsonError(error?.message || 'Internal server error', status);
  }
}
