import type { MetadataRoute } from 'next';
import { sql } from '@/lib/db';
import { APP_URL } from '@/lib/util';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await sql`select slug, published_at from profiles where published is not null and not hidden and not is_example`;
  return [
    { url: `${APP_URL}/`, changeFrequency: 'daily' },
    { url: `${APP_URL}/profissionais`, changeFrequency: 'daily' },
    { url: `${APP_URL}/mapa`, changeFrequency: 'weekly' },
    ...rows.map((r) => ({ url: `${APP_URL}/p/${r.slug}`, lastModified: r.published_at as Date })),
  ];
}
