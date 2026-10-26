import { NextResponse } from 'next/server';
import { getObjectFromS3 } from '@/lib/s3';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let key = searchParams.get('key');
    const url = searchParams.get('url');

    if (!key && url) {
      // Decode URL if needed
      const decodedUrl = decodeURIComponent(url);
      const match = decodedUrl.match(/swasth(?:ya)?setu-uploads\/(.+)$/);
      if (match) {
        key = match[1];
      } else {
        const folderMatch = decodedUrl.match(/(visits\/[^\s?#]+|prescriptions\/[^\s?#]+|uploads\/[^\s?#]+)/);
        if (folderMatch) {
          key = folderMatch[1];
        }
      }
    }

    if (!key) {
      return NextResponse.json(
        { error: 'Missing object key or url parameter.' },
        { status: 400 }
      );
    }

    // Clean key
    const cleanKey = decodeURIComponent(key).replace(/^\/+/, '').split('?')[0];

    const result = await getObjectFromS3(cleanKey);
    if (!result) {
      return NextResponse.json(
        { error: `File not found in S3 bucket for key: ${cleanKey}` },
        { status: 404 }
      );
    }

    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        'Content-Type': result.contentType || 'image/jpeg',
        'Content-Length': result.buffer.length.toString(),
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    });
  } catch (error: any) {
    console.error('Storage view API error:', error);
    return NextResponse.json(
      { error: error.message || 'Error retrieving file from cloud storage.' },
      { status: 500 }
    );
  }
}
