import { NextResponse } from 'next/server';
import { uploadBase64ImageToS3, uploadBufferToS3 } from '@/lib/s3';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';

    // Option A: JSON payload with base64 image data (e.g. from Mobile Expo Camera)
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const { image, base64, folder = 'visits', filename } = body;
      const dataToUpload = image || base64;

      if (!dataToUpload) {
        return NextResponse.json(
          { success: false, error: 'No image or base64 data provided.' },
          { status: 400 }
        );
      }

      const result = await uploadBase64ImageToS3(dataToUpload, folder, filename);
      return NextResponse.json({
        ...result,
        message: 'Image uploaded successfully to S3 storage.',
      });
    }

    // Option B: Multipart Form Data (e.g. from Web Portal or FormData upload)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const folder = (formData.get('folder') as string) || 'uploads';

      if (!file) {
        return NextResponse.json(
          { success: false, error: 'No file found in formData.' },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const ext = file.name.split('.').pop() || 'jpg';
      const key = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const result = await uploadBufferToS3(buffer, key, file.type || 'image/jpeg');
      return NextResponse.json({
        ...result,
        message: 'File uploaded successfully to S3 storage.',
      });
    }

    return NextResponse.json(
      { success: false, error: 'Unsupported Content-Type. Use application/json or multipart/form-data.' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Storage upload API error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Error uploading to cloud storage.' },
      { status: 500 }
    );
  }
}
