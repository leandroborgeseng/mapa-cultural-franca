import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import './globals.css';
import { APP_URL } from '@/lib/util';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: 'Mapa Cultural de Franca', template: '%s · Mapa Cultural de Franca' },
  description:
    'Encontre músicos, atores, artesãos, produtores, técnicos e mestres da cultura popular de Franca/SP, com cadastro aprovado pela Secretaria de Cultura.',
  openGraph: {
    siteName: 'Mapa Cultural de Franca',
    locale: 'pt_BR',
    type: 'website',
    // Imagem padrão gerada por app/opengraph-image.tsx (1200×630, padrão PMF)
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#0066CC', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}>
      <body data-densidade="cidadao">{children}</body>
    </html>
  );
}