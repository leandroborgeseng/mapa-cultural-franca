/** Núcleo testável da notificação à Secretaria (sem dependência de nodemailer). */

export function parseSecretariaEmails(raw: string | undefined | null): string[] {
  return (raw || '')
    .split(/[,;]/)
    .map((e) => e.trim())
    .filter((e) => e.length > 0 && e.includes('@'));
}

export type NotifyCoreDeps = {
  sendMail: (to: string, subject: string, text: string) => Promise<boolean>;
  smtpConfigured: () => boolean;
  envEmails: string | undefined | null;
  warn?: (msg: string) => void;
};

/**
 * Avisa a Secretaria. Degradação silenciosa obrigatória.
 */
export async function notifySecretariaCore(
  subject: string,
  text: string,
  deps: NotifyCoreDeps,
): Promise<{ sent: number; skipped: string }> {
  const emails = parseSecretariaEmails(deps.envEmails);
  if (!emails.length) {
    return { sent: 0, skipped: 'SECRETARIA_NOTIFY_EMAILS vazia' };
  }
  if (!deps.smtpConfigured()) {
    (deps.warn || console.warn)('[secretaria] aviso não enviado: SMTP não configurado');
    return { sent: 0, skipped: 'SMTP não configurado' };
  }
  let sent = 0;
  for (const to of emails) {
    try {
      const ok = await deps.sendMail(to, subject, text);
      if (ok) sent += 1;
      else (deps.warn || console.warn)('[secretaria] falha ao enviar aviso (destinatário omitido)');
    } catch {
      (deps.warn || console.warn)('[secretaria] falha ao enviar aviso (destinatário omitido)');
    }
  }
  return { sent, skipped: sent ? '' : 'envio falhou' };
}
