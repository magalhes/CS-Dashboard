// ─────────────────────────────────────────────
//  jira.js — Integração com Jira via Cowork MCP
// ─────────────────────────────────────────────
//
//  Requer que o dashboard seja aberto dentro do Cowork
//  para que window.cowork.callMcpTool esteja disponível.
//
//  Custom fields utilizados:
//    customfield_12021 → WhatsApp
//    customfield_11862 → Nome da pessoa
//    customfield_12020 → Celular
//    customfield_11927 → Telefone
//
//  IDs de transição mapeados (CS project):
//    age → 61   (Aguardando próxima agenda)
//    ret → 111  (Em retenção)
//    sus → 81   (Acompanhamento suspenso)
//    exp → 91   (Em expansão)
//    enc → 51   (Encerrado)
//    aco → dinâmico (depende do status atual do card)
// ─────────────────────────────────────────────

const JIRA_PROXY = 'http://localhost:3001';

async function jCallProxy(tool, args) {
  const key = args.issueIdOrKey;
  let url, method = 'GET', body = null;

  switch (tool) {
    case 'getJiraIssue':
      url = `${JIRA_PROXY}/jira/issue/${key}`;
      break;
    case 'getTransitionsForJiraIssue':
      url = `${JIRA_PROXY}/jira/transitions/${key}`;
      break;
    case 'transitionJiraIssue':
      url    = `${JIRA_PROXY}/jira/transition/${key}`;
      method = 'POST';
      body   = { transitionId: args.transitionId };
      break;
    case 'editJiraIssue':
      url    = `${JIRA_PROXY}/jira/issue/${key}`;
      method = 'PUT';
      body   = { fields: args.fields };
      break;
    default:
      throw new Error(`Ferramenta não suportada fora do Cowork: ${tool}`);
  }

  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);

  let r;
  try {
    r = await fetch(url, opts);
  } catch {
    throw new Error('Proxy Jira offline — rode: npm run proxy');
  }
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

async function jCall(tool, args) {
  if (window.cowork) return window.cowork.callMcpTool(MCP + tool, args);
  return jCallProxy(tool, args);
}

// Transiciona o status de um card no Jira
// elId: ID do elemento <div class="jsync"> que exibirá o feedback
async function jTransition(jKey, newSt, elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.className = 'jsync ld';
  el.textContent = 'Atualizando status';
  try {
    if (newSt === 'aco') {
      // "Em acompanhamento" não tem ID fixo — busca dinamicamente
      const r = await jCall('getTransitionsForJiraIssue', { cloudId: CLOUD, issueIdOrKey: jKey });
      const t = r.transitions.find(x =>
        x.to.name === 'Em acompanhamento' || x.name.toLowerCase().includes('acompanhamento')
      );
      if (!t) { el.className = 'jsync err'; el.textContent = 'Transição indisponível'; return; }
      await jCall('transitionJiraIssue', { cloudId: CLOUD, issueIdOrKey: jKey, transitionId: t.id });
    } else {
      const tid = TRANSITIONS[newSt];
      if (!tid) { el.className = 'jsync err'; el.textContent = 'Transição não mapeada'; return; }
      await jCall('transitionJiraIssue', { cloudId: CLOUD, issueIdOrKey: jKey, transitionId: tid });
    }
    el.className = 'jsync ok';
    el.textContent = '✓ Status atualizado no Jira';
  } catch(e) {
    el.className = 'jsync err';
    el.textContent = 'Erro: ' + e.message;
  }
}

// Atualiza a due date de um card no Jira
async function jDue(jKey, iso, elId) {
  const el = document.getElementById(elId);
  if (!el || !jKey || !iso) return;
  el.className = 'jsync ld';
  el.textContent = 'Salvando data';
  try {
    await jCall('editJiraIssue', { cloudId: CLOUD, issueIdOrKey: jKey, fields: { duedate: iso } });
    el.className = 'jsync ok';
    el.textContent = '✓ Data atualizada no Jira';
  } catch(e) {
    el.className = 'jsync err';
    el.textContent = 'Erro: ' + e.message;
  }
}

// Busca o último comentário de um card no Jira (com cache em memória)
async function fetchLastComment(jKey) {
  if (st.cmtCache[jKey]) return st.cmtCache[jKey];
  try {
    const r = await jCall('getJiraIssue', {
      cloudId: CLOUD,
      issueIdOrKey: jKey,
      fields: ['comment'],
      responseContentFormat: 'markdown',
    });
    const nodes = r?.issues?.nodes || [];
    if (!nodes.length) return null;
    const cmts = nodes[0]?.fields?.comment?.comments;
    if (!cmts || !cmts.length) return null;
    const last = cmts[cmts.length - 1];
    const result = {
      author: last.author?.displayName || 'Desconhecido',
      date:   last.created ? new Date(last.created).toLocaleDateString('pt-BR') : '',
      body:   last.body || '',
    };
    st.cmtCache[jKey] = result;
    return result;
  } catch(e) {
    return { author: 'Erro', date: '', body: 'Não foi possível carregar: ' + e.message };
  }
}
