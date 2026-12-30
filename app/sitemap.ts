import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { sql } from '@/lib/db';
import { forwardedFrom, resolvePublicOrigin } from '@/lib/public-url';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  const fwd = forwardedFrom(h);
  const origin = resolvePublicOrigin({
    forwardedHost: fwd.forwardedHost,
    forwardedProto: fwd.forwardedProto,
  });
  const rows = await sql`select slug, published_at from profiles where published is not null and not hidden and not is_example`;
  return [
    { url: `${origin}/`, changeFrequency: 'daily' },
    { url: `${origin}/profissionais`, changeFrequency: 'daily' },
    { url: `${origin}/mapa`, changeFrequency: 'weekly' },
    ...rows.map((r) => ({ url: `${origin}/p/${r.slug}`, lastModified: r.published_at as Date })),
  ];
}
