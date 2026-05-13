// ─────────────────────────────────────────────
//  main.js — Inicialização da aplicação
// ─────────────────────────────────────────────

// Toast (utilitário global)
let _toastTimer;
function toast(m) {
  const el = document.getElementById('toast');
  el.textContent = m;
  el.classList.add('on');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
}

// Boot assíncrono: conecta Supabase → renderiza → oculta loading screen
(async () => {
  const ls = document.getElementById('loading-screen');
  const lm = document.getElementById('loading-msg');
  try {
    const ok = await loadFromSupabase();
    if (lm) lm.textContent = ok
      ? '✅ Supabase conectado'
      : '⚠️ Offline — usando dados locais';
  } catch(e) {
    if (lm) lm.textContent = '⚠️ Erro — usando dados locais';
    if (!st.clients.length) st.clients = SEED.map(c => ({ ...c }));
  }
  renderAll();
  setTimeout(() => { if (ls) ls.style.display = 'none'; }, 400);
})();
