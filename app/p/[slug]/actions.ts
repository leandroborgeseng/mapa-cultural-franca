'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { sql } from '@/lib/db';
import { rateLimit } from '@/lib/util';
import { notifyNewReport } from '@/lib/notify-secretaria';

export async function report(form: FormData) {
  const slug = String(form.get('slug') || '');
  const reason = String(form.get('reason') || '').trim().slice(0, 1000);
  const contact = String(form.get('contact') || '').trim().slice(0, 200) || null;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) redirect('/');
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (reason.length >= 5 && rateLimit(`report:${ip}`, 5, 60 * 60_000)) {
    const inserted = await sql`insert into reports (profile_id, reason, contact)
              select id, ${reason}, ${contact} from profiles where slug = ${slug}
              returning id`;
    if (inserted.length) {
      try {
        await notifyNewReport(slug);
      } catch {
        console.warn('[secretaria] falha ao notificar denúncia');
      }
    }
  }
  redirect(`/p/${slug}?denuncia=ok`);
}
