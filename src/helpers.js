// ─────────────────────────────────────────────
//  helpers.js — Utilitários puros
// ─────────────────────────────────────────────

// Extrai o primeiro nome formatado (ex: "Gleizy Martins" → "Gleizy")
function fname(n) {
  if (!n) return '';
  const p = n.trim().split(/\s+/)[0];
  return p[0].toUpperCase() + p.slice(1).toLowerCase();
}

// Monta a mensagem personalizada com o primeiro nome do contato
function buildMsg(c) {
  return MSG_TPL.replace('{NOME}', fname(c.nome));
}

// Normaliza número de telefone para formato internacional (55DDNNNNNNNNN)
function cleanPh(r) {
  if (!r) return null;
  let d = r.split(/[\/,]/)[0].trim().replace(/\D/g, '');
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d;
}

// Retorna o melhor número disponível: wa > cel > tel
function bestPh(c) { return c.wa || c.cel || c.tel; }

// Monta link wa.me com mensagem pré-preenchida (funciona para contatos diretos)
function waLink(c) {
  const p = cleanPh(bestPh(c));
  return p ? `https://wa.me/${p}?text=${encodeURIComponent(buildMsg(c))}` : null;
}

// Formata ISO date (YYYY-MM-DD) → DD/MM/YYYY
function fmtD(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// Verifica se a data de vencimento já passou
function isOv(iso) {
  if (!iso) return false;
  return new Date(iso) < new Date();
}

// Copia texto para a área de transferência
// Usa navigator.clipboard quando disponível (HTTPS); fallback para execCommand
function cp(t) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(t).catch(() => fbCp(t));
  } else {
    fbCp(t);
  }
}

// Fallback de cópia via textarea (funciona em file:// e iframes)
function fbCp(t) {
  const a = document.createElement('textarea');
  a.value = t;
  a.style = 'position:fixed;opacity:0';
  document.body.appendChild(a);
  a.focus();
  a.select();
  try { document.execCommand('copy'); }
  finally { document.body.removeChild(a); }
}
