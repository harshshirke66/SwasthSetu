/**
 * Client-safe helper to format and proxy private S3 URLs for viewing in the browser
 */
export function getDisplayPhotoUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('/api/') || url.startsWith('data:')) return url;

  if (url.includes('neon.tech') || url.includes('swasthyasetu-uploads') || url.includes('swasthsetu-uploads')) {
    const match = url.match(/swasth(?:ya)?setu-uploads\/(.+)$/);
    if (match) {
      return `/api/storage/view?key=${encodeURIComponent(match[1])}`;
    }
    return `/api/storage/view?url=${encodeURIComponent(url)}`;
  }

  if (
    url.startsWith('visits/') ||
    url.startsWith('prescriptions/') ||
    url.startsWith('uploads/')
  ) {
    return `/api/storage/view?key=${encodeURIComponent(url)}`;
  }

  return url;
}
