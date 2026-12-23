import { NextResponse } from 'next/server';
import { demoRedirectPath, ensureDemoUser, startSession, type DemoRole } from '@/lib/auth';

const ROLES = new Set<DemoRole>(['admin', 'moderator', 'user']);

export async function POST(req: Request) {
  if (process.env.DEMO_MODE !== 'true') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  let body: { role?: string; voltar?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corpo inválido' }, { status: 400 });
  }
  const role = body.role as DemoRole;
  if (!role || !ROLES.has(role)) {
    return NextResponse.json({ error: 'Perfil inválido' }, { status: 400 });
  }
  const user = await ensureDemoUser(role);
  await startSession(user.id);
  const dest = demoRedirectPath(user, body.voltar);
  return NextResponse.redirect(new URL(dest, req.url), 303);
}