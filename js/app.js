/* WebGIS Pendidikan Kabupaten Rembang - data 2023 (BPS) */
const JN = ['SD', 'SMP', 'SMA', 'SMK'];
const LAYERS = ['SD', 'SMP', 'SMA', 'SMK', 'Total Sekolah', 'Total Murid', 'Total Guru'];
const COL = ['#eff3ff', '#bdd7e7', '#6baed6', '#2171b5'];
const CLS = ['Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi'];
const COAST = ['Kaliori', 'Rembang', 'Lasem', 'Sluke', 'Kragan', 'Sarang'];
const $ = s => document.querySelector(s);
const sum = a => a.reduce((x, y) => x + y, 0);
const nf = new Intl.NumberFormat('id-ID');
const fmt = v => v == null ? '–' : nf.format(v);
const fmt1 = v => v == null ? '–' : v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const div = (a, b) => b ? a / b : null;

/* ---------- data turunan per kecamatan ---------- */
const P = G.features.map(f => {
  const p = f.properties;
  p.s = p.sn.map((v, i) => v + p.ss[i]);
  p.m = p.mn.map((v, i) => v + p.ms[i]);
  p.g = p.gn.map((v, i) => v + p.gs[i]);
  p.S = sum(p.s); p.M = sum(p.m); p.G = sum(p.g);
  p.SS = sum(p.ss); p.coast = COAST.includes(p.n);
  p.val = [...p.s, p.S, p.M, p.G];            // nilai tiap layer peta
  p.f = f;
  return p;
});
const TOT = {
  s: JN.map((_, i) => sum(P.map(p => p.s[i]))), sn: JN.map((_, i) => sum(P.map(p => p.sn[i]))), ss: JN.map((_, i) => sum(P.map(p => p.ss[i]))),
  m: JN.map((_, i) => sum(P.map(p => p.m[i]))), mn: JN.map((_, i) => sum(P.map(p => p.mn[i]))), ms: JN.map((_, i) => sum(P.map(p => p.ms[i]))),
  g: JN.map((_, i) => sum(P.map(p => p.g[i]))), gn: JN.map((_, i) => sum(P.map(p => p.gn[i]))), gs: JN.map((_, i) => sum(P.map(p => p.gs[i])))
};
TOT.S = sum(TOT.s); TOT.M = sum(TOT.m); TOT.G = sum(TOT.g); TOT.SS = sum(TOT.ss);

/* ---------- klasifikasi interval sama (empat kelas) ---------- */
const RANGE = LAYERS.map((_, k) => {
  const v = P.map(p => p.val[k]), lo = Math.min(...v), hi = Math.max(...v), w = Math.ceil((hi - lo + 1) / 4);
  const b = [0, 1, 2, 3].map(i => [lo + i * w, lo + (i + 1) * w - 1]);
  return { lo, hi, w, b, cnt: b.map((r, i) => v.filter(x => Math.min(3, Math.floor((x - lo) / w)) === i).length) };
});
const cls = (k, v) => Math.min(3, Math.floor((v - RANGE[k].lo) / RANGE[k].w));
const rg = r => r[0] === r[1] ? fmt(r[0]) : fmt(r[0]) + '–' + fmt(r[1]);

/* ---------- peta ---------- */
let map, layer, leg, cur = 0, by = {};
function box(pos, html) {
  const c = L.control({ position: pos });
  c.onAdd = () => { const d = L.DomUtil.create('div', 'box'); d.innerHTML = html; L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d); return d; };
  return c.addTo(map).getContainer();
}
function popup(p) {
  const head = `<b>Kec. ${p.n}</b> <small>(${p.coast ? 'pesisir' : 'pedalaman'})</small>`;
  const kelas = `<br><b>${CLS[cls(cur, p.val[cur])]}</b> (${LAYERS[cur]}: ${fmt(p.val[cur])})`;
  if (cur < 4) {            // layer satu jenjang: hanya data jenjang itu
    const i = cur;
    return `${head}<table class="pp"><tr><th colspan="2">${JN[i]}</th></tr>
    <tr><td>Sekolah</td><td><b>${p.s[i]}</b></td></tr>
    <tr><td>Negeri</td><td>${p.sn[i]}</td></tr><tr><td>Swasta</td><td>${p.ss[i]}</td></tr>
    <tr><td>Murid</td><td>${fmt(p.m[i])}</td></tr><tr><td>Guru</td><td>${fmt(p.g[i])}</td></tr>
    <tr><td>Murid per guru</td><td>${fmt1(div(p.m[i], p.g[i]))}</td></tr></table>${kelas.slice(4)}`;
  }
  const key = cur === 4 ? 's' : cur === 5 ? 'm' : 'g', tot = cur === 4 ? p.S : cur === 5 ? p.M : p.G, nm = ['Sekolah', '', '', ''];
  const lab = cur === 4 ? 'Sekolah' : cur === 5 ? 'Murid' : 'Guru';
  const rows = JN.map((j, i) => `<tr><td>${j}</td><td>${fmt(p[key][i])}</td></tr>`).join('');
  return `${head}<table class="pp"><tr><th>Jenjang</th><th>${lab}</th></tr>${rows}<tr><th>Total</th><th>${fmt(tot)}</th></tr></table>${kelas.slice(4)}`;
}
function init() {
  map = L.map('m', { scrollWheelZoom: false });
  const web = location.protocol.startsWith('http');
  L.tileLayer(web ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 18, attribution: web ? '© OpenStreetMap contributors' : 'Tiles © Esri' }).addTo(map);
  const s = box('topleft', '<input type="search" list="kl" placeholder="Cari kecamatan..."><datalist id="kl">' + P.map(p => `<option>${p.n}</option>`).join('') + '</datalist>');
  s.firstChild.onchange = e => focusKec(e.target.value, false);
  const r = box('topright', LAYERS.map((j, i) => `<label><input type="radio" name="l" value="${i}" ${i ? '' : 'checked'}> ${j}</label><br>`).join(''));
  r.onchange = e => draw(+e.target.value);
  leg = box('bottomright', '');
  draw(0);
  map.fitBounds(layer.getBounds(), { padding: [4, 4] });
}
function draw(k) {
  cur = k; if (layer) layer.remove();
  layer = L.geoJSON(G, {
    style: f => ({ fillColor: COL[cls(k, f.properties.val[k])], fillOpacity: .85, color: '#333', weight: 1 }),
    onEachFeature: (f, y) => {
      const p = f.properties; by[p.n.toLowerCase()] = y;
      y.bindTooltip(p.n, { permanent: true, direction: 'center', className: 'nm' });
      y.bindPopup(() => popup(p));
      y.on('popupopen', () => markRow(p.n));
    }
  }).addTo(map);
  const u = k < 4 ? 'sekolah' : k === 4 ? 'sekolah' : k === 5 ? 'murid' : 'guru';
  leg.innerHTML = `<b>Jumlah ${LAYERS[k]}</b><br>` + RANGE[k].b.map((r, j) => `<i style="background:${COL[j]}"></i>${CLS[j]}: ${rg(r)} <small>(${RANGE[k].cnt[j]} kec.)</small><br>`).join('') + `<small>Interval sama, satuan: ${u}</small>`;
}
function focusKec(name, scroll = true) {
  const y = by[String(name).toLowerCase()]; if (!y) return;
  if (scroll) $('#peta').scrollIntoView();
  map.fitBounds(y.getBounds(), { maxZoom: 12 }); y.openPopup();
}
init();
P.map(p => p.n).sort().forEach(n => $('#pilih').add(new Option(n)));
$('#cari').onsubmit = e => { e.preventDefault(); focusKec($('#pilih').value); };

/* ---------- ringkasan angka ---------- */
$('#st-s').textContent = fmt(TOT.S); $('#st-m').textContent = fmt(TOT.M); $('#st-g').textContent = fmt(TOT.G);
JN.forEach((j, i) => { $('#jn-' + j).innerHTML = `<b>${fmt(TOT.s[i])}</b> sekolah<br>${fmt(TOT.m[i])} murid · ${fmt(TOT.g[i])} guru`; });

/* ---------- diagram batang (bisa diklik) ---------- */
const byS = [...P].sort((a, b) => b.S - a.S), mxS = byS[0].S;
$('#g').innerHTML = byS.map(p => `<button type="button" class="bar" data-n="${p.n}" title="Lihat ${p.n} di peta"><span>${p.n}</span><em style="width:${p.S / mxS * 78}%"></em>${p.S}</button>`).join('');
$('#g').onclick = e => { const b = e.target.closest('.bar'); if (b) focusKec(b.dataset.n); };

/* ---------- korelasi ---------- */
const mean = a => sum(a) / a.length;
const pr = (a, b) => { const ma = mean(a), mb = mean(b); return sum(a.map((x, i) => (x - ma) * (b[i] - mb))) / Math.sqrt(sum(a.map(x => (x - ma) ** 2)) * sum(b.map(y => (y - mb) ** 2))); };
const VK = [['SD', p => p.s[0]], ['SMP', p => p.s[1]], ['SMA', p => p.s[2]], ['SMK', p => p.s[3]], ['Murid', p => p.M], ['Guru', p => p.G]];
const colv = i => P.map(VK[i][1]);
$('#kor').innerHTML = '<tr><th></th>' + VK.map(v => `<th>${v[0]}</th>`).join('') + '</tr>' +
  VK.map((v, i) => `<tr><th>${v[0]}</th>` + VK.map((_, j) => { const r = pr(colv(i), colv(j)); return `<td style="background:rgba(109,40,217,${Math.max(0, r) * .35})">${r.toFixed(2)}</td>`; }).join('') + '</tr>').join('');
const rS = pr(colv(0), colv(1));
$('#r').textContent = rS.toFixed(2); $('#r2').textContent = `R² = ${(rS * rS).toFixed(2)}`;
const X = colv(0), Y = colv(1), xm = Math.ceil(Math.max(...X) / 10) * 10, ym = Math.ceil(Math.max(...Y) / 2) * 2;
$('#sc').innerHTML = `<path d="M30 10V210H350" fill="none" stroke="#999"/><text x="170" y="236">SD (0–${xm})</text><text x="4" y="10">SMP (0–${ym})</text>` +
  P.map(p => `<circle cx="${30 + p.s[0] / xm * 310}" cy="${210 - p.s[1] / ym * 195}" r="5" fill="#6D28D9" style="cursor:pointer" data-n="${p.n}"><title>${p.n}: ${p.s[0]} SD, ${p.s[1]} SMP</title></circle>`).join('');
$('#sc').onclick = e => { const c = e.target.closest('circle'); if (c) focusKec(c.dataset.n); };

/* ---------- tabel data interaktif ---------- */
const TABS = ['Semua jenjang', ...JN];
let tab = 0, sortK = 'S', sortD = -1, q = '';
const cols = t => t === 0 ? [
  ['n', 'Kecamatan', p => p.n, 's'], ['SD', 'SD', p => p.s[0]], ['SMP', 'SMP', p => p.s[1]], ['SMA', 'SMA', p => p.s[2]], ['SMK', 'SMK', p => p.s[3]],
  ['S', 'Total sekolah', p => p.S], ['M', 'Murid', p => p.M], ['G', 'Guru', p => p.G],
  ['mg', 'Murid/guru', p => div(p.M, p.G), 'r'], ['ms', 'Murid/sekolah', p => div(p.M, p.S), 'i'], ['sw', 'Swasta (%)', p => div(p.SS * 100, p.S), 'r']
] : (i => [
  ['n', 'Kecamatan', p => p.n, 's'], ['s', 'Sekolah', p => p.s[i]], ['sn', 'Negeri', p => p.sn[i]], ['ss', 'Swasta', p => p.ss[i]],
  ['m', 'Murid', p => p.m[i]], ['g', 'Guru', p => p.g[i]], ['mg', 'Murid/guru', p => div(p.m[i], p.g[i]), 'r'], ['ms', 'Murid/sekolah', p => div(p.m[i], p.s[i]), 'i'],
  ['kl', 'Kelas', p => cls(i, p.s[i]), 'c']
])(t - 1);
const cell = (c, v) => c[3] === 's' ? v : c[3] === 'r' ? fmt1(v) : c[3] === 'i' ? fmt(v == null ? null : Math.round(v)) : c[3] === 'c' ? `<span class="kls k${v}">${CLS[v]}</span>` : fmt(v);
function rows() {
  const C = cols(tab), sc = C.find(c => c[0] === sortK) || C[0];
  let r = P.filter(p => p.n.toLowerCase().includes(q));
  r.sort((a, b) => { const x = sc[2](a), y = sc[2](b); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sortD; });
  return { C, sc, r };
}
function renderTable() {
  const { C, sc, r } = rows();
  const t = tab - 1, T = tab === 0 ? null : t;
  const foot = tab === 0 ? [TOT.s[0], TOT.s[1], TOT.s[2], TOT.s[3], TOT.S, TOT.M, TOT.G, TOT.M / TOT.G, TOT.M / TOT.S, TOT.SS * 100 / TOT.S]
    : [TOT.s[t], TOT.sn[t], TOT.ss[t], TOT.m[t], TOT.g[t], TOT.m[t] / TOT.g[t], TOT.m[t] / TOT.s[t], null];
  $('#t').innerHTML = '<thead><tr>' + C.map(c => `<th data-k="${c[0]}" class="${c[0] === sortK ? 'on' : ''}" aria-sort="${c[0] === sortK ? (sortD > 0 ? 'ascending' : 'descending') : 'none'}">${c[1]}<span>${c[0] === sortK ? (sortD > 0 ? ' ▲' : ' ▼') : ''}</span></th>`).join('') + '</tr></thead><tbody>' +
    (r.length ? r.map(p => `<tr data-n="${p.n}" tabindex="0"><td class="l">${p.n}${p.coast ? '' : ''}</td>${C.slice(1).map(c => `<td>${cell(c, c[2](p))}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${C.length}">Kecamatan tidak ditemukan.</td></tr>`) +
    '</tbody><tfoot><tr><td class="l">Kab. Rembang</td>' + C.slice(1).map((c, i) => `<td>${c[3] === 'c' ? '' : c[3] === 'r' ? fmt1(foot[i]) : c[3] === 'i' ? fmt(Math.round(foot[i])) : fmt(foot[i])}</td>`).join('') + '</tr></tfoot>';
  $('#tinfo').textContent = `${r.length} dari ${P.length} kecamatan · urut: ${sc[1]} (${sortD > 0 ? 'naik' : 'turun'}) · klik baris untuk melihat di peta`;
}
$('#tabs').innerHTML = TABS.map((n, i) => `<button type="button" class="tab ${i ? '' : 'on'}" data-t="${i}">${n}</button>`).join('');
$('#tabs').onclick = e => {
  const b = e.target.closest('.tab'); if (!b) return;
  tab = +b.dataset.t; sortK = tab === 0 ? 'S' : 's'; sortD = -1;
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); renderTable();
};
$('#t').onclick = e => {
  const th = e.target.closest('th');
  if (th) { const k = th.dataset.k; if (sortK === k) sortD = -sortD; else { sortK = k; sortD = k === 'n' ? 1 : -1; } return renderTable(); }
  const tr = e.target.closest('tbody tr'); if (tr && tr.dataset.n) focusKec(tr.dataset.n);
};
$('#t').onkeydown = e => { if (e.key === 'Enter') { const tr = e.target.closest('tbody tr'); if (tr && tr.dataset.n) focusKec(tr.dataset.n); } };
$('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); renderTable(); };
function markRow(n) { document.querySelectorAll('#t tbody tr').forEach(r => r.classList.toggle('sel', r.dataset.n === n)); }
$('#csv').onclick = () => {
  const { C, r } = rows(), strip = h => h.replace(/<[^>]+>/g, '');
  const lines = [C.map(c => c[1])].concat(r.map(p => C.map(c => { const v = c[2](p); return c[3] === 'c' ? CLS[v] : v == null ? '' : c[3] === 'r' ? v.toFixed(2) : c[3] === 'i' ? Math.round(v) : v; })));
  const blob = new Blob(['\ufeff' + lines.map(l => l.map(x => `"${strip(String(x))}"`).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `rembang-${tab ? JN[tab - 1].toLowerCase() : 'semua-jenjang'}-2023.csv`; a.click(); URL.revokeObjectURL(a.href);
};
renderTable();

/* ---------- ringkasan hasil (dihitung dari data) ---------- */
const rank = [...P].sort((a, b) => b.S - a.S), low = Math.min(...P.map(p => p.S));
$('#hasil').innerHTML = `<b>Ringkasan.</b> Kecamatan ${rank[0].n} paling banyak sekolah (${rank[0].S}), murid (${fmt(rank[0].M)}), dan guru (${fmt(rank[0].G)}). Sekolah paling sedikit ada di ${P.filter(p => p.S === low).map(p => p.n).join(' dan ')} (${low} sekolah). Rata-rata kabupaten ${fmt1(TOT.M / TOT.G)} murid per guru: terendah di ${[...P].sort((a, b) => a.M / a.G - b.M / b.G)[0].n} (${fmt1(Math.min(...P.map(p => p.M / p.G)))}), tertinggi di ${[...P].sort((a, b) => b.M / b.G - a.M / a.G)[0].n} (${fmt1(Math.max(...P.map(p => p.M / p.G)))}). Interpretasi ini deskriptif; jumlah penduduk usia sekolah belum diperhitungkan.`;

/* ---------- menu mobile ---------- */
const hd = $('header'), hb = $('#hb'), tutup = o => { hd.classList.toggle('open', o); hb.setAttribute('aria-expanded', o); };
hb.onclick = () => tutup(!hd.classList.contains('open'));
hd.querySelectorAll('a').forEach(a => a.onclick = () => tutup(false));

/* ---------- penanda menu aktif ---------- */
const navA = [...document.querySelectorAll('nav a')];
const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) navA.forEach(a => a.classList.toggle('act', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-40% 0px -55% 0px' });
navA.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });
