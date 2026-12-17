import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';

export const metadata: Metadata = {
  title: 'MDC (My Dreams Club) — Fulfill Your Dreams',
  description:
    'Join My Dreams Club (MDC). Fulfill your dreams with five-level instant payouts and twelve-month milestone rewards.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
  },
  openGraph: {
    title: 'MDC (My Dreams Club) — Fulfill Your Dreams',
    description:
      'Join My Dreams Club (MDC) and unlock five-level instant rewards and twelve-month milestone income.',
    type: 'website',
    images: ['/logos/mdc-logo.jpg'],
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
