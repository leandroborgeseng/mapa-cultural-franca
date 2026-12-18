import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { sql } from '@/lib/db';

export async function GET() {
  const user = await getUser();
  if (!user) return new NextResponse('Entre para baixar seus dados.', { status: 401 });
  const [profile] = await sql`select id, slug, status, draft, private, published, published_at, first_published_at, hidden,
                                     views, wa_clicks, submitted_at, last_message, created_at, updated_at
                              from profiles where user_id = ${user.id}`;
  const decisions = profile
    ? await sql`select decision, message, created_at from decisions where profile_id = ${profile.id} order by created_at`
    : [];
  const history = profile
    ? await sql`select action, created_at from audit_log where profile_id = ${profile.id} order by created_at`
    : [];
  const body = JSON.stringify({ exportado_em: new Date().toISOString(), conta: { email: user.email }, perfil: profile || null, decisoes: decisions, historico: history }, null, 2);
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="meus-dados-mapa-cultural.json"',
      'Cache-Control': 'no-store',
    },
  });
}
