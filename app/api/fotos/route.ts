import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { getUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { isPendingReadOnly } from '@/lib/cadastro-ui';
import { ensureProfile, touchDraft } from '@/lib/profiles';
import { MAX_BYTES, MAX_PHOTOS, UPLOAD_DIR } from '@/lib/uploads';
import { rateLimit } from '@/lib/util';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Entre novamente para enviar fotos.' }, { status: 401 });
  if (!rateLimit(`upload:${user.id}`, 40, 60 * 60_000)) {
    return NextResponse.json({ error: 'Muitos envios em pouco tempo. Tente mais tarde.' }, { status: 429 });
  }
  const p = await ensureProfile(user.id);
  if (isPendingReadOnly(p.status)) {
    return NextResponse.json(
      { error: 'Cadastro em análise: não é possível alterar fotos até a Secretaria pedir ajustes.' },
      { status: 403 },
    );
  }
  const current = p.draft.photos || [];
  if (current.length >= MAX_PHOTOS) {
    return NextResponse.json({ error: `Limite de ${MAX_PHOTOS} fotos atingido.` }, { status: 400 });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Envio inválido.' }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Nenhum arquivo enviado.' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'A foto passa de 8 MB.' }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  let width = 0;
  let height = 0;
  try {
    // Reprocessa a imagem: remove metadados (inclusive localização do GPS) e padroniza em WebP
    const img = sharp(buf, { limitInputPixels: 50_000_000 }).rotate();
    const meta = await img.metadata();
    if (!meta.format || !['jpeg', 'png', 'webp', 'heif', 'avif', 'gif'].includes(meta.format)) throw new Error('formato');
    await mkdir(UPLOAD_DIR, { recursive: true });
    const full = await img.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    width = full.info.width;
    height = full.info.height;
    await writeFile(path.join(UPLOAD_DIR, `${id}.webp`), full.data);
    const thumb = await img.clone().resize(600, 600, { fit: 'cover' }).webp({ quality: 78 }).toBuffer();
    await writeFile(path.join(UPLOAD_DIR, `${id}_t.webp`), thumb);
  } catch {
    return NextResponse.json({ error: 'Não foi possível ler essa imagem. Use JPG, PNG ou WebP.' }, { status: 400 });
  }
  await sql`insert into photos (id, profile_id, file, thumb, width, height)
            values (${id}, ${p.id}, ${`${id}.webp`}, ${`${id}_t.webp`}, ${width}, ${height})`;
  const fresh = await ensureProfile(user.id);
  const d = { ...fresh.draft, photos: [...(fresh.draft.photos || []), id] };
  if (!d.avatar) d.avatar = id;
  await touchDraft(fresh, d);
  return NextResponse.json({ id });
}
