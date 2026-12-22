import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { TrajectoryLine } from '@/components/motion/TrajectoryLine';
import { resolveSiteUrl } from '@/lib/config/site-url';
import './globals.css';

// Space Grotesk and JetBrains Mono are loaded via @fontsource CSS imports in globals.css
// Geist is loaded via the geist npm package (no network required)
const geist = GeistSans;
const geistMono = GeistMono;

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  alternates: {
    canonical: './',
  },
  title: {
    default: 'HEROINE-EV | Odisha. Powered by Electric. — 400+ EV Stations',
    template: '%s | HEROINE-EV Odisha',
  },
  description:
    'ODISHA. POWERED BY ELECTRIC. 400+ EV stations reported across Odisha (PIB, 16 Dec 2025) with one growing electric mobility network. Explore HEROINE-EV vehicles, charging discovery across all 30 districts, and transparent source-qualified network data.',
  openGraph: {
    type: 'website',
    siteName: 'HEROINE-EV',
    title: 'HEROINE-EV | Odisha. Powered by Electric.',
    description:
      '400+ EV Stations. One Growing Electric Mobility Network. Explore electric vehicles, Odisha charging discovery, and owner support across all 30 districts.',
    url: '/',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HEROINE-EV | Odisha. Powered by Electric.',
    description:
      '400+ EV Stations. One Growing Electric Mobility Network. Source-qualified Odisha network discovery across all 30 districts.',
  },
  keywords: [
    'HEROINE-EV',
    'Odisha EV',
    'Odisha charging stations',
    'electric scooter Odisha',
    'Bhubaneswar EV charging',
    'Odisha electric mobility network',
  ],
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'HEROINE-EV',
      legalName: 'Kampa Infra and Renewable Energy Developer Private Limited',
      url: resolveSiteUrl(),
      areaServed: {
        '@type': 'AdministrativeArea',
        name: 'Odisha, India',
      },
    },
    {
      '@type': 'WebSite',
      name: 'HEROINE-EV',
      url: resolveSiteUrl(),
      inLanguage: 'en-IN',
    },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html
      lang="en-IN"
      className={`dark ${geist.variable} ${geistMono.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Material Symbols Outlined matching Stitch reference icon set */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="bg-deep-black font-body-md text-on-surface antialiased selection:bg-primary selection:text-deep-black min-h-screen">
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <MotionProvider>
          <TrajectoryLine />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
