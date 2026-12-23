/**
 * Valida que /api/demo-login responde 403 quando DEMO_MODE !== "true".
 * Uso: DEMO_MODE=false node scripts/check-demo-guard.mjs
 * (ou roda contra um servidor já em DEMO_MODE=false)
 */
const base = process.env.APP_URL || 'http://127.0.0.1:3000';

async function main() {
  const res = await fetch(`${base}/api/demo-login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ role: 'admin' }),
    redirect: 'manual',
  });
  const mode = process.env.EXPECT_DEMO || process.env.DEMO_MODE;
  if (mode === 'true') {
    if (res.status === 403) {
      console.error('FAIL: DEMO_MODE=true mas API retornou 403');
      process.exit(1);
    }
    console.log(`OK (demo on): status=${res.status}`);
    return;
  }
  if (res.status !== 403) {
    console.error(`FAIL: esperado 403 com DEMO_MODE off, veio ${res.status}`);
    process.exit(1);
  }
  const body = await res.json().catch(() => ({}));
  console.log(`OK (demo off): status=403 body=${JSON.stringify(body)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
