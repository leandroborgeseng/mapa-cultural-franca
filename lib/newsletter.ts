import { sql } from './db';

/** Contatos que marcaram receber avisos de editais (`private.newsletter`). */
export async function newsletterSubscribers() {
  const rows = await sql`
    select u.email,
           coalesce(p.draft->>'name', p.pub_name, '') as nome_artistico,
           coalesce(p.private->>'legal_name', '') as nome_completo,
           p.status,
           p.submitted_at,
           p.updated_at
    from profiles p
    join users u on u.id = p.user_id
    where coalesce((p.private->>'newsletter')::boolean, false) = true
      and not coalesce(p.is_example, false)
    order by u.email`;
  return rows.map((r) => ({
    email: String(r.email || ''),
    nome_artistico: String(r.nome_artistico || ''),
    nome_completo: String(r.nome_completo || ''),
    status: String(r.status || ''),
    enviado_em: r.submitted_at ? new Date(r.submitted_at as string | Date).toISOString() : '',
    atualizado_em: r.updated_at ? new Date(r.updated_at as string | Date).toISOString() : '',
  }));
}
