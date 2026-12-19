// Revision-3 design-only interactions. No fetch, Firebase, storage of learner data or app imports.
// Language: every string is rendered in ONE language, picked by the EN / BM toggle.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
let lang = 'en';
try { lang = localStorage.getItem('dj-mock-lang') === 'bm' ? 'bm' : 'en'; } catch (e) { /* storage may be blocked */ }
const words = {
  pass: { en: 'Pass', bm: 'Lulus' }, fail: { en: 'Fail — learner moves to Retake', bm: 'Gagal — pelajar ke Ulang Ujian' },
  need: { en: 'Enter a score', bm: 'Masukkan markah' },
  left: { en: 'seats left', bm: 'kerusi kosong' }, full: { en: 'This intake is full. Choose another week.', bm: 'Minggu ini penuh. Pilih minggu lain.' },
  saved: { en: 'Saved in this mock only. A real save is a server command with an audit entry.', bm: 'Disimpan dalam mockup ini sahaja. Simpanan sebenar ialah arahan pelayan dengan rekod audit.' },
  present: { en: 'Present', bm: 'Hadir' }, absent: { en: 'Absent', bm: 'Tidak hadir' }, unmarked: { en: 'Not marked', bm: 'Belum ditanda' }
};
function w(key) { return words[key][lang]; }
function applyLang() {
  document.documentElement.lang = lang === 'bm' ? 'ms' : 'en';
  $$('[data-en]').forEach(el => { el.textContent = el.dataset[lang]; });
  $$('[data-ph-en]').forEach(el => { el.placeholder = lang === 'bm' ? el.dataset.phBm : el.dataset.phEn; });
  $$('[data-aria-en]').forEach(el => { el.setAttribute('aria-label', lang === 'bm' ? el.dataset.ariaBm : el.dataset.ariaEn); });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  updateCt(); updateAssign(); updateAttendance(); updateGate();
}
function toast(text) {
  const t = $('.toast'); if (!t) return; t.textContent = text; clearTimeout(toast.t); toast.t = setTimeout(() => { t.textContent = ''; }, 5000);
}
// Drawers
function openDrawer(id) {
  const d = document.getElementById(id); if (!d) return;
  closeDrawers(); d.hidden = false; $('#scrim').hidden = false; d.dataset.returnFocus = '1';
  const focusable = $('input:not([readonly]),select,textarea,button', d); focusable && focusable.focus();
}
function closeDrawers() { $$('.drawer:not(.static-drawer)').forEach(d => { d.hidden = true; }); const s = $('#scrim'); if (s) s.hidden = true; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawers(); });
document.addEventListener('click', e => {
  const l = e.target.closest('.lang button'); if (l) { lang = l.dataset.lang; try { localStorage.setItem('dj-mock-lang', lang); } catch (x) { /* ignore */ } applyLang(); return; }
  if (e.target.id === 'scrim') { closeDrawers(); return; }
  const open = e.target.closest('[data-open]');
  if (open) {
    if (open.dataset.set) { const map = JSON.parse(open.dataset.set); for (const [id, val] of Object.entries(map)) { const el = document.getElementById(id); if (!el) continue; if ('value' in el && el.tagName !== 'LI') el.value = val; else el.textContent = val; } }
    openDrawer(open.dataset.open); if (open.dataset.set) { updatePay(); } return;
  }
  if (e.target.closest('[data-close]')) { closeDrawers(); return; }
  const tabBtn = e.target.closest('.tabs[data-filters] button[data-filter]');
  if (tabBtn) {
    const group = tabBtn.closest('.tabs'); $$('button', group).forEach(b => b.classList.toggle('active', b === tabBtn));
    const f = tabBtn.dataset.filter; $$('tr[data-status]').forEach(r => { r.hidden = f !== 'all' && r.dataset.status !== f; }); return;
  }
  const panelBtn = e.target.closest('[data-panel]');
  if (panelBtn) { $$(`[data-panel-group="${panelBtn.dataset.group}"]`).forEach(p => { p.hidden = p.id !== panelBtn.dataset.panel; }); $$(`[data-group="${panelBtn.dataset.group}"]`).forEach(b => b.classList.toggle('active', b === panelBtn)); return; }
  const pressed = e.target.closest('[data-press-group]');
  if (pressed) { $$(`[data-press-group="${pressed.dataset.pressGroup}"]`).forEach(b => { b.setAttribute(b.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed', String(b === pressed)); }); if (pressed.dataset.pickIntake) { const s = $('#as-to'); if (s) { s.value = pressed.dataset.pickIntake; updateAssign(); } } if (pressed.dataset.toast) toast(pressed.dataset.toast); return; }
  const segBtn = e.target.closest('.seg button');
  if (segBtn) { $$('button', segBtn.parentElement).forEach(b => b.setAttribute('aria-pressed', String(b === segBtn))); updateAttendance(); return; }
  const toggle = e.target.closest('[data-toggle]');
  if (toggle) { const t = document.getElementById(toggle.dataset.toggle); if (t) t.hidden = !t.hidden; return; }
  const tst = e.target.closest('[data-toast]');
  if (tst) { toast(tst.dataset[lang === 'bm' ? 'toastBm' : 'toastEn'] || w('saved')); if (tst.dataset.closeAfter) closeDrawers(); }
});
// Payments: the amount is the exact stage amount and cannot be typed.
function updatePay() {
  const s = $('#pay-stage'); const amt = $('#pay-amount'); if (!s || !amt) return;
  const opt = s.selectedOptions[0]; if (opt && opt.dataset.amount) amt.value = opt.dataset.amount;
}
$('#pay-stage')?.addEventListener('change', updatePay);
// Computer test: result is computed from the pass mark, never typed.
function updateCt() {
  const type = $('#ct-type'), score = $('#ct-score'), out = $('#ct-result'), note = $('#ct-note'); if (!type || !score || !out) return;
  const [pass, total] = type.value.split('/').map(Number); const v = score.value === '' ? null : Number(score.value);
  if (v === null) { out.value = w('need'); out.className = ''; if (note) note.hidden = true; return; }
  if (v > total) { out.value = `0–${total}`; return; }
  const ok = v >= pass; out.value = ok ? w('pass') : w('fail'); if (note) note.hidden = ok;
}
$('#ct-type')?.addEventListener('change', updateCt); $('#ct-score')?.addEventListener('input', updateCt);
// KPP01 assign / move: seat check
function updateAssign() {
  const to = $('#as-to'); const msg = $('#as-seat'); const btn = $('#as-confirm'); if (!to || !msg) return;
  const left = Number(to.selectedOptions[0]?.dataset.left || 0);
  msg.className = 'notice' + (left ? '' : ' error'); msg.textContent = left ? `${left} ${w('left')}` : w('full'); if (btn) btn.disabled = !left;
}
$('#as-to')?.addEventListener('change', updateAssign);
function updateAttendance() {
  const out = $('#att-summary'); if (!out) return;
  let p = 0, a = 0, n = 0; $$('.seg[data-att]').forEach(s => { const on = $('button[aria-pressed=true]', s); if (!on) n++; else if (on.dataset.v === 'p') p++; else a++; });
  out.textContent = `${w('present')} ${p} · ${w('absent')} ${a} · ${w('unmarked')} ${n}`;
}
// Export: review gate for the AI-suggested mapping
function updateGate() { const c = $('#reviewed'), b = $('#approve-map'); if (c && b) b.disabled = !c.checked; }
$('#reviewed')?.addEventListener('change', updateGate);
$('#sens')?.addEventListener('click', () => openDrawer('drawer-sensitive'));
$('#school-switch')?.addEventListener('change', e => { if (e.target.selectedIndex) toast(lang === 'bm' ? 'Sekolah lain ialah akaun berasingan. Data dikosongkan semasa bertukar.' : 'Another school is a separate account. Data is cleared while switching.'); });
$('#search')?.addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); $$('tbody tr[data-name]').forEach(r => { r.hidden = q && !r.dataset.name.includes(q); }); });
applyLang();
function openFromHash() { if (location.hash.length > 1) { const d = document.getElementById(location.hash.slice(1)); if (d && d.classList.contains('drawer')) openDrawer(d.id); } }
openFromHash(); window.addEventListener('hashchange', openFromHash);
