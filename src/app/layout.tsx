import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'منصة الأمانات الولائية النقابية',
    template: '%s | منصة الأمانات الولائية النقابية',
  },
  description:
    'منصة رقمية جزائرية للأمانات الولائية النقابية — روابط سريعة للمنخرطين وتنبيه ترحيبي عند الاقتراب من مقر الأمانة الولائية بدون تحميل تطبيق.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'الأمانات النقابية',
  },
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#0B4F32',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh bg-[#f7faf8] text-[#0f2419] antialiased selection:bg-[#0b4f32] selection:text-white">
        {children}
      </body>
    </html>
  );
}
