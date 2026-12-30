import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  absoluteUrl,
  isInternalHost,
  resolvePublicOrigin,
} from '../lib/public-url.ts';

describe('URL pública', () => {
  it('detecta hosts internos', () => {
    assert.equal(isInternalHost('0.0.0.0'), true);
    assert.equal(isInternalHost('0.0.0.0:3000'), true);
    assert.equal(isInternalHost('localhost'), true);
    assert.equal(isInternalHost('127.0.0.1:3000'), true);
    assert.equal(isInternalHost('mapa-cultural.207.38.88.11.sslip.io'), false);
  });

  it('prioriza APP_URL público e nunca devolve 0.0.0.0', () => {
    const origin = resolvePublicOrigin({
      configured: 'https://mapa-cultural.207.38.88.11.sslip.io',
      forwardedHost: '0.0.0.0:3000',
      forwardedProto: 'http',
    });
    assert.equal(origin, 'https://mapa-cultural.207.38.88.11.sslip.io');
    assert.doesNotMatch(origin, /0\.0\.0\.0|localhost/i);
  });

  it('usa headers do proxy quando a variável é interna/ausente', () => {
    const origin = resolvePublicOrigin({
      configured: 'http://localhost:3000',
      forwardedHost: 'mapa-cultural.207.38.88.11.sslip.io',
      forwardedProto: 'https',
    });
    assert.equal(origin, 'https://mapa-cultural.207.38.88.11.sslip.io');
  });

  it('monta absoluteUrl sem host interno', () => {
    const url = absoluteUrl('/minha-area', 'https://exemplo.sslip.io');
    assert.equal(url, 'https://exemplo.sslip.io/minha-area');
    assert.doesNotMatch(url, /0\.0\.0\.0|localhost/);
  });

  it('robots/sitemap usariam a mesma origem pública', () => {
    const origin = resolvePublicOrigin({
      configured: '',
      forwardedHost: 'mapa-cultural.207.38.88.11.sslip.io',
      forwardedProto: 'https',
    });
    assert.equal(`${origin}/robots.txt`, 'https://mapa-cultural.207.38.88.11.sslip.io/robots.txt');
    assert.equal(`${origin}/sitemap.xml`, 'https://mapa-cultural.207.38.88.11.sslip.io/sitemap.xml');
  });
});
