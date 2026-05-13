// ─────────────────────────────────────────────
//  modal.js — Modal de edição / criação de cliente
// ─────────────────────────────────────────────

function openEdit(k) {
  const c = st.clients.find(x => x.key === k);
  if (!c) return;
  document.getElementById('mTitle').textContent = `Editar — ${c.empresa}`;
  document.getElementById('mKey').value   = k;
  document.getElementById('mEmp').value   = c.empresa || '';
  document.getElementById('mJK').value    = c.key     || '';
  document.getElementById('mNome').value  = c.nome    || '';
  document.getElementById('mWa').value    = c.wa      || '';
  document.getElementById('mCel').value   = c.cel     || '';
  document.getElementById('mSt').value    = c.status  || 'age';
  document.getElementById('mDue').value   = c.due     || '';
  document.getElementById('mPf').value    = c.perfil  || '';
  document.getElementById('mEst').value   = c.estagio || '';
  document.getElementById('mGrp').value   = st.groups[k] || '';
  document.getElementById('mObs').value   = st.obs[k]    || '';
  document.getElementById('jStMsg').textContent  = '';
  document.getElementById('jDueMsg').textContent = '';
  document.getElementById('ovl').style.display = 'flex';
}

function openAdd() {
  document.getElementById('mTitle').textContent = 'Novo Cliente';
  document.getElementById('mKey').value = '__new__';
  ['mEmp','mJK','mNome','mWa','mCel','mDue','mGrp','mObs'].forEach(id =>
    document.getElementById(id).value = ''
  );
  document.getElementById('mSt').value  = 'age';
  document.getElementById('mPf').value  = '';
  document.getElementById('mEst').value = '';
  document.getElementById('jStMsg').textContent  = '';
  document.getElementById('jDueMsg').textContent = '';
  document.getElementById('ovl').style.display = 'flex';
}

function closeModal() {
  document.getElementById('ovl').style.display = 'none';
}

async function saveModal() {
  const btn = document.getElementById('btnSave');
  btn.disabled = true;
  btn.textContent = 'Salvando…';

  const k      = document.getElementById('mKey').value;
  const jKey   = document.getElementById('mJK').value.trim().toUpperCase();
  const newSt  = document.getElementById('mSt').value;
  const newDue = document.getElementById('mDue').value;
  const grp    = document.getElementById('mGrp').value.trim();
  const obs    = document.getElementById('mObs').value.trim();

  let c = st.clients.find(x => x.key === k);
  const isNew = !c;
  if (isNew) { c = { key: jKey || 'CS-' + Date.now() }; st.clients.push(c); }

  const oldSt  = c.status;
  const oldDue = c.due;

  c.empresa  = document.getElementById('mEmp').value.trim();
  c.key      = jKey || c.key;
  c.nome     = document.getElementById('mNome').value.trim();
  c.wa       = document.getElementById('mWa').value.trim()  || null;
  c.cel      = document.getElementById('mCel').value.trim() || null;
  c.status   = newSt;
  c.due      = newDue || null;
  c.perfil   = document.getElementById('mPf').value  || null;
  c.estagio  = document.getElementById('mEst').value || null;

  if (grp) st.groups[c.key] = grp; else delete st.groups[c.key];
  if (obs) st.obs[c.key]    = obs; else delete st.obs[c.key];

  lsSet();
  sbUpsert(c, {
    group_link: grp || null,
    obs:        obs || null,
    sent:       st.sent.includes(c.key),
  });

  // Sincroniza com Jira (status e/ou due date se mudaram)
  const jobs = [];
  if (jKey && !isNew && newSt  !== oldSt)  jobs.push(jTransition(jKey, newSt,  'jStMsg'));
  if (jKey && newDue && newDue !== oldDue) jobs.push(jDue(jKey, newDue, 'jDueMsg'));

  if (jobs.length) {
    await Promise.all(jobs);
    setTimeout(() => { closeModal(); renderAll(); }, 1600);
  } else {
    closeModal();
    renderAll();
  }

  btn.disabled = false;
  btn.textContent = '💾 Salvar e sincronizar Jira';
  toast('Salvo ✅');
}
