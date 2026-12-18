'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createLoginLink } from '@/lib/auth';
import { sendMail, smtpConfigured } from '@/lib/mail';
import { DEMO_MODE, rateLimit } from '@/lib/util';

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
  let link = await createLoginLink(email);
  if (back.startsWith('/') && !back.startsWith('//')) link += `&voltar=${encodeURIComponent(back)}`;

  if (!smtpConfigured()) {
    if (DEMO_MODE) return { sent: email, demoLink: link };
    return { error: 'O envio de e-mails ainda não foi configurado. Avise a Secretaria de Cultura.' };
  }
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
