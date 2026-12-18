import type { Metadata } from 'next';
import PanelShell from '@/components/PanelShell';
import { requireModerator } from '@/lib/auth';
import { allBairros, allLanguages } from '@/lib/profiles';
import { addLanguage, saveBairro } from '../actions';

export const metadata: Metadata = { title: 'Bairros e linguagens', robots: { index: false } };

const ERR: Record<string, string> = {
  nome: 'Informe o nome do bairro.',
  coord: 'As coordenadas precisam estar na região de Franca (latitude perto de -20,5 e longitude perto de -47,4).',
  ling: 'Informe o nome da linguagem.',
};

export default async function Bairros({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireModerator();
  const [bairros, langs] = await Promise.all([allBairros(), allLanguages()]);
  const approx = bairros.filter((b) => b.approx).length;
  return (
    <PanelShell user={user} current="bairros" title="Bairros e linguagens" subtitle="Listas usadas no cadastro, na busca e no mapa">
      {sp.ok && <div className="ok" role="status">Salvo.</div>}
      {sp.erro && ERR[sp.erro] && <div className="err" role="alert">{ERR[sp.erro]}</div>}
      {approx > 0 && (
        <div className="notice">{approx} bairro(s) ainda estão com coordenadas aproximadas. Confira a posição de cada um no mapa e salve: o ideal é usar o ponto central do bairro na camada oficial da Prefeitura.</div>
      )}
      <section className="card stack">
        <h2 style={{ fontSize: 18 }}>Bairros</h2>
        <p className="small muted">Dica: no Google Maps ou no OpenStreetMap, clique com o botão direito no centro do bairro para copiar latitude e longitude.</p>
        <div className="tablebox">
          <table className="t">
            <thead><tr><th scope="col">Nome</th><th scope="col">Região</th><th scope="col">Latitude</th><th scope="col">Longitude</th><th scope="col"><span className="sr-only">Salvar</span></th></tr></thead>
            <tbody>
              {bairros.map((b) => (
                <tr key={b.id}>
                  <td colSpan={5} style={{ padding: 6 }}>
                    <form action={saveBairro} className="row-sm" style={{ flexWrap: 'nowrap' }}>
                      <input type="hidden" name="id" value={b.id} />
                      <input className="input" name="name" defaultValue={b.name} aria-label="Nome" style={{ flex: '2 1 0' }} />
                      <input className="input" name="region" defaultValue={b.region || ''} aria-label="Região" style={{ flex: '1 1 0' }} />
                      <input className="input" name="lat" defaultValue={b.lat ?? ''} aria-label="Latitude" style={{ flex: '1 1 0' }} />
                      <input className="input" name="lng" defaultValue={b.lng ?? ''} aria-label="Longitude" style={{ flex: '1 1 0' }} />
                      <button className="btn btn-plain btn-sm" style={{ flex: 'none' }}>Salvar</button>
                      {b.approx ? <span className="chip chip-amber" style={{ flex: 'none' }}>aproximado</span> : <span className="chip chip-green" style={{ flex: 'none' }}>conferido</span>}
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form action={saveBairro} className="row-sm" style={{ alignItems: 'flex-end' }}>
          <input type="hidden" name="id" value="0" />
          <label className="f" style={{ flex: '2 1 200px' }}>Novo bairro<input className="input" name="name" required /></label>
          <label className="f" style={{ flex: '1 1 120px' }}>Região<input className="input" name="region" /></label>
          <label className="f" style={{ flex: '1 1 120px' }}>Latitude<input className="input" name="lat" placeholder="-20,5386" required /></label>
          <label className="f" style={{ flex: '1 1 120px' }}>Longitude<input className="input" name="lng" placeholder="-47,4009" required /></label>
          <button className="btn btn-sm">Adicionar</button>
        </form>
      </section>
      <section className="card stack">
        <h2 style={{ fontSize: 18 }}>Linguagens</h2>
        <div className="row-sm">{langs.map((l) => <span key={l.id} className="chip">{l.name}</span>)}</div>
        <form action={addLanguage} className="row-sm" style={{ alignItems: 'flex-end' }}>
          <label className="f" style={{ flex: '1 1 260px' }}>Nova linguagem<input className="input" name="name" required /></label>
          <button className="btn btn-sm">Adicionar</button>
        </form>
      </section>
    </PanelShell>
  );
}
