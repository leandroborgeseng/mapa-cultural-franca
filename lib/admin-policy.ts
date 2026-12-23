/**
 * Política de promoção via ADMIN_EMAILS.
 * Promove somente na criação inicial; nunca repromove quem já existe
 * (em especial quem foi rebaixado em Painel › Equipe).
 */

export function parseAdminEmails(raw: string | undefined | null): string[] {
  return (raw || '')
    .split(/[,;]/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Papel a gravar na inserção inicial do usuário. */
export function initialRoleForEmail(email: string, adminEmails: string[]): 'admin' | 'user' {
  return adminEmails.includes(email.trim().toLowerCase()) ? 'admin' : 'user';
}

/**
 * No login de usuário já existente: nunca sobrescrever o papel com base em ADMIN_EMAILS.
 * Retorna o papel atual intacto.
 */
export function roleOnExistingLogin(currentRole: 'user' | 'moderator' | 'admin'): 'user' | 'moderator' | 'admin' {
  return currentRole;
}

/** Marca demissão manual de admin (coluna aditiva). */
export function shouldMarkAdminDemoted(previousRole: string, nextRole: string): boolean {
  return previousRole === 'admin' && nextRole !== 'admin';
}

/** Limpa a marca ao promover de novo a admin pelo painel. */
export function shouldClearAdminDemoted(nextRole: string): boolean {
  return nextRole === 'admin';
}
