'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { audit, ensureProfile, missingForSubmit, photoIds, profileByUser, touchDraft, type Draft, type Private } from '@/lib/profiles';
import { CONTACTS, OFFERS, type ContactKey } from '@/lib/options';
import { onlyDigits, validCNPJ, validCPF } from '@/lib/util';
import { isPendingReadOnly, pendingReadonlyRedirect } from '@/lib/cadastro-ui';
import { UPLOAD_DIR } from '@/lib/uploads';
import { notifyNewSubmission } from '@/lib/notify-secretaria';
import { resolveNeighborhoodId } from '@/lib/neighborhood-validate';

const str = (f: FormData, k: string, max: number) => String(f.get(k) || '').trim().slice(0, max);

function refuseIfPending(status: string): void {
  if (isPendingReadOnly(status)) redirect(pendingReadonlyRedirect({ aviso: true }));
}

function cleanContact(key: ContactKey, raw: string): string {
  const v = raw.trim().slice(0, 200);
  if (!v) return '';
  switch (key) {
    case 'whatsapp':
    case 'phone': {
      const d = onlyDigits(v).replace(/^55(?=\d{10,11}$)/, '');
      return d.length >= 10 && d.length <= 11 ? d : '';
    }
    case 'instagram': {
      const m = v.match(/instagram\.com\/([A-Za-z0-9._]+)/);
      const h = (m ? m[1] : v).replace(/^@/, '');
      return /^[A-Za-z0-9._]{1,30}$/.test(h) ? h : '';
    }
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v.toLowerCase() : '';
    case 'site':
      try {
        const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
        return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
      } catch {
        return '';
      }
  }
}

export async function saveStep(form: FormData) {
  const user = await requireUser();
  const p = await ensureProfile(user.id);
  refuseIfPending(p.status);
  const step = Number(form.get('etapa'));
  const go = String(form.get('ir') || 'continuar');
  const d: Draft = { ...p.draft };
  const priv: Private = { ...p.private };
  const errors: string[] = [];

  if (step === 1) {
    d.kind = form.get('kind') === 'grupo' ? 'grupo' : 'pessoa';
    d.name = str(form, 'name', 80);
    priv.legal_name = str(form, 'legal_name', 120);
    const doc = onlyDigits(str(form, 'doc', 30));
    if (doc && !(validCPF(doc) || validCNPJ(doc))) errors.push('doc');
    else priv.doc = doc || undefined;
    const nbResult = await resolveNeighborhoodId(form.get('neighborhood_id'), async (id) => {
      const [row] = await sql`select 1 from neighborhoods where id = ${id}`;
      return Boolean(row);
    });
    if (nbResult.error) errors.push('neighborhood');
    d.neighborhood_id = nbResult.id;
    const since = Number(form.get('since'));
    d.since = since >= 1900 && since <= new Date().getFullYear() ? since : null;
  } else if (step === 2) {
    const langs = form.getAll('languages').map(Number).filter((n) => Number.isInteger(n) && n > 0);
    if (langs.length > 3) errors.push('langs');
    d.languages = langs.slice(0, 3);
    d.tagline = str(form, 'tagline', 120);
    d.bio = str(form, 'bio', 1500);
    const okOffers = OFFERS.map((o) => o.key);
    d.offers = form.getAll('offers').map(String).filter((o) => okOffers.includes(o));
  } else if (step === 3) {
    d.video = str(form, 'video', 300);
    d.image_rights = form.get('image_rights') === 'on';
  } else if (step === 4) {
    const contacts: Draft['contacts'] = {};
    for (const c of CONTACTS) {
      const raw = str(form, `c_${c.key}`, 200);
      const v = cleanContact(c.key, raw);
      if (raw && !v) errors.push(`c_${c.key}`);
      if (v) contacts[c.key] = { v, pub: form.get(`p_${c.key}`) === 'on' };
    }
    d.contacts = contacts;
  }

  // Grava sem mexer no status se nada mudou (evita tirar de "em análise" ao só navegar)
  const changed = JSON.stringify(d) !== JSON.stringify(p.draft) || JSON.stringify(priv) !== JSON.stringify(p.private);
  if (changed) await touchDraft(p, d, priv);

  if (errors.length) redirect(`/minha-area/cadastro?etapa=${step}&erro=${errors.join(',')}`);
  // Continuar / Voltar (e legado "salvar") já gravam o rascunho; sempre sinaliza horário salvo.
  const next = go === 'voltar' ? Math.max(1, step - 1) : go === 'salvar' ? step : Math.min(5, step + 1);
  redirect(`/minha-area/cadastro?etapa=${next}&salvo=1`);
}

export async function submitForReview(form: FormData) {
  const user = await requireUser();
  const p = await profileByUser(user.id);
  if (!p) redirect('/minha-area/cadastro');
  refuseIfPending(p.status);
  if (form.get('terms') !== 'on') redirect('/minha-area/cadastro?etapa=5&erro=terms');
  const priv: Private = { ...p.private, terms_at: new Date().toISOString(), newsletter: form.get('newsletter') === 'on' };
  const miss = missingForSubmit(p.draft, priv);
  if (miss.length) redirect('/minha-area/cadastro?etapa=5&erro=faltando');
  if (p.status === 'approved' && JSON.stringify(p.draft) === JSON.stringify(p.published)) redirect('/minha-area');
  await sql`update profiles set private = ${sql.json(priv as never)}, status = 'pending',
              submitted_at = now(), updated_at = now() where id = ${p.id}`;
  const kind = p.published ? 'alteração' : 'cadastro';
  await audit(user, p.published ? 'alteração enviada para análise' : 'cadastro enviado para análise', p.id);
  // Aviso à Secretaria: nunca quebra o fluxo principal
  try {
    await notifyNewSubmission(kind, p.draft.name || '', p.id);
  } catch {
    console.warn('[secretaria] falha ao notificar novo envio');
  }
  redirect('/minha-area?enviado=1');
}

async function ownedPhoto(photoId: string) {
  const user = await requireUser();
  const p = await profileByUser(user.id);
  if (!p || !/^[0-9a-f-]{36}$/i.test(photoId)) return null;
  const r = await sql`select id from photos where id = ${photoId} and profile_id = ${p.id}`;
  return r.length ? p : null;
}

export async function setPhotoRole(photoId: string, role: 'avatar' | 'cover') {
  const p = await ownedPhoto(photoId);
  if (!p) return;
  refuseIfPending(p.status);
  const d: Draft = { ...p.draft, [role]: p.draft[role] === photoId ? null : photoId };
  await touchDraft(p, d);
  revalidatePath('/minha-area/cadastro');
}

export async function removePhoto(photoId: string) {
  const p = await ownedPhoto(photoId);
  if (!p) return;
  refuseIfPending(p.status);
  const d: Draft = {
    ...p.draft,
    photos: (p.draft.photos || []).filter((x) => x !== photoId),
    avatar: p.draft.avatar === photoId ? null : p.draft.avatar,
    cover: p.draft.cover === photoId ? null : p.draft.cover,
  };
  await touchDraft(p, d);
  // Só apaga o arquivo se a versão publicada não usa a foto
  if (!photoIds(p.published).includes(photoId)) {
    const [ph] = await sql`delete from photos where id = ${photoId} returning file, thumb`;
    if (ph) {
      await unlink(path.join(UPLOAD_DIR, String(ph.file))).catch(() => {});
      await unlink(path.join(UPLOAD_DIR, String(ph.thumb))).catch(() => {});
    }
  }
  revalidatePath('/minha-area/cadastro');
}

export async function setHidden(form: FormData) {
  const user = await requireUser();
  const p = await profileByUser(user.id);
  if (!p) redirect('/minha-area');
  const hide = form.get('hide') === '1';
  await sql`update profiles set hidden = ${hide}, updated_at = now() where id = ${p.id}`;
  await audit(user, hide ? 'perfil escondido pelo titular' : 'perfil reexibido pelo titular', p.id);
  redirect('/minha-area/dados?ok=1');
}

export async function deleteAccount(form: FormData) {
  const user = await requireUser();
  if (form.get('confirm') !== 'EXCLUIR') redirect('/minha-area/dados?erro=confirm');
  const p = await profileByUser(user.id);
  if (p) {
    const files = await sql`select file, thumb from photos where profile_id = ${p.id}`;
    for (const f of files) {
      await unlink(path.join(UPLOAD_DIR, String(f.file))).catch(() => {});
      await unlink(path.join(UPLOAD_DIR, String(f.thumb))).catch(() => {});
    }
    await audit(null, 'conta e perfil excluídos pelo titular', p.id);
  }
  await sql`delete from users where id = ${user.id}`; // perfil, fotos e decisões saem em cascata
  const { endSession } = await import('@/lib/auth');
  await endSession();
  redirect('/?excluido=1');
}
