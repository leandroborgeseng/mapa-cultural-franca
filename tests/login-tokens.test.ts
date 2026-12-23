import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';

type Token = { hash: string; email: string; used_at: Date | null; expires_at: Date };

/** Espelho da lógica de createLoginLink / consumeLoginToken (sem Postgres). */
class TokenStore {
  tokens: Token[] = [];

  issue(email: string): string {
    const raw = randomBytes(32).toString('base64url');
    const hash = createHash('sha256').update(raw).digest('hex');
    const now = new Date();
    for (const t of this.tokens) {
      if (t.email === email && t.used_at == null) t.used_at = now;
    }
    this.tokens.push({
      hash,
      email,
      used_at: null,
      expires_at: new Date(now.getTime() + 30 * 60_000),
    });
    return raw;
  }

  consume(raw: string): string | null {
    const hash = createHash('sha256').update(raw).digest('hex');
    const now = new Date();
    const t = this.tokens.find((x) => x.hash === hash && x.used_at == null && x.expires_at > now);
    if (!t) return null;
    t.used_at = now;
    return t.email;
  }
}

describe('Tokens de login', () => {
  it('emitir novo token invalida anteriores do mesmo e-mail', () => {
    const store = new TokenStore();
    const email = 'artista.zzteste@aion.local';
    const first = store.issue(email);
    const second = store.issue(email);
    assert.equal(store.consume(first), null);
    assert.equal(store.consume(second), email);
  });

  it('uso único: segundo consume falha', () => {
    const store = new TokenStore();
    const email = 'admin.demo@franca.sp.gov.br';
    const tok = store.issue(email);
    assert.equal(store.consume(tok), email);
    assert.equal(store.consume(tok), null);
  });

  it('não invalida tokens de outro e-mail', () => {
    const store = new TokenStore();
    const a = store.issue('a.zzteste@aion.local');
    store.issue('b.zzteste@aion.local');
    assert.equal(store.consume(a), 'a.zzteste@aion.local');
  });
});
