import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { SessionProvider } from '@/lib/auth/session';

const title = 'SardiSaathi — Cold Wave Intelligence & Relief Response';
const description = 'Report cold-wave needs, find shelters, donate supplies, and coordinate volunteer handoffs.';

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: 'SardiSaathi', type: 'website' },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: '/opengraph-image.png',
  },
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
