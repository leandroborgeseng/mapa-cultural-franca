import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql } from '@/lib/db';
import { getUser, isModerator } from '@/lib/auth';
import { UPLOAD_DIR } from '@/lib/uploads';

export const runtime = 'nodejs';

// Fotos de perfis publicados são públicas; fotos ainda em análise só o titular e a Secretaria veem.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const m = name.match(/^([0-9a-f-]{36})(_t)?\.webp$/i);
  if (!m) return new NextResponse('Não encontrado', { status: 404 });
  const id = m[1];
  const rows = await sql`
    select ph.file, ph.thumb, pr.user_id,
      (pr.published is not null and not pr.hidden and (
         pr.published->'photos' ? ${id} or pr.published->>'avatar' = ${id} or pr.published->>'cover' = ${id}
      )) as is_public
    from photos ph join profiles pr on pr.id = ph.profile_id where ph.id = ${id}`;
  const row = rows[0];
  if (!row) return new NextResponse('Não encontrado', { status: 404 });
  if (!row.is_public) {
    const u = await getUser();
    if (!u || (u.id !== row.user_id && !isModerator(u))) return new NextResponse('Não encontrado', { status: 404 });
  }
  const file = m[2] ? String(row.thumb) : String(row.file);
  try {
    const data = await readFile(path.join(UPLOAD_DIR, path.basename(file)));
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': row.is_public ? 'public, max-age=86400' : 'private, no-store',
      },
    });
  } catch {
    return new NextResponse('Não encontrado', { status: 404 });
  }
}
