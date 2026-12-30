/** Hosts internos do processo (nunca usar em redirects/links públicos). */
const INTERNAL_HOST = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|::1)$/i;

/** Hostname DNS / IPv4 + porta opcional — sem path, espaços ou esquemas. */
const SAFE_HOST = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+|[a-z0-9-]+|\d{1,3}(?:\.\d{1,3}){3})(?::\d{1,5})?$/i;

export function isInternalHost(host: string): boolean {
  const h = (host || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  const bare = h.split(':')[0] || h;
  return INTERNAL_HOST.test(bare) || INTERNAL_HOST.test(h);
}

/** Valida host vindo de header (só hostname/porta; rejeita path, espaços, javascript:, etc.). */
export function isSafeForwardedHost(host: string | null | undefined): boolean {
  const h = (host || '').trim();
  if (!h || /\s/.test(h) || h.includes('/') || h.includes('\\') || h.includes('@')) return false;
  if (/^(javascript|data|vbscript):/i.test(h)) return false;
  if (!SAFE_HOST.test(h)) return false;
  const bare = (h.split(':')[0] || h).replace(/^\[|\]$/g, '');
  if (isInternalHost(bare) || bare === '0.0.0.0') return false;
  return true;
}

function configuredFromEnv(raw?: string | null): string {
  return (
    raw ??
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    ''
  );
}

/** APP_URL http/https parseável (origem). Em produção usa mesmo se for localhost. */
export function parseConfiguredOrigin(raw?: string | null): string | null {
  const v = (raw || '').trim().replace(/\/$/, '');
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname || u.hostname === '0.0.0.0') return null;
    return u.origin;
  } catch {
    return null;
  }
}

function originFromForwarded(host?: string | null, proto?: string | null): string | null {
  const h = (host || '').split(',')[0]?.trim();
  if (!isSafeForwardedHost(h)) return null;
  const p = ((proto || 'https').split(',')[0]?.trim() || 'https').replace(/:$/, '').toLowerCase();
  if (p !== 'http' && p !== 'https') return null;
  return `${p}://${h}`.replace(/\/$/, '');
}

export type PublicOriginInput = {
  /** Preferência: APP_URL / SITE_URL já configurados */
  configured?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
  /** Override de NODE_ENV (testes) */
  nodeEnv?: string | null;
  /** Último recurso só em desenvolvimento (pode ser localhost) */
  allowInternalConfigured?: boolean;
};

/**
 * Origem pública para redirects, e-mails, robots e sitemap.
 * Em produção com APP_URL válida: usa só ela (ignora Host / X-Forwarded-*).
 * Fora disso: headers validados, nunca 0.0.0.0.
 */
export function resolvePublicOrigin(input: PublicOriginInput = {}): string {
  const nodeEnv = input.nodeEnv ?? process.env.NODE_ENV ?? '';
  const configured = configuredFromEnv(input.configured);
  const fromEnv = parseConfiguredOrigin(configured);

  if (nodeEnv === 'production' && fromEnv) {
    return fromEnv;
  }

  // Dev / sem APP_URL de produção: preferir URL pública configurada (não interna)
  if (fromEnv && !isInternalHost(new URL(fromEnv).hostname)) {
    return fromEnv;
  }

  const fromFwd = originFromForwarded(input.forwardedHost, input.forwardedProto);
  if (fromFwd) return fromFwd;

  if (input.allowInternalConfigured !== false) {
    if (fromEnv) return fromEnv;
    const raw = (configured || 'http://localhost:3000').replace(/\/$/, '');
    try {
      const u = new URL(raw);
      if (u.hostname === '0.0.0.0') return 'http://localhost:3000';
      return u.origin;
    } catch {
      return 'http://localhost:3000';
    }
  }

  throw new Error('URL pública não configurada (defina APP_URL ou headers X-Forwarded-*)');
}

/** Monta URL absoluta a partir de um caminho (/foo) e da origem pública. */
export function absoluteUrl(path: string, origin: string): string {
  const base = origin.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

/** Lê headers de proxy de um Request ou Headers. Em produção o resolve ignora estes se houver APP_URL. */
export function forwardedFrom(headersLike: Headers | { get(name: string): string | null }): {
  forwardedHost: string | null;
  forwardedProto: string | null;
} {
  // Preferir X-Forwarded-*; Host só como último recurso e ainda passa por isSafeForwardedHost.
  return {
    forwardedHost: headersLike.get('x-forwarded-host') || headersLike.get('host'),
    forwardedProto: headersLike.get('x-forwarded-proto'),
  };
}
