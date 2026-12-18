import { openData } from '@/lib/opendata';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rows = await openData();
  return Response.json(
    { fonte: 'Mapa Cultural de Franca — Prefeitura Municipal de Franca', gerado_em: new Date().toISOString(), total: rows.length, profissionais: rows },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  );
}
