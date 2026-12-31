import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { PeriodProvider } from '@/context/PeriodContext';
import AppShell from '@/components/AppShell';
import PwaRegistrar from '@/components/PwaRegistrar';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const viewport = {
  themeColor: '#143828',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export const metadata = {
  title: 'Sosab Cash — Gestion Bancaire Privée',
  description: 'Suivi de trésorerie, extraits bancaires et échéancier des traites Sosab',
  applicationName: 'Sosab Cash',
  appleWebApp: {
    capable: true,
    title: 'Sosab Cash',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className={`${inter.className} bg-[#F6F7F4] text-[#132219] min-h-screen antialiased flex flex-col selection:bg-[#163323]/10 selection:text-[#163323]`}>
        <PwaRegistrar />
        <AuthProvider>
          <PeriodProvider>
            <AppShell>{children}</AppShell>
          </PeriodProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
