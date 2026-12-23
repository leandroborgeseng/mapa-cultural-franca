import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  initialRoleForEmail,
  parseAdminEmails,
  roleOnExistingLogin,
  shouldClearAdminDemoted,
  shouldMarkAdminDemoted,
} from '../lib/admin-policy.ts';

describe('ADMIN_EMAILS — promoção só na criação', () => {
  it('parseia vírgula e ponto-e-vírgula', () => {
    assert.deepEqual(parseAdminEmails('a@aion.local; B@AION.LOCAL, '), ['a@aion.local', 'b@aion.local']);
  });

  it('promove na criação inicial se estiver em ADMIN_EMAILS', () => {
    const admins = parseAdminEmails('chef.zzteste@aion.local');
    assert.equal(initialRoleForEmail('chef.zzteste@aion.local', admins), 'admin');
    assert.equal(initialRoleForEmail('outro.zzteste@aion.local', admins), 'user');
  });

  it('não altera papel de usuário já existente no login', () => {
    assert.equal(roleOnExistingLogin('user'), 'user');
    assert.equal(roleOnExistingLogin('moderator'), 'moderator');
    assert.equal(roleOnExistingLogin('admin'), 'admin');
  });

  it('marca demissão manual de admin e limpa ao re-promover no painel', () => {
    assert.equal(shouldMarkAdminDemoted('admin', 'user'), true);
    assert.equal(shouldMarkAdminDemoted('admin', 'moderator'), true);
    assert.equal(shouldMarkAdminDemoted('moderator', 'user'), false);
    assert.equal(shouldClearAdminDemoted('admin'), true);
    assert.equal(shouldClearAdminDemoted('user'), false);
  });

  it('simula: admin em ADMIN_EMAILS rebaixado NÃO volta a admin no “login”', () => {
    const admins = parseAdminEmails('admin.zzteste@aion.local');
    // criação
    let role = initialRoleForEmail('admin.zzteste@aion.local', admins);
    assert.equal(role, 'admin');
    // rebaixamento em Painel › Equipe
    role = 'user';
    assert.equal(shouldMarkAdminDemoted('admin', 'user'), true);
    // próximo login: não sobrescreve
    role = roleOnExistingLogin(role);
    assert.equal(role, 'user');
    // migrate: on conflict do nothing → permanece user
    const migrateWouldCreate = false; // usuário já existe
    if (!migrateWouldCreate) {
      // papel intacto
      assert.equal(role, 'user');
    }
  });
});
