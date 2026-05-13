# CS Dashboard

> Painel de gestão de carteira de clientes com disparos WhatsApp, sync com Supabase e integração Jira — criado para substituir um fluxo manual em planilhas Google.

---

## Por que este projeto existe

O fluxo anterior de acompanhamento de clientes CS era inteiramente baseado em Google Sheets + abas abertas do Jira. A cada ciclo de contato era necessário:

1. Abrir a planilha para saber quem contatar
2. Abrir o card do Jira manualmente para verificar status e comentários
3. Copiar e adaptar a mensagem no WhatsApp
4. Voltar na planilha para marcar como enviado

Com o crescimento da carteira, esse fluxo se tornava lento, propenso a erros e difícil de manter consistente entre dispositivos. O objetivo deste projeto é centralizar tudo isso em um único painel:

- Ver a carteira inteira com status, perfil e vencimento em cards visuais
- Enviar mensagens pré-prontas com um clique (contatos individuais via `wa.me/?text=`, grupos via clipboard)
- Atualizar status e due date diretamente no Jira sem sair do painel
- Consultar o último comentário do card Jira sem abrir o browser
- Persistir tudo em banco de dados real (Supabase) com fallback offline via localStorage

---

## Funcionalidades

- **Cards por status** — Retenção, Ag. Agenda, Acompanhamento, Suspenso, Expansão, Encerrado com código de cores
- **Disparo WhatsApp** — mensagem personalizada com nome do contato, abre `wa.me` para contatos ou grupo com clipboard para grupos
- **Painel de mensagem inline** — para grupos WhatsApp, exibe a mensagem no card antes de abrir o chat
- **Sync Supabase** — todas as ações (sent, grupo, obs, status) persistem em banco remoto em tempo real
- **Fallback offline** — se Supabase estiver indisponível, o app funciona normalmente via localStorage
- **Integração Jira** — atualiza status, due date e consulta último comentário via API REST (proxy local) ou via Cowork MCP
- **Modal de edição** — edita dados do cliente e sincroniza Jira na mesma ação
- **Filtros e busca** — filtra por status, enviados, pendentes, com grupo; busca por nome/empresa
- **Importação** — CSV via arquivo ou Google Sheets público

---

## Arquitetura e decisões de design

### Sem bundler, sem framework

O projeto roda direto no browser sem Webpack, Vite ou React. Todos os arquivos são scripts globais carregados em sequência no `index.html`. A decisão foi intencional: zero configuração, fácil de editar em qualquer máquina, sem passo de build.

```
index.html carrega na ordem:
config → state → supabase → helpers → jira → render → actions → modal → filters → import → main
```

### Estado global centralizado

Um único objeto `st` (em `state.js`) guarda toda a memória do app: lista de clientes, enviados, links de grupo, observações e cache de comentários Jira. Qualquer módulo lê e escreve diretamente nele.

### Persistência híbrida

```
Supabase (fonte de verdade) ←→ localStorage (cache offline)
```

Ao carregar, o app tenta Supabase primeiro. Se cair, usa localStorage. Ao salvar qualquer dado, sempre chama `lsSet()` + `sbPatch()`/`sbUpsert()` em paralelo — garantindo que o dado está tanto local quanto remoto.

### Proxy local para Jira

A API do Jira (Atlassian) bloqueia requisições cross-origin do browser. A solução foi um servidor Express mínimo (`proxy.js`) rodando em `localhost:3001` que recebe as chamadas do frontend e repassa para `before.atlassian.net` com autenticação Basic. Quando o app roda dentro do Cowork, usa o MCP nativo (`window.cowork.callMcpTool`). Fora do Cowork, cai automaticamente no proxy.

```
Browser → proxy.js (localhost:3001) → before.atlassian.net/rest/api/3
```

---

## Estrutura de arquivos

```
cs-dashboard/
├── index.html              # HTML puro — estrutura + carrega os scripts
├── proxy.js                # Proxy Express para API Jira (contorna CORS)
├── styles/
│   └── main.css            # Todos os estilos (CSS variables, cards, modais)
├── src/
│   ├── config.js           # Constantes: Jira, Supabase, template de mensagem
│   ├── state.js            # Estado global (st), localStorage helpers
│   ├── supabase.js         # Cliente Supabase, load/upsert/patch, fallback offline
│   ├── helpers.js          # Funções puras: fname, buildMsg, cleanPh, waLink, cp
│   ├── jira.js             # jCall, proxy fallback, jTransition, jDue, fetchLastComment
│   ├── render.js           # card(), gz(), grpMsgPanel(), waBtn(), renderAll()
│   ├── actions.js          # togSent, autoSent, openGrp, openGrpDirect, saveGZ, clrGZ
│   ├── modal.js            # openEdit, openAdd, closeModal, saveModal
│   ├── filters.js          # filt, doSearch, applyF
│   ├── import.js           # importCSV, importSheet, processCSV, exportJSON
│   └── main.js             # Boot async (Supabase → renderAll → hide loading)
└── package.json
```

---

## Como rodar

### Pré-requisitos

- Node.js 18+
- Conta no [Supabase](https://supabase.com) com uma tabela `cs_clients` (schema abaixo)
- Token de API do Atlassian (para integração Jira fora do Cowork)

### Instalação

```bash
git clone https://github.com/seu-usuario/cs-dashboard.git
cd cs-dashboard
npm install
```

### Configuração

1. Crie o arquivo `.env` na raiz do projeto:

```env
JIRA_EMAIL=seu-email@empresa.com
JIRA_TOKEN=seu_atlassian_api_token
```

> Gere seu token em: [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)

2. Em `src/config.js`, ajuste as constantes para o seu projeto:

```js
const CLOUD     = 'sua-empresa.atlassian.net';
const SB_URL    = 'https://SEU_PROJETO.supabase.co';
const SB_KEY    = 'sua_anon_key';
```

### Executar

```bash
npm start
```

Isso sobe simultaneamente:
- **Proxy Jira** em `http://localhost:3001`
- **Dashboard** em `http://localhost:3000`

> **Importante:** sempre abrir via `localhost:3000`, nunca pelo protocolo `file://`. O clipboard e o Supabase exigem contexto seguro.

---

## Schema Supabase

```sql
create table cs_clients (
  key        text primary key,
  empresa    text,
  nome       text,
  wa         text,
  cel        text,
  tel        text,
  status     text default 'age',
  due        date,
  perfil     text,
  estagio    text,
  group_link text,
  obs        text,
  sent       boolean default false,
  sent_at    timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

Habilite RLS e crie uma policy de leitura/escrita para a role `anon` conforme sua necessidade de segurança.

---

## Stack

| Camada       | Tecnologia                        |
|--------------|-----------------------------------|
| Frontend     | HTML + CSS + JavaScript vanilla   |
| Banco        | Supabase (Postgres gerenciado)    |
| Servidor dev | live-server                       |
| Proxy Jira   | Express (Node.js)                 |
| Processo     | concurrently                      |
| Mensageria   | WhatsApp Web (`wa.me` / grupos)   |
| Gestão       | Jira (Atlassian REST API v3)      |

---

## Linha de pensamento

Este projeto nasceu de uma necessidade real de fluxo de trabalho: sair de planilhas e centralizar ações de CS em uma interface pensada para o contexto específico da operação.

A escolha de **não usar framework** foi uma aposta na simplicidade operacional — qualquer pessoa com acesso ao repositório consegue abrir, entender e editar sem instalar toolchain. O custo (sem reatividade granular, sem componentes reutilizáveis) foi considerado aceitável para o tamanho e escopo do projeto.

A **persistência híbrida** (Supabase + localStorage) surgiu da necessidade de usar o painel em ambientes com internet instável sem perder trabalho. O Supabase funciona como fonte de verdade e permite sync entre dispositivos; o localStorage é o safety net.

A **integração Jira via proxy** foi a solução para um problema real de CORS — o Atlassian não permite chamadas diretas de origens não confiáveis. O proxy local é leve (~130 linhas de Express) e resolve completamente o problema sem precisar de backend dedicado.

---

## Licença

MIT
