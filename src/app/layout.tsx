import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { TrajectoryLine } from '@/components/motion/TrajectoryLine';
import './globals.css';

// Space Grotesk and JetBrains Mono are loaded via @fontsource CSS imports in globals.css
// Geist is loaded via the geist npm package (no network required)
const geist = GeistSans;
const geistMono = GeistMono;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  alternates: {
    canonical: './',
  },
  title: {
    default: 'HEROINE-EV | Elegance in Motion — Hyper-Electric Mobility',
    template: '%s | HEROINE-EV',
  },
  description:
    'Precision in Motion. Discover the all-electric HEROINE Pulse S, Apex GT, and Veloce Urban with dual swappable HyperDrive™ architecture and the nationwide SuperGrid™ network.',
  openGraph: {
    type: 'website',
    siteName: 'HEROINE-EV',
    title: 'HEROINE-EV | Elegance in Motion — Hyper-Electric Mobility',
    description:
      'Aerodynamic carbon monocoque, dual swappable HyperDrive™ cells, and 165 km certified IDC range. Engineered for sensory hyperspeed.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HEROINE-EV | Elegance in Motion',
    description:
      'Next-generation electric mobility ecosystem featuring Pulse S, Apex GT, Veloce Urban, and SuperGrid™ 90-second battery swap stations.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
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
        <MotionProvider>
          <TrajectoryLine />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
