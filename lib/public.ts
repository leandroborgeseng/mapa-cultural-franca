import 'server-only';
import { sql } from './db';
import { normalize } from './util';
import type { Draft } from './profiles';

export type PubCard = {
  id: string;
  slug: string;
  name: string;
  kind: string;
  bairro: string | null;
  bairro_id: number | null;
  langs: string[];
  offers: string[];
  d: Draft;
  is_example: boolean;
};

export type Filters = { q?: string; tipo?: string; ling?: number[]; bairro?: number; oferta?: string[]; ordem?: string; pagina?: number };

const pub = () => sql`p.published is not null and not p.hidden`;

function wordsFilter(words: string[]) {
  let frag = sql``;
  for (const w of words) frag = sql`${frag} and p.pub_search like ${'%' + w + '%'}`;
  return frag;
}

export async function searchProfiles(f: Filters, perPage = 12) {
  const words = normalize(f.q || '').split(' ').filter((w) => w.length > 1).slice(0, 6);
  const where = sql`
    ${pub()}
    ${wordsFilter(words)}
    ${f.tipo === 'pessoa' || f.tipo === 'grupo' ? sql`and p.pub_kind = ${f.tipo}` : sql``}
    ${f.ling?.length ? sql`and p.pub_languages && ${f.ling}::int[]` : sql``}
    ${f.bairro ? sql`and p.pub_neighborhood_id = ${f.bairro}` : sql``}
    ${f.oferta?.length ? sql`and p.pub_offers @> ${f.oferta}::text[]` : sql``}`;
  const order = f.ordem === 'nome' ? sql`p.pub_name asc` : sql`p.first_published_at desc nulls last, p.pub_name`;
  const page = Math.max(1, f.pagina || 1);
  const [{ total }] = await sql`select count(*)::int as total from profiles p where ${where}`;
  const rows = await sql`
    select p.id, p.slug, p.pub_name as name, p.pub_kind as kind, p.pub_offers as offers, p.published as d, p.is_example,
           n.name as bairro, n.id as bairro_id,
           coalesce((select array_agg(l.name order by l.sort) from languages l where l.id = any(p.pub_languages)), '{}') as langs
    from profiles p left join neighborhoods n on n.id = p.pub_neighborhood_id
    where ${where}
    order by ${order}
    limit ${perPage} offset ${(page - 1) * perPage}`;
  return { total: total as number, rows: rows as unknown as PubCard[], page, pages: Math.max(1, Math.ceil((total as number) / perPage)) };
}

export async function stats() {
  const [s] = await sql`
    select count(*)::int as total,
           count(*) filter (where pub_kind = 'grupo')::int as grupos,
           count(distinct pub_neighborhood_id)::int as bairros
    from profiles p where ${pub()}`;
  const langs = await sql`
    select l.id, l.slug, l.name, count(p.id)::int as qtd
    from languages l left join profiles p on l.id = any(p.pub_languages) and ${pub()}
    group by l.id order by count(p.id) desc, l.sort`;
  return { ...(s as { total: number; grupos: number; bairros: number }), langs: langs as unknown as { id: number; slug: string; name: string; qtd: number }[] };
}

export async function mapData(ling?: number) {
  const rows = await sql`
    select n.id, n.name, n.lat, n.lng, n.approx,
      count(p.id)::int as qtd,
      coalesce(json_agg(json_build_object('name', p.pub_name, 'slug', p.slug, 'avatar', p.published->>'avatar',
               'tagline', p.published->>'tagline') order by p.first_published_at desc) filter (where p.id is not null), '[]') as people
    from neighborhoods n
    left join profiles p on p.pub_neighborhood_id = n.id and ${pub()}
      ${ling ? sql`and ${ling} = any(p.pub_languages)` : sql``}
    where n.lat is not null and n.lng is not null
    group by n.id order by n.name`;
  return rows as unknown as { id: number; name: string; lat: number; lng: number; approx: boolean; qtd: number; people: { name: string; slug: string; avatar: string | null; tagline: string | null }[] }[];
}
