import type { Metadata, Viewport } from 'next';
import './globals.css';
import { APP_URL } from '@/lib/util';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: 'Mapa Cultural de Franca', template: '%s · Mapa Cultural de Franca' },
  description:
    'Encontre músicos, atores, artesãos, produtores, técnicos e mestres da cultura popular de Franca/SP, com cadastro aprovado pela Secretaria de Cultura.',
  openGraph: { siteName: 'Mapa Cultural de Franca', locale: 'pt_BR', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#0066cc', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
