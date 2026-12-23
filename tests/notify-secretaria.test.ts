import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { notifySecretariaCore, parseSecretariaEmails } from '../lib/notify-secretaria-core.ts';

describe('Notificação da Secretaria', () => {
  it('parseia lista com trim e vazios', () => {
    assert.deepEqual(parseSecretariaEmails(' a@aion.local ; ;b@aion.local, '), [
      'a@aion.local',
      'b@aion.local',
    ]);
    assert.deepEqual(parseSecretariaEmails(''), []);
    assert.deepEqual(parseSecretariaEmails(undefined), []);
  });

  it('degradação silenciosa sem SECRETARIA_NOTIFY_EMAILS', async () => {
    const calls: unknown[] = [];
    const r = await notifySecretariaCore('Assunto ZZTESTE', 'corpo', {
      envEmails: '',
      smtpConfigured: () => true,
      sendMail: async (...args) => {
        calls.push(args);
        return true;
      },
    });
    assert.equal(r.sent, 0);
    assert.equal(r.skipped, 'SECRETARIA_NOTIFY_EMAILS vazia');
    assert.equal(calls.length, 0);
  });

  it('degradação silenciosa sem SMTP', async () => {
    const calls: unknown[] = [];
    const r = await notifySecretariaCore('Assunto ZZTESTE', 'corpo', {
      envEmails: 'sec.zzteste@aion.local',
      smtpConfigured: () => false,
      sendMail: async (...args) => {
        calls.push(args);
        return true;
      },
      warn: () => {},
    });
    assert.equal(r.sent, 0);
    assert.equal(r.skipped, 'SMTP não configurado');
    assert.equal(calls.length, 0);
  });

  it('envia quando configurado', async () => {
    const calls: Array<{ to: string; subject: string }> = [];
    const r = await notifySecretariaCore('Novo cadastro ZZTESTE', 'detalhe', {
      envEmails: 'sec.zzteste@aion.local; outra.zzteste@aion.local',
      smtpConfigured: () => true,
      sendMail: async (to, subject) => {
        calls.push({ to, subject });
        return true;
      },
    });
    assert.equal(r.sent, 2);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].to, 'sec.zzteste@aion.local');
  });

  it('falha de envio não lança', async () => {
    const r = await notifySecretariaCore('x', 'y', {
      envEmails: 'sec.zzteste@aion.local',
      smtpConfigured: () => true,
      sendMail: async () => {
        throw new Error('smtp down');
      },
      warn: () => {},
    });
    assert.equal(r.sent, 0);
    assert.ok(r.skipped);
  });
});
