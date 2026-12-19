// Revision-3 mockup generator. Standalone design references; no imports from application code.
// Run AFTER build-mockups.mjs (it overwrites export.html). Every action is a button, one language at a time.
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(fileURLToPath(import.meta.url));

// ---------- helpers ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const t = (en, bm) => `<span data-en="${esc(en)}" data-bm="${esc(bm)}">${en}</span>`;
const opt = (en, bm, extra = '') => `<option ${extra} data-en="${esc(en)}" data-bm="${esc(bm)}">${en}</option>`;
const ph = (en, bm) => `data-ph-en="${esc(en)}" data-ph-bm="${esc(bm)}" placeholder="${esc(en)}"`;
const aria = (en, bm) => `data-aria-en="${esc(en)}" data-aria-bm="${esc(bm)}" aria-label="${esc(en)}"`;
const chip = (en, bm, type = '') => `<span class="pill ${type}">${t(en, bm)}</span>`;
const btn = (en, bm, style = '', attrs = '') => `<button type="button" class="btn ${style}" ${attrs}>${t(en, bm)}</button>`;
const linkBtn = (en, bm, page, style = 'secondary small', cur = '') => `<a class="btn ${style}" href="${page}" ${cur}>${t(en, bm)}</a>`;
const back = (en, bm, page) => `<a class="btn secondary back" href="${page}"><span aria-hidden="true">←</span> ${t(en, bm)}</a>`;
const person = (name, sub = '') => `<div class="person"><span class="avatar">${name.split(' ').map(x => x[0]).join('').slice(0, 2)}</span><div><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
const rm = n => 'RM' + n.toLocaleString('en-MY');
const heading = (eyebrow, title, desc, actions = '', backBtn = '') => `<div class="heading"><div>${backBtn ? `<div style="margin-bottom:14px">${backBtn}</div>` : ''}<div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`;
const field = (en, bm, control, hint = '', cls = '') => `<label class="field ${cls}">${t(en, bm)}${control}${hint ? `<span class="hint">${hint}</span>` : ''}</label>`;
const input = (value = '', attrs = '') => `<input value="${esc(value)}" ${attrs}>`;
const drawer = (id, titleHtml, descHtml, body, foot, wide = false) => `<div class="drawer ${wide ? 'wide' : ''}" id="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-t" hidden><div class="drawer-head"><div><h2 id="${id}-t">${titleHtml}</h2>${descHtml ? `<p>${descHtml}</p>` : ''}</div><button type="button" class="btn secondary icon small" data-close ${aria('Close', 'Tutup')}>×</button></div><div class="drawer-body">${body}</div><div class="drawer-foot">${foot}</div></div>`;
const tableHtml = (headers, rows, cls = '') => `<div class="table-wrap"><table class="${cls}"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;

const nav = [
  ['analytics', '◫', 'Overview', 'Ikhtisar'], ['inbox', '▱', 'Inbox', 'Peti masuk'], ['pipeline', '▥', 'Pipeline', 'Perkembangan'],
  ['learner', '○', 'Learners', 'Pelajar'], ['payments', '↗', 'Payments', 'Bayaran'], ['export', '⇧', 'Export', 'Eksport'],
  ['automations', '⌁', 'Automations', 'Automasi'], ['settings', '⚙', 'Settings', 'Tetapan']
];

function layout(file, title, active, body) {
  const sidebar = `<aside class="sidebar"><a class="brand" href="index.html">Drive<i>Je!</i></a><p class="eyebrow">${t('School portal', 'Portal sekolah')}</p><nav ${aria('Office navigation', 'Navigasi pejabat')}>${nav.map(([slug, icon, en, bm]) => `<a href="${slug}.html" class="${active === slug ? 'active' : ''}" ${active === slug ? 'aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${t(en, bm)}${slug === 'inbox' ? '<small style="margin-left:auto">8</small>' : ''}</a>`).join('')}</nav><div class="user">${person('Sofia Noor', t('School administrator', 'Pentadbir sekolah'))}<div style="margin-top:12px">${linkBtn('Design contents', 'Kandungan reka bentuk', 'index.html', 'secondary small')}</div></div></aside>`;
  const top = `<header class="topbar"><div><p class="eyebrow" style="margin-bottom:5px">${t('Your school', 'Sekolah anda')}</p><select ${aria('Switch school', 'Tukar sekolah')} id="school-switch"><option>Metro Subang</option><option>Metro Puchong</option></select></div><div class="topmeta"><span class="small muted">${t('Saturday, 28 November 2026', 'Sabtu, 28 November 2026')}</span><span class="inline-sep"></span><div class="lang" role="group" ${aria('Language', 'Bahasa')}><button type="button" data-lang="en" aria-pressed="true">EN</button><button type="button" data-lang="bm" aria-pressed="false">BM</button></div><span class="avatar">SN</span></div></header>`;
  const ribbon = `<div class="prototype"><span>${t('REVISION 03 · DESIGN REFERENCE · FICTIONAL LEARNERS & FIGURES', 'SEMAKAN 03 · RUJUKAN REKA BENTUK · PELAJAR & ANGKA REKAAN')}</span>${linkBtn('All screens', 'Semua skrin', 'index.html', 'secondary small')}</div>`;
  const foot = `<p class="footer-note">${t('Offline design prototype. Actions change this page only. No backend, Firebase, real identity data or vendor connection.', 'Prototaip reka bentuk luar talian. Tindakan hanya mengubah halaman ini. Tiada pelayan, Firebase, data identiti sebenar atau sambungan vendor.')}</p>`;
  const common = `<div id="scrim" class="scrim" hidden></div><div class="toast" role="status" aria-live="polite"></div>`;
  writeFileSync(path.join(root, file + '.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${title} · DriveJe design</title><link rel="stylesheet" href="styles.css"></head><body>${sidebar}<div class="shell">${top}${ribbon}<main class="main">${body}${foot}</main></div>${common}<script src="mock-r3.js"></script></body></html>`);
}

// ---------- pipeline stages ----------
const stages = [
  ['Registered', 'Didaftarkan', 8, 'pipeline-stage-registered.html'], ['KPP01 theory', 'Teori KPP01', 24, 'pipeline-stage-kpp01.html'],
  ['Computer test', 'Ujian komputer', 10, 'pipeline-stage-computer-test.html'], ['LDL issued', 'LDL dikeluarkan', 9, 'pipeline-stage-ldl.html'],
  ['KPP02 · Circuit', 'KPP02 · Litar', 21, 'pipeline-stage-kpp02.html'], ['KPP03 · Road', 'KPP03 · Jalan raya', 18, 'pipeline-stage-kpp03.html'],
  ['Pre-test / QTI', 'Pra-ujian / QTI', 8, 'pipeline-stage-qti.html'], ['JPJ test', 'Ujian JPJ', 12, 'pipeline-stage-jpj.html'],
  ['PDL issued', 'PDL dikeluarkan', 35, 'pipeline-stage-pdl.html'], ['Retake', 'Ulang ujian', 10, 'pipeline-stage-retake.html']
];
const stageNav = activeIdx => `<nav class="stagenav" ${aria('Pipeline stages', 'Peringkat perkembangan')}>${stages.map(([en, bm, n, href], i) => `<a href="${['pipeline-stage-kpp01.html','pipeline-stage-computer-test.html'].includes(href) ? href : 'pipeline.html'}" ${i === activeIdx ? 'class="active" aria-current="page"' : ''}>${t(en, bm)}<em>${n}</em></a>`).join('')}</nav>`;
// Only two stage views are mocked; the others follow the same layout (see components.html).
for (const s of stages) { s.mocked = ['pipeline-stage-kpp01.html', 'pipeline-stage-computer-test.html'].includes(s[3]); }

// ===== 1. KPP01 stage =====
{
  const intakes = [
    ['Sat 21 Nov', 'Sab 21 Nov', 20, 20, 'Completed', 'Selesai', 'plain', false],
    ['Sat 28 Nov', 'Sab 28 Nov', 18, 20, 'Today', 'Hari ini', 'yellow', true],
    ['Sun 29 Nov', 'Ahd 29 Nov', 20, 20, 'Full · 2 waiting', 'Penuh · 2 menunggu', 'orange', false],
    ['Sat 5 Dec', 'Sab 5 Dis', 6, 20, 'Open', 'Dibuka', 'dark', false],
    ['Sun 6 Dec', 'Ahd 6 Dis', 0, 0, 'Not opened', 'Belum dibuka', 'plain', false]
  ];
  const intakeCards = intakes.map(([en, bm, used, lim, stEn, stBm, type, sel]) => `<button type="button" class="intake" data-press-group="intake" aria-pressed="${sel}"><div class="row spread"><strong>${t(en, bm)}</strong>${chip(stEn, stBm, type)}</div><span class="small muted">10:00–16:00</span>${lim ? `<div class="row spread small"><strong class="data-number">${used} / ${lim}</strong><span class="muted">${lim - used} ${t('seats left', 'kerusi kosong')}</span></div><div class="progress"><span style="width:${used / lim * 100}%"></span></div>` : `<span class="small muted">${t('No seats yet. Open this week to accept learners.', 'Belum ada kerusi. Buka minggu ini untuk menerima pelajar.')}</span>`}</button>`).join('');
  const roster = [
    ['Aina Rahman', 'DA', 'p'], ['Daniel Lim', 'B2', 'p'], ['Hakim Zulkifli', 'DA', 'p'], ['Lena Wong', 'B2', 'a'], ['Farah Aziz', 'DA', 'p'],
    ['Ravi Kumar', 'DA', 'p'], ['Nur Aisyah', 'B2', null], ['Sara Lee', 'B2', null]
  ].map(([n, c, a], i) => `<tr data-name="${n.toLowerCase()}"><td>${person(n, `<span class="id">DJ-L-0001${40 + i}</span>`)}</td><td>${c}</td><td>${chip('Stage 1 paid', 'Peringkat 1 dibayar', 'dark')}</td><td><div class="seg" data-att role="group" ${aria('Attendance', 'Kehadiran')}><button type="button" data-v="p" aria-pressed="${a === 'p'}">${t('Present', 'Hadir')}</button><button type="button" data-v="a" class="absent" aria-pressed="${a === 'a'}">${t('Absent', 'Tidak hadir')}</button></div></td><td><div class="table-actions">${btn('Move', 'Pindah', 'secondary small', `data-open="drawer-assign" data-set='{"as-learner":"${n}"}'`)}</div></td></tr>`);
  const waiting = [
    ['Mei Tan', 'DA', true], ['Arif Hassan', 'DA', true], ['Priya Devi', 'DA', false]
  ].map(([n, c, ok]) => `<div class="upcoming-item"><span class="avatar">${n.split(' ').map(x => x[0]).join('')}</span><div style="flex:1"><p>${n} · ${c}</p><small>${ok ? t('Registered, verified, stage 1 paid', 'Berdaftar, disahkan, peringkat 1 dibayar') : t('Stage 1 not paid yet. Not eligible.', 'Peringkat 1 belum dibayar. Tidak layak.')}</small></div>${btn('Assign', 'Tetapkan', 'secondary small', `${ok ? '' : 'disabled'} data-open="drawer-assign" data-set='{"as-learner":"${n}"}'`)}</div>`).join('');
  const body = heading(t('Pipeline · stage 2 of 10', 'Perkembangan · peringkat 2 daripada 10'),
    `${t('KPP01 theory', 'Teori KPP01')} ${chip('24 learners', '24 pelajar', 'yellow lg')}`,
    t('Weekly intakes run Saturday and Sunday, 10:00–16:00. Assign or move learners with a reason and evidence.', 'Pengambilan mingguan pada Sabtu dan Ahad, 10:00–16:00. Tetapkan atau pindahkan pelajar dengan sebab dan bukti.'),
    btn('Open new week', 'Buka minggu baharu', '', 'data-open="drawer-week"'), back('Pipeline', 'Perkembangan', 'pipeline.html'))
    + stageNav(1)
    + `<div class="stats"><article class="card stat"><div class="label">${t('Seats used · this week', 'Kerusi digunakan · minggu ini')}</div><div class="value">38 / 40</div><div class="sub">${t('Sat 28 + Sun 29 Nov', 'Sab 28 + Ahd 29 Nov')}</div></article><article class="card stat"><div class="label">${t('Waiting for a seat', 'Menunggu kerusi')}</div><div class="value">3</div><div class="sub">${t('2 eligible, 1 unpaid', '2 layak, 1 belum bayar')}</div></article><article class="card stat"><div class="label">${t('Attendance marked', 'Kehadiran ditanda')}</div><div class="value">6 / 8</div><div class="sub">${t('Sat 28 Nov, shown below', 'Sab 28 Nov, di bawah')}</div></article><article class="card stat"><div class="label">${t('Next week open', 'Minggu seterusnya dibuka')}</div><div class="value">Sat 5 Dec</div><div class="sub">6 / 20 ${t('seats', 'kerusi')}</div></article></div>`
    + `<div class="split"><section class="stack"><div class="card"><div class="card-title"><h2>${t('Weekly intakes', 'Pengambilan mingguan')}</h2></div><div class="intakes">${intakeCards}</div></div><div class="card"><div class="card-title"><h2>${t('Waiting for a seat', 'Menunggu kerusi')}</h2></div>${waiting}<p class="small muted" style="margin-top:12px">${t('Eligible learners are placed automatically in the next open week. Assign only to override.', 'Pelajar layak ditempatkan secara automatik pada minggu terbuka seterusnya. Tetapkan hanya untuk mengatasi.')}</p></div></section>`
    + `<section class="card"><div class="card-title"><div><h2>${t('Sat 28 Nov · attendance', 'Sab 28 Nov · kehadiran')}</h2><small id="att-summary"></small></div><div class="actions"><input id="search" type="search" ${ph('Search learner', 'Cari pelajar')} ${aria('Search learner', 'Cari pelajar')} style="width:190px">${btn('Save attendance', 'Simpan kehadiran', '', 'data-toast data-toast-en="Attendance saved in this mock only." data-toast-bm="Kehadiran disimpan dalam mockup ini sahaja."')}</div></div>${tableHtml([t('Learner', 'Pelajar'), t('Class', 'Kelas'), t('Payment', 'Bayaran'), t('Attendance', 'Kehadiran'), ''], roster)}<p class="small muted" style="margin-top:14px">${t('Showing 8 of 18 learners', 'Menunjukkan 8 daripada 18 pelajar')} · ${t('Instructors and attendance sheets never show amounts or IC numbers.', 'Pengajar dan helaian kehadiran tidak pernah menunjukkan jumlah atau nombor IC.')}</p></section></div>`;
  const assign = drawer('drawer-assign', t('Assign or move to an intake', 'Tetapkan atau pindah ke pengambilan'), t('The server rechecks registration, payment and seats, then releases the old seat in the same step.', 'Pelayan menyemak semula pendaftaran, bayaran dan kerusi, kemudian melepaskan kerusi lama dalam langkah yang sama.'),
    field('Learner', 'Pelajar', input('Aina Rahman', 'id="as-learner" readonly'), '', 'readonly') +
    field('From', 'Daripada', input('Not placed yet', 'readonly'), '', 'readonly') +
    field('To intake', 'Ke pengambilan', `<select id="as-to">${opt('Sat 28 Nov · 10:00–16:00', 'Sab 28 Nov · 10:00–16:00', 'data-left="2"')}${opt('Sun 29 Nov · 10:00–16:00', 'Ahd 29 Nov · 10:00–16:00', 'data-left="0"')}${opt('Sat 5 Dec · 10:00–16:00', 'Sab 5 Dis · 10:00–16:00', 'data-left="14"')}</select>`) +
    `<div id="as-seat" class="notice"></div>` +
    field('Reason', 'Sebab', `<select>${opt('Learner request', 'Permintaan pelajar')}${opt('Seat full in original week', 'Kerusi penuh pada minggu asal')}${opt('Missed class', 'Tertinggal kelas')}${opt('School decision', 'Keputusan sekolah')}${opt('Correction', 'Pembetulan')}</select>`, t('Required. Fixed list, no personal details.', 'Wajib. Senarai tetap, tiada butiran peribadi.')) +
    field('Evidence', 'Bukti', `<textarea rows="3" ${ph('e.g. WhatsApp request on 27 Nov', 'cth. permintaan WhatsApp pada 27 Nov')}></textarea>`, t('Required. Recorded in the audit trail.', 'Wajib. Direkodkan dalam jejak audit.')),
    btn('Cancel', 'Batal', 'secondary', 'data-close') + `<button type="button" class="btn" id="as-confirm" data-toast data-close-after="1">${t('Confirm move', 'Sahkan pindah')}</button>`);
  const week = drawer('drawer-week', t('Open a new week', 'Buka minggu baharu'), t('Creates a Saturday and Sunday intake with the seat limit below.', 'Mencipta pengambilan Sabtu dan Ahad dengan had kerusi di bawah.'),
    `<div class="field-grid">${field('Saturday', 'Sabtu', input('2026-12-12', 'type="date"'))}${field('Sunday', 'Ahad', input('2026-12-13', 'type="date"'))}${field('Start', 'Mula', input('10:00', 'type="time"'))}${field('End', 'Tamat', input('16:00', 'type="time"'))}${field('Seat limit per day', 'Had kerusi sehari', input('20', 'type="number" min="1"'), t('20 is a placeholder until Metro confirms its seat limit (TO_CONFIRM).', '20 ialah pemegang tempat sehingga Metro mengesahkan had kerusi (TO_CONFIRM).'))}</div>`,
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Open week', 'Buka minggu', '', 'data-toast data-close-after="1"'));
  layout('pipeline-stage-kpp01', 'KPP01 theory', 'pipeline', body + assign + week);
}

// ===== 2. Computer test stage =====
{
  const rows = [
    ['Mei Tan', 'DA', 'car', 'Sun 29 Nov', 'Ahd 29 Nov', '', 'Scheduled', 'Dijadual', 'yellow', 'Record result', 'Rekod keputusan'],
    ['Priya Devi', 'DA', 'car', '—', '—', '', 'Needs a test date', 'Perlu tarikh ujian', 'orange', 'Set date', 'Tetapkan tarikh'],
    ['Adam Iskandar', 'B Full', 'comb', 'Fri 27 Nov', 'Jum 27 Nov', '', 'Awaiting result', 'Menunggu keputusan', 'yellow', 'Record result', 'Rekod keputusan'],
    ['Arif Hassan', 'DA', 'car', 'Thu 26 Nov', 'Kha 26 Nov', '46 / 50', 'Passed', 'Lulus', 'dark', 'View', 'Lihat'],
    ['Sara Lee', 'B2', 'car', 'Wed 25 Nov', 'Rab 25 Nov', '38 / 50', 'Failed · retake', 'Gagal · ulang', 'red', 'View', 'Lihat'],
    ['Lena Wong', 'B2', 'car', 'Tue 24 Nov', 'Sel 24 Nov', '', 'Evidence missing', 'Bukti tiada', 'orange', 'Add evidence', 'Tambah bukti']
  ].map(([n, c, ty, de, dbm, score, sEn, sBm, st, aEn, aBm]) => `<tr data-name="${n.toLowerCase()}"><td>${person(n, `<span class="id">DJ-L-000${200 + n.length}</span>`)}</td><td>${c}</td><td>${ty === 'car' ? t('Car or motorcycle · pass 42/50', 'Kereta atau motosikal · lulus 42/50') : t('Combined · pass 56/70', 'Gabungan · lulus 56/70')}</td><td>${t(de, dbm)}</td><td class="data-number">${score || '—'}</td><td>${chip(sEn, sBm, st)}</td><td><div class="table-actions">${btn(aEn, aBm, aEn === 'Record result' ? 'small' : 'secondary small', aEn === 'Record result' ? `data-open="drawer-result" data-set='{"ct-learner":"${n}"}'` : '')}</div></td></tr>`);
  const body = heading(t('Pipeline · stage 3 of 10', 'Perkembangan · peringkat 3 daripada 10'),
    `${t('KPP01 computer test', 'Ujian komputer KPP01')} ${chip('10 learners', '10 pelajar', 'yellow lg')}`,
    t('Record the test date and the result. A fail sends the learner to Retake with a reason.', 'Rekod tarikh ujian dan keputusan. Kegagalan menghantar pelajar ke Ulang Ujian dengan sebab.'),
    btn('Record result', 'Rekod keputusan', '', 'data-open="drawer-result"'), back('Pipeline', 'Perkembangan', 'pipeline.html'))
    + stageNav(2)
    + `<div class="stats"><article class="card stat"><div class="label">${t('Needs a test date', 'Perlu tarikh ujian')}</div><div class="value">3</div></article><article class="card stat"><div class="label">${t('Scheduled', 'Dijadual')}</div><div class="value">4</div></article><article class="card stat accent"><div class="label">${t('Passed this month', 'Lulus bulan ini')}</div><div class="value">2</div></article><article class="card stat"><div class="label">${t('Failed → retake', 'Gagal → ulang')}</div><div class="value">1</div></article></div>`
    + `<div class="split wide-right"><section class="card"><div class="card-title"><h2>${t('Learners in this stage', 'Pelajar di peringkat ini')}</h2><div class="actions"><input id="search" type="search" ${ph('Search learner', 'Cari pelajar')} ${aria('Search learner', 'Cari pelajar')} style="width:190px"></div></div>${tableHtml([t('Learner', 'Pelajar'), t('Class', 'Kelas'), t('Test', 'Ujian'), t('Date', 'Tarikh'), t('Score', 'Markah'), t('Result', 'Keputusan'), ''], rows)}</section>`
    + `<section class="stack"><div class="card"><div class="card-title"><h2>${t('Pass marks', 'Markah lulus')}</h2></div><div class="breakdown"><span>${t('Car or motorcycle', 'Kereta atau motosikal')}</span><strong>42 / 50</strong><span>${t('Combined test', 'Ujian gabungan')}</span><strong>56 / 70</strong></div><p class="small muted" style="margin-top:14px">${t('Source: JPJ KPP Gabungan FAQ and handbook. The result is calculated from the score; it is never typed.', 'Sumber: FAQ dan buku panduan KPP Gabungan JPJ. Keputusan dikira daripada markah; tidak ditaip.')}</p></div><div class="card"><div class="card-title"><h2>${t('Moving on', 'Seterusnya')}</h2></div><ul class="plain-list rules"><li>${t('Pass → LDL issued', 'Lulus → LDL dikeluarkan')}</li><li>${t('Fail → Retake, with the reason and next attempt', 'Gagal → Ulang Ujian, dengan sebab dan percubaan seterusnya')}</li><li>${t('Evidence and a reason are required, and audited', 'Bukti dan sebab diperlukan, dan diaudit')}</li></ul></div></section></div>`;
  const result = drawer('drawer-result', t('Record test result', 'Rekod keputusan ujian'), t('The result is worked out from the pass mark for the test type.', 'Keputusan dikira daripada markah lulus bagi jenis ujian.'),
    field('Learner', 'Pelajar', input('Mei Tan', 'id="ct-learner" readonly'), '', 'readonly') +
    `<div class="field-grid">${field('Test date', 'Tarikh ujian', input('2026-11-29', 'type="date"'))}${field('Test type', 'Jenis ujian', `<select id="ct-type"><option value="42/50" data-en="Car or motorcycle · 50 questions" data-bm="Kereta atau motosikal · 50 soalan">Car or motorcycle · 50 questions</option><option value="56/70" data-en="Combined · 70 questions" data-bm="Gabungan · 70 soalan">Combined · 70 questions</option></select>`)}${field('Score', 'Markah', input('', 'id="ct-score" type="number" min="0" max="70" inputmode="numeric"'))}${field('Result (calculated)', 'Keputusan (dikira)', input('', 'id="ct-result" readonly'), '', 'readonly')}</div>` +
    `<div id="ct-note" class="notice error" hidden>${t('A fail moves the learner to Retake. Add the reason below.', 'Kegagalan memindahkan pelajar ke Ulang Ujian. Tambah sebab di bawah.')}</div>` +
    field('Evidence', 'Bukti', input('', ph('Result slip reference', 'Rujukan slip keputusan')), t('Required. Attach or reference the result slip.', 'Wajib. Lampirkan atau rujuk slip keputusan.')) +
    field('Note', 'Nota', `<textarea rows="2"></textarea>`),
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Save result', 'Simpan keputusan', '', 'data-toast data-close-after="1"'));
  layout('pipeline-stage-computer-test', 'KPP01 computer test', 'pipeline', body + result);
}

// ===== 3. Payments =====
{
  const stageChip = (kind, amt, when = '') => {
    const m = {
      paid: chip('Paid', 'Dibayar', 'dark'), due: chip(`Due ${when}`, `Perlu dibayar ${when.replace('Dec', 'Dis')}`, 'yellow'),
      notdue: chip('Not due', 'Belum tiba', 'plain'), policy: chip('Awaiting policy', 'Menunggu dasar', 'orange'), rev: chip('Reversed', 'Dibatalkan', 'reversed')
    };
    return `${m[kind]}<small class="amount">${rm(amt)}</small>`;
  };
  // [name, class, total, stage amount, [s1,s2,s3], balance, filter]
  const L = [
    ['Aina Rahman', 'DA', 3780, 1260, [['paid'], ['due', '3 Dec'], ['notdue']], 2520, 'due'],
    ['Daniel Lim', 'B2', 864, 288, [['paid'], ['paid'], ['due', '30 Nov']], 288, 'due'],
    ['Mei Tan', 'DA', 3780, 1260, [['paid'], ['policy'], ['notdue']], 2520, 'policy'],
    ['Arif Hassan', 'DA', 3780, 1260, [['paid'], ['paid'], ['paid']], 0, 'settled'],
    ['Priya Devi', 'DA', 3780, 1260, [['paid'], ['paid'], ['policy']], 1260, 'policy'],
    ['Adam Iskandar', 'B Full', 1404, 468, [['paid'], ['notdue'], ['notdue']], 936, 'open'],
    ['Hakim Zulkifli', 'DA', 3780, 1260, [['rev'], ['notdue'], ['notdue']], 3780, 'due'],
    ['Lena Wong', 'B2', 864, 288, [['due', '1 Dec'], ['notdue'], ['notdue']], 864, 'due']
  ];
  const rows = L.map(([n, c, tot, amt, st, bal, f]) => {
    const dueIdx = st.findIndex(s => s[0] === 'due' || s[0] === 'rev');
    const payBtn = dueIdx >= 0 ? btn('Record payment', 'Rekod bayaran', 'small', `data-open="drawer-pay" data-set='{"pay-learner":"${n} · ${c}","pay-stage":"${dueIdx + 1}","pay-amount":"${rm(amt)}.00"}'`) : '';
    return `<tr data-name="${n.toLowerCase()}" data-status="${f}"><td>${person(n, c)}</td><td class="amount">${rm(tot)}</td>${st.map(s => `<td>${stageChip(s[0], amt, s[1])}</td>`).join('')}<td class="amount"><strong>${rm(bal)}</strong></td><td><div class="table-actions">${payBtn}${btn('Ledger', 'Lejar', 'secondary small', `data-open="drawer-ledger" data-set='{"lg-name":"${n}"}'`)}</div></td></tr>`;
  });
  const body = heading(t('Money', 'Wang'), t('Payments', 'Bayaran'),
    t('Exact stage amounts only. Every payment and reversal is kept in the ledger.', 'Jumlah peringkat yang tepat sahaja. Setiap bayaran dan pembatalan disimpan dalam lejar.'),
    btn('Export ledger', 'Eksport lejar', 'secondary', 'data-toast') + btn('Record payment', 'Rekod bayaran', '', 'data-open="drawer-pay"'))
    + `<div class="stats"><article class="card stat accent"><div class="label">${t('Collected · 22–28 Nov', 'Dikutip · 22–28 Nov')}</div><div class="value">RM54,000</div><div class="sub">${t('net of reversals', 'bersih selepas pembatalan')}</div></article><article class="card stat"><div class="label">${t('Outstanding', 'Tertunggak')}</div><div class="value">RM18,900</div><div class="sub">15 ${t('learners with a balance', 'pelajar ada baki')}</div></article><article class="card stat"><div class="label">${t('Due this week', 'Perlu dibayar minggu ini')}</div><div class="value">RM3,096</div><div class="sub">4 ${t('stage payments', 'bayaran peringkat')}</div></article><article class="card stat"><div class="label">${t('Awaiting stage policy', 'Menunggu dasar peringkat')}</div><div class="value">RM2,520</div><div class="sub">2 ${t('stage payments · Metro to confirm', 'bayaran peringkat · Metro perlu sahkan')}</div></article></div>`
    + `<section class="card"><div class="toolbar" style="margin-bottom:18px"><div class="tabs plain" data-filters style="margin:0"><button type="button" class="active" data-filter="all">${t('All', 'Semua')}<em>8</em></button><button type="button" data-filter="due">${t('Due', 'Perlu bayar')}<em>4</em></button><button type="button" data-filter="policy">${t('Awaiting policy', 'Menunggu dasar')}<em>2</em></button><button type="button" data-filter="open">${t('Open', 'Terbuka')}<em>1</em></button><button type="button" data-filter="settled">${t('Settled', 'Selesai')}<em>1</em></button></div><div class="actions"><input id="search" type="search" ${ph('Search learner', 'Cari pelajar')} ${aria('Search learner', 'Cari pelajar')} style="width:200px"><label class="control">${t('Class', 'Kelas')} <select ${aria('Class', 'Kelas')}>${opt('All', 'Semua')}<option>DA</option><option>B2</option><option>B Full</option></select></label></div></div>${tableHtml([t('Learner', 'Pelajar'), t('Package + 8% SST', 'Pakej + 8% SST'), t('Stage 1', 'Peringkat 1'), t('Stage 2', 'Peringkat 2'), t('Stage 3', 'Peringkat 3'), t('Balance', 'Baki'), ''], rows)}<p class="small muted" style="margin-top:14px">${t('DA RM3,500 + 8% SST = RM3,780. Equal thirds are placeholders; Metro confirms the real stages (TO_CONFIRM). Zero DriveJe fee.', 'DA RM3,500 + 8% SST = RM3,780. Sepertiga sama ialah pemegang tempat; Metro mengesahkan peringkat sebenar (TO_CONFIRM). Yuran DriveJe sifar.')}</p></section>`;
  const pay = drawer('drawer-pay', t('Record payment', 'Rekod bayaran'), t('The amount is the exact stage amount. It cannot be edited.', 'Jumlah ialah jumlah peringkat yang tepat. Tidak boleh diubah.'),
    field('Learner', 'Pelajar', input('Aina Rahman · DA', 'id="pay-learner" readonly'), '', 'readonly') +
    field('Stage', 'Peringkat', `<select id="pay-stage"><option value="1" data-amount="RM1,260.00" data-en="Stage 1" data-bm="Peringkat 1">Stage 1</option><option value="2" selected data-amount="RM1,260.00" data-en="Stage 2" data-bm="Peringkat 2">Stage 2</option><option value="3" data-amount="RM1,260.00" data-en="Stage 3" data-bm="Peringkat 3">Stage 3</option></select>`) +
    `<div class="amount-box"><div class="small muted">${t('Exact amount', 'Jumlah tepat')}</div><div class="big amount"><input id="pay-amount" value="RM1,260.00" readonly style="border:0;background:none;font:inherit;padding:0;width:100%" ${aria('Exact amount', 'Jumlah tepat')}></div><div class="lock small muted" style="margin-top:6px">🔒 ${t('Part-payments are not accepted. Includes 8% SST.', 'Bayaran separa tidak diterima. Termasuk SST 8%.')}</div></div>` +
    `<div class="field-grid">${field('Method', 'Kaedah', `<select>${opt('Cash', 'Tunai')}${opt('Bank transfer', 'Pindahan bank')}${opt('Card at counter', 'Kad di kaunter')}${opt('DuitNow QR', 'DuitNow QR')}</select>`)}${field('Date received', 'Tarikh diterima', input('2026-11-28', 'type="date"'))}</div>` +
    field('Reference', 'Rujukan', input('', ph('Receipt or transfer reference', 'Rujukan resit atau pindahan')), t('Required for transfers and cards.', 'Wajib untuk pindahan dan kad.')),
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Record payment', 'Rekod bayaran', '', 'data-toast data-close-after="1"'));
  const ledger = drawer('drawer-ledger', `${t('Ledger', 'Lejar')} · <span id="lg-name">Adam Iskandar</span>`, t('Entries are never edited or deleted. A mistake is reversed with a reason.', 'Catatan tidak pernah disunting atau dipadam. Kesilapan dibatalkan dengan sebab.'),
    `<ul class="ledger"><li class="void"><div class="row spread"><strong>${t('Stage 1 payment', 'Bayaran peringkat 1')}</strong><span class="amt">RM468.00</span></div><div class="row">${chip('Reversed', 'Dibatalkan', 'reversed')}<span class="small muted">12 Nov · ${t('Bank transfer', 'Pindahan bank')}</span></div></li>` +
    `<li class="rev"><div class="row spread"><strong>${t('Reversal', 'Pembatalan')}</strong><span class="amt">−RM468.00</span></div><div class="small">${t('Reason: paid under the wrong learner', 'Sebab: dibayar atas pelajar yang salah')}</div><div class="small muted">14 Nov · Sofia Noor · ${t('reverses the 12 Nov payment', 'membatalkan bayaran 12 Nov')}</div></li>` +
    `<li><div class="row spread"><strong>${t('Stage 1 payment', 'Bayaran peringkat 1')}</strong><span class="amt">RM468.00</span></div><div class="row">${chip('Paid', 'Dibayar', 'dark')}<span class="small muted">14 Nov · ${t('Cash', 'Tunai')} · ${t('Receipt', 'Resit')} 0412</span></div><div>${btn('Reverse', 'Batalkan', 'danger small', 'data-toggle="reverse-panel"')}</div></li></ul>` +
    `<div id="reverse-panel" class="card" hidden>${field('Reason for reversal', 'Sebab pembatalan', `<select>${opt('Paid under the wrong learner', 'Dibayar atas pelajar yang salah')}${opt('Duplicate entry', 'Catatan berganda')}${opt('Payment bounced or refunded', 'Bayaran dipulangkan')}${opt('Wrong amount recorded', 'Jumlah salah direkodkan')}</select>`)}<div class="actions" style="margin-top:14px">${btn('Cancel', 'Batal', 'secondary small', 'data-toggle="reverse-panel"')}${btn('Reverse payment', 'Batalkan bayaran', 'danger solid small', 'data-toast data-close-after="1"')}</div></div>` +
    `<div class="key-value"><span>${t('Net received', 'Diterima bersih')}</span><strong class="amount">RM468.00</strong><span>${t('Package total', 'Jumlah pakej')}</span><strong class="amount">RM1,404.00</strong><span>${t('Balance', 'Baki')}</span><strong class="amount">RM936.00</strong></div>`,
    btn('Close', 'Tutup', 'secondary', 'data-close'));
  layout('payments', 'Payments', 'payments', body + pay + ledger);
}

// ===== 4. Export =====
{
  const profiles = [
    ['DriveJe Standard (XLSX)', 'DriveJe Standard (XLSX)', 'Every column as text. Recommended.', 'Setiap lajur sebagai teks. Disyorkan.', 'dark', 'v2 · approved', 'v2 · diluluskan', true],
    ['DriveJe Standard (CSV, UTF-8)', 'DriveJe Standard (CSV, UTF-8)', 'UTF-8 with BOM. Import as text.', 'UTF-8 dengan BOM. Import sebagai teks.', 'dark', 'v2 · approved', 'v2 · diluluskan', false],
    ['Registration sheet (PDF)', 'Helaian pendaftaran (PDF)', 'One page per learner, for paper files.', 'Satu halaman setiap pelajar, untuk fail kertas.', 'dark', 'v1 · approved', 'v1 · diluluskan', false],
    ['MyDiims (draft)', 'MyDiims (draf)', 'Needs Metro’s sample file before use.', 'Perlu fail sampel Metro sebelum digunakan.', 'orange', 'Draft · TO_CONFIRM', 'Draf · TO_CONFIRM', false]
  ].map(([en, bm, dEn, dBm, st, vEn, vBm, sel]) => `<button type="button" class="profile" role="radio" aria-checked="${sel}" data-press-group="profile"><div class="row spread"><strong>${t(en, bm)}</strong></div><p>${t(dEn, dBm)}</p>${chip(vEn, vBm, st)}</button>`).join('');
  const queue = [
    ['Aina Rahman', 'DA', 'KPP01 theory', 'KPP01 teori', 'ready', 'Ready', 'Sedia', 'dark', ''],
    ['Daniel Lim', 'B2', 'KPP01 theory', 'KPP01 teori', 'ready', 'Ready', 'Sedia', 'dark', ''],
    ['Mei Tan', 'DA', 'Computer test', 'Ujian komputer', 'ready', 'Ready', 'Sedia', 'dark', ''],
    ['Hakim Zulkifli', 'DA', 'Registered', 'Didaftarkan', 'fix', 'Needs fixing', 'Perlu dibetulkan', 'red', 'State “Pulau Pinang” has no value map'],
    ['Priya Devi', 'DA', 'KPP02 · Circuit', 'KPP02 · Litar', 'changed', 'Changed since export', 'Berubah sejak eksport', 'blue', 'Phone changed 27 Nov'],
    ['Arif Hassan', 'DA', 'LDL issued', 'LDL dikeluarkan', 'exported', 'Exported · imported OK', 'Dieksport · diimport OK', 'plain', 'Batch B-0006']
  ].map(([n, c, sEn, sBm, f, stEn, stBm, ty, issue], i) => `<tr data-status="${f}" data-name="${n.toLowerCase()}"><td><input type="checkbox" ${f === 'ready' ? 'checked' : ''} ${f === 'fix' ? 'disabled' : ''} ${aria('Select ' + n, 'Pilih ' + n)}></td><td>${person(n, `<span class="id">DJ-L-0001${42 + i}</span>`)}</td><td>${c}</td><td>${t(sEn, sBm)}</td><td>${chip(stEn, stBm, ty)}${issue ? `<small>${issue}</small>` : ''}</td><td><div class="table-actions">${f === 'fix' ? btn('Fix mapping', 'Betulkan pemetaan', 'small', 'data-open="drawer-map"') : btn('Review', 'Semak', 'secondary small', 'data-toast')}</div></td></tr>`);
  const cols = [
    ['Learner ref', 'Rujukan pelajar', 'DJ-L-000142', 'DJ-L-000143', 'DJ-L-000144', 'Text cell', 'Sel teks'],
    ['Full name', 'Nama penuh', 'AINA BINTI RAHMAN', 'DANIEL LIM WEI JIE', 'HAKIM BIN ZULKIFLI', 'UPPERCASE', 'HURUF BESAR'],
    ['Date of birth', 'Tarikh lahir', '14/03/2001', '02/11/1999', '30/01/2003', 'Format DD/MM/YYYY', 'Format DD/MM/YYYY'],
    ['Phone', 'Telefon', '+60 12-000 0142', '+60 12-000 0143', '+60 12-000 0144', 'E.164 with spaces', 'E.164 dengan ruang'],
    ['Postcode', 'Poskod', '47100', '08000', '01000', 'Text cell (keeps leading 0)', 'Sel teks (kekalkan 0)'],
    ['State', 'Negeri', 'SEL', 'KDH', 'PLS', 'Map: Selangor → SEL', 'Peta: Selangor → SEL'],
    ['Licence class', 'Kelas lesen', 'D (Auto)', 'B2', 'D (Auto)', 'Map: DA → D (Auto)', 'Peta: DA → D (Auto)'],
    ['Stage', 'Peringkat', 'KPP01 theory', 'KPP01 theory', 'Registered', 'As is', 'Seperti asal']
  ];
  const preview = `<div class="table-wrap"><table class="preview-table"><thead><tr>${cols.map(c => `<th>${t(c[0], c[1])}<span class="xf">${t(c[5], c[6])}</span></th>`).join('')}</tr></thead><tbody>${[2, 3, 4].map(k => `<tr>${cols.map(c => `<td class="t">${c[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const history = tableHtml([t('Batch', 'Kumpulan'), t('Date', 'Tarikh'), t('Profile', 'Profil'), t('Rows', 'Baris'), t('Status', 'Status'), ''], [
    `<tr><td><span class="id">B-0007</span></td><td>28 Nov</td><td>DriveJe Standard (XLSX) v2</td><td>12</td><td>${chip('Waiting for office confirmation', 'Menunggu pengesahan pejabat', 'yellow')}</td><td><div class="table-actions">${btn('Mark imported OK', 'Tandakan diimport OK', 'small', 'data-toast')}${btn('Upload import result', 'Muat naik keputusan import', 'secondary small', 'data-toast')}</div></td></tr>`,
    `<tr><td><span class="id">B-0006</span></td><td>21 Nov</td><td>DriveJe Standard (XLSX) v2</td><td>9</td><td>${chip('Imported OK', 'Diimport OK', 'dark')}</td><td></td></tr>`]);
  const aiRows = [
    ['Nama Penuh', 'AHMAD BIN ABU', 'Full name', 'Nama penuh', 'UPPERCASE', 'HURUF BESAR', 97, ''],
    ['No. KP', '000000-00-0000', 'Document number', 'Nombor dokumen', 'With dashes', 'Dengan sengkang', 94, 'sens'],
    ['Tarikh Lahir', '01/01/2000', 'Date of birth', 'Tarikh lahir', 'DD/MM/YYYY', 'DD/MM/YYYY', 96, ''],
    ['Jantina', 'L', 'Gender', 'Jantina', 'M → L, F → P', 'M → L, F → P', 88, 'mid'],
    ['No. Telefon', '0123456789', 'Phone', 'Telefon', 'Local 01x format', 'Format tempatan 01x', 82, 'mid'],
    ['Poskod', '00000', 'Postcode', 'Poskod', 'Text cell', 'Sel teks', 99, ''],
    ['Negeri', 'SEL', 'State', 'Negeri', 'Map: Selangor → SEL', 'Peta: Selangor → SEL', 71, 'mid'],
    ['Kelas', 'D', 'Licence class', 'Kelas lesen', 'Map: DA → D', 'Peta: DA → D', 63, 'low'],
    ['Kod Cawangan', 'X1', '—', '—', '—', '—', 0, 'none']
  ].map(([h, ex, fEn, fBm, xEn, xBm, c, flag]) => `<tr><td><strong>${h}</strong></td><td class="data-number">${ex}</td><td>${flag === 'none' ? chip('Can’t map', 'Tidak dapat dipetakan', 'red') : `<select ${aria('Standard field', 'Medan standard')}>${opt(fEn, fBm)}</select>`}${flag === 'sens' ? `<small>${t('Sensitive. Needs admin, a reason and an audit entry.', 'Sensitif. Perlukan pentadbir, sebab dan rekod audit.')}</small>` : ''}</td><td>${flag === 'none' ? '—' : t(xEn, xBm)}</td><td>${flag === 'none' ? chip('No match', 'Tiada padanan', 'red') : `<span class="conf ${flag === 'mid' ? 'mid' : flag === 'low' ? 'low' : ''}"><i><b style="width:${c}%"></b></i>${c}% ${c >= 90 ? t('High', 'Tinggi') : c >= 70 ? t('Medium', 'Sederhana') : t('Low', 'Rendah')}</span>`}</td><td><div class="table-actions">${flag === 'none' ? btn('Leave out', 'Tinggalkan', 'secondary small') : btn('Edit', 'Sunting', 'secondary small')}</div></td></tr>`);
  const ai = drawer('drawer-new', t('New profile from a sample file', 'Profil baharu daripada fail sampel'), t('AI suggests a mapping once, now. Exports never use AI.', 'AI mencadangkan pemetaan sekali, sekarang. Eksport tidak pernah menggunakan AI.'),
    `<div class="stepper"><span class="done"></span><span class="done"></span><span></span></div><div class="row spread small"><strong>${t('Step 2 of 3 · Review suggestions', 'Langkah 2 daripada 3 · Semak cadangan')}</strong>${btn('Replace sample file', 'Ganti fail sampel', 'secondary small')}</div>` +
    `<div class="notice"><strong>${t('Before you upload', 'Sebelum memuat naik')}</strong>${t('Use a template or sample with blank or fake IC numbers. DriveJe never sends real learner data to the AI provider. You approve every mapping.', 'Gunakan templat atau sampel dengan nombor IC kosong atau palsu. DriveJe tidak pernah menghantar data pelajar sebenar kepada penyedia AI. Anda meluluskan setiap pemetaan.')}</div>` +
    `<div class="sample"><strong>mydiims-sample-fake.xlsx</strong> · 9 ${t('columns', 'lajur')} · 3 ${t('example rows', 'baris contoh')} · ${t('header on row 1', 'pengepala pada baris 1')}</div>` +
    tableHtml([t('Sample header', 'Pengepala sampel'), t('Example', 'Contoh'), t('Suggested DriveJe field', 'Medan DriveJe dicadangkan'), t('Transform', 'Transformasi'), t('Confidence', 'Keyakinan'), ''], aiRows) +
    `<p class="small muted">${t('6 high or medium · 1 low · 1 unmapped. Check every row that is not High.', '6 tinggi atau sederhana · 1 rendah · 1 tidak dipetakan. Semak setiap baris yang bukan Tinggi.')}</p>` +
    `<label class="control"><input type="checkbox" id="reviewed"> ${t('I reviewed every mapping and the sample rows', 'Saya telah menyemak setiap pemetaan dan baris sampel')}</label>` +
    `<p class="small muted">${t('Saving creates a new version. Run a test import with fake data before first real use.', 'Menyimpan mencipta versi baharu. Jalankan import ujian dengan data palsu sebelum penggunaan sebenar.')}</p>`,
    btn('Cancel', 'Batal', 'secondary', 'data-close') + `<button type="button" class="btn" id="approve-map" disabled data-toast data-close-after="1">${t('Approve and save as v1', 'Luluskan dan simpan sebagai v1')}</button>`, true);
  const sens = drawer('drawer-sensitive', t('Include the identity number?', 'Sertakan nombor identiti?'), t('Off by default. This adds IC numbers to the file.', 'Dimatikan secara lalai. Ini menambah nombor IC pada fail.'),
    `<div class="notice error"><strong>${t('Restricted', 'Terhad')}</strong>${t('Needs the administrator role and a recent sign-in. The file is a short-lived download and is never emailed by DriveJe.', 'Perlukan peranan pentadbir dan log masuk terkini. Fail ialah muat turun jangka pendek dan tidak pernah dihantar e-mel oleh DriveJe.')}</div>` +
    field('Reason', 'Sebab', `<select>${opt('Vendor import requires it', 'Import vendor memerlukannya')}${opt('JPJ submission', 'Penyerahan JPJ')}${opt('Other (explain)', 'Lain-lain (jelaskan)')}</select>`) + `<label class="control"><input type="checkbox"> ${t('Protect the XLSX with a password', 'Lindungi XLSX dengan kata laluan')}</label>`,
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Include and audit', 'Sertakan dan audit', 'danger solid', 'data-toast data-close-after="1"'));
  const mapDrawer = drawer('drawer-map', t('Add a value map', 'Tambah peta nilai'), t('Unmapped values block the batch so a wrong code never reaches the vendor.', 'Nilai tidak dipetakan menyekat kumpulan supaya kod salah tidak sampai kepada vendor.'),
    `<div class="field-grid">${field('State in DriveJe', 'Negeri dalam DriveJe', input('Pulau Pinang', 'readonly'), '', 'readonly')}${field('Code in the import file', 'Kod dalam fail import', input('PNG'))}</div>`,
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Save new profile version', 'Simpan versi profil baharu', '', 'data-toast data-close-after="1"'));
  const body = heading(t('Management system', 'Sistem pengurusan'), t('Export', 'Eksport'),
    t('DriveJe defines the standard. Pick a profile and DriveJe maps it to your system.', 'DriveJe menentukan standard. Pilih profil dan DriveJe memetakannya ke sistem anda.'),
    btn('New profile from sample file', 'Profil baharu daripada fail sampel', 'secondary', 'data-open="drawer-new"') + btn('Generate file', 'Jana fail', '', 'data-toast'))
    + `<section class="card"><div class="card-title"><h2>${t('Export profile', 'Profil eksport')}</h2><small>${t('Per school, versioned', 'Setiap sekolah, berversi')}</small></div><div class="profiles" role="radiogroup" ${aria('Export profile', 'Profil eksport')}>${profiles}</div></section>`
    + `<div class="grid two section"><section class="card"><div class="card-title"><h2>${t('Queue', 'Giliran')}</h2><div class="actions"><input id="search" type="search" ${ph('Search learner', 'Cari pelajar')} ${aria('Search learner', 'Cari pelajar')} style="width:180px"></div></div><div class="tabs" data-filters><button type="button" class="active" data-filter="all">${t('All', 'Semua')}<em>6</em></button><button type="button" data-filter="ready">${t('Ready', 'Sedia')}<em>3</em></button><button type="button" data-filter="fix">${t('Needs fixing', 'Perlu dibetulkan')}<em>1</em></button><button type="button" data-filter="changed">${t('Changed since export', 'Berubah sejak eksport')}<em>1</em></button><button type="button" data-filter="exported">${t('Exported', 'Dieksport')}<em>1</em></button></div>${tableHtml(['', t('Learner', 'Pelajar'), t('Class', 'Kelas'), t('Stage', 'Peringkat'), t('Status', 'Status'), ''], queue)}</section>`
    + `<section class="stack"><div class="card"><div class="card-title"><h2>${t('Guards for this file', 'Kawalan untuk fail ini')}</h2></div><ul class="check-list"><li><span class="mark">✓</span><span>${t('All cells are text, so IC, postcode and 01x phones keep their zeros', 'Semua sel ialah teks, jadi IC, poskod dan telefon 01x kekal sifar')}</span></li><li><span class="mark">✓</span><span>${t('Dates are DD/MM/YYYY, shown in the preview', 'Tarikh ialah DD/MM/YYYY, ditunjukkan dalam pratonton')}</span></li><li><span class="mark">✓</span><span>${t('Values starting with = + - @ are escaped', 'Nilai bermula dengan = + - @ dilepaskan')}</span></li><li><span class="mark bad">!</span><span>${t('1 learner has an unmapped state. The batch stays blocked until fixed.', '1 pelajar mempunyai negeri tidak dipetakan. Kumpulan kekal disekat sehingga dibetulkan.')}</span></li><li><span class="mark">✓</span><span>${t('Header check: matches the approved sample (12 Nov)', 'Semakan pengepala: sepadan dengan sampel diluluskan (12 Nov)')}</span></li><li><span class="mark wait">–</span><span>${t('Identity number: off', 'Nombor identiti: mati')}</span></li></ul><div style="margin-top:16px">${btn('Include identity number…', 'Sertakan nombor identiti…', 'secondary small', 'id="sens"')}</div></div></section></div>`
    + `<section class="card section"><div class="card-title"><h2>${t('Preview · 3 sample rows', 'Pratonton · 3 baris sampel')}</h2><small>${t('Columns, transforms and output, exactly as exported', 'Lajur, transformasi dan output, tepat seperti dieksport')}</small></div>${preview}<div style="margin-top:14px">${btn('Show all 22 columns', 'Tunjuk semua 22 lajur', 'secondary small', 'data-toast')}</div></section>`
    + `<section class="card section"><div class="card-title"><h2>${t('Batch history', 'Sejarah kumpulan')}</h2><small>${t('Unconfirmed batches stay visible', 'Kumpulan belum disahkan kekal kelihatan')}</small></div>${history}</section>`;
  layout('export', 'Export', 'export', body + ai + sens + mapDrawer);
}

// ===== 5. Settings: staff + vehicles =====
const settingsTabs = active => `<div class="tabs" ${aria('Settings sections', 'Bahagian tetapan')}>${[['School profile', 'Profil sekolah', 'settings.html', 'profile'], ['Packages', 'Pakej', 'settings.html', 'packages'], ['Staff', 'Kakitangan', 'settings-staff.html', 'staff'], ['Vehicles', 'Kenderaan', 'settings-vehicles.html', 'vehicles'], ['Hours', 'Waktu', 'settings.html', 'hours'], ['Registration form', 'Borang pendaftaran', 'settings.html', 'reg']].map(([en, bm, href, k]) => `<a href="${href}" class="${k === active ? 'active' : ''}" ${k === active ? 'aria-current="page"' : ''}>${t(en, bm)}</a>`).join('')}</div>`;
{
  const staff = [
    ['Sofia Noor', 'ST-0001', 'Administrator', 'Pentadbir', 'dark', 'Active', 'Aktif', 'dark', '—'],
    ['Nurul Huda', 'ST-0002', 'Office', 'Pejabat', 'yellow', 'Active', 'Aktif', 'dark', '—'],
    ['Amir Hakim', 'ST-0003', 'Instructor', 'Pengajar', 'blue', 'Active', 'Aktif', 'dark', 'WXY 1234'],
    ['Lim Wei Jun', 'ST-0004', 'Instructor', 'Pengajar', 'blue', 'Active', 'Aktif', 'dark', 'WQB 2210'],
    ['Kumar Raj', 'ST-0005', 'Instructor', 'Pengajar', 'blue', 'Invited', 'Dijemput', 'yellow', '—']
  ].map(([n, id, rEn, rBm, rt, sEn, sBm, st, v]) => `<tr data-name="${n.toLowerCase()}"><td>${person(n)}</td><td><span class="id" title="Generated by DriveJe">${id}</span></td><td>${chip(rEn, rBm, rt)}</td><td>${v}</td><td>${chip(sEn, sBm, st)}</td><td><div class="table-actions">${btn('Edit', 'Sunting', 'secondary small', `data-open="drawer-staff"`)}${sEn === 'Invited' ? btn('Resend invite', 'Hantar semula jemputan', 'secondary small', 'data-toast') : ''}${btn('Deactivate', 'Nyahaktif', 'danger small', 'data-toast')}</div></td></tr>`);
  const body = heading(t('Settings', 'Tetapan'), t('Staff', 'Kakitangan'), t('Who can sign in to this school, and what they can see.', 'Siapa boleh log masuk ke sekolah ini, dan apa yang boleh mereka lihat.'), btn('Invite staff', 'Jemput kakitangan', '', 'data-open="drawer-staff"'))
    + settingsTabs('staff')
    + `<div class="split wide-right"><section class="card"><div class="card-title"><h2>${t('Team', 'Pasukan')} · 5</h2><div class="actions"><input id="search" type="search" ${ph('Search staff', 'Cari kakitangan')} ${aria('Search staff', 'Cari kakitangan')} style="width:190px"></div></div>${tableHtml([t('Name', 'Nama'), t('Staff ID', 'ID kakitangan'), t('Role', 'Peranan'), t('Vehicle', 'Kenderaan'), t('Status', 'Status'), ''], staff)}<p class="small muted" style="margin-top:14px">${t('Staff IDs are created by DriveJe when you save. They cannot be typed.', 'ID kakitangan dicipta oleh DriveJe apabila anda simpan. Tidak boleh ditaip.')}</p></section>`
    + `<section class="card"><div class="card-title"><h2>${t('What each role sees', 'Apa yang dilihat setiap peranan')}</h2></div>${tableHtml([t('Role', 'Peranan'), t('Amounts', 'Jumlah'), t('IC numbers', 'Nombor IC')], [`<tr><td>${t('Administrator', 'Pentadbir')}</td><td>${t('Yes', 'Ya')}</td><td>${t('Audited reveal', 'Dedah diaudit')}</td></tr>`, `<tr><td>${t('Office', 'Pejabat')}</td><td>${t('Yes', 'Ya')}</td><td>${t('Masked', 'Disembunyi')}</td></tr>`, `<tr><td>${t('Instructor', 'Pengajar')}</td><td>${t('Never', 'Tidak pernah')}</td><td>${t('Never', 'Tidak pernah')}</td></tr>`])}</section></div>`;
  const dr = drawer('drawer-staff', t('Invite staff', 'Jemput kakitangan'), t('They get an email link. Access is limited to this school.', 'Mereka menerima pautan e-mel. Akses terhad kepada sekolah ini.'),
    field('Full name', 'Nama penuh', input('', ph('Name as they use it', 'Nama seperti yang digunakan'))) + field('Email', 'E-mel', input('', 'type="email"')) +
    field('Role', 'Peranan', `<select>${opt('Office', 'Pejabat')}${opt('Instructor', 'Pengajar')}${opt('Administrator', 'Pentadbir')}</select>`) +
    field('Staff ID', 'ID kakitangan', input('Created when you save', 'readonly'), '', 'readonly') +
    field('Assigned vehicle', 'Kenderaan ditetapkan', `<select>${opt('None', 'Tiada')}<option>WXY 1234</option><option>WQB 2210</option></select>`, t('Instructors only.', 'Pengajar sahaja.')),
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Send invite', 'Hantar jemputan', '', 'data-toast data-close-after="1"'));
  layout('settings-staff', 'Settings · Staff', 'settings', body + dr);
}
{
  const veh = [
    ['VH-0001', 'WXY 1234', 'Perodua Axia · Auto', 'Perodua Axia · Auto', 'DA', 'Amir Hakim', '12 Dec', 'Active', 'Aktif', 'dark'],
    ['VH-0002', 'WQB 2210', 'Perodua Myvi · Auto', 'Perodua Myvi · Auto', 'DA', 'Lim Wei Jun', '3 Jan', 'Active', 'Aktif', 'dark'],
    ['VH-0003', 'VDN 905', 'Honda EX5 · Motorcycle', 'Honda EX5 · Motosikal', 'B2', 'Amir Hakim', '28 Nov', 'In service', 'Dalam servis', 'orange'],
    ['VH-0004', 'MCA 7781', 'Yamaha 135LC · Motorcycle', 'Yamaha 135LC · Motosikal', 'B Full', '—', '20 Dec', 'Active', 'Aktif', 'dark']
  ].map(([id, plate, tEn, tBm, cls, who, svc, sEn, sBm, st]) => `<tr data-name="${plate.toLowerCase()}"><td><span class="id">${id}</span></td><td><strong>${plate}</strong></td><td>${t(tEn, tBm)}</td><td>${cls}</td><td>${who}</td><td>${svc}</td><td>${chip(sEn, sBm, st)}</td><td><div class="table-actions">${btn('Edit', 'Sunting', 'secondary small', 'data-open="drawer-vehicle"')}${btn('Retire', 'Bersara', 'danger small', 'data-toast')}</div></td></tr>`);
  const body = heading(t('Settings', 'Tetapan'), t('Vehicles', 'Kenderaan'), t('The school’s training fleet. Instructors are assigned here.', 'Armada latihan sekolah. Pengajar ditetapkan di sini.'), btn('Add vehicle', 'Tambah kenderaan', '', 'data-open="drawer-vehicle"'))
    + settingsTabs('vehicles')
    + `<section class="card"><div class="card-title"><h2>${t('Fleet', 'Armada')} · 4</h2><div class="actions"><input id="search" type="search" ${ph('Search plate', 'Cari nombor plat')} ${aria('Search plate', 'Cari nombor plat')} style="width:190px"></div></div>${tableHtml([t('Vehicle ID', 'ID kenderaan'), t('Plate', 'Plat'), t('Type', 'Jenis'), t('Class', 'Kelas'), t('Instructor', 'Pengajar'), t('Next service', 'Servis seterusnya'), t('Status', 'Status'), ''], veh)}<p class="small muted" style="margin-top:14px">${t('Vehicle IDs are created by DriveJe when you save. Plates are fictional here.', 'ID kenderaan dicipta oleh DriveJe apabila anda simpan. Plat adalah rekaan di sini.')}</p></section>`;
  const dr = drawer('drawer-vehicle', t('Add vehicle', 'Tambah kenderaan'), t('The vehicle ID is created when you save.', 'ID kenderaan dicipta apabila anda simpan.'),
    field('Vehicle ID', 'ID kenderaan', input('Created when you save', 'readonly'), '', 'readonly') + field('Plate number', 'Nombor plat', input('', ph('e.g. WXY 1234', 'cth. WXY 1234'))) +
    `<div class="field-grid">${field('Type', 'Jenis', `<select>${opt('Car · Auto', 'Kereta · Auto')}${opt('Car · Manual', 'Kereta · Manual')}${opt('Motorcycle', 'Motosikal')}</select>`)}${field('Licence class', 'Kelas lesen', `<select><option>DA</option><option>D</option><option>B2</option><option>B Full</option></select>`)}</div>` +
    field('Instructor', 'Pengajar', `<select>${opt('Not assigned', 'Tidak ditetapkan')}<option>Amir Hakim</option><option>Lim Wei Jun</option></select>`) + field('Next service', 'Servis seterusnya', input('', 'type="date"')),
    btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Save vehicle', 'Simpan kenderaan', '', 'data-toast data-close-after="1"'));
  layout('settings-vehicles', 'Settings · Vehicles', 'settings', body + dr);
}

// ===== 6. Component sheet =====
{
  const sw = [['Paper', '#faf9f4'], ['Cream', '#fff8dd'], ['Yellow', '#ffde59'], ['Ink', '#000'], ['Muted', '#545454'], ['Error', '#9d3325']].map(([n, c]) => `<div class="swatch"><i style="background:${c}"></i><span><strong>${n}</strong><br>${c}</span></div>`).join('');
  const sec = (en, bm, noteEn, noteBm, inner) => `<section class="card"><div class="sheet"><div><h2>${t(en, bm)}</h2><p class="note">${t(noteEn, noteBm)}</p></div>${inner}</div></section>`;
  const body = heading(t('Component sheet', 'Helaian komponen'), t('One set of building blocks', 'Satu set blok binaan'), t('The shared set every portal page uses. Every action is a button. No underlined links. One language at a time.', 'Set kongsi yang digunakan setiap halaman portal. Setiap tindakan ialah butang. Tiada pautan bergaris bawah. Satu bahasa pada satu masa.'),
    `<div class="lang" role="group" ${aria('Language', 'Bahasa')}><button type="button" data-lang="en" aria-pressed="true">EN</button><button type="button" data-lang="bm" aria-pressed="false">BM</button></div>`)
    + `<div class="stack">`
    + sec('Language toggle', 'Togol bahasa', 'Top right of every page. Switches the whole interface; each string shows one language, from staffCopy.js.', 'Di kanan atas setiap halaman. Menukar seluruh antara muka; setiap teks menunjukkan satu bahasa, daripada staffCopy.js.', `<div class="demo-row"><div class="lang"><button type="button" data-lang="en" aria-pressed="true">EN</button><button type="button" data-lang="bm" aria-pressed="false">BM</button></div><span>${t('Try it: this whole page changes.', 'Cuba: seluruh halaman ini berubah.')}</span></div>`)
    + sec('Colour tokens', 'Token warna', 'Same tokens as the existing mockups. No new colours.', 'Token yang sama seperti mockup sedia ada. Tiada warna baharu.', `<div class="swatches">${sw}</div>`)
    + sec('Buttons', 'Butang', 'Primary, secondary, danger and icon. Back buttons replace breadcrumbs.', 'Utama, sekunder, bahaya dan ikon. Butang kembali menggantikan breadcrumb.', `<div class="demo-row">${btn('Primary', 'Utama')}${btn('Secondary', 'Sekunder', 'secondary')}${btn('Danger', 'Bahaya', 'danger')}${btn('Danger (confirm)', 'Bahaya (sahkan)', 'danger solid')}${btn('Disabled', 'Dilumpuhkan', '', 'disabled')}<button type="button" class="btn secondary icon" ${aria('Refresh', 'Muat semula')}>↻</button><button type="button" class="btn secondary icon" ${aria('Edit', 'Sunting')}>✎</button>${back('Back', 'Kembali', '#')}${btn('Small', 'Kecil', 'secondary small')}</div>`)
    + sec('Pill tabs', 'Tab pil', 'Page sections and queue filters. Counts sit inside the pill.', 'Bahagian halaman dan penapis giliran. Bilangan berada dalam pil.', `<div class="tabs plain" data-filters><button type="button" class="active" data-filter="all">${t('All', 'Semua')}<em>12</em></button><button type="button" data-filter="a">${t('Needs review', 'Perlu semakan')}<em>5</em></button><button type="button" data-filter="b">${t('Accepted', 'Diterima')}<em>3</em></button></div>`)
    + sec('Status chips', 'Cip status', 'Always a word, never colour alone.', 'Sentiasa perkataan, bukan warna sahaja.', `<div class="demo-row">${chip('Paid', 'Dibayar', 'dark')}${chip('Due 3 Dec', 'Perlu dibayar 3 Dis', 'yellow')}${chip('Not due', 'Belum tiba', 'plain')}${chip('Awaiting policy', 'Menunggu dasar', 'orange')}${chip('Changed since export', 'Berubah sejak eksport', 'blue')}${chip('Needs fixing', 'Perlu dibetulkan', 'red')}${chip('Reversed', 'Dibatalkan', 'reversed')}<span class="id">DJ-L-000142</span></div>`)
    + sec('Cards and stat cards', 'Kad dan kad statistik', 'Stat cards show a label, a value and one line of context. The accent card marks the main figure.', 'Kad statistik menunjukkan label, nilai dan satu baris konteks. Kad aksen menandakan angka utama.', `<div class="stats" style="margin:0"><article class="card stat accent"><div class="label">${t('Collected', 'Dikutip')}</div><div class="value">RM54,000</div><div class="sub">${t('net of reversals', 'bersih selepas pembatalan')}</div></article><article class="card stat"><div class="label">${t('Outstanding', 'Tertunggak')}</div><div class="value">RM18,900</div></article><article class="card stat"><div class="label">${t('Not tracked yet', 'Belum dijejak')}</div><div class="value">—</div><div class="sub">${t('We do not invent numbers', 'Kami tidak mereka angka')}</div></article><article class="card"><h3>${t('Plain card', 'Kad biasa')}</h3><p class="small muted" style="margin-top:6px">${t('Used for lists and forms.', 'Digunakan untuk senarai dan borang.')}</p></article></div>`)
    + sec('Table', 'Jadual', 'Header row, person cell, chips and right-aligned row buttons.', 'Baris pengepala, sel orang, cip dan butang baris di kanan.', tableHtml([t('Learner', 'Pelajar'), t('Class', 'Kelas'), t('Status', 'Status'), ''], [`<tr><td>${person('Aina Rahman', 'DJ-L-000142')}</td><td>DA</td><td>${chip('Paid', 'Dibayar', 'dark')}</td><td><div class="table-actions">${btn('Open', 'Buka', 'secondary small')}</div></td></tr>`, `<tr><td>${person('Daniel Lim', 'DJ-L-000143')}</td><td>B2</td><td>${chip('Due 30 Nov', 'Perlu dibayar 30 Nov', 'yellow')}</td><td><div class="table-actions">${btn('Open', 'Buka', 'secondary small')}</div></td></tr>`]))
    + sec('Fields', 'Medan', 'Label above, hint below. Read-only fields show generated values such as IDs and exact amounts.', 'Label di atas, petunjuk di bawah. Medan baca sahaja menunjukkan nilai dijana seperti ID dan jumlah tepat.', `<div class="field-grid">${field('Text', 'Teks', input('', ph('Type here', 'Taip di sini')), t('A hint sits here.', 'Petunjuk di sini.'))}${field('Select', 'Pilih', `<select>${opt('Option one', 'Pilihan satu')}${opt('Option two', 'Pilihan dua')}</select>`)}${field('Read-only (generated)', 'Baca sahaja (dijana)', input('Created when you save', 'readonly'), '', 'readonly')}${field('With an error', 'Dengan ralat', input('00000', ''), `<span class="err">${t('Enter a valid postcode.', 'Masukkan poskod yang sah.')}</span>`, 'error')}</div>`)
    + sec('Drawer and modal', 'Laci dan modal', 'Drawers hold record-payment, ledger, assign and similar tasks. Open one, then press Escape or Close.', 'Laci menyimpan tugas rekod bayaran, lejar, tetapan dan lain-lain. Buka satu, kemudian tekan Escape atau Tutup.', `<div class="demo-row">${btn('Open drawer', 'Buka laci', '', 'data-open="drawer-demo"')}</div>`)
    + sec('Empty and error states', 'Keadaan kosong dan ralat', 'Say what happened and give one next step. Never a blank panel.', 'Nyatakan apa yang berlaku dan beri satu langkah seterusnya. Jangan panel kosong.', `<div class="grid equal"><div class="card empty"><h3>${t('No learners in this stage', 'Tiada pelajar di peringkat ini')}</h3><p>${t('Learners appear here when they reach this stage.', 'Pelajar muncul di sini apabila sampai ke peringkat ini.')}</p>${btn('Back to pipeline', 'Kembali ke perkembangan', 'secondary')}</div><div class="notice error"><strong>${t('Could not load exports', 'Tidak dapat memuatkan eksport')}</strong>${t('Check your connection and try again. Nothing was changed.', 'Semak sambungan anda dan cuba lagi. Tiada apa diubah.')}<div style="margin-top:12px">${btn('Try again', 'Cuba lagi', 'secondary small')}</div></div></div>`)
    + `</div>`;
  const demo = drawer('drawer-demo', t('Drawer title', 'Tajuk laci'), t('A short line explaining the task.', 'Satu baris pendek menerangkan tugas.'), field('Field', 'Medan', input('', ph('Type here', 'Taip di sini'))) + `<div class="notice">${t('Drawers slide in from the right, trap focus and close with Escape.', 'Laci masuk dari kanan, mengunci fokus dan ditutup dengan Escape.')}</div>`, btn('Cancel', 'Batal', 'secondary', 'data-close') + btn('Save', 'Simpan', '', 'data-close'));
  layout('components', 'Components', 'settings', body + demo);
}

// ===== index.html: add a Revision 3 section (idempotent) =====
{
  const items = [
    ['pipeline-stage-kpp01.html', 'Pipeline · KPP01 stage', 'Weekly intakes, seats, assign and move, attendance.'],
    ['pipeline-stage-computer-test.html', 'Pipeline · computer test stage', 'Generic stage view with record result.'],
    ['payments.html', 'Payments', 'KPI cards, stage chips, record payment, ledger and reversals.'],
    ['export.html', 'Export (redo)', 'Profiles, queue, preview, new profile from a sample file.'],
    ['export.html#drawer-new', 'Export · new profile from sample', 'AI-suggested mapping with confidence and approval.'],
    ['settings-staff.html', 'Settings · Staff', 'Auto IDs, roles, no ID inputs.'],
    ['settings-vehicles.html', 'Settings · Vehicles', 'Auto IDs, fleet and instructors.'],
    ['components.html', 'Component sheet', 'Buttons, tabs, chips, cards, table, drawer, fields, states, EN/BM.']
  ];
  const thumb = (href, title, desc, i) => `<a class="thumb" href="${href}"><svg viewBox="0 0 340 160" role="img" aria-label="Screen thumbnail"><rect x="24" y="14" width="292" height="138" rx="9" fill="#fff" stroke="#d8d5c8"/><rect x="25" y="15" width="47" height="136" rx="8" fill="#fff8dd"/><rect x="31" y="48" width="35" height="12" rx="6" fill="#111"/><rect x="83" y="28" width="109" height="7" rx="3" fill="#222"/><rect x="84" y="48" width="47" height="34" rx="5" fill="#ffde59" stroke="#ddd"/><rect x="138" y="48" width="47" height="34" rx="5" fill="#faf9f4" stroke="#ddd"/><rect x="84" y="94" width="126" height="43" rx="5" fill="#faf9f4"/><rect x="220" y="94" width="73" height="43" rx="5" fill="#fff8dd"/></svg><div class="caption"><div class="eyebrow">R3 · ${String(i + 1).padStart(2, '0')}</div><h2>${title}</h2><p>${desc}</p></div></a>`;
  const block = `<!--r3-start--><section class="section"><div class="heading" style="margin-bottom:16px"><div><div class="eyebrow">Revision 03</div><h2 style="font-size:22px">Revision 3 screens</h2><p>Buttons only, one language at a time. Switch EN / BM on any page.</p></div></div><div class="contents">${items.map((x, i) => thumb(...x, i)).join('')}</div></section><!--r3-end-->`;
  let s = readFileSync(path.join(root, 'index.html'), 'utf8');
  s = s.replace(/<!--r3-start-->[\s\S]*?<!--r3-end-->/, '');
  s = s.replace('<p class="footer-note">', block + '<p class="footer-note">');
  writeFileSync(path.join(root, 'index.html'), s);
}
console.log('revision-3 mockups written');
