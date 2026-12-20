import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { SessionProvider } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Raahat — Cold Wave Intelligence & Relief Response',
  applicationName: 'Raahat',
  icons: { icon: '/icon.svg' },
  description:
    'AI-powered community cold-wave response and resource mobilisation PWA connecting citizens, volunteers, shelters, and NGOs.',
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Browser highlighters can inject attributes on <html> before hydration.
    <html lang="en" suppressHydrationWarning>
      <body>
        <SessionProvider>
          <AppShell>{children}</AppShell>
        </SessionProvider>
      </body>
    </html>
  );
}
