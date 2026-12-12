import type { Metadata, Viewport } from 'next';
import './globals.css';
import PwaBootstrap from '@/components/PwaBootstrap';

const CORE_GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Cormorant+Garamond:wght@400;500;600;700&family=Dancing+Script:wght@500;700&family=Hind:wght@400;600;700&family=JetBrains+Mono:wght@400;500;600&family=Kalam:wght@400;700&family=Mukta:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;500;700&family=Outfit:wght@400;500;600;700&family=Playfair+Display:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Poppins:wght@400;600;700&display=swap';

const EXTRA_STUDIO_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Amita:wght@400;700&family=Anton&family=Baloo+2:wght@500;700&family=Bangers&family=Bodoni+Moda:wght@500;700&family=Caveat:wght@500;700&family=Cinzel:wght@500;700&family=DM+Sans:wght@400;500;700&family=Fira+Code:wght@400;600&family=Fraunces:wght@500;700&family=Gotu&family=Great+Vibes&family=Inter:wght@400;600;700&family=Karma:wght@400;700&family=Lobster&family=Lora:wght@400;600;700&family=Martel:wght@400;700&family=Merriweather:wght@400;700&family=Modak&family=Montserrat:wght@400;600;700&family=Noto+Serif+Devanagari:wght@400;700&family=Oswald:wght@500;700&family=Pacifico&family=Permanent+Marker&family=Raleway:wght@400;600;700&family=Righteous&family=Rozha+One&family=Sacramento&family=Satisfy&family=Space+Grotesk:wght@400;600;700&family=Syne:wght@500;700&family=Teko:wght@500;700&family=Tiro+Devanagari+Hindi&family=Tiro+Devanagari+Sanskrit&family=Yatra+One&display=swap';

export const viewport: Viewport = {
  themeColor: '#2563EB',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'HereCollage — Professional Photo Collage & Bulk Image Studio',
  description:
    'Upload up to 100 photos, customize every detail, remove backgrounds, enhance photos, and download high-resolution collages in PNG, JPEG, WebP, TIFF, and more.',
  applicationName: 'HereCollage',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'HereCollage',
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'HereCollage — Create Beautiful Photo Collages Instantly',
    description:
      '100 Photos. One Canvas. Unlimited Creativity. Professional collage creation and bulk image editing directly in your browser.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HereCollage — Create Beautiful Photo Collages Instantly',
    description:
      '100 Photos. One Canvas. Unlimited Creativity. Free high-resolution collage & bulk image studio.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={CORE_GOOGLE_FONTS_HREF} />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={EXTRA_STUDIO_FONTS_HREF} />
      </head>
      <body
        className="font-sans antialiased bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B0F19] dark:text-[#F1F5F9] selection:bg-blue-600 selection:text-white"
        suppressHydrationWarning
      >
        <PwaBootstrap />
        {children}
      </body>
    </html>
  );
}
