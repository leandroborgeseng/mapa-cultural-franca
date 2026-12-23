# Mapa Cultural de Franca

Site da Prefeitura de Franca / Secretaria Municipal de Cultura onde profissionais e grupos da cultura
**se cadastram**, a Secretaria **analisa e aprova**, e os perfis aprovados aparecem na **busca**, no **mapa**
e numa **página própria** com link e QR code.

## O que já funciona

**Site público**
- Início com busca, números da cena cultural, linguagens e recém-chegados
- Busca com filtros (texto sem acento, tipo, linguagem, bairro, o que oferece) e paginação
- Página do profissional: fotos, vídeo (YouTube/Vimeo), serviços, contatos públicos, QR code, compartilhar
- Mapa por bairro (MapLibre + OpenStreetMap), filtrável por linguagem
- Dados abertos em CSV e JSON (sem contatos nem documentos), sitemap e robots

**Profissional**
- Acesso por link no e-mail (sem senha); a página do link pede um clique, para que leitores de e-mail não “gastem” o link
- Cadastro em 5 etapas, salvo a cada etapa; validação de CPF/CNPJ
- Fotos: até 8, reprocessadas em WebP, sem metadados (remove GPS); fotos em análise não são públicas
- Escolhe quais contatos ficam públicos; no mapa aparece só o bairro
- Acompanha a análise, vê a mensagem da Secretaria, corrige e reenvia
- Edita depois de aprovado: a versão no ar continua até a nova ser aprovada
- LGPD: baixar meus dados (JSON), esconder perfil, excluir conta

**Secretaria (painel em /painel)**
- Fila de análise (mais antigos primeiro), indicadores, abas por situação
- Análise com identidade, alerta de CPF/CNPJ duplicado, diferenças destacadas em alterações
- Aprovar / pedir ajuste / recusar, com modelos de mensagem e e-mail automático
- Ocultar/reexibir perfil, denúncias de visitantes, bairros (com coordenadas) e linguagens
- Equipe e permissões (administrador/moderador) e registro de auditoria

## Rodar localmente

```bash
cp .env.example .env          # ajuste DATABASE_URL e os demais
npm install
npm run migrate               # cria tabelas, linguagens e bairros
npm run seed:demo             # opcional: perfis de EXEMPLO (remova com: npm run seed:demo -- --limpar)
npm run dev                   # http://localhost:3000
```

Sem SMTP, use `DEMO_MODE=true`: o link de acesso aparece na tela. **Nunca use DEMO_MODE em produção.**
O primeiro acesso de um e-mail listado em `ADMIN_EMAILS` já entra como administrador.

## Colocar no ar (Coolify)

1. Suba este código para um repositório no GitHub (privado).
2. No Coolify: **New Resource › Docker Compose**, apontando para o repositório (`docker-compose.yml`).
3. Na aba **Environment**, defina:
   - `APP_URL` = endereço público com https (ex.: `https://mapacultural.franca.sp.gov.br`)
   - `POSTGRES_PASSWORD` = senha forte
   - `SESSION_SECRET` = `openssl rand -hex 32`
   - `ADMIN_EMAILS` = e-mail(s) da Secretaria que vão administrar
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` = conta de envio de e-mail
   - `PRAZO_ANALISE_DIAS` (padrão 5)
4. Em **Domains**, informe o domínio do serviço `app` (porta 3000). O Coolify emite o certificado HTTPS.
5. No DNS da Prefeitura, aponte o domínio para o servidor do Coolify.
6. Deploy. O banco é criado sozinho na primeira subida.

Volumes que precisam de **backup**: `pgdata` (banco) e `uploads` (fotos).

Sem Coolify: `docker compose up -d --build` com as mesmas variáveis num arquivo `.env`.

### Fase de testes com o departamento (sem e-mail configurado)

Enquanto não houver SMTP, suba em modo demonstração:

- `DEMO_MODE=true` e `DEMO_CODE=<código com 6+ caracteres>`
- Na tela de login aparece o campo “Código de acesso da demonstração”. Só quem tiver o código recebe o link na tela.
- Repasse o código apenas a quem vai testar. Sem `DEMO_CODE`, ninguém consegue entrar.
- Para popular com exemplos: `docker compose exec app node scripts/seed-demo.mjs`
- Ao ir para produção: configure o SMTP, mude para `DEMO_MODE=false` e apague os exemplos.

## Antes de abrir ao público

- [ ] Conferir as **coordenadas dos bairros** em Painel › Bairros (as iniciais são aproximadas) ou importar a camada oficial
- [ ] Validar **Termos de uso** e **Política de privacidade** com a Procuradoria e o encarregado de dados (estão como minuta)
- [ ] Configurar SMTP e testar o recebimento do link (verificar caixa de spam; configurar SPF/DKIM do domínio)
- [ ] Remover os perfis de exemplo: `npm run seed:demo -- --limpar` (ou `docker compose exec app node scripts/seed-demo.mjs --limpar`)
- [ ] Mapa: para alto volume de acessos, usar um servidor de blocos próprio ou um provedor (variável `NEXT_PUBLIC_MAP_TILES` no build); o servidor público do OpenStreetMap é para uso leve
- [ ] Definir rotina de backup e quem são os moderadores

## Próximas etapas sugeridas
Login gov.br · agenda cultural · editais (PNAB) · espaços culturais · integração com o Mapas Culturais/SNIIC.

## Tecnologia
Next.js 16 (App Router) · PostgreSQL · MapLibre GL · sharp · Docker. Sem dependência de serviços pagos.
