'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin, requireModerator } from '@/lib/auth';
import { sql } from '@/lib/db';
import { audit, profileById, publishDraft } from '@/lib/profiles';
import { sendMail } from '@/lib/mail';
import { APP_URL } from '@/lib/util';

export async function decide(form: FormData) {
  const mod = await requireModerator();
  const id = String(form.get('id') || '');
  const decision = String(form.get('decision') || '');
  const message = String(form.get('message') || '').trim().slice(0, 3000);
  const p = await profileById(id);
  if (!p) redirect('/painel');
  if (p.status !== 'pending') redirect(`/painel/analise/${id}?erro=estado`);
  if (!['approved', 'changes_requested', 'rejected'].includes(decision)) redirect(`/painel/analise/${id}?erro=decisao`);
  if (decision !== 'approved' && message.length < 10) redirect(`/painel/analise/${id}?erro=mensagem`);

  const email = p.user_id ? ((await sql`select email from users where id = ${p.user_id}`)[0]?.email as string | undefined) : undefined;
  const name = p.draft.name || 'Olá';

  if (decision === 'approved') {
    const slug = await publishDraft(p);
    if (message) await sql`update profiles set last_message = ${message} where id = ${id}`;
    if (email) {
      await sendMail(email, 'Seu perfil foi aprovado no Mapa Cultural de Franca',
        `Olá, ${name}!\n\nSeu ${p.published ? 'perfil foi atualizado' : 'cadastro foi aprovado'} e já está no ar:\n${APP_URL}/p/${slug}\n\n${message ? message + '\n\n' : ''}Compartilhe o link para divulgar seu trabalho.\n\nSecretaria Municipal de Cultura de Franca`);
    }
  } else {
    await sql`update profiles set status = ${decision}, last_message = ${message}, updated_at = now() where id = ${id}`;
    if (email) {
      const subj = decision === 'changes_requested' ? 'Seu cadastro no Mapa Cultural precisa de um ajuste' : 'Sobre seu cadastro no Mapa Cultural de Franca';
      await sendMail(email, subj, `Olá, ${name}!\n\n${message}\n\nAcesse ${APP_URL}/minha-area para ver os detalhes${decision === 'changes_requested' ? ' e reenviar' : ''}.\n\nSecretaria Municipal de Cultura de Franca`);
    }
  }
  await sql`insert into decisions (profile_id, moderator_id, decision, message, submitted_at)
            values (${id}, ${mod.id}, ${decision}, ${message || null}, ${p.submitted_at})`;
  await audit(mod, `decisão: ${decision === 'approved' ? 'aprovado' : decision === 'rejected' ? 'recusado' : 'ajuste solicitado'}`, id);
  revalidatePath('/painel');

  // Abre o próximo da fila
  const [next] = await sql`select id from profiles where status = 'pending' order by submitted_at limit 1`;
  redirect(next ? `/painel/analise/${next.id}?feito=${decision}` : `/painel?feito=${decision}`);
}

export async function toggleHidden(form: FormData) {
  const mod = await requireModerator();
  const id = String(form.get('id') || '');
  const hide = form.get('hide') === '1';
  const reason = String(form.get('reason') || '').trim().slice(0, 500);
  const p = await profileById(id);
  if (!p) redirect('/painel');
  await sql`update profiles set hidden = ${hide}, updated_at = now() where id = ${id}`;
  await sql`insert into decisions (profile_id, moderator_id, decision, message) values (${id}, ${mod.id}, ${hide ? 'hidden' : 'unhidden'}, ${reason || null})`;
  await audit(mod, hide ? 'perfil ocultado pela Secretaria' : 'perfil reexibido pela Secretaria', id, reason ? { motivo: reason } : undefined);
  redirect(`/painel/analise/${id}`);
}

export async function resolveReport(form: FormData) {
  const mod = await requireModerator();
  const id = Number(form.get('id'));
  const [r] = await sql`update reports set resolved_at = now(), resolved_by = ${mod.id} where id = ${id} returning profile_id`;
  if (r) await audit(mod, 'denúncia resolvida', r.profile_id as string, { denuncia: id });
  revalidatePath('/painel/denuncias');
}

export async function saveBairro(form: FormData) {
  const mod = await requireModerator();
  const id = Number(form.get('id'));
  const name = String(form.get('name') || '').trim().slice(0, 80);
  const region = String(form.get('region') || '').trim().slice(0, 40) || null;
  const lat = Number(String(form.get('lat') || '').replace(',', '.'));
  const lng = Number(String(form.get('lng') || '').replace(',', '.'));
  const okCoord = lat > -21.2 && lat < -20 && lng > -48 && lng < -47; // caixa ao redor de Franca
  if (!name) redirect('/painel/bairros?erro=nome');
  if (!okCoord) redirect('/painel/bairros?erro=coord');
  if (id) {
    await sql`update neighborhoods set name = ${name}, region = ${region}, lat = ${lat}, lng = ${lng}, approx = false where id = ${id}`;
  } else {
    await sql`insert into neighborhoods (name, region, lat, lng, approx) values (${name}, ${region}, ${lat}, ${lng}, false)
              on conflict (name) do nothing`;
  }
  await audit(mod, id ? 'bairro atualizado' : 'bairro criado', null, { bairro: name });
  redirect('/painel/bairros?ok=1');
}

export async function addLanguage(form: FormData) {
  const mod = await requireModerator();
  const name = String(form.get('name') || '').trim().slice(0, 60);
  if (name.length < 2) redirect('/painel/bairros?erro=ling');
  const { slugify } = await import('@/lib/util');
  await sql`insert into languages (slug, name, sort) values (${slugify(name)}, ${name}, 1000) on conflict do nothing`;
  await audit(mod, 'linguagem criada', null, { linguagem: name });
  redirect('/painel/bairros?ok=1');
}

export async function setRole(form: FormData) {
  const admin = await requireAdmin();
  const email = String(form.get('email') || '').trim().toLowerCase();
  const role = String(form.get('role') || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !['user', 'moderator', 'admin'].includes(role)) redirect('/painel/equipe?erro=1');
  if (email === admin.email && role !== 'admin') redirect('/painel/equipe?erro=self');
  const [prev] = await sql`select role from users where email = ${email}`;
  const previousRole = prev ? String(prev.role) : null;
  // admin_demoted_at: marca rebaixamento manual (ADMIN_EMAILS não repromove no login/migrate)
  if (role === 'admin') {
    await sql`insert into users (email, role, admin_demoted_at) values (${email}, 'admin', null)
              on conflict (email) do update set role = 'admin', admin_demoted_at = null`;
  } else if (previousRole === 'admin') {
    await sql`insert into users (email, role, admin_demoted_at) values (${email}, ${role}, now())
              on conflict (email) do update set role = ${role}, admin_demoted_at = now()`;
  } else {
    await sql`insert into users (email, role) values (${email}, ${role})
              on conflict (email) do update set role = ${role}`;
  }
  await audit(admin, `permissão alterada para ${role}`, null, { email });
  redirect('/painel/equipe?ok=1');
}
