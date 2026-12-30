import { NextResponse } from 'next/server';
import { demoRedirectPath, ensureDemoUser, startSession, type DemoRole } from '@/lib/auth';
import { absoluteUrl, forwardedFrom, resolvePublicOrigin } from '@/lib/public-url';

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
  const fwd = forwardedFrom(req.headers);
  // Nunca usar req.url (pode ser 0.0.0.0 / host interno do bind).
  const origin = resolvePublicOrigin({
    forwardedHost: fwd.forwardedHost,
    forwardedProto: fwd.forwardedProto,
  });
  return NextResponse.redirect(absoluteUrl(dest, origin), 303);
}
