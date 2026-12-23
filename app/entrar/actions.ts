'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createLoginLink, demoRedirectPath, ensureDemoUser, startSession, type DemoRole } from '@/lib/auth';
import { sendMail, smtpConfigured } from '@/lib/mail';
import { timingSafeEqual } from 'node:crypto';
import { DEMO_MODE, rateLimit } from '@/lib/util';

function codeOk(given: string): boolean {
  const expected = process.env.DEMO_CODE || '';
  if (expected.length < 6) return false; // sem código configurado, o modo demonstração não libera ninguém
  const a = Buffer.from(given.trim());
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type LoginState = { error?: string; sent?: string; demoLink?: string };

export async function requestLogin(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') || '').trim().toLowerCase();
  const back = String(form.get('voltar') || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) {
    return { error: 'Digite um e-mail válido.' };
  }
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!rateLimit(`login:${email}`, 5, 15 * 60_000) || !rateLimit(`login-ip:${ip}`, 20, 15 * 60_000)) {
    return { error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' };
  }
  const makeLink = async () => {
    let link = await createLoginLink(email);
    if (back.startsWith('/') && !back.startsWith('//')) link += `&voltar=${encodeURIComponent(back)}`;
    return link;
  };

  if (!smtpConfigured()) {
    if (DEMO_MODE) {
      // Demonstração sem e-mail: o link só aparece para quem tem o código de acesso repassado pela Secretaria
      if (!codeOk(String(form.get('codigo') || ''))) {
        return { error: 'Código de acesso da demonstração incorreto. Peça o código à Secretaria de Cultura.' };
      }
      return { sent: email, demoLink: await makeLink() };
    }
    return { error: 'O envio de e-mails ainda não foi configurado. Avise a Secretaria de Cultura.' };
  }
  const link = await makeLink();
  const ok = await sendMail(
    email,
    'Seu link de acesso ao Mapa Cultural de Franca',
    `Olá!\n\nUse o link abaixo para entrar no Mapa Cultural de Franca. Ele vale por 30 minutos e só pode ser usado uma vez.\n\n${link}\n\nSe você não pediu este acesso, ignore este e-mail.\n\nSecretaria Municipal de Cultura de Franca`,
  );
  if (!ok) return { error: 'Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.' };
  return { sent: email };
}

export async function logout() {
  const { endSession } = await import('@/lib/auth');
  await endSession();
  redirect('/');
}

/** Sai da sessão e abre a tela de entrar (troca de perfil no modo demo). */
export async function logoutToEntrar() {
  const { endSession } = await import('@/lib/auth');
  await endSession();
  redirect('/entrar');
}

const DEMO_ROLES = new Set<DemoRole>(['admin', 'moderator', 'user']);

export type DemoLoginState = { error?: string };

export async function demoQuickLogin(_prev: DemoLoginState, form: FormData): Promise<DemoLoginState> {
  // Produção / DEMO_MODE desligado: rejeita sem criar sessão.
  if (process.env.DEMO_MODE !== 'true') {
    return { error: 'Indisponível' };
  }
  const role = String(form.get('role') || '') as DemoRole;
  if (!DEMO_ROLES.has(role)) {
    return { error: 'Perfil de demonstração inválido.' };
  }
  const voltar = String(form.get('voltar') || '');
  const user = await ensureDemoUser(role);
  await startSession(user.id);
  // redirect() lança NEXT_REDIRECT — não encapsular em try/catch genérico.
  redirect(demoRedirectPath(user, voltar));
}
