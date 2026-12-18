import type { MetadataRoute } from 'next';
import { APP_URL } from '@/lib/util';

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/painel', '/minha-area', '/entrar', '/api', '/media'] }], sitemap: `${APP_URL}/sitemap.xml` };
}
