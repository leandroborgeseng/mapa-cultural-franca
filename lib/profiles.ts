import 'server-only';
import { sql } from './db';
import { normalize, slugify } from './util';
import type { ContactKey } from './options';

export type Contact = { v: string; pub: boolean };
export type Draft = {
  kind?: 'pessoa' | 'grupo';
  name?: string;
  neighborhood_id?: number | null;
  since?: number | null;
  languages?: number[];
  tagline?: string;
  bio?: string;
  offers?: string[];
  video?: string;
  contacts?: Partial<Record<ContactKey, Contact>>;
  photos?: string[];
  avatar?: string | null;
  cover?: string | null;
  image_rights?: boolean;
};
export type Private = { legal_name?: string; doc?: string; terms_at?: string; newsletter?: boolean };

export type ProfileRow = {
  id: string;
  user_id: string | null;
  slug: string | null;
  status: 'draft' | 'pending' | 'changes_requested' | 'rejected' | 'approved';
  draft: Draft;
  private: Private;
  published: Draft | null;
  published_at: Date | null;
  first_published_at: Date | null;
  hidden: boolean;
  is_example: boolean;
  views: number;
  wa_clicks: number;
  submitted_at: Date | null;
  last_message: string | null;
  created_at: Date;
  updated_at: Date;
};

export type Lang = { id: number; slug: string; name: string };
export type Bairro = { id: number; name: string; region: string | null; lat: number | null; lng: number | null; approx: boolean };

export async function allLanguages(): Promise<Lang[]> {
  return (await sql`select id, slug, name from languages order by sort, name`) as unknown as Lang[];
}
export async function allBairros(): Promise<Bairro[]> {
  return (await sql`select id, name, region, lat, lng, approx from neighborhoods order by name`) as unknown as Bairro[];
}

export async function profileByUser(userId: string): Promise<ProfileRow | null> {
  const r = await sql`select * from profiles where user_id = ${userId}`;
  return (r[0] as unknown as ProfileRow) || null;
}
export async function profileById(id: string): Promise<ProfileRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await sql`select * from profiles where id = ${id}`;
  return (r[0] as unknown as ProfileRow) || null;
}

export async function ensureProfile(userId: string): Promise<ProfileRow> {
  const existing = await profileByUser(userId);
  if (existing) return existing;
  const [p] = await sql`insert into profiles (user_id, draft) values (${userId}, ${sql.json({ kind: 'pessoa', contacts: {} })})
                        on conflict (user_id) do update set updated_at = now() returning *`;
  return p as unknown as ProfileRow;
}

/** O que falta para poder enviar para análise */
export function missingForSubmit(d: Draft, priv: Private): string[] {
  const miss: string[] = [];
  if (!d.name || d.name.trim().length < 2) miss.push('Nome artístico (etapa 1)');
  if (!priv.legal_name) miss.push('Nome completo ou razão social (etapa 1)');
  if (!priv.doc) miss.push('CPF ou CNPJ (etapa 1)');
  if (!d.neighborhood_id) miss.push('Bairro onde atua (etapa 1)');
  if (!d.languages?.length) miss.push('Ao menos uma linguagem (etapa 2)');
  if (!d.tagline || d.tagline.trim().length < 5) miss.push('Frase sobre o que você faz (etapa 2)');
  if (!d.bio || d.bio.trim().length < 80) miss.push('Texto "Sobre", com pelo menos 80 caracteres (etapa 2)');
  if ((d.photos?.length || 0) > 0 && !d.image_rights) miss.push('Declaração de direito de uso das imagens (etapa 3)');
  const pubContacts = Object.values(d.contacts || {}).filter((c) => c && c.v && c.pub);
  if (!pubContacts.length) miss.push('Ao menos um contato público (etapa 4)');
  return miss;
}

export async function audit(
  actor: { id: string; email: string } | null,
  action: string,
  profileId: string | null,
  detail?: Record<string, unknown>,
) {
  await sql`insert into audit_log (actor_id, actor_label, action, profile_id, detail)
            values (${actor?.id ?? null}, ${actor?.email ?? 'sistema'}, ${action}, ${profileId}, ${detail ? sql.json(detail as never) : null})`;
}

/** Marca que o rascunho mudou: um perfil publicado passa a ter alterações não enviadas. */
export async function touchDraft(p: ProfileRow, draft: Draft, priv?: Private) {
  const nextStatus = p.status === 'approved' || p.status === 'pending' ? 'draft' : p.status;
  await sql`update profiles set draft = ${sql.json(draft as never)},
              private = ${sql.json((priv ?? p.private) as never)},
              status = ${nextStatus}, updated_at = now()
            where id = ${p.id}`;
}

async function uniqueSlug(name: string, id: string): Promise<string> {
  const base = slugify(name);
  for (let i = 0; i < 50; i++) {
    const s = i === 0 ? base : `${base}-${i + 1}`;
    const r = await sql`select 1 from profiles where slug = ${s} and id <> ${id}`;
    if (!r.length) return s;
  }
  return `${base}-${id.slice(0, 6)}`;
}

/** Publica o rascunho atual: vira a versão no ar. */
export async function publishDraft(p: ProfileRow) {
  const d = p.draft;
  const langs = d.languages?.length
    ? ((await sql`select name from languages where id = any(${d.languages})`) as unknown as { name: string }[]).map((l) => l.name)
    : [];
  const bairro = d.neighborhood_id
    ? ((await sql`select name from neighborhoods where id = ${d.neighborhood_id}`)[0]?.name as string | undefined)
    : undefined;
  const search = normalize([d.name, d.tagline, d.bio, langs.join(' '), bairro].filter(Boolean).join(' '));
  const slug = p.slug || (await uniqueSlug(d.name || 'perfil', p.id));
  await sql`update profiles set
      published = ${sql.json(d as never)}, published_at = now(),
      first_published_at = coalesce(first_published_at, now()),
      slug = ${slug}, status = 'approved', last_message = null,
      pub_name = ${d.name || ''}, pub_kind = ${d.kind || 'pessoa'},
      pub_neighborhood_id = ${d.neighborhood_id || null},
      pub_languages = ${d.languages || []}, pub_offers = ${d.offers || []},
      pub_search = ${search}, updated_at = now()
    where id = ${p.id}`;
  return slug;
}

/** Ids de fotos usadas por uma versão (rascunho ou publicada) */
export function photoIds(d: Draft | null | undefined): string[] {
  if (!d) return [];
  return [...new Set([...(d.photos || []), d.avatar, d.cover].filter(Boolean) as string[])];
}
