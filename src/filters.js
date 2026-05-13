// ─────────────────────────────────────────────
//  filters.js — Filtros e busca
// ─────────────────────────────────────────────

function filt(f, btn) {
  curF = f;
  document.querySelectorAll('.fb').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  applyF();
}

function doSearch(v) {
  curS = v.toLowerCase();
  applyF();
}

function applyF() {
  let vis = 0;
  document.querySelectorAll('.card').forEach(el => {
    const k = el.dataset.key;
    const c = st.clients.find(x => x.key === k);
    let show = true;

    if (curF === 'ret' && c.status !== 'ret') show = false;
    if (curF === 'age' && c.status !== 'age') show = false;
    if (curF === 'aco' && c.status !== 'aco') show = false;
    if (curF === 'env' && !st.sent.includes(k)) show = false;
    if (curF === 'pnd' &&  st.sent.includes(k)) show = false;
    if (curF === 'grp' && !st.groups[k]) show = false;
    if (curS && !(c.empresa + ' ' + c.nome).toLowerCase().includes(curS)) show = false;

    el.classList.toggle('hidden', !show);
    if (show) vis++;
  });
  document.getElementById('empty').style.display = vis ? 'none' : 'block';
}
