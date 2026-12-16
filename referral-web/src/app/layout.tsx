import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';

export const metadata: Metadata = {
  title: 'mclubs — Mana Clubs | Partner Network & Five-Level Rewards',
  description:
    'Join Mana Clubs (mclubs). Activate with a ₹1,000 code to unlock instant five-level wallet payouts and twelve-month milestone income.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
  },
  openGraph: {
    title: 'mclubs — Mana Clubs',
    description:
      'One-time ₹1,000 activation unlocks instant five-level payouts and twelve-month milestone rewards on Mana Clubs.',
    type: 'website',
    images: ['/logos/mclubs-logo.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#06070d',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
