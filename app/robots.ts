import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { forwardedFrom, resolvePublicOrigin } from '@/lib/public-url';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const fwd = forwardedFrom(h);
  const origin = resolvePublicOrigin({
    forwardedHost: fwd.forwardedHost,
    forwardedProto: fwd.forwardedProto,
  });
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/painel', '/minha-area', '/entrar', '/api', '/media'] }],
    sitemap: `${origin}/sitemap.xml`,
  };
}
