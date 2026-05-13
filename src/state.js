// ─────────────────────────────────────────────
//  state.js — Estado global + localStorage
// ─────────────────────────────────────────────

// Estado central da aplicação
let st = {
  clients:  [],   // Array de objetos cliente (vindo do Supabase ou SEED)
  sent:     [],   // Keys já disparadas (["CS-7", "CS-13", ...])
  groups:   {},   // Links de grupos por key { "CS-39": "https://chat.whatsapp.com/..." }
  obs:      {},   // Observações por key { "CS-7": "Prefere contato de manhã" }
  cmtCache: {},   // Cache de últimos comentários do Jira
};

// Filtros ativos
let curF = 'all';
let curS = '';

// ── localStorage ──
function lsGet() {
  try {
    const s = localStorage.getItem('cs_v3');
    return s ? JSON.parse(s) : null;
  } catch(e) { return null; }
}

function lsSet() {
  try {
    localStorage.setItem('cs_v3', JSON.stringify({
      sent:   st.sent,
      groups: st.groups,
      obs:    st.obs,
    }));
  } catch(e) {}
}

// Alias de compatibilidade — usado em import/export
function persist() { lsSet(); }
