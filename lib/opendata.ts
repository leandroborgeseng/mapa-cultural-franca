import 'server-only';
import { sql } from './db';
import { APP_URL } from './util';
import { offerLabel } from './options';
import { OPEN_DATA_FIELDS, type OpenDataField } from './opendata-fields';

export { OPEN_DATA_FIELDS, FORBIDDEN_OPEN_DATA_KEYS, assertOpenDataRowSafe } from './opendata-fields';

export async function openData(): Promise<Record<OpenDataField, string>[]> {
  const rows = await sql`
    select p.slug, p.pub_name as nome, p.pub_kind as tipo, n.name as bairro,
      coalesce((select array_agg(l.name order by l.sort) from languages l where l.id = any(p.pub_languages)), '{}') as linguagens,
      p.pub_offers as oferece, p.first_published_at, p.published_at
    from profiles p left join neighborhoods n on n.id = p.pub_neighborhood_id
    where p.published is not null and not p.hidden and not p.is_example
    order by p.pub_name`;
  return rows.map((r) => {
    const row: Record<OpenDataField, string> = {
      nome: r.nome as string,
      tipo: r.tipo === 'grupo' ? 'Grupo' : 'Artista/profissional',
      linguagens: (r.linguagens as string[]).join('; '),
      bairro: (r.bairro as string) || '',
      oferece: (r.oferece as string[]).map(offerLabel).join('; '),
      no_mapa_desde: (r.first_published_at as Date)?.toISOString().slice(0, 10) || '',
      atualizado_em: (r.published_at as Date)?.toISOString().slice(0, 10) || '',
      url: `${APP_URL}/p/${r.slug}`,
    };
    return row;
  });
}
