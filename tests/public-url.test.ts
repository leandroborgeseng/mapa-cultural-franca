import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  absoluteUrl,
  isInternalHost,
  isSafeForwardedHost,
  resolvePublicOrigin,
} from '../lib/public-url.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('URL pública', () => {
  it('detecta hosts internos', () => {
    assert.equal(isInternalHost('0.0.0.0'), true);
    assert.equal(isInternalHost('0.0.0.0:3000'), true);
    assert.equal(isInternalHost('localhost'), true);
    assert.equal(isInternalHost('127.0.0.1:3000'), true);
    assert.equal(isInternalHost('mapa-cultural.207.38.88.11.sslip.io'), false);
  });

  it('em produção com APP_URL ignora X-Forwarded-Host forjado', () => {
    const origin = resolvePublicOrigin({
      configured: 'https://mapa-cultural.207.38.88.11.sslip.io',
      nodeEnv: 'production',
      forwardedHost: 'evil.example',
      forwardedProto: 'https',
    });
    assert.equal(origin, 'https://mapa-cultural.207.38.88.11.sslip.io');
    assert.doesNotMatch(origin, /evil\.example|0\.0\.0\.0|localhost/i);
  });

  it('sem APP_URL rejeita header malicioso (javascript: e path)', () => {
    assert.equal(isSafeForwardedHost('javascript:alert(1)'), false);
    assert.equal(isSafeForwardedHost('evil.example/path'), false);
    assert.equal(isSafeForwardedHost('evil.example path'), false);
    assert.equal(isSafeForwardedHost('0.0.0.0'), false);

    const js = resolvePublicOrigin({
      configured: '',
      nodeEnv: 'development',
      forwardedHost: 'javascript:alert(1)',
      forwardedProto: 'https',
      allowInternalConfigured: true,
    });
    assert.doesNotMatch(js, /javascript/i);

    const pathHost = resolvePublicOrigin({
      configured: '',
      nodeEnv: 'development',
      forwardedHost: 'evil.example/path',
      forwardedProto: 'https',
      allowInternalConfigured: true,
    });
    assert.doesNotMatch(pathHost, /evil\.example\/path/);
  });

  it('fora de produção usa headers do proxy quando a variável é interna/ausente', () => {
    const origin = resolvePublicOrigin({
      configured: 'http://localhost:3000',
      nodeEnv: 'development',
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
      nodeEnv: 'development',
      forwardedHost: 'mapa-cultural.207.38.88.11.sslip.io',
      forwardedProto: 'https',
    });
    assert.equal(`${origin}/robots.txt`, 'https://mapa-cultural.207.38.88.11.sslip.io/robots.txt');
    assert.equal(`${origin}/sitemap.xml`, 'https://mapa-cultural.207.38.88.11.sslip.io/sitemap.xml');
  });

  it('docker-compose.coolify.yml mapeia APP_URL a partir de SERVICE_URL_APP', () => {
    const yml = readFileSync(path.join(root, 'docker-compose.coolify.yml'), 'utf8');
    assert.match(yml, /APP_URL=\$\{SERVICE_URL_APP\}/);
  });
});
