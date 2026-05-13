// proxy.js — Jira REST proxy para uso fora do Cowork
// Roda em http://localhost:3001 e repassa chamadas para before.atlassian.net
// Credenciais em .env (JIRA_EMAIL + JIRA_TOKEN)

require('dotenv').config();
const express = require('express');
const https   = require('https');

const app   = express();
const HOST  = 'before.atlassian.net';
const EMAIL = process.env.JIRA_EMAIL || '';
const TOKEN = process.env.JIRA_TOKEN || '';

if (!EMAIL || !TOKEN) {
  console.error('\n  [proxy] ERRO: Configure JIRA_EMAIL e JIRA_TOKEN no arquivo .env\n');
  process.exit(1);
}

const AUTH = 'Basic ' + Buffer.from(`${EMAIL}:${TOKEN}`).toString('base64');

app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

function jiraReq(method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: HOST,
      path: '/rest/api/3' + path,
      method,
      headers: {
        Authorization: AUTH,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data || '{}') }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// Extrai texto plano de ADF (Atlassian Document Format)
function adfText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'mention') return '@' + (node.attrs?.text || '');
  const children = (node.content || []).map(adfText).join('');
  if (node.type === 'paragraph') return children + '\n';
  if (node.type === 'hardBreak') return '\n';
  return children;
}

// GET /jira/issue/:key — retorna no formato esperado por jira.js (MCP-compatible)
app.get('/jira/issue/:key', async (req, res) => {
  try {
    const r = await jiraReq('GET', `/issue/${req.params.key}?fields=comment&expand=renderedFields`);
    if (r.status >= 400) return res.status(r.status).json({ error: r.body });

    const cmts = r.body.fields?.comment?.comments || [];
    const normalized = cmts.map(c => ({
      author:  { displayName: c.author?.displayName || 'Desconhecido' },
      created: c.created,
      body:    typeof c.body === 'string' ? c.body : adfText(c.body).trim(),
    }));

    // Formato MCP: { issues: { nodes: [{ fields: { comment: { comments: [...] } } }] } }
    res.json({ issues: { nodes: [{ fields: { comment: { comments: normalized } } }] } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /jira/transitions/:key
app.get('/jira/transitions/:key', async (req, res) => {
  try {
    const r = await jiraReq('GET', `/issue/${req.params.key}/transitions`);
    if (r.status >= 400) return res.status(r.status).json({ error: r.body });
    res.json(r.body);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /jira/transition/:key
app.post('/jira/transition/:key', async (req, res) => {
  try {
    const r = await jiraReq('POST', `/issue/${req.params.key}/transitions`, {
      transition: { id: req.body.transitionId },
    });
    if (r.status >= 400) return res.status(r.status).json({ error: r.body });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /jira/issue/:key
app.put('/jira/issue/:key', async (req, res) => {
  try {
    const r = await jiraReq('PUT', `/issue/${req.params.key}`, { fields: req.body.fields });
    if (r.status >= 400) return res.status(r.status).json({ error: r.body });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(3001, () => console.log('  [proxy] Jira proxy rodando em http://localhost:3001'));
