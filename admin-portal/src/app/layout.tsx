import type { Metadata } from 'next';
import './globals.css';
import AdminLayoutShell from '@/components/AdminLayoutShell';

export const metadata: Metadata = {
  title: 'SwasthyaSetu — Central Healthcare Admin Portal',
  description: 'Operations management, worker allocation, and geofenced visit verification for community healthcare',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AdminLayoutShell>{children}</AdminLayoutShell>
      </body>
    </html>
  );
}
