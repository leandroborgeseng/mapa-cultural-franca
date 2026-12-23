import { sendMail, smtpConfigured } from './mail';
import { APP_URL } from './util';
import { notifySecretariaCore, parseSecretariaEmails, type NotifyCoreDeps } from './notify-secretaria-core';

export { parseSecretariaEmails } from './notify-secretaria-core';

export type NotifyDeps = {
  sendMail?: NotifyCoreDeps['sendMail'];
  smtpConfigured?: NotifyCoreDeps['smtpConfigured'];
  envEmails?: string | undefined | null;
};

export async function notifySecretaria(
  subject: string,
  text: string,
  deps: NotifyDeps = {},
): Promise<{ sent: number; skipped: string }> {
  return notifySecretariaCore(subject, text, {
    sendMail: deps.sendMail ?? sendMail,
    smtpConfigured: deps.smtpConfigured ?? smtpConfigured,
    envEmails: deps.envEmails !== undefined ? deps.envEmails : process.env.SECRETARIA_NOTIFY_EMAILS,
  });
}

export async function notifyNewSubmission(
  kind: 'cadastro' | 'alteração',
  profileName: string,
  profileId: string,
  deps?: NotifyDeps,
) {
  const label = kind === 'cadastro' ? 'Novo cadastro' : 'Alteração de perfil';
  return notifySecretaria(
    `${label} aguardando análise — Mapa Cultural de Franca`,
    `${label} na fila de análise.\n\nNome artístico: ${profileName || '(sem nome)'}\nPainel: ${APP_URL}/painel/analise/${profileId}\n\n— Mapa Cultural de Franca`,
    deps,
  );
}

export async function notifyNewReport(slug: string, deps?: NotifyDeps) {
  return notifySecretaria(
    'Nova denúncia — Mapa Cultural de Franca',
    `Uma denúncia foi registrada no perfil /p/${slug}.\n\nPainel: ${APP_URL}/painel/denuncias\n\n— Mapa Cultural de Franca`,
    deps,
  );
}
