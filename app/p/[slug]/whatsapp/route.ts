import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

// Conta o clique e redireciona para o WhatsApp do profissional (só se o contato for público)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return new NextResponse('Não encontrado', { status: 404 });
  const r = await sql`
    update profiles set wa_clicks = wa_clicks + 1
    where slug = ${slug} and published is not null and not hidden
      and (published->'contacts'->'whatsapp'->>'pub')::boolean is true
    returning published->'contacts'->'whatsapp'->>'v' as v, published->>'name' as name`;
  if (!r[0]?.v) return new NextResponse('Não encontrado', { status: 404 });
  const text = encodeURIComponent('Olá! Encontrei seu perfil no Mapa Cultural de Franca.');
  return NextResponse.redirect(`https://wa.me/55${r[0].v}?text=${text}`, 302);
}
