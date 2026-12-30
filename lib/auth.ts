import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { createHash, randomBytes } from 'node:crypto';
import { sql } from './db';
import { APP_URL } from './util';
import { resolvePublicOrigin } from './public-url';
import { initialRoleForEmail, parseAdminEmails } from './admin-policy';

export type User = { id: string; email: string; role: 'user' | 'moderator' | 'admin' };

const COOKIE = 'mc_session';
const SESSION_DAYS = 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 24) {
    if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET ausente ou curto demais');
    return new TextEncoder().encode('segredo-de-desenvolvimento-nao-usar-em-producao');
  }
  return new TextEncoder().encode(s);
}

const hash = (t: string) => createHash('sha256').update(t).digest('hex');

export async function createLoginLink(email: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hash(token);
  const normalized = email.trim().toLowerCase();
  // Invalida tokens anteriores não usados do mesmo e-mail e emite o novo.
  await sql.begin(async (tx) => {
    await tx`update login_tokens set used_at = now()
             where email = ${normalized} and used_at is null`;
    await tx`insert into login_tokens (token_hash, email, expires_at)
             values (${tokenHash}, ${normalized}, now() + interval '30 minutes')`;
  });
  await sql`delete from login_tokens where expires_at < now() - interval '1 day'`;
  const origin = resolvePublicOrigin({ allowInternalConfigured: true });
  return `${origin}/entrar/verificar?token=${token}`;
}

/** Consome o token e devolve o usuário (criando-o se for o primeiro acesso). */
export async function consumeLoginToken(token: string): Promise<User | null> {
  const rows = await sql`
    update login_tokens set used_at = now()
    where token_hash = ${hash(token)} and used_at is null and expires_at > now()
    returning email`;
  if (!rows.length) return null;
  const email = String(rows[0].email).trim().toLowerCase();
  const admins = parseAdminEmails(process.env.ADMIN_EMAILS);
  const role = initialRoleForEmail(email, admins);
  // ADMIN_EMAILS só define o papel na criação inicial — nunca repromove no login.
  const [u] = await sql`
    insert into users (email, role, last_login_at) values (${email}, ${role}, now())
    on conflict (email) do update set last_login_at = now()
    returning id, email, role`;
  return u as unknown as User;
}

export async function startSession(userId: string) {
  const jwt = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
  (await cookies()).set(COOKIE, jwt, {
    httpOnly: true,
    sameSite: 'lax',
    secure: APP_URL.startsWith('https://'),
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function getUser(): Promise<User | null> {
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return null;
  try {
    const { payload } = await jwtVerify(c, secret());
    if (!payload.sub) return null;
    const rows = await sql`select id, email, role from users where id = ${payload.sub}`;
    return (rows[0] as unknown as User) || null;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/entrar');
  return u;
}

export type DemoRole = 'admin' | 'moderator' | 'user';

const DEMO_EMAIL_BY_ROLE: Record<DemoRole, string> = {
  admin: 'admin.demo@franca.sp.gov.br',
  moderator: 'moderador.demo@franca.sp.gov.br',
  user: 'artista.demo@franca.sp.gov.br',
};

function adminEmails(): string[] {
  return parseAdminEmails(process.env.ADMIN_EMAILS);
}

/** Cria ou atualiza usuário de demonstração (somente e-mails fixos do demo). */
export async function ensureDemoUser(role: DemoRole): Promise<User> {
  if (process.env.DEMO_MODE !== 'true') throw new Error('Forbidden');
  if (!DEMO_EMAIL_BY_ROLE[role]) throw new Error('Invalid demo role');
  const email = DEMO_EMAIL_BY_ROLE[role];
  const finalRole = adminEmails().includes(email) ? 'admin' : role;
  const [u] = await sql`
    insert into users (email, role, last_login_at) values (${email}, ${finalRole}, now())
    on conflict (email) do update set last_login_at = now(), role = ${finalRole}
    returning id, email, role`;
  return u as unknown as User;
}

export function demoRedirectPath(user: User, voltar?: string): string {
  const back = voltar?.startsWith('/') && !voltar.startsWith('//') ? voltar : null;
  if (back) return back;
  return user.role === 'user' ? '/minha-area' : '/painel';
}

export const isModerator = (u: User | null) => !!u && (u.role === 'moderator' || u.role === 'admin');

export async function requireModerator(): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/entrar?voltar=/painel');
  if (!isModerator(u)) redirect('/');
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await requireModerator();
  if (u.role !== 'admin') redirect('/painel');
  return u;
}
