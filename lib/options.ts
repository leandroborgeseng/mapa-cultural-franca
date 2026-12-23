export const OFFERS: { key: string; label: string; desc: string }[] = [
  { key: 'contratacao', label: 'Apresentações e contratação', desc: 'Disponível para shows, espetáculos, eventos e encomendas.' },
  { key: 'aulas', label: 'Aulas e oficinas', desc: 'Ensina e conduz oficinas e cursos.' },
  { key: 'tecnico', label: 'Serviços técnicos e produção', desc: 'Som, luz, cenografia, produção ou gestão cultural.' },
  { key: 'acessibilidade', label: 'Acessibilidade', desc: 'Libras, audiodescrição ou outros recursos de acessibilidade.' },
];
export const offerLabel = (k: string) => OFFERS.find((o) => o.key === k)?.label || k;

export const CONTACTS: { key: ContactKey; label: string; placeholder: string; color: string }[] = [
  { key: 'whatsapp', label: 'WhatsApp', placeholder: '(16) 9 9999-9999', color: '#15924E' },
  { key: 'instagram', label: 'Instagram', placeholder: '@seuperfil', color: '#005BB5' },
  { key: 'email', label: 'E-mail', placeholder: 'voce@exemplo.com', color: '#0066CC' },
  { key: 'phone', label: 'Telefone', placeholder: '(16) 3333-3333', color: '#5B6B82' },
  { key: 'site', label: 'Site ou outra rede', placeholder: 'https://…', color: '#1E7BD6' },
];
export type ContactKey = 'whatsapp' | 'instagram' | 'email' | 'phone' | 'site';

export const KINDS = { pessoa: 'Artista ou profissional', grupo: 'Grupo, banda, companhia ou coletivo' } as const;
export const kindShort = (k?: string) => (k === 'grupo' ? 'Grupo' : 'Artista');

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Rascunho',
  pending: 'Em análise',
  changes_requested: 'Ajuste solicitado',
  rejected: 'Não aprovado',
  approved: 'Publicado',
};

export const MESSAGE_TEMPLATES: { key: string; label: string; decision: 'changes_requested' | 'rejected'; text: string }[] = [
  {
    key: 'foto-terceiros',
    label: 'Foto com marca ou pessoa sem autorização',
    decision: 'changes_requested',
    text: 'Olá! Seu cadastro está quase pronto. Uma das fotos mostra marca de terceiros ou pessoas que podem não ter autorizado o uso. Troque por outra foto do seu trabalho e reenvie.',
  },
  {
    key: 'texto-incompleto',
    label: 'Texto "Sobre" incompleto',
    decision: 'changes_requested',
    text: 'Olá! Conte um pouco mais sobre o seu trabalho no campo "Sobre": há quanto tempo atua em Franca, o que faz e onde já se apresentou. Depois é só reenviar.',
  },
  {
    key: 'contato',
    label: 'Contato não funciona',
    decision: 'changes_requested',
    text: 'Olá! Não conseguimos confirmar o contato informado. Verifique o número ou o perfil e reenvie o cadastro.',
  },
  {
    key: 'fora-municipio',
    label: 'Não atua em Franca',
    decision: 'rejected',
    text: 'Olá! O Mapa Cultural é para profissionais e grupos que atuam em Franca. Por isso não pudemos aprovar o cadastro. Se houver engano, responda este e-mail.',
  },
  {
    key: 'fora-escopo',
    label: 'Não é atividade cultural',
    decision: 'rejected',
    text: 'Olá! O Mapa Cultural reúne profissionais da cultura e não pudemos enquadrar a atividade cadastrada. Se houver engano, responda este e-mail.',
  },
];
