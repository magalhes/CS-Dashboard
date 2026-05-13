// ─────────────────────────────────────────────
//  import.js — Importação / exportação de dados
// ─────────────────────────────────────────────

// Seletor visual de storage (Local / Sheets / Supabase)
function selSopt(opt) {
  ['local', 'sheets', 'supa'].forEach(o => {
    document.getElementById('sopt-' + o)?.classList.toggle('sel', o === opt);
  });
  const supaInfo = document.getElementById('sopt-supa-info');
  if (supaInfo) supaInfo.style.display = opt === 'supa' ? 'block' : 'none';
  if (opt === 'sheets') {
    document.getElementById('sheetUrl')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('sheetUrl')?.focus();
  }
}

function openImport() {
  document.getElementById('ovlImp').style.display = 'flex';
}

// ── CSV via arquivo ──
function importCSV(input) {
  const file = input.files[0];
  if (!file) return;
  toast('Lendo arquivo…');
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const result = processCSV(e.target.result);
      persist();
      renderAll();
      document.getElementById('ovlImp').style.display = 'none';
      toast(`${result} cliente(s) importado(s) do CSV ✅`);
    } catch(err) { toast('Erro: ' + err.message); }
  };
  reader.readAsText(file, 'UTF-8');
}

// ── CSV via URL (Google Sheets) ──
async function importSheet() {
  let url = document.getElementById('sheetUrl').value.trim();
  if (!url) { toast('Cole a URL da planilha'); return; }

  // Converte URL de edição → URL de exportação CSV
  if (url.includes('/edit') || url.includes('/view')) {
    const id  = url.match(/\/d\/([^\/\?]+)/)?.[1];
    const gid = url.match(/gid=(\d+)/)?.[1];
    if (id) url = `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? '&gid=' + gid : ''}`;
  }

  toast('Tentando importar…');
  try {
    let txt = null;

    // 1) Via Cowork MCP (server-side, sem CORS)
    if (window.cowork) {
      try {
        const res = await window.cowork.callMcpTool('mcp__workspace__web_fetch', { url });
        txt = typeof res === 'string' ? res : (res?.content || res?.text || JSON.stringify(res));
      } catch(e) { console.warn('Cowork fetch falhou:', e); }
    }
    // 2) Fetch direto
    if (!txt) {
      try { const r = await fetch(url, { mode: 'cors' }); if (r.ok) txt = await r.text(); } catch(e) {}
    }
    // 3) Proxy allorigins
    if (!txt) {
      const r = await fetch('https://api.allorigins.win/get?url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error('Proxy indisponível');
      const json = await r.json();
      txt = json.contents;
    }
    if (!txt) throw new Error('Não foi possível obter a planilha. Use "Importar CSV" abaixo.');

    const added = processCSV(txt);
    persist();
    renderAll();
    document.getElementById('ovlImp').style.display = 'none';
    toast(`${added} cliente(s) importado(s) da planilha ✅`);
  } catch(e) {
    toast('Erro: ' + e.message + ' — use "Importar CSV" abaixo');
  }
}

// ── Parser CSV ──
function processCSV(txt) {
  function parseRow(line) {
    const r = []; let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { r.push(cur.trim()); cur = ''; }
      else { cur += ch; }
    }
    r.push(cur.trim());
    return r;
  }

  const lines = txt.replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (lines.length < 2) throw new Error('Planilha vazia ou formato inválido');

  const hdr   = parseRow(lines[0]).map(h => h.toLowerCase().replace(/[^a-záéíóúãõâêôçñ\s]/gi, '').trim());
  const iKey  = hdr.findIndex(h => h.includes('key'));
  const iEmp  = hdr.findIndex(h => h.includes('empresa') || h.includes('company') || h.includes('cliente'));
  const iNome = hdr.findIndex(h => h.includes('nome') || h.includes('name') || h.includes('contato') || h.includes('pessoa'));
  const iWa   = hdr.findIndex(h => h.includes('whatsapp') || h.includes('wpp'));
  const iCel  = hdr.findIndex(h => h.includes('celular') || h.includes('cel'));
  const iTel  = hdr.findIndex(h => h.includes('telefone') || h.includes('fone'));
  const iSt   = hdr.findIndex(h => h.includes('status'));
  const iDue  = hdr.findIndex(h => h.includes('due') || h.includes('vencimento') || h.includes('data') || h.includes('prazo'));
  const iPf   = hdr.findIndex(h => h.includes('perfil'));
  const iEst  = hdr.findIndex(h => h.includes('est'));

  let added = 0;
  for (let i = 1; i < lines.length; i++) {
    const r = parseRow(lines[i]);
    if (!r.length || !r.join('').trim()) continue;
    const key = iKey >= 0 && r[iKey] ? r[iKey].toUpperCase() : 'IMP-' + i;

    if (st.clients.find(x => x.key === key)) {
      // Atualiza cliente existente
      const c = st.clients.find(x => x.key === key);
      if (iNome >= 0 && r[iNome]) c.nome   = r[iNome];
      if (iWa   >= 0 && r[iWa])   c.wa     = r[iWa];
      if (iCel  >= 0 && r[iCel])  c.cel    = r[iCel];
      if (iSt   >= 0 && r[iSt])   c.status = mapStatus(r[iSt]);
      if (iDue  >= 0 && r[iDue])  c.due    = parseDue(r[iDue]);
      continue;
    }

    st.clients.push({
      key,
      empresa: iEmp  >= 0 && r[iEmp]  ? r[iEmp]           : '',
      nome:    iNome >= 0 && r[iNome]  ? r[iNome]          : '',
      wa:      iWa   >= 0 && r[iWa]   ? r[iWa]             : null,
      cel:     iCel  >= 0 && r[iCel]  ? r[iCel]            : null,
      tel:     iTel  >= 0 && r[iTel]  ? r[iTel]            : null,
      status:  iSt   >= 0 && r[iSt]   ? mapStatus(r[iSt])  : 'age',
      due:     iDue  >= 0 && r[iDue]  ? parseDue(r[iDue])  : null,
      perfil:  iPf   >= 0 && r[iPf]   ? r[iPf]             : null,
      estagio: iEst  >= 0 && r[iEst]  ? r[iEst]            : null,
    });
    added++;
  }
  return added;
}

function parseDue(s) {
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return null;
}

function mapStatus(s) {
  const l = s.toLowerCase();
  if (l.includes('reten'))   return 'ret';
  if (l.includes('acompanha')) return 'aco';
  if (l.includes('suspen'))  return 'sus';
  if (l.includes('expan'))   return 'exp';
  if (l.includes('encerr'))  return 'enc';
  return 'age';
}

// ── Backup JSON ──
function exportJSON() {
  const blob = new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'cs-dashboard-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('JSON exportado');
}

function importJSON(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.clients) { st = data; persist(); renderAll(); toast('Dados importados com sucesso!'); }
      else toast('Arquivo inválido — deve conter campo "clients"');
    } catch(e) { toast('Erro ao ler JSON'); }
  };
  reader.readAsText(file);
}
