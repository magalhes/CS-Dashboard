// ─────────────────────────────────────────────
//  supabase.js — Integração com banco de dados
// ─────────────────────────────────────────────
//
//  Projeto: zyjiifrtxhxqofjxkrzt (sa-east-1 / São Paulo)
//  Tabela:  cs_clients
//  RLS:     anon_all (leitura e escrita liberada para anon key)
//
//  Estratégia híbrida:
//    - Supabase é a fonte de verdade (sync entre dispositivos)
//    - localStorage é o cache offline / fallback automático
// ─────────────────────────────────────────────

const sb = supabase.createClient(SB_URL, SB_KEY);
let sbOnline = false;

// Atualiza o indicador de status no header
function setDbStatus(ok) {
  sbOnline = ok;
  const el = document.getElementById('db-status');
  if (el) el.textContent = ok ? '🟢 Supabase' : '🔴 offline (local)';
}

// Converte row do Supabase → objeto interno
function rowToClient(r) {
  return {
    key:     r.key,
    empresa: r.empresa,
    nome:    r.nome,
    wa:      r.wa,
    cel:     r.cel,
    tel:     r.tel,
    status:  r.status || 'age',
    due:     r.due ? r.due.slice(0, 10) : null,
    perfil:  r.perfil,
    estagio: r.estagio,
  };
}

// Converte objeto interno → row do Supabase
function clientToRow(c, extra = {}) {
  return {
    key:     c.key,
    empresa: c.empresa || '',
    nome:    c.nome    || null,
    wa:      c.wa      || null,
    cel:     c.cel     || null,
    tel:     c.tel     || null,
    status:  c.status  || 'age',
    due:     c.due     || null,
    perfil:  c.perfil  || null,
    estagio: c.estagio || null,
    ...extra,
  };
}

// Carrega todos os clientes do Supabase
// Em caso de falha, usa localStorage + SEED como fallback
async function loadFromSupabase() {
  try {
    const { data, error } = await sb.from('cs_clients').select('*').order('key');
    if (error) throw error;

    st.clients = data.map(rowToClient);

    // Mescla metadados locais (sent, groups, obs)
    const ls = lsGet();
    if (ls) { st.sent = ls.sent || []; st.groups = ls.groups || {}; st.obs = ls.obs || {}; }

    // Sincroniza sent/group_link/obs do Supabase → state
    data.forEach(r => {
      if (r.sent && !st.sent.includes(r.key)) st.sent.push(r.key);
      if (r.group_link) st.groups[r.key] = r.group_link;
      if (r.obs)        st.obs[r.key]    = r.obs;
    });

    setDbStatus(true);
    return true;
  } catch(e) {
    console.warn('Supabase offline:', e);
    setDbStatus(false);
    const ls = lsGet();
    if (ls) { st.sent = ls.sent || []; st.groups = ls.groups || {}; st.obs = ls.obs || {}; }
    if (!st.clients.length) st.clients = SEED.map(c => ({ ...c }));
    return false;
  }
}

// Upsert completo de um cliente (usado ao salvar modal)
async function sbUpsert(c, extra = {}) {
  lsSet();
  if (!sbOnline) return;
  try {
    const { error } = await sb.from('cs_clients').upsert(clientToRow(c, extra), { onConflict: 'key' });
    if (error) console.warn('sbUpsert err:', error);
  } catch(e) { console.warn('sbUpsert:', e); }
}

// Atualização parcial de campos específicos de um cliente
// Retorna true se salvou no Supabase, false se ficou só no localStorage
async function sbPatch(key, patch) {
  lsSet();
  if (!sbOnline) return false;
  try {
    const { error } = await sb.from('cs_clients').update(patch).eq('key', key);
    if (error) { console.warn('sbPatch err:', error); return false; }
    return true;
  } catch(e) { console.warn('sbPatch:', e); return false; }
}
