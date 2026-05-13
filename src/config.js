// ─────────────────────────────────────────────
//  config.js — Constantes globais do projeto
// ─────────────────────────────────────────────

// Jira — substitua pelo seu cloud e IDs de transição do projeto
const CLOUD      = 'sua-empresa.atlassian.net';
const JIRA_BASE  = 'https://sua-empresa.atlassian.net/browse/';
const MCP        = 'mcp__SEU_MCP_ID__';
const TRANSITIONS = { age:'61', ret:'111', sus:'81', exp:'91', enc:'51' };

const S_LABEL = {
  age: 'Ag. próxima agenda',
  aco: 'Em acompanhamento',
  ret: 'Em retenção',
  sus: 'Suspenso',
  exp: 'Em expansão',
  enc: 'Encerrado',
};
const S_CLS = { age:'s-age', aco:'s-aco', ret:'s-ret', sus:'s-sus', exp:'s-exp', enc:'s-enc' };
const P_CLS = { VIP:'bv', Preferencial:'bp', Comum:'bc' };
const E_CLS = { Adaptado:'ba', Engajado:'be', Detrator:'bd' };

// Supabase — substitua pela URL e anon key do seu projeto
// Dashboard → Settings → API → Project URL e anon/public key
const SB_URL = 'https://SEU_PROJETO.supabase.co';
const SB_KEY = 'sua_anon_key_aqui';

// Template da mensagem de disparo
const MSG_TPL = `Olá @{NOME} tudo bem? Gostaria de verificar com vocês a possibilidade de agendarmos uma conversa rápida nos próximos dias.

A ideia é apresentarmos algumas novidades e melhorias recentes do sistema, além de entendermos melhor como está sendo a utilização da plataforma no dia a dia de vocês — se o sistema está atendendo bem às necessidades da operação e se existe algum ponto em que possamos apoiar ou melhorar.

Nosso objetivo é estarmos cada vez mais próximos da operação de vocês e garantir que estejam aproveitando ao máximo os recursos disponíveis na plataforma.

Se fizer sentido, podem nos informar um melhor dia e horário para alinharmos essa agenda? Fico à disposição.`;

// Seed de fallback — usado apenas quando Supabase está offline
// Em produção, os clientes vêm do Supabase (tabela cs_clients)
// Substitua pelos seus clientes ou deixe vazio [] se usar só Supabase
const SEED = [
  { key:"CS-1",  empresa:"Empresa Exemplo A", nome:"Nome Contato A", wa:"11 99999-0001", cel:"11 99999-0001", tel:null,          status:"aco", perfil:"VIP",     estagio:"Adaptado", due:"2026-06-01" },
  { key:"CS-2",  empresa:"Empresa Exemplo B", nome:"Nome Contato B", wa:null,            cel:"21 99999-0002", tel:"21 3333-0002", status:"age", perfil:"Comum",   estagio:"Engajado", due:"2026-06-15" },
  { key:"CS-3",  empresa:"Empresa Exemplo C", nome:"Nome Contato C", wa:"31 99999-0003", cel:null,            tel:null,           status:"ret", perfil:"Preferencial", estagio:"Detrator", due:"2026-05-30" },
];
