import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const endpoint =
  process.env.AWS_ENDPOINT_URL_S3 ||
  'https://br-muddy-tooth-b4tatvgb.storage.c-6.us-east-2.aws.neon.tech';
const accessKeyId =
  process.env.AWS_ACCESS_KEY_ID || 'nak_live_65ce12650b794c8d9fa33d6f354476c7';
const secretAccessKey =
  process.env.AWS_SECRET_ACCESS_KEY ||
  'nsk_live_82549c078e1907b499aa9af4e6f71477b0e249395ac48630bd2f74a49c3a1b1f';
const region = process.env.AWS_REGION || 'us-east-2';

export const BUCKET_NAME =
  process.env.S3_BUCKET_NAME || 'swasthsetu-uploads';

// Initialize S3 Client configured for Neon S3-compatible object storage
export const s3Client = new S3Client({
  endpoint,
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  forcePathStyle: true,
});

/**
 * Uploads a raw buffer to S3 storage
 */
export async function uploadBufferToS3(
  buffer: Buffer,
  key: string,
  contentType = 'image/jpeg'
): Promise<{ success: boolean; key: string; url: string }> {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );

  const url = `${endpoint.replace(/\/+$/, '')}/${BUCKET_NAME}/${key}`;
  return { success: true, key, url };
}

/**
 * Uploads base64 encoded image or data URL to S3
 */
export async function uploadBase64ImageToS3(
  base64Data: string,
  folder = 'visits',
  customFilename?: string
): Promise<{ success: boolean; key: string; url: string; signedUrl?: string }> {
  // Strip data:image/...;base64, prefix if present
  let cleanBase64 = base64Data;
  let mimeType = 'image/jpeg';

  const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (matches && matches.length === 3) {
    mimeType = matches[1];
    cleanBase64 = matches[2];
  }

  const ext = mimeType.includes('png') ? 'png' : 'jpg';
  const filename = customFilename || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const key = `${folder}/${filename}`;

  const buffer = Buffer.from(cleanBase64, 'base64');
  const result = await uploadBufferToS3(buffer, key, mimeType);

  // Generate 7-day presigned URL for secure access
  let signedUrl = result.url;
  try {
    signedUrl = await getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      }),
      { expiresIn: 60 * 60 * 24 * 7 }
    );
  } catch (signErr) {
    console.warn('Presigned URL generation notice:', signErr);
  }

  return {
    ...result,
    signedUrl,
  };
}

/**
 * Generates a presigned URL for viewing a private S3 object
 */
export async function getFileViewUrl(
  key: string,
  expiresInSeconds = 60 * 60 * 24
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });
  return await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
}

/**
 * Deletes an object from S3 storage
 */
export async function deleteFileFromS3(key: string): Promise<boolean> {
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      })
    );
    return true;
  } catch (err) {
    console.error('Delete S3 object error:', err);
    return false;
  }
}

/**
 * Retrieves the raw binary buffer and content type for an object stored in S3
 */
export async function getObjectFromS3(
  key: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });
    const response = await s3Client.send(command);
    if (!response.Body) return null;
    const byteArray = await response.Body.transformToByteArray();
    return {
      buffer: Buffer.from(byteArray),
      contentType: response.ContentType || 'image/jpeg',
    };
  } catch (err) {
    console.error('getObjectFromS3 error for key', key, err);
    return null;
  }
}

/**
 * Converts private Neon S3 storage URLs or raw keys into an authenticated proxy viewing URL
 */
export function resolveMediaUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl) return undefined;
  if (rawUrl.startsWith('/api/') || rawUrl.startsWith('data:')) return rawUrl;

  if (rawUrl.includes('neon.tech') || rawUrl.includes('swasthyasetu-uploads') || rawUrl.includes('swasthsetu-uploads')) {
    const match = rawUrl.match(/swasth(?:ya)?setu-uploads\/(.+)$/);
    if (match) {
      return `/api/storage/view?key=${encodeURIComponent(match[1])}`;
    }
    return `/api/storage/view?url=${encodeURIComponent(rawUrl)}`;
  }

  if (
    rawUrl.startsWith('visits/') ||
    rawUrl.startsWith('prescriptions/') ||
    rawUrl.startsWith('uploads/')
  ) {
    return `/api/storage/view?key=${encodeURIComponent(rawUrl)}`;
  }

  return rawUrl;
}
