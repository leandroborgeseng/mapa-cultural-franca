'use client';
import { useState } from 'react';
import { decide } from '../../actions';

type Tpl = { key: string; label: string; decision: 'changes_requested' | 'rejected'; text: string };
const OPTS = [
  { key: 'approved', label: 'Aprovar e publicar', color: '#15924E', bg: '#E5F4EB', btn: 'btn-green' },
  { key: 'changes_requested', label: 'Pedir ajuste', color: '#B5680A', bg: '#FBF0DD', btn: 'btn-amber' },
  { key: 'rejected', label: 'Recusar', color: '#D62B2B', bg: '#FBE9E9', btn: 'btn-red' },
] as const;

export default function DecisionForm({ id, templates, isUpdate }: { id: string; templates: Tpl[]; isUpdate: boolean }) {
  const [d, setD] = useState<(typeof OPTS)[number]['key']>('approved');
  const [msg, setMsg] = useState('');
  const opt = OPTS.find((o) => o.key === d)!;
  const tpls = templates.filter((t) => t.decision === d);
  return (
    <form action={decide} className="stack" style={{ gap: 12 }}>
      <input type="hidden" name="id" value={id} />
      <fieldset className="stack" style={{ gap: 8 }}>
        <legend style={{ fontSize: 16, fontWeight: 700 }}>Decisão</legend>
        {OPTS.map((o) => (
          <label key={o.key} className="choice" style={d === o.key ? { border: `2px solid ${o.color}`, background: o.bg, fontWeight: 600 } : undefined}>
            <input type="radio" name="decision" value={o.key} checked={d === o.key} onChange={() => { setD(o.key); setMsg(''); }} style={{ width: 18, height: 18 }} />
            {o.label}
          </label>
        ))}
      </fieldset>
      {tpls.length > 0 && (
        <label className="f">
          Modelo de mensagem
          <select className="input" defaultValue="" onChange={(e) => { const t = tpls.find((x) => x.key === e.target.value); if (t) setMsg(t.text); }}>
            <option value="">Escolha um modelo ou escreva abaixo…</option>
            {tpls.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </label>
      )}
      <label className="f">
        {d === 'approved' ? 'Mensagem para a pessoa (opcional)' : 'Mensagem para a pessoa (vai por e-mail)'}
        <textarea className="input" name="message" rows={6} value={msg} onChange={(e) => setMsg(e.target.value)} required={d !== 'approved'} minLength={d !== 'approved' ? 10 : undefined} maxLength={3000} />
      </label>
      {d === 'approved' && (
        <div className="ok">{isUpdate ? 'A nova versão substitui a que está no ar' : 'O perfil vai ao ar na hora'} e a pessoa recebe um e-mail com o link.</div>
      )}
      <button className={`btn ${opt.btn}`} style={{ minHeight: 48 }}>
        {d === 'approved' ? 'Aprovar e publicar' : d === 'changes_requested' ? 'Enviar pedido de ajuste' : 'Recusar cadastro'}
      </button>
      <span className="xs muted">A decisão fica registrada com seu nome, data e hora.</span>
    </form>
  );
}
