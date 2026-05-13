// ─────────────────────────────────────────────
//  render.js — Renderização de cards e componentes
// ─────────────────────────────────────────────

// Badge genérico
function bdg(l, cls) {
  return l ? `<span class="badge ${cls}">${l}</span>` : '';
}

// Bloco de chips de telefone
function phones(c) {
  let h = '';
  if (c.wa)  h += `<span class="chip w">📱 ${c.wa}</span>`;
  else if (c.cel) h += `<span class="chip c">📞 ${c.cel}</span>`;
  if (c.tel && c.tel !== c.cel && c.tel !== c.wa)
    h += `<span class="chip t">☎ ${c.tel.split(/[\/,]/)[0].trim()}</span>`;
  return h || '<span style="font-size:11px;color:#cbd5e1">Sem número</span>';
}

// Zona de grupo WhatsApp (exibe link salvo ou botão para adicionar)
function gz(c) {
  const g = st.groups[c.key];
  if (g) {
    const sh = g.replace('https://chat.whatsapp.com/', '').slice(0, 10) + '…';
    return `<div class="gz" id="gz-${c.key}">
      <div class="gz-row">
        <div class="gz-lbl">💬 ${sh}</div>
        <button class="btn-gz" onclick="tgz('${c.key}')">✏️</button>
      </div>
      <div id="gi-${c.key}" style="display:none">${gzInp(c.key, g)}</div>
    </div>`;
  }
  return `<div class="gz" id="gz-${c.key}">
    <div class="gz-row">
      <button class="btn-gz" onclick="tgz('${c.key}')">💬 + Link do grupo</button>
    </div>
    <div id="gi-${c.key}" style="display:none">${gzInp(c.key, '')}</div>
  </div>`;
}

// Painel de mensagem para grupos (aparece ao clicar no botão Grupo)
function grpMsgPanel(c) {
  if (!st.groups[c.key]) return '';
  return `<div class="grp-msg" id="grp-msg-${c.key}" style="display:none">
    <div class="grp-msg-hdr">
      <span>💬 Cole no grupo</span>
      <button class="grp-msg-x" onclick="document.getElementById('grp-msg-${c.key}').style.display='none'">✕</button>
    </div>
    <textarea class="grp-msg-ta" readonly onclick="this.select()">${buildMsg(c)}</textarea>
    <div class="grp-msg-btns">
      <button class="btn-cp" id="cp-grp-${c.key}" onclick="cpGrpMsg('${c.key}')">📋 Copiar</button>
      <button class="btn-wa" onclick="openGrpDirect('${c.key}')">💬 Abrir e Copiar → Cole com Ctrl+V</button>
    </div>
  </div>`;
}

// Input inline para editar o link do grupo
function gzInp(k, v) {
  return `<div class="gz-inp-row">
    <input class="gz-inp" id="gi2-${k}" type="text" value="${v}" placeholder="https://chat.whatsapp.com/...">
    <button class="btn-gs" onclick="saveGZ('${k}')">OK</button>
    ${v ? `<button class="btn-gc" onclick="clrGZ('${k}')">✕</button>` : ''}
  </div>`;
}

// Botão principal de WhatsApp — grupo (se tiver link) ou contato direto
function waBtn(c) {
  const g = st.groups[c.key];
  if (g) return `<button class="btn-wa" onclick="openGrp('${c.key}')">${waSVG()} Grupo</button>`;
  const l = waLink(c);
  if (l) return `<a href="${l}" target="_blank" class="btn-wa fb2" onclick="autoSent('${c.key}')">${waSVG()} Contato</a>`;
  return `<span class="btn-wa nb">${waSVG()} Sem nº</span>`;
}

// SVG inline do ícone WhatsApp
function waSVG() {
  return `<svg class="wa-svg" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;
}

// HTML do bloco de ações (botões inferiores do card)
function actH(c) {
  const s = st.sent.includes(c.key);
  return `${waBtn(c)}
    <button class="btn-cp" id="cp-${c.key}" onclick="cpMsg('${c.key}')">📋 Copiar</button>
    <button class="btn-edit-c" onclick="openEdit('${c.key}')">✏️ Editar</button>
    <a class="btn-jira" href="${JIRA_BASE}${c.key}" target="_blank">🔗 Jira</a>
    <label class="snt-lbl">
      <input type="checkbox" ${s ? 'checked' : ''} onchange="togSent('${c.key}',this.checked)">
      <span>Enviado</span>
    </label>`;
}

// Renderiza um card completo de cliente
function card(c) {
  const sent = st.sent.includes(c.key);
  const obs  = st.obs[c.key] || '';
  const ov   = isOv(c.due);
  return `<div class="card ${S_CLS[c.status] || ''}${sent ? ' sent' : ''}" id="card-${c.key}" data-key="${c.key}" data-status="${c.status}">
  <span class="sent-bdg">ENVIADO ✓</span>
  <div class="ct">
    <div>
      <div class="c-emp">${c.empresa}</div>
      <div class="c-key">${c.key} · ${S_LABEL[c.status] || c.status}</div>
    </div>
    <div class="badges">
      ${c.perfil  ? bdg(c.perfil,  P_CLS[c.perfil]  || 'bc') : ''}
      ${c.estagio ? bdg(c.estagio, E_CLS[c.estagio] || 'ba') : ''}
      ${c.status === 'ret' ? bdg('URGENTE', 'bd') : ''}
    </div>
  </div>
  <div class="c-nome">👤 ${c.nome}</div>
  <div class="phones">${phones(c)}</div>
  ${c.due ? `<div class="due-row${ov ? ' ov' : ''}">📅 Vence: ${fmtD(c.due)}${ov ? ' · VENCIDO' : ''}</div>` : ''}
  ${obs ? `<div class="obs-box">${obs}</div>` : ''}
  ${gz(c)}
  <div id="grp-msg-wrap-${c.key}">${grpMsgPanel(c)}</div>
  <div class="cmt-zone" id="cmtz-${c.key}">
    <div class="cmt-toggle" onclick="toggleCmt('${c.key}')">
      <span>💬 Último comentário Jira</span><span id="cmt-arr-${c.key}">▸</span>
    </div>
    <div class="cmt-body" id="cmt-${c.key}"></div>
  </div>
  <div class="actions" id="act-${c.key}">
    ${actH(c)}
  </div>
</div>`;
}

// Ordem de renderização: retenção primeiro, depois agenda, acompanhamento, etc.
const OS = { ret:0, age:1, aco:2, sus:3, exp:4, enc:5 };
const OP = { VIP:0, Preferencial:1, Comum:2 };

function renderAll() {
  const list = [...st.clients].sort((a, b) => {
    const sd = (OS[a.status] ?? 9) - (OS[b.status] ?? 9);
    return sd || (OP[a.perfil] ?? 9) - (OP[b.perfil] ?? 9);
  });
  document.getElementById('grid').innerHTML = list.map(card).join('');
  applyF();
  updateStats();
}

// Atualiza os contadores no header
function updateStats() {
  const tot  = st.clients.length;
  const sent = st.sent.length;
  const grps = Object.keys(st.groups).length;
  const ret  = st.clients.filter(c => c.status === 'ret').length;
  document.getElementById('sT').textContent = tot;
  document.getElementById('sE').textContent = sent;
  document.getElementById('sG').textContent = grps;
  document.getElementById('sR').textContent = ret;
  document.getElementById('pf').style.width = (tot ? sent / tot * 100 : 0) + '%';
}
