import nodemailer, { type Transporter } from 'nodemailer';

export const smtpConfigured = () => Boolean(process.env.SMTP_HOST);

let transporter: Transporter | null = null;

/** Envia e-mail. Sem SMTP configurado, registra no log e devolve false. */
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  if (!smtpConfigured()) {
    console.log(`[e-mail não enviado: SMTP não configurado] para=${to} assunto="${subject}"\n${text}`);
    return false;
  }
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'Mapa Cultural de Franca <nao-responda@localhost>',
      to,
      subject,
      text,
    });
    return true;
  } catch (e) {
    console.error('Falha ao enviar e-mail', e);
    return false;
  }
}
