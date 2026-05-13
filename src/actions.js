// ─────────────────────────────────────────────
//  actions.js — Ações do usuário nos cards
// ─────────────────────────────────────────────

// ── Comentários Jira ──
const cmtLoaded = {};

async function toggleCmt(key) {
  const body = document.getElementById('cmt-' + key);
  const arr  = document.getElementById('cmt-arr-' + key);
  const isOpen = body.classList.contains('open');
  body.classList.toggle('open', !isOpen);
  arr.textContent = isOpen ? '▸' : '▾';
  if (!isOpen && !cmtLoaded[key]) {
    body.innerHTML = '<div class="cmt-loading">Carregando comentário do Jira…</div>';
    cmtLoaded[key] = true;
    const cmt = await fetchLastComment(key);
    if (!cmt) {
      body.innerHTML = '<div style="color:#94a3b8;font-size:11px">Nenhum comentário encontrado.</div>';
      return;
    }
    body.innerHTML = `<div class="cmt-author">${cmt.author}</div>
      <div class="cmt-date">${cmt.date}</div>
      <div>${cmt.body.slice(0, 400)}${cmt.body.length > 400 ? '…' : ''}</div>`;
  }
}

// ── Zona de grupo ──

// Toggle do input de link do grupo
function tgz(k) {
  const e = document.getElementById('gi-' + k);
  e.style.display = e.style.display === 'none' ? 'block' : 'none';
  if (e.style.display === 'block') setTimeout(() => document.getElementById('gi2-' + k)?.focus(), 50);
}

// Salva link do grupo (Supabase + localStorage)
async function saveGZ(k) {
  const v = (document.getElementById('gi2-' + k)?.value || '').trim();
  if (!v || (!v.startsWith('https://chat.whatsapp.com/') && !v.startsWith('http'))) {
    toast('Cole o link completo: https://chat.whatsapp.com/...');
    return;
  }
  st.groups[k] = v;
  lsSet();
  const ok = await sbPatch(k, { group_link: v });
  const c = st.clients.find(x => x.key === k);
  document.getElementById('gz-' + k).outerHTML = gz(c);
  document.getElementById('act-' + k).innerHTML = actH(c);
  const wrap = document.getElementById('grp-msg-wrap-' + k);
  if (wrap) wrap.innerHTML = grpMsgPanel(c);
  updateStats();
  toast(ok ? 'Grupo salvo ✅' : 'Grupo salvo localmente ⚠️ (Supabase offline)');
}

// Remove link do grupo
async function clrGZ(k) {
  delete st.groups[k];
  lsSet();
  await sbPatch(k, { group_link: null });
  const c = st.clients.find(x => x.key === k);
  document.getElementById('gz-' + k).outerHTML = gz(c);
  document.getElementById('act-' + k).innerHTML = actH(c);
  const wrap = document.getElementById('grp-msg-wrap-' + k);
  if (wrap) wrap.innerHTML = '';
  updateStats();
  toast('Link removido');
}

// ── Ações WhatsApp ──

// Exibe/oculta o painel de mensagem do grupo (grupos não suportam ?text=)
function openGrp(k) {
  const panel = document.getElementById('grp-msg-' + k);
  if (!panel) return;
  const visible = panel.style.display !== 'none';
  panel.style.display = visible ? 'none' : '';
  if (!visible) {
    const c = st.clients.find(x => x.key === k);
    cp(buildMsg(c));
    toast('Mensagem copiada — cole no grupo!');
  }
}

// Abre o grupo (chamado pelo botão dentro do painel de mensagem)
// Grupos WhatsApp não suportam ?text= via URL — copia para clipboard antes de abrir
async function openGrpDirect(k) {
  const c = st.clients.find(x => x.key === k);
  const msg = buildMsg(c);
  try { await navigator.clipboard.writeText(msg); } catch { fbCp(msg); }
  window.open(st.groups[k], '_blank');
  document.getElementById('grp-msg-' + k).style.display = 'none';
  autoSent(k);
  toast('✅ Mensagem copiada! Cole com Ctrl+V no grupo');
}

// Copia mensagem pelo botão dentro do painel de grupo
function cpGrpMsg(k) {
  const c = st.clients.find(x => x.key === k);
  cp(buildMsg(c));
  const b = document.getElementById('cp-grp-' + k);
  if (b) {
    b.textContent = '✅ Copiado!';
    b.classList.add('ok');
    setTimeout(() => { b.textContent = '📋 Copiar'; b.classList.remove('ok'); }, 2000);
  }
}

// Copia mensagem manualmente pelo botão 📋
function cpMsg(k) {
  const c = st.clients.find(x => x.key === k);
  cp(buildMsg(c));
  const b = document.getElementById('cp-' + k);
  if (b) {
    b.textContent = '✅ Copiado!';
    b.classList.add('ok');
    setTimeout(() => { b.textContent = '📋 Copiar'; b.classList.remove('ok'); }, 2000);
  }
  toast(`@${fname(c.nome)} copiado!`);
}

// Marca automaticamente como enviado após 1.5s de ter clicado em contato/grupo
function autoSent(k) {
  setTimeout(() => {
    if (!st.sent.includes(k)) {
      st.sent.push(k);
      lsSet();
      sbPatch(k, { sent: true, sent_at: new Date().toISOString() });
      const cb = document.querySelector(`#card-${k} input[type=checkbox]`);
      if (cb) cb.checked = true;
      document.getElementById('card-' + k)?.classList.add('sent');
      updateStats();
      if (curF === 'pnd') applyF();
    }
  }, 1500);
}

// Toggle manual de enviado (checkbox no card)
function togSent(k, v) {
  if (v) { if (!st.sent.includes(k)) st.sent.push(k); }
  else   { st.sent = st.sent.filter(x => x !== k); }
  lsSet();
  sbPatch(k, { sent: v, sent_at: v ? new Date().toISOString() : null });
  document.getElementById('card-' + k)?.classList.toggle('sent', v);
  updateStats();
  if (curF === 'pnd' || curF === 'env') applyF();
}
