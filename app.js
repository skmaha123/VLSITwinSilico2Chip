{
// ================= utilities =================
const $ = id => document.getElementById(id);
const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const sup = n => String(n).split('').map(c => SUP[c] || c).join('');
const sci = (v, d = 2) => {
  if (!isFinite(v)) return '—'; if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e >= -2 && e <= 3) return String(+v.toPrecision(3));
  return (v / 10 ** e).toFixed(d - 1) + '×10' + sup(e);
};
const PFX = [['T', 1e12], ['G', 1e9], ['M', 1e6], ['k', 1e3], ['', 1], ['m', 1e-3], ['µ', 1e-6], ['n', 1e-9], ['p', 1e-12], ['f', 1e-15], ['a', 1e-18]];
const eng = (v, u = '', p = 3) => {
  if (!isFinite(v)) return '—'; if (v === 0) return '0 ' + u;
  const a = Math.abs(v); const f = PFX.find(x => a >= x[1] * .9995) || PFX[PFX.length - 1];
  return (+(v / f[1]).toPrecision(p)) + ' ' + f[0] + u;
};
const fx = (v, d = 2) => isFinite(v) ? (+v).toFixed(d) : '—';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// resolve CSS colours to rgb for canvas
let C = {};
function readColors() {
  const sp = document.createElement('span'); document.body.appendChild(sp);
  for (const k of ['ink', 'mute', 'line', 'acc', 'c2', 'c3', 'c4', 'c5', 'panel', 'soft', 'bg']) { sp.style.color = `var(--${k})`; C[k] = getComputedStyle(sp).color; }
  sp.remove();
  const m = C.panel.match(/\d+/g); C.dark = m ? (+m[0] + +m[1] + +m[2]) < 300 : false;
}
const rgba = (c, a) => { const m = c.match(/[\d.]+/g); return `rgba(${m[0]},${m[1]},${m[2]},${a})`; };

function fit(cv) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
  const d = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  return { g, w, h };
}
function ticks(a, b, lg) {
  if (lg) {
    const lo = Math.ceil(Math.log10(a) - 1e-9), hi = Math.floor(Math.log10(b) + 1e-9), st = Math.max(1, Math.ceil((hi - lo) / 6)), r = [];
    for (let e = lo; e <= hi; e += st) r.push(10 ** e); return r;
  }
  const raw = (b - a) / 5, mg = 10 ** Math.floor(Math.log10(raw)), n = raw / mg, step = (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mg, r = [];
  for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + step * 1e-9; v += step) r.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return r;
}
const tl = (v, lg) => lg ? '10' + sup(Math.round(Math.log10(v))) : String(+v.toPrecision(4));

function plot(cv, o, F) {
  F = F || fit(cv); if (!F) return null;
  const { g, w, h } = F, bx = o.box || { x: 0, y: 0, w, h };
  const m = { l: bx.x + 56, r: bx.x + bx.w - 12, t: bx.y + (o.title ? 26 : 12), b: bx.y + bx.h - 36 };
  const X = o.x, Y = o.y, T = (v, lg) => lg ? Math.log10(v) : v;
  const x0 = T(X.min, X.log), x1 = T(X.max, X.log), y0 = T(Y.min, Y.log), y1 = T(Y.max, Y.log);
  const px = x => m.l + (T(x, X.log) - x0) / (x1 - x0) * (m.r - m.l);
  const py = y => m.b - (T(y, Y.log) - y0) / (y1 - y0) * (m.b - m.t);
  g.font = '11px "Red Hat Text",sans-serif'; g.lineWidth = 1;
  g.strokeStyle = C.line; g.fillStyle = C.mute; g.textAlign = 'center'; g.textBaseline = 'top';
  for (const t of ticks(X.min, X.max, X.log)) { const x = px(t); g.beginPath(); g.moveTo(x, m.t); g.lineTo(x, m.b); g.stroke(); g.fillText(tl(t, X.log), x, m.b + 4); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (const t of ticks(Y.min, Y.max, Y.log)) { const y = py(t); g.beginPath(); g.moveTo(m.l, y); g.lineTo(m.r, y); g.stroke(); g.fillText(tl(t, Y.log), m.l - 5, y); }
  g.strokeStyle = C.mute; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.b); g.lineTo(m.r, m.b); g.stroke();
  g.fillStyle = C.mute; g.font = '12px "Red Hat Text",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
  if (X.label) g.fillText(X.label, (m.l + m.r) / 2, bx.y + bx.h - 2);
  if (Y.label) { g.save(); g.translate(bx.x + 12, (m.t + m.b) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(Y.label, 0, 0); g.restore(); }
  if (o.title) { g.fillStyle = C.ink; g.font = '600 13px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(o.title, bx.x + 8, bx.y + 6); }
  g.save(); g.beginPath(); g.rect(m.l, m.t - 1, m.r - m.l, m.b - m.t + 2); g.clip();
  const ok = (x, y) => isFinite(x) && isFinite(y) && (!X.log || x > 0) && (!Y.log || y > 0);
  for (const s of o.series || []) {
    g.strokeStyle = s.col || C.c2; g.fillStyle = s.col || C.c2; g.lineWidth = s.w || 2; g.setLineDash(s.dash || []);
    if (s.bars) { const yb = py(Y.log ? Y.min : 0); for (const [x, y] of s.pts) if (ok(x, y)) { const a = px(x - s.bars / 2), b = px(x + s.bars / 2); g.fillRect(a, py(y), Math.max(1, b - a - 1), yb - py(y)); } continue; }
    g.beginPath(); let pen = false;
    for (const [x, y] of s.pts) { if (!ok(x, y)) { pen = false; continue; } const X_ = px(x), Y_ = clamp(py(y), -1e4, 1e4); pen ? g.lineTo(X_, Y_) : g.moveTo(X_, Y_); pen = true; }
    if (s.fill) { g.globalAlpha = .15; g.lineTo(px(s.pts[s.pts.length - 1][0]), py(Y.log ? Y.min : 0)); g.lineTo(px(s.pts[0][0]), py(Y.log ? Y.min : 0)); g.fill(); g.globalAlpha = 1; }
    else g.stroke();
  }
  g.setLineDash([]);
  for (const v of o.vl || []) { g.strokeStyle = v.col || C.acc; g.setLineDash(v.dash || [5, 4]); g.lineWidth = 1.5; const x = px(v.x); g.beginPath(); g.moveTo(x, m.t); g.lineTo(x, m.b); g.stroke(); if (v.txt) { g.fillStyle = v.col || C.acc; g.font = '11px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(v.txt, x + 4, m.t + 2 + (v.dy || 0)); } }
  for (const v of o.hl || []) { g.strokeStyle = v.col || C.acc; g.setLineDash(v.dash || [5, 4]); g.lineWidth = 1.5; const y = py(v.y); g.beginPath(); g.moveTo(m.l, y); g.lineTo(m.r, y); g.stroke(); if (v.txt) { g.fillStyle = v.col || C.acc; g.font = '11px "Red Hat Text",sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(v.txt, m.r - 4, y - 2); } }
  g.setLineDash([]);
  for (const k of o.marks || []) { if (!ok(k.x, k.y)) continue; const x = px(k.x), y = py(k.y); g.fillStyle = k.col || C.acc; g.strokeStyle = C.panel; g.lineWidth = 2; g.beginPath(); g.arc(x, y, k.r || 5, 0, 7); g.fill(); g.stroke(); if (k.txt) { g.fillStyle = C.ink; g.font = '600 11px "Red Hat Text",sans-serif'; g.textAlign = x > (m.l + m.r) / 2 ? 'right' : 'left'; g.textBaseline = 'bottom'; g.fillText(k.txt, x + (x > (m.l + m.r) / 2 ? -8 : 8), y - 6); } }
  g.restore();
  const lg = (o.series || []).filter(s => s.label);
  if (lg.length) { g.font = '11.5px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; let yy = m.t + 9; const xx = o.legendLeft ? m.l + 8 : m.r - 8 - Math.max(...lg.map(s => g.measureText(s.label).width)) - 22;
    for (const s of lg) { g.fillStyle = C.panel; g.globalAlpha = .8; g.fillRect(xx - 4, yy - 8, g.measureText(s.label).width + 30, 16); g.globalAlpha = 1; g.strokeStyle = s.col || C.c2; g.lineWidth = 2.5; g.setLineDash(s.dash || []); g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 16, yy); g.stroke(); g.setLineDash([]); g.fillStyle = C.ink; g.fillText(s.label, xx + 22, yy); yy += 16; } }
  return { g, w, h, px, py, m };
}
const range = (a, b, n, lg) => Array.from({ length: n }, (_, i) => lg ? 10 ** (Math.log10(a) + (Math.log10(b) - Math.log10(a)) * i / (n - 1)) : a + (b - a) * i / (n - 1));

// controls
function panel(cid, defs, onch) {
  const el = $(cid);
  el.innerHTML = defs.map(d => {
    const lv = d.lv ? ` data-lv="${d.lv}"` : '', badge = d.lv ? `<span class="lvn">${d.lv === 2 ? 'M.Tech' : 'Research'}</span>` : '';
    if (d.opts) return `<div${lv}><label for="${d.id}">${d.l}${badge}</label><select id="${d.id}">${d.opts.map(o => `<option value="${o[0]}"${o[0] == d.v ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
    return `<div${lv}><label for="${d.id}">${d.l}${badge} <b id="${d.id}-o"></b></label><input type="range" id="${d.id}" min="${d.min}" max="${d.max}" step="${d.st}" value="${d.v}"></div>`;
  }).join('');
  el.oninput = el.onchange = () => onch();
  return () => { const o = {}; for (const d of defs) { const e = $(d.id); if (!e) continue; let v = d.opts ? e.value : +e.value; if (d.log) v = 10 ** v; if (d.opts && d.num) v = +v; o[d.k] = v; if (!d.opts) $(d.id + '-o').textContent = d.f ? d.f(v) : v; } return o; };
}
const ro = (id, items) => { $(id).innerHTML = items.filter(Boolean).map(([l, v, hi, lv]) => `<div${hi ? ' class="hi"' : ''}${lv ? ` data-lv="${lv}"` : ''}><small>${l}</small><b>${v}</b></div>`).join(''); };
const LAST = {};

// ================= tabs & level =================
const TABS = [['overview', 'Overview'], ['foundations', '1 · Silicon'], ['junction', '2 · pn junction'], ['mosfet', '3 · MOSFET'], ['cmos', '4 · CMOS inverter'], ['layout', '5 · Layout'], ['interconnect', '6 · Interconnect'], ['fab', '7 · Fabrication'], ['scaling', '8 · Scaling'], ['research', '9 · Research'], ['notebook', 'Notebook']];
$('tabs').innerHTML = TABS.map(([k, l]) => `<a href="#${k}" data-k="${k}">${l}</a>`).join('');
let cur = 'overview';
const MOD = {};
function show() {
  const k = (location.hash || '#overview').slice(1); cur = TABS.some(t => t[0] === k) ? k : 'overview';
  for (const [t] of TABS) $('v-' + t).classList.toggle('on', t === cur);
  document.querySelectorAll('#tabs a').forEach(a => a.dataset.k === cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelector('#tabs a[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  redraw(); kick();
}
function redraw() { MOD[cur]?.(); }
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
let level = 1;
try { level = +localStorage.getItem('vlsi-lv') || 1; } catch (e) { }
function setLevel(l) { level = l; document.body.dataset.l = l; document.querySelectorAll('.lv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lvl === l)); try { localStorage.setItem('vlsi-lv', l); } catch (e) { } redraw(); }
document.querySelectorAll('.lv button').forEach(b => b.onclick = () => setLevel(+b.dataset.lvl));

// ================= OVERVIEW =================
{
  const r = rng(7); let s = '';
  for (let y = 30; y < 214; y += 13) for (let x = 15; x < 196; x += 15) { const d = Math.hypot(x + 7 - 105, y + 6 - 120); if (d < 82) s += `<rect x="${x}" y="${y}" width="14" height="12" fill="${r() < .1 ? '#e0115f' : '#5aa2ff'}" opacity="${r() < .1 ? 1 : .55 + .4 * r()}"/>`; }
  $('dies').innerHTML = s;
  const fl = ['Crystal', 'Oxidise', 'Litho', 'Etch', 'Implant', 'Anneal', 'Deposit', 'CMP', 'Metal', 'Test', 'Package'];
  $('flow').innerHTML = fl.map((t, i) => { const x = 14 + i * 52.5; return `<rect x="${x}" y="16" width="46" height="20" rx="10" fill="${i % 2 ? '#5aa2ff' : '#e0115f'}" opacity=".9"/><text x="${x + 23}" y="30" fill="#fff" text-anchor="middle" font-size="9.5">${t}</text>`; }).join('') + `<text x="296" y="60" fill="#c8d3ee" text-anchor="middle">Lab 7 walks through 16 process steps, each with its equation</text>`;
  const P = [['foundations', 'Silicon & carriers', 'Bands, nᵢ(T), doping, Fermi level, resistivity'], ['junction', 'pn junction', 'Depletion, field, bands, I–V, C–V'], ['mosfet', 'MOSFET', 'Threshold, I–V regions, subthreshold slope, short-channel'], ['cmos', 'CMOS inverter', 'VTC, noise margins, delay, power, energy minimum'], ['layout', 'Layout & logic', 'Schematic, stick layout, λ-rules, logical effort'], ['interconnect', 'Interconnect', 'Distributed RC, Elmore, repeaters, size effects'], ['fab', 'Fabrication', '16 CMOS steps with equations and calculators'], ['scaling', 'Scaling', 'Dennard, node timeline, planar → FinFET → GAA'], ['research', 'Research', 'Mismatch Monte Carlo, corners, project ideas']];
  $('pathCards').innerHTML = P.map(([k, t, d], i) => `<a href="#${k}"><small>Lab ${i + 1}</small><b>${t}</b><small>${d}</small></a>`).join('');
  const PO = ['Engineering knowledge', 'Problem analysis', 'Design/development of solutions', 'Conduct investigations of complex problems', 'Engineering tool usage', 'The engineer and the world', 'Ethics', 'Individual and collaborative teamwork', 'Communication', 'Project management and finance', 'Life-long learning'];
  const M = [['Silicon & carriers', [3, 2, 0, 2, 2, 0, 0, 0, 0, 0, 1]], ['pn junction', [3, 3, 0, 2, 2, 0, 0, 0, 0, 0, 1]], ['MOSFET', [3, 3, 1, 2, 3, 0, 0, 0, 0, 0, 1]], ['CMOS inverter', [3, 3, 3, 2, 3, 1, 0, 0, 0, 0, 1]], ['Layout & logical effort', [2, 2, 3, 1, 3, 0, 0, 1, 0, 0, 1]], ['Interconnect', [2, 3, 3, 2, 3, 0, 0, 0, 0, 0, 1]], ['Fabrication flow', [3, 2, 2, 2, 2, 2, 1, 0, 0, 2, 1]], ['Scaling & architectures', [2, 2, 1, 2, 1, 2, 0, 0, 0, 0, 3]], ['Research lab', [2, 3, 2, 3, 3, 1, 1, 0, 1, 1, 3]], ['Notebook & reporting', [0, 1, 0, 2, 1, 0, 2, 2, 3, 1, 2]]];
  $('poT').innerHTML = `<thead><tr><th>Lab</th>${PO.map((p, i) => `<th title="${p}">PO${i + 1}</th>`).join('')}</tr></thead><tbody>` + M.map(([n, v]) => `<tr><td>${n}</td>${v.map(x => `<td class="s${x}">${x || '–'}</td>`).join('')}</tr>`).join('') + `</tbody>`;
  $('poT').insertAdjacentHTML('afterend', `<p class="cap">${PO.map((p, i) => `PO${i + 1} ${p}`).join(' · ')}</p>`);
}

// ================= 1. FOUNDATIONS =================
{
  const get = panel('c-fd', [
    { id: 'fd-m', k: 'm', l: 'Material', opts: [['Si', 'Silicon'], ['Ge', 'Germanium'], ['GaAs', 'Gallium arsenide']], v: 'Si' },
    { id: 'fd-T', k: 'T', l: 'Temperature', min: 200, max: 650, st: 5, v: 300, f: v => v + ' K' },
    { id: 'fd-ty', k: 'ty', l: 'Dopant type', opts: [['n', 'n-type (donors, e.g. P, As)'], ['p', 'p-type (acceptors, e.g. B)'], ['i', 'Intrinsic (undoped)']], v: 'n' },
    { id: 'fd-N', k: 'N', l: 'Doping', min: 13, max: 19.5, st: .1, v: 16, log: 1, f: v => sci(v) + ' cm⁻³' }
  ], () => MOD.foundations());
  MOD.foundations = () => {
    const v = get(), Nd = v.ty === 'n' ? v.N : 0, Na = v.ty === 'p' ? v.N : 0, c = carriers(v.m, v.T, Nd, Na);
    const Ev = 0, Ec = c.Eg, Ei = c.Eg / 2 + c.eiOff, EF = clamp(Ei + c.efi, -.05, c.Eg + .05);
    const F = fit($('fdBand'));
    if (F) {
      const { g, w, h } = F, top = 30, bot = h - 26, e2y = e => bot - (e + .35) / (c.Eg + .7) * (bot - top), L = 50, R = w - 70;
      g.fillStyle = rgba(C.c2, .12); g.fillRect(L, top, R - L, e2y(Ec) - top); g.fillStyle = rgba(C.c4, .12); g.fillRect(L, e2y(Ev), R - L, bot - e2y(Ev));
      const line = (e, col, dash, t) => { g.strokeStyle = col; g.lineWidth = 2.5; g.setLineDash(dash); g.beginPath(); g.moveTo(L, e2y(e)); g.lineTo(R, e2y(e)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.font = '600 13px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, R + 6, e2y(e)); };
      line(Ec, C.c2, [], 'Ec'); line(Ev, C.c4, [], 'Ev'); line(Ei, C.mute, [3, 4], 'Ei'); line(EF, C.acc, [8, 5], 'EF');
      const r = rng(3), ne = Math.round(clamp((Math.log10(c.n) - 2) * 3, 0, 60)), nh = Math.round(clamp((Math.log10(c.p) - 2) * 3, 0, 60));
      g.fillStyle = C.c2; for (let i = 0; i < ne; i++) { g.beginPath(); g.arc(L + 8 + r() * (R - L - 16), e2y(Ec) - 6 - r() * Math.min(22, e2y(Ec) - top - 8), 3.2, 0, 7); g.fill(); }
      g.strokeStyle = C.c4; g.lineWidth = 1.6; for (let i = 0; i < nh; i++) { g.beginPath(); g.arc(L + 8 + r() * (R - L - 16), e2y(Ev) + 6 + r() * Math.min(22, bot - e2y(Ev) - 8), 3.2, 0, 7); g.stroke(); }
      g.fillStyle = C.ink; g.font = '600 13px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(`${v.m} at ${v.T} K — Eg = ${c.Eg.toFixed(3)} eV`, 10, 6);
      g.strokeStyle = C.mute; g.lineWidth = 1; g.beginPath(); g.moveTo(L - 14, e2y(Ev)); g.lineTo(L - 14, e2y(Ec)); g.stroke(); g.fillStyle = C.mute; g.font = '11px "Red Hat Text",sans-serif'; g.save(); g.translate(L - 22, (e2y(Ev) + e2y(Ec)) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('band gap', 0, 0); g.restore();
      g.fillStyle = C.mute; g.textAlign = 'left'; g.fillText('● electrons in conduction band   ○ holes in valence band', 10, h - 18);
    }
    const ser = ['Si', 'Ge', 'GaAs'].map((m, i) => ({ label: m, col: [C.c2, C.c3, C.c4][i], w: m === v.m ? 3 : 1.5, pts: range(200, 700, 80).map(T => [1000 / T, niOf(m, T)]) }));
    plot($('fdNi'), { x: { min: 1.4, max: 5, label: '1000 / T (1/K)' }, y: { min: 1, max: 1e18, log: 1, label: 'nᵢ (cm⁻³)' }, series: ser, marks: [{ x: 1000 / v.T, y: c.ni, txt: 'nᵢ = ' + sci(c.ni) }], hl: v.ty !== 'i' ? [{ y: v.N, txt: 'doping', col: C.acc }] : [] });
    const N = Math.abs(Nd - Na), reg = v.ty === 'i' || N < .1 * c.ni ? 'Intrinsic' : N > 10 * c.ni ? 'Extrinsic' : 'Transition';
    ro('r-fd', [['Band gap Eg', c.Eg.toFixed(3) + ' eV'], ['nᵢ', sci(c.ni) + ' cm⁻³'], ['Electrons n', sci(c.n)], ['Holes p', sci(c.p)], ['EF − Eᵢ', (c.efi >= 0 ? '+' : '') + c.efi.toFixed(3) + ' eV', 1], ['Regime', reg], ['μn', c.mn.toFixed(0) + ' cm²/Vs', 0, 2], ['μp', c.mp.toFixed(0) + ' cm²/Vs', 0, 2], ['Resistivity ρ', eng(c.rho, 'Ω·cm'), 1]]);
    const maj = v.ty === 'p' ? 'holes' : 'electrons';
    $('w-fd').innerHTML = v.ty === 'i' ? `<strong>Undoped ${v.m}</strong> has equal electrons and holes (${sci(c.ni)} cm⁻³), so E<sub>F</sub> sits at E<sub>i</sub>. Resistivity is ${eng(c.rho, 'Ω·cm')} — far too high for a circuit, which is why we dope.` :
      `<strong>${sci(v.N)} cm⁻³ ${v.ty === 'n' ? 'donors' : 'acceptors'}</strong> give ${sci(v.ty === 'n' ? c.n : c.p)} ${maj}, about ${sci((v.ty === 'n' ? c.n : c.p) / c.ni)}× the intrinsic level, so E<sub>F</sub> moves ${Math.abs(c.efi).toFixed(2)} eV ${c.efi > 0 ? 'towards E<sub>c</sub>' : 'towards E<sub>v</sub>'}. ${reg === 'Extrinsic' ? 'Doping controls conduction.' : 'Heat is now generating as many carriers as the dopants supply.'}`;
    LAST.fd = { lab: 'Silicon', in: `${v.m}, T=${v.T} K, ${v.ty}, N=${sci(v.N)}`, out: `ni=${sci(c.ni)}, n=${sci(c.n)}, p=${sci(c.p)}, EF-Ei=${c.efi.toFixed(3)} eV, rho=${eng(c.rho, 'Ohm.cm')}` };
  };
}

// ================= 2. JUNCTION =================
{
  const get = panel('c-pn', [
    { id: 'pn-Na', k: 'Na', l: 'p-side acceptors Nₐ', min: 14, max: 19, st: .1, v: 17, log: 1, f: v => sci(v) + ' cm⁻³' },
    { id: 'pn-Nd', k: 'Nd', l: 'n-side donors N_d', min: 14, max: 19, st: .1, v: 16, log: 1, f: v => sci(v) + ' cm⁻³' },
    { id: 'pn-V', k: 'V', l: 'Applied bias V', min: -5, max: .75, st: .01, v: 0, f: v => v.toFixed(2) + ' V' }
  ], () => MOD.junction());
  MOD.junction = () => {
    const v = get(), j = pnj(v.Na, v.Nd, v.V), j0 = pnj(v.Na, v.Nd, 0), Wmax = pnj(v.Na, v.Nd, -5).W;
    const um = 1e4, xL = -(j0.xp + Wmax * .7) * um, xR = (j0.xn + Wmax * .7) * um, xp = j.xp * um, xn = j.xn * um;
    const xs = range(xL, xR, 300);
    const rho = x => x < -xp || x > xn ? 0 : x < 0 ? -v.Na : v.Nd;
    plot($('pnRho'), { title: 'Charge density ρ/q', x: { min: xL, max: xR, label: 'x (µm)' }, y: { min: -Math.max(v.Na, v.Nd) * 1.15, max: Math.max(v.Na, v.Nd) * 1.15, label: 'cm⁻³' }, series: [{ pts: xs.map(x => [x, rho(x)]), col: C.c4, fill: 0 }, { pts: xs.map(x => [x, rho(x)]), col: C.c4 }], vl: [{ x: 0, col: C.mute, txt: 'junction' }] });
    const E = x => x < -xp || x > xn ? 0 : x < 0 ? Q * v.Na * (x / um + j.xp) / ESI : Q * v.Nd * (j.xn - x / um) / ESI;
    plot($('pnE'), { title: 'Electric field |E|', x: { min: xL, max: xR, label: 'x (µm)' }, y: { min: 0, max: j0.Em / 1e3 * 1.25 * (v.V < 0 ? Math.sqrt((j0.Vbi - v.V) / j0.Vbi) : 1), label: 'kV/cm' }, series: [{ pts: xs.map(x => [x, E(x) / 1e3]), col: C.acc, fill: 1 }, { pts: xs.map(x => [x, E(x) / 1e3]), col: C.acc }], marks: [{ x: 0, y: j.Em / 1e3, txt: (j.Em / 1e3).toFixed(0) + ' kV/cm' }] });
    const phi = x => { const X = x / um; if (X <= -j.xp) return 0; if (X >= j.xn) return j.Vbi - v.V > .02 ? j.Vbi - v.V : .02; return X < 0 ? Q * v.Na * (X + j.xp) ** 2 / (2 * ESI) : Math.max(j.Vbi - v.V, .02) - Q * v.Nd * (j.xn - X) ** 2 / (2 * ESI); };
    const Efp = .02585 * Math.log(1.04e19 / v.Na), Ecp = 1.12;
    const bands = [{ label: 'Ec', col: C.c2, pts: xs.map(x => [x, Ecp - phi(x)]) }, { label: 'Ev', col: C.c4, pts: xs.map(x => [x, Ecp - 1.12 - phi(x)]) }, { label: 'EF (quasi)', col: C.acc, dash: [6, 4], pts: xs.map(x => [x, x < 0 ? Efp : Efp + v.V]) }];
    plot($('pnB'), { title: 'Energy bands', x: { min: xL, max: xR, label: 'x (µm)' }, y: { min: -1.6, max: 1.4, label: 'E (eV)' }, series: bands });
    const Vs = range(-3, .8, 160), Is = Vs.map(V => [V, Math.abs(pnj(v.Na, v.Nd, V).I)]);
    plot($('pnIV'), { title: '|I| — 100 µm × 100 µm diode', x: { min: -3, max: .8, label: 'V (V)' }, y: { min: 1e-16, max: 1e-1, log: 1, label: '|I| (A)' }, series: [{ pts: Is, col: C.c3 }, { pts: Vs.filter(V => V > 0).map(V => [V, j.Is * (Math.exp(V / .02585) - 1)]), col: C.mute, dash: [4, 4], label: 'ideal diffusion only' }], marks: [{ x: v.V, y: Math.abs(j.I), txt: eng(j.I, 'A') }] });
    if (level >= 2) { const cv = range(-5, .4, 60).map(V => { const k = pnj(v.Na, v.Nd, V); return [V, 1 / (k.Cj * 1e12) ** 2]; }); plot($('pnCV'), { x: { min: -5, max: .5, label: 'V (V)' }, y: { min: 0, max: cv[0][1] * 1.1, label: '1/C² (1/pF²)' }, series: [{ pts: cv, col: C.c2 }], marks: [{ x: v.V, y: 1 / (j.Cj * 1e12) ** 2 }], vl: [{ x: j.Vbi, col: C.acc, txt: 'Vbi' }] }); }
    ro('r-pn', [['Built-in Vbi', j.Vbi.toFixed(3) + ' V', 1], ['Depletion W', (j.W * um).toFixed(3) + ' µm'], ['xₚ / xₙ', (xp * 1000).toFixed(0) + ' / ' + (xn * 1000).toFixed(0) + ' nm'], ['Peak field', (j.Em / 1e3).toFixed(1) + ' kV/cm'], ['Current I', eng(j.I, 'A'), 1], ['Saturation Iₛ', eng(j.Is, 'A')], ['Cj', eng(j.Cj, 'F'), 0, 2], ['Breakdown V_BR', '≈ ' + j.VBR.toFixed(1) + ' V', 0, 3]]);
    $('w-pn').innerHTML = v.V > .05 ? `<strong>Forward ${v.V.toFixed(2)} V</strong> lowers the barrier from ${j.Vbi.toFixed(2)} V to ${Math.max(j.Vbi - v.V, 0).toFixed(2)} V; current is ${eng(j.I, 'A')} and rises 10× for every 60 mV more.` : v.V < -.05 ? `<strong>Reverse ${(-v.V).toFixed(1)} V</strong> widens depletion to ${(j.W * um).toFixed(2)} µm and leaves only ${eng(-j.I, 'A')} of generation leakage — the junction isolates.` : `<strong>At zero bias</strong> drift and diffusion balance: ${(j.W * um).toFixed(2)} µm of depletion, ${j.Vbi.toFixed(2)} V barrier, no net current. ${v.Na > v.Nd * 10 ? 'Most of W sits on the lighter n side.' : v.Nd > v.Na * 10 ? 'Most of W sits on the lighter p side.' : ''}`;
    LAST.pn = { lab: 'pn junction', in: `Na=${sci(v.Na)}, Nd=${sci(v.Nd)}, V=${v.V} V`, out: `Vbi=${j.Vbi.toFixed(3)} V, W=${(j.W * um).toFixed(3)} um, Emax=${(j.Em / 1e3).toFixed(1)} kV/cm, I=${eng(j.I, 'A')}` };
  };
}

// ================= 3. MOSFET =================
let msState = null;
{
  const get = panel('c-ms', [
    { id: 'ms-tox', k: 'tox', l: 'Gate oxide tₒₓ', min: 1, max: 20, st: .1, v: 5, f: v => v.toFixed(1) + ' nm' },
    { id: 'ms-Na', k: 'Na', l: 'Body doping Nₐ', min: 15, max: 18.5, st: .05, v: 17, log: 1, f: v => sci(v) + ' cm⁻³' },
    { id: 'ms-L', k: 'L', l: 'Channel length L', min: -1.4, max: .3, st: .01, v: -.3, log: 1, f: v => v < 1 ? (v * 1000).toFixed(0) + ' nm' : v.toFixed(2) + ' µm' },
    { id: 'ms-W', k: 'W', l: 'Width W', min: .2, max: 20, st: .1, v: 2, f: v => v.toFixed(1) + ' µm' },
    { id: 'ms-DI', k: 'DI', l: 'Vt-adjust implant dose', min: 0, max: 3, st: .05, v: 1.3, f: v => v.toFixed(2) + '×10¹² cm⁻²' },
    { id: 'ms-Vg', k: 'Vgs', l: 'Gate voltage V_GS', min: 0, max: 3, st: .01, v: 1.5, f: v => v.toFixed(2) + ' V' },
    { id: 'ms-Vd', k: 'Vds', l: 'Drain voltage V_DS', min: 0, max: 3, st: .01, v: 1.5, f: v => v.toFixed(2) + ' V' },
    { id: 'ms-Vs', k: 'Vsb', l: 'Source–body V_SB', min: 0, max: 2, st: .05, v: 0, lv: 2, f: v => v.toFixed(2) + ' V' },
    { id: 'ms-sc', k: 'sc', l: 'Device model', lv: 2, opts: [['0', 'Long channel'], ['1', 'Short channel (vel. sat + DIBL)']], v: '0' }
  ], () => MOD.mosfet());
  MOD.mosfet = () => {
    const v = get(); const sc = level >= 2 && v.sc === '1', vsb = level >= 2 ? v.Vsb : 0;
    const d = mosDev({ tox: v.tox, Na: v.Na, L: v.L, W: v.W, DI: v.DI * 1e12, Nox: 5e10, sc });
    const vt = d.vth(v.Vds, vsb), vt0 = d.vth(0, 0), id = d.id(v.Vgs, v.Vds, vsb), n = d.nf(vsb), vds_s = d.vdsat(v.Vgs, vsb);
    const vgs5 = range(Math.max(vt0, 0) + .3, 3, 5), imax = Math.max(d.id(3, 3, vsb), id) * 1.1, sc_ = imax > 1e-3 ? [1e3, 'mA'] : [1e6, 'µA'];
    const ser = vgs5.map(g => ({ col: C.c2, w: 1.5, pts: range(0, 3, 90).map(x => [x, d.id(g, x, vsb) * sc_[0]]) }));
    ser.push({ col: C.acc, w: 3, pts: range(0, 3, 90).map(x => [x, d.id(v.Vgs, x, vsb) * sc_[0]]) });
    ser.push({ col: C.mute, dash: [5, 4], w: 1.5, label: 'V_DS,sat locus', pts: range(vt0 + .05, 3, 40).map(g => { const s = d.vdsat(g, vsb); return [s, d.id(g, s, vsb) * sc_[0]]; }) });
    plot($('msOut'), { title: 'I_D–V_DS', x: { min: 0, max: 3, label: 'V_DS (V)' }, y: { min: 0, max: imax * sc_[0], label: 'I_D (' + sc_[1] + ')' }, series: ser, marks: [{ x: v.Vds, y: id * sc_[0], txt: `V_GS = ${v.Vgs.toFixed(2)} V` }] });
    const vgx = range(0, 3, 150), idl = vgx.map(g => [g, d.id(g, .05, vsb)]), ids = vgx.map(g => [g, d.id(g, Math.max(v.Vds, .05), vsb)]);
    const ss = .1 / Math.log10(d.id(vt0 - .15, .05) / d.id(vt0 - .25, .05)) * 1000;
    const ion = d.id(Math.max(v.Vds, .3), Math.max(v.Vds, .3), vsb), ioff = d.id(0, Math.max(v.Vds, .3), vsb);
    plot($('msTr'), { title: 'log I_D–V_GS', x: { min: 0, max: 3, label: 'V_GS (V)' }, y: { min: 1e-15, max: Math.max(1e-3, imax * 3), log: 1, label: 'I_D (A)' }, series: [{ pts: ids, col: C.acc, label: `V_DS = ${Math.max(v.Vds, .05).toFixed(2)} V` }, { pts: idl, col: C.c2, label: 'V_DS = 0.05 V' }], vl: [{ x: vt, col: C.mute, txt: 'V_th' }], marks: [{ x: v.Vgs, y: id }] });
    const dg = 1e-3, gm = (d.id(v.Vgs + dg, v.Vds, vsb) - d.id(v.Vgs - dg, v.Vds, vsb)) / (2 * dg), gds = (d.id(v.Vgs, v.Vds + dg, vsb) - d.id(v.Vgs, Math.max(v.Vds - dg, 0), vsb)) / (v.Vds > dg ? 2 * dg : dg);
    const region = v.Vgs < vt ? 'Subthreshold' : v.Vds < vds_s ? 'Linear (triode)' : 'Saturation';
    msState = { v, d, vt, id, n, vds_s, region, vsb };
    ro('r-ms', [['Threshold V_th', vt.toFixed(3) + ' V', 1], ['Region', region], ['Drain current', eng(id, 'A'), 1], ['Cₒₓ', (d.Cox * 1e7).toFixed(2) + ' fF/µm²'], ['2φF', (2 * d.phiF).toFixed(3) + ' V'], ['Body factor n', n.toFixed(2)], ['Subthreshold slope', ss.toFixed(0) + ' mV/dec'], ['gm', eng(gm, 'S')], ['Gain gm·ro', gds > 0 ? (gm / gds).toFixed(1) : '—', 0, 2], ['Ion / Ioff', sci(ion / ioff), 0, 2], ['γ (body)', d.gamma.toFixed(2) + ' √V', 0, 2], ['Scale length lt', (d.lt * 1e7).toFixed(1) + ' nm', 0, 3], ['DIBL', sc ? (d.ex * 1000).toFixed(0) + ' mV/V' : 'long-ch. ≈ 0', 0, 3]]);
    $('w-ms').innerHTML = region === 'Subthreshold' ? `<strong>Below threshold</strong> the channel is only weakly inverted: current is ${eng(id, 'A')} and falls 10× every ${ss.toFixed(0)} mV of gate voltage. This is the leakage that sets standby power.` : region === 'Saturation' ? `<strong>Saturated:</strong> V<sub>DS</sub> = ${v.Vds.toFixed(2)} V exceeds V<sub>DS,sat</sub> = ${vds_s.toFixed(2)} V, so the channel pinches off near the drain and I<sub>D</sub> ≈ ${eng(id, 'A')} barely depends on V<sub>DS</sub>. ${sc ? 'Velocity saturation lowers V<sub>DS,sat</sub> below the overdrive.' : ''}` : `<strong>Linear region:</strong> the channel runs from source to drain and the device acts as a ${eng(v.Vds / Math.max(id, 1e-15), 'Ω')} gate-controlled resistor.`;
    LAST.ms = { lab: 'MOSFET', in: `tox=${v.tox} nm, Na=${sci(v.Na)}, L=${v.L.toFixed(3)} um, W=${v.W} um, DI=${v.DI}e12, Vgs=${v.Vgs}, Vds=${v.Vds}, Vsb=${vsb}, ${sc ? 'short' : 'long'}`, out: `Vth=${vt.toFixed(3)} V, Id=${eng(id, 'A')}, SS=${ss.toFixed(0)} mV/dec, region=${region}` };
    drawMosX(performance.now());
  };
}
const parts = Array.from({ length: 46 }, (_, i) => ({ u: (i * .618) % 1, r: (i * .371) % 1 }));
let lastT = 0;
function drawMosX(t) {
  if (!msState) return; const F = fit($('msX')); if (!F) return;
  const { g, w, h } = F, s = msState, v = s.v, y0 = h * .42, tx = clamp(2 + v.tox * .7, 3, 16);
  const gx0 = w * .3, gx1 = w * .7, sd = h * .2;
  g.fillStyle = C.dark ? '#2a3d6e' : '#c9d4ee'; g.fillRect(0, y0, w, h - y0);
  g.fillStyle = C.ink; g.font = '600 12px "Red Hat Text",sans-serif'; g.textAlign = 'center'; g.fillText(`p-type body  Nₐ = ${sci(v.Na)} cm⁻³`, w / 2, h - 10);
  // depletion
  const vov = Math.max((v.Vgs - s.vt) / s.n, 0), vde = Math.min(v.Vds, vov), Qi = u => vov > 0 ? Math.sqrt(Math.max(vov * vov - u * (vov * vov - (vov - vde) ** 2), 0)) : 0;
  const dep0 = h * .12;
  g.fillStyle = C.dark ? 'rgba(160,190,255,.16)' : 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(gx0 - 6, y0);
  for (let i = 0; i <= 40; i++) { const u = i / 40, vc = vov - Qi(u); g.lineTo(gx0 + (gx1 - gx0) * u, y0 + dep0 * Math.sqrt((2 * s.d.phiF + Math.max(vc, 0) * (v.Vgs > s.vt ? 1 : u * v.Vds) + s.vsb) / (2 * s.d.phiF))); }
  g.lineTo(gx1 + 6, y0); g.fill(); g.strokeStyle = C.mute; g.setLineDash([4, 4]); g.lineWidth = 1; g.stroke(); g.setLineDash([]);
  // source/drain
  const dr = Math.sqrt(1 + v.Vds) * 8;
  g.fillStyle = C.dark ? 'rgba(160,190,255,.14)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(w * .81, y0, w * .11 + dr, sd + dr, 0, 0, Math.PI); g.fill();
  g.fillStyle = '#2f8f5b';
  for (const [a, b] of [[w * .08, gx0 + 4], [gx1 - 4, w * .92]]) { g.beginPath(); g.moveTo(a, y0); g.lineTo(b, y0); g.quadraticCurveTo(b + 4, y0 + sd, (a + b) / 2, y0 + sd); g.quadraticCurveTo(a - 4, y0 + sd, a, y0); g.fill(); }
  g.fillStyle = '#fff'; g.font = '600 12px "Red Hat Text",sans-serif'; g.fillText('Source n⁺', w * .19, y0 + sd * .55); g.fillText('Drain n⁺', w * .81, y0 + sd * .55);
  // channel
  const chMax = h * .07, qmax = Math.max(3 - s.vt, .2);
  g.fillStyle = rgba(C.c2, .85); g.beginPath(); g.moveTo(gx0, y0);
  for (let i = 0; i <= 50; i++) { const u = i / 50; const q = Qi(u) / qmax; g.lineTo(gx0 + (gx1 - gx0) * u, y0 + 1.5 + chMax * q); }
  g.lineTo(gx1, y0); g.fill();
  if (s.region === 'Saturation' && vov > 0) { g.fillStyle = C.acc; g.font = '600 11px "Red Hat Text",sans-serif'; g.textAlign = 'right'; g.fillText('pinch-off', gx1 - 4, y0 + chMax + 18); }
  // electrons
  const sp = s.id > 0 ? clamp((Math.log10(s.id) + 13) / 10, .02, 1) : 0, dt = Math.min(50, t - lastT); lastT = t;
  const dens = clamp((Math.log10(Math.max(s.id, 1e-18)) + 12) / 9, .05, 1);
  g.fillStyle = C.dark ? '#cfe2ff' : '#0b3a8a';
  parts.forEach((p, i) => { if (i / parts.length > dens) return; const q = Qi(p.u) / qmax; p.u += sp * .0006 * dt * (q > .02 ? 1 : 3); if (p.u > 1) p.u -= 1; const x = gx0 + (gx1 - gx0) * p.u, y = y0 + 2 + p.r * Math.max(chMax * q, 3); g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); });
  // oxide & gate
  g.fillStyle = C.dark ? '#cbd8f0' : '#f4f1d0'; g.fillRect(gx0 - 6, y0 - tx, gx1 - gx0 + 12, tx);
  g.fillStyle = '#e0115f'; g.fillRect(gx0 - 6, y0 - tx - h * .16, gx1 - gx0 + 12, h * .16);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('Gate (n⁺ poly)', w / 2, y0 - tx - h * .08 + 4);
  g.fillStyle = C.ink; g.font = '11px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.fillText(`tₒₓ = ${v.tox.toFixed(1)} nm`, gx1 + 12, y0 - tx - h * .1);
  // terminals
  g.font = '600 12px "Red Hat Mono",monospace'; g.textAlign = 'center'; g.fillStyle = C.ink;
  g.fillText(`V_G = ${v.Vgs.toFixed(2)} V`, w / 2, y0 - tx - h * .16 - 10); g.fillText('V_S = 0', w * .19, y0 - 10); g.fillText(`V_D = ${v.Vds.toFixed(2)} V`, w * .81, y0 - 10);
  g.textAlign = 'left'; g.font = '600 13px "Red Hat Text",sans-serif'; g.fillStyle = C.acc; g.fillText(s.region, 10, 18);
  g.fillStyle = C.mute; g.font = '12px "Red Hat Text",sans-serif'; g.fillText(`L = ${s.v.L < 1 ? (s.v.L * 1000).toFixed(0) + ' nm' : s.v.L.toFixed(2) + ' µm'} (drawn not to scale)   I_D = ${eng(s.id, 'A')}`, 10, 36);
}

// ================= 4. CMOS =================
{
  const get = panel('c-cm', [
    { id: 'cm-V', k: 'VDD', l: 'Supply V_DD', min: .15, max: 3.3, st: .05, v: 1.2, f: v => v.toFixed(2) + ' V' },
    { id: 'cm-tn', k: 'Vtn', l: 'nMOS V_tn', min: .15, max: .8, st: .01, v: .4, f: v => v.toFixed(2) + ' V' },
    { id: 'cm-tp', k: 'Vtp', l: 'pMOS |V_tp|', min: .15, max: .8, st: .01, v: .4, f: v => v.toFixed(2) + ' V' },
    { id: 'cm-r', k: 'r', l: 'Width ratio Wp/Wn', min: .5, max: 5, st: .1, v: 2.5, f: v => v.toFixed(1) },
    { id: 'cm-CL', k: 'CL', l: 'Load capacitance C_L', min: 0, max: 3, st: .05, v: 1.3, log: 1, f: v => v.toFixed(v < 10 ? 1 : 0) + ' fF' },
    { id: 'cm-f', k: 'f', l: 'Clock frequency', min: 0, max: 3.7, st: .05, v: 2.7, log: 1, f: v => v < 1000 ? v.toFixed(0) + ' MHz' : (v / 1000).toFixed(2) + ' GHz' },
    { id: 'cm-k', k: 'kn', l: 'μnCₒₓ', min: 100, max: 600, st: 10, v: 300, lv: 2, f: v => v + ' µA/V²' },
    { id: 'cm-a', k: 'a', l: 'Activity factor α', min: .05, max: 1, st: .05, v: .2, lv: 2, f: v => v.toFixed(2) },
    { id: 'cm-LD', k: 'LD', l: 'Logic depth (gates per op)', min: 5, max: 60, st: 1, v: 20, lv: 3, f: v => v }
  ], () => MOD.cmos());
  MOD.cmos = () => {
    const v = get(), V = v.VDD, CL = v.CL * 1e-15, kn = (level >= 2 ? v.kn : 300) * 1e-6, a = level >= 2 ? v.a : .2;
    const dn = { vt: v.Vtn, beta: kn * 2, n: 1.4, lam: .1 }, dp = { vt: v.Vtp, beta: kn / 2.5 * 2 * v.r, n: 1.4, lam: .1 };
    const In = (vi, vo, VV = V) => ekv(vi, vo, dn), Ip = (vi, vo, VV = V) => ekv(VV - vi, VV - vo, dp);
    const solve = (vi, VV = V) => { let lo = 0, hi = VV; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; (Ip(vi, m, VV) - In(vi, m, VV) > 0) ? lo = m : hi = m; } return (lo + hi) / 2; };
    const vin = range(0, V, 241), vout = vin.map(x => solve(x)), gain = vout.map((y, i) => i && i < 240 ? (vout[i + 1] - vout[i - 1]) / (vin[i + 1] - vin[i - 1]) : 0);
    let iM = vout.findIndex((y, i) => y <= vin[i]); const VM = iM > 0 ? vin[iM] : NaN;
    const iL = gain.findIndex(g => g < -1), iH = gain.length - 1 - [...gain].reverse().findIndex(g => g < -1);
    const VIL = iL > 0 ? vin[iL] : NaN, VIH = iL > 0 ? vin[iH] : NaN, VOL = vout[240], VOH = vout[0];
    const gmin = Math.min(...gain);
    plot($('cmVTC'), { title: 'VTC', x: { min: 0, max: V, label: 'V_in (V)' }, y: { min: 0, max: V * 1.02, label: 'V_out (V)' }, series: [{ pts: vin.map((x, i) => [x, vout[i]]), col: C.acc, w: 3, label: 'V_out' }, { pts: vin.map((x, i) => [x, -gain[i] / Math.max(-gmin, 1) * V]), col: C.c2, w: 1.5, dash: [4, 3], label: `|gain| (peak ${(-gmin).toFixed(1)})` }, { pts: [[0, 0], [V, V]], col: C.line, w: 1 }], vl: [isFinite(VIL) && { x: VIL, col: C.c3, txt: 'V_IL' }, isFinite(VIH) && { x: VIH, col: C.c3, txt: 'V_IH', dy: 14 }].filter(Boolean), marks: isFinite(VM) ? [{ x: VM, y: VM, txt: 'V_M ' + VM.toFixed(2) }] : [] });
    // transient
    const Ion = Math.min(In(V, V), Ip(0, 0)), tpe = CL * V / (2 * Math.max(Ion, 1e-18)), Tt = 40 * tpe, N = 6000, dt = Tt / N;
    const vi = t => { const t1 = .1 * Tt, t2 = .55 * Tt, tr = tpe; return t < t1 ? 0 : t < t1 + tr ? V * (t - t1) / tr : t < t2 ? V : t < t2 + tr ? V * (1 - (t - t2) / tr) : 0; };
    let vo = V; const wv = [], wi = []; let tHL = NaN, tLH = NaN;
    for (let k = 0; k <= N; k++) { const t = k * dt, x = vi(t); if (k % 20 === 0) { wv.push([t, vo]); wi.push([t, x]); } const nv = vo + dt * (Ip(x, vo) - In(x, vo)) / CL; if (isNaN(tHL) && t > .1 * Tt && vo > V / 2 && nv <= V / 2) tHL = t - (.1 * Tt + tpe / 2); if (isNaN(tLH) && t > .55 * Tt && vo < V / 2 && nv >= V / 2) tLH = t - (.55 * Tt + tpe / 2); vo = clamp(nv, -.2, V + .2); }
    const tu = tpe < 1e-9 ? [1e12, 'ps'] : tpe < 1e-6 ? [1e9, 'ns'] : [1e6, 'µs'];
    plot($('cmTr'), { title: 'Step response', x: { min: 0, max: Tt * tu[0], label: 't (' + tu[1] + ')' }, y: { min: -.05 * V, max: V * 1.1, label: 'V' }, series: [{ pts: wi.map(([t, y]) => [t * tu[0], y]), col: C.c2, w: 1.5, label: 'V_in' }, { pts: wv.map(([t, y]) => [t * tu[0], y]), col: C.acc, w: 3, label: 'V_out' }], hl: [{ y: V / 2, col: C.mute, txt: '50 %' }] });
    const f = v.f * 1e6, Pd = a * CL * V * V * f, Ilk = (In(0, V) + Ip(V, 0)) / 2, Pl = V * Ilk, tp = (tHL + tLH) / 2;
    if (level >= 3) {
      const Vs = range(.1, 1.5, 70), E = Vs.map(VV => { const n_ = ekv(VV, VV, dn), p_ = ekv(VV, VV, dp), io = (n_ + p_) / 2, t_ = .52 * CL * VV / io, il = (ekv(0, VV, dn) + ekv(0, VV, dp)) / 2; return [VV, v.LD * a * CL * VV * VV, VV * il * v.LD * v.LD * t_]; });
      const tot = E.map(e => [e[0], (e[1] + e[2]) * 1e15]), mi = tot.reduce((b, e) => e[1] < b[1] ? e : b);
      plot($('cmE'), { title: 'Energy per operation', x: { min: .1, max: 1.5, label: 'V_DD (V)' }, y: { min: 1e-3, max: 1e3, log: 1, label: 'fJ' }, series: [{ pts: E.map(e => [e[0], e[1] * 1e15]), col: C.c2, label: 'dynamic' }, { pts: E.map(e => [e[0], e[2] * 1e15]), col: C.c4, label: 'leakage' }, { pts: tot, col: C.acc, w: 3, label: 'total' }], marks: [{ x: mi[0], y: mi[1], txt: `min ${mi[1].toPrecision(2)} fJ at ${mi[0].toFixed(2)} V` }], vl: [{ x: V, col: C.mute, txt: 'your V_DD' }] });
    }
    ro('r-cm', [['Switching V_M', fx(VM) + ' V', 1], ['NM_L / NM_H', isFinite(VIL) ? fx(VIL - VOL) + ' / ' + fx(VOH - VIH) + ' V' : 'no gain > 1'], ['Peak gain', (-gmin).toFixed(1)], ['t_pHL', eng(tHL, 's'), 1], ['t_pLH', eng(tLH, 's')], ['Max toggle rate', eng(1 / (tHL + tLH), 'Hz')], ['Dynamic power', eng(Pd, 'W')], ['Leakage power', eng(Pl, 'W')], ['Energy / switch', eng(CL * V * V, 'J'), 0, 2]]);
    const slow = f > 1 / (tHL + tLH);
    $('w-cm').innerHTML = `${isFinite(VM) && Math.abs(VM - V / 2) < .05 * V ? '<strong>Balanced inverter:</strong> V<sub>M</sub> sits at V<sub>DD</sub>/2, so both noise margins are equal.' : `<strong>V<sub>M</sub> = ${fx(VM)} V</strong> is ${VM > V / 2 ? 'above' : 'below'} V<sub>DD</sub>/2 — the ${VM > V / 2 ? 'pMOS' : 'nMOS'} is stronger. Adjust Wp/Wn to centre it.`} Delay ≈ ${eng(tp, 's')}; ${slow ? `<strong>the clock you set is faster than this gate can toggle.</strong>` : `dynamic power ${eng(Pd, 'W')} dominates leakage by ${sci(Pd / Pl)}×.`}`;
    LAST.cm = { lab: 'CMOS inverter', in: `VDD=${V}, Vtn=${v.Vtn}, |Vtp|=${v.Vtp}, Wp/Wn=${v.r}, CL=${v.CL.toFixed(1)} fF, f=${v.f.toFixed(0)} MHz`, out: `VM=${fx(VM)}, NML=${fx(VIL - VOL)}, NMH=${fx(VOH - VIH)}, tpHL=${eng(tHL, 's')}, tpLH=${eng(tLH, 's')}, Pdyn=${eng(Pd, 'W')}, Pleak=${eng(Pl, 'W')}` };
  };
}

// ================= 5. LAYOUT =================
{
  const LAY = {
    INV: { w: 20, h: 40, r: [['nwell', 0, 20, 20, 20], ['ndiff', 4, 7, 12, 6], ['pdiff', 4, 25, 12, 8], ['poly', 9, 4, 2, 32], ['poly', 3, 17, 7, 4], ['metal', 0, 0, 20, 4], ['metal', 0, 36, 20, 4], ['metal', 4.5, 2, 3, 10], ['metal', 4.5, 27, 3, 10], ['metal', 12.5, 8, 3, 23], ['metal', 2, 17, 5, 4], ['ct', 5, 9, 2, 2], ['ct', 13, 9, 2, 2], ['ct', 5, 28, 2, 2], ['ct', 13, 28, 2, 2], ['ct', 3.5, 18, 2, 2]], t: [['GND', 10, 2], ['VDD', 10, 38], ['A', 1, 19], ['Y', 17.5, 19]] },
    NAND2: { w: 22, h: 40, r: [['nwell', 0, 20, 22, 20], ['ndiff', 3, 7, 16, 6], ['pdiff', 3, 25, 16, 8], ['poly', 7, 4, 2, 32], ['poly', 13, 4, 2, 32], ['poly', 2, 18, 6, 4], ['poly', 13, 19, 8, 4], ['metal', 0, 0, 22, 4], ['metal', 0, 36, 22, 4], ['metal', 3.5, 2, 3, 10], ['metal', 3.5, 27, 3, 10], ['metal', 15.5, 27, 3, 10], ['metal', 9.5, 14, 3, 17], ['metal', 9.5, 14, 10, 3], ['metal', 16, 8, 3, 9], ['ct', 4, 9, 2, 2], ['ct', 16.5, 9, 2, 2], ['ct', 4, 28, 2, 2], ['ct', 10, 28, 2, 2], ['ct', 16, 28, 2, 2], ['ct', 2.5, 19, 2, 2], ['ct', 18.5, 20, 2, 2]], t: [['GND', 11, 2], ['VDD', 11, 38], ['A', 1, 21], ['B', 21, 22], ['Y', 21, 15.5]] },
    NOR2: { w: 22, h: 40, r: [['nwell', 0, 20, 22, 20], ['ndiff', 3, 7, 16, 6], ['pdiff', 3, 25, 16, 8], ['poly', 7, 4, 2, 32], ['poly', 13, 4, 2, 32], ['poly', 2, 18, 6, 4], ['poly', 13, 15, 8, 4], ['metal', 0, 0, 22, 4], ['metal', 0, 36, 22, 4], ['metal', 3.5, 2, 3, 10], ['metal', 15.5, 2, 3, 10], ['metal', 3.5, 27, 3, 10], ['metal', 9.5, 8, 3, 17], ['metal', 9.5, 22, 10, 3], ['metal', 16, 22, 3, 9], ['ct', 4, 9, 2, 2], ['ct', 10, 9, 2, 2], ['ct', 16, 9, 2, 2], ['ct', 4, 28, 2, 2], ['ct', 16.5, 28, 2, 2], ['ct', 2.5, 19, 2, 2], ['ct', 18.5, 16, 2, 2]], t: [['GND', 11, 2], ['VDD', 11, 38], ['A', 1, 21], ['B', 21, 14], ['Y', 21, 23.5]] }
  };
  const ST = { nwell: 'fill:rgba(63,209,163,.16);stroke:#2e9e7b;stroke-dasharray:.6 .4;stroke-width:.15', ndiff: 'fill:#2e9e5b;opacity:.75', pdiff: 'fill:#c07a2a;opacity:.75', poly: 'fill:#e0115f;opacity:.8', metal: 'fill:#1d6fd8;opacity:.45', ct: 'fill:var(--ink)' };
  const LN = { nwell: 'n-well', ndiff: 'n-diff', pdiff: 'p-diff', poly: 'Poly', ct: 'Contact', metal: 'Metal 1' };
  const on = { nwell: 1, ndiff: 1, pdiff: 1, poly: 1, ct: 1, metal: 1 }, inp = { A: 1, B: 0 };
  const get = panel('c-ly', [{ id: 'ly-g', k: 'g', l: 'Gate', opts: [['INV', 'Inverter'], ['NAND2', '2-input NAND'], ['NOR2', '2-input NOR']], v: 'NAND2' }, { id: 'ly-n', k: 'node', l: 'Process node (λ = node/2)', opts: [['350', '350 nm'], ['180', '180 nm'], ['90', '90 nm'], ['45', '45 nm']], v: '180', num: 1 }], () => MOD.layout());
  $('lyLayers').innerHTML = Object.keys(LN).map(k => `<button class="btn" data-ly="${k}" aria-pressed="true" style="padding:6px 10px">${LN[k]}</button>`).join('');
  $('lyLayers').onclick = e => { const b = e.target.closest('[data-ly]'); if (!b) return; on[b.dataset.ly] ^= 1; b.setAttribute('aria-pressed', !!on[b.dataset.ly]); b.style.opacity = on[b.dataset.ly] ? 1 : .5; MOD.layout(); };
  $('lyIn').onclick = e => { const b = e.target.closest('[data-in]'); if (!b) return; inp[b.dataset.in] ^= 1; MOD.layout(); };
  const fet = (x, y1, y2, p, lab, onn) => `<path d="M${x} ${y1}v14M${x} ${y2 - 14}v14" stroke="var(--ink)" stroke-width="2"/><path d="M${x} ${y1 + 14}V${y2 - 14}" stroke="${onn ? 'var(--c3)' : 'var(--line)'}" stroke-width="5"/><path d="M${x} ${y1 + 14}h-0" /><path d="M${x - 9} ${y1 + 17}V${y2 - 17}" stroke="var(--ink)" stroke-width="2.5"/>${p ? `<circle cx="${x - 14}" cy="${(y1 + y2) / 2}" r="4" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="M${x - 18} ${(y1 + y2) / 2}h-18" stroke="var(--ink)" stroke-width="2"/>` : `<path d="M${x - 9} ${(y1 + y2) / 2}h-27" stroke="var(--ink)" stroke-width="2"/>`}<text x="${x - 42}" y="${(y1 + y2) / 2 + 5}" text-anchor="end" font-size="14" font-weight="700" fill="${inp[lab] ? 'var(--acc)' : 'var(--mute)'}">${lab}=${inp[lab]}</text><text x="${x + 8}" y="${(y1 + y2) / 2 + 4}" font-size="10" fill="var(--mute)">${p ? 'pMOS' : 'nMOS'}</text>`;
  const w_ = (d) => `<path d="${d}" stroke="var(--ink)" stroke-width="2" fill="none"/>`;
  MOD.layout = () => {
    const v = get(), G = v.g, A = inp.A, B = inp.B, L = LAY[G];
    $('lyIn').innerHTML = ['A', 'B'].filter(k => G !== 'INV' || k === 'A').map(k => `<button class="btn ${inp[k] ? 'pri' : ''}" data-in="${k}">${k} = ${inp[k]}</button>`).join('');
    const Y = G === 'INV' ? +!A : G === 'NAND2' ? +!(A && B) : +!(A || B);
    let s = `<path d="M60 20h140" stroke="var(--ink)" stroke-width="3"/><text x="205" y="25" font-size="12" fill="var(--mute)">V_DD</text><path d="M140 280h20l-10 10z" fill="var(--ink)"/><text x="165" y="292" font-size="12" fill="var(--mute)">GND</text>`;
    if (G === 'INV') s += fet(150, 20, 120, 1, 'A', !A) + w_('M150 120V180') + fet(150, 180, 280, 0, 'A', A) + w_('M150 150H225');
    if (G === 'NAND2') s += fet(100, 20, 110, 1, 'A', !A) + fet(200, 20, 110, 1, 'B', !B) + w_('M100 110H200M150 110V150') + fet(150, 150, 215, 0, 'A', A) + fet(150, 215, 280, 0, 'B', B) + w_('M150 130H225');
    if (G === 'NOR2') s += fet(150, 20, 85, 1, 'A', !A) + fet(150, 85, 150, 1, 'B', !B) + w_('M150 150V185M100 185H200') + fet(100, 185, 280, 0, 'A', A) + fet(200, 185, 280, 0, 'B', B) + w_('M100 280H200M150 165H230');
    s += `<circle cx="${G === 'NOR2' ? 230 : 225}" cy="${G === 'INV' ? 150 : G === 'NAND2' ? 130 : 165}" r="9" fill="${Y ? 'var(--acc)' : 'var(--line)'}"/><text x="${G === 'NOR2' ? 230 : 225}" y="${(G === 'INV' ? 150 : G === 'NAND2' ? 130 : 165) - 14}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">Y=${Y}</text>`;
    $('lySch').innerHTML = s;
    const rows = G === 'INV' ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]], fn = r => G === 'INV' ? +!r[0] : G === 'NAND2' ? +!(r[0] && r[1]) : +!(r[0] || r[1]);
    $('lyTT').innerHTML = `<table style="margin-top:8px"><thead><tr><th>A</th>${G !== 'INV' ? '<th>B</th>' : ''}<th>Y</th></tr></thead><tbody>${rows.map(r => `<tr style="${r[0] === A && (G === 'INV' || r[1] === B) ? 'background:var(--soft);font-weight:700' : ''}"><td>${r[0]}</td>${G !== 'INV' ? `<td>${r[1]}</td>` : ''}<td>${fn(r)}</td></tr>`).join('')}</tbody></table>`;
    const H = L.h; $('lyLay').setAttribute('viewBox', `-1 -1 ${L.w + 2} ${H + 2}`);
    let g = '';
    for (let x = 0; x <= L.w; x += 2) g += `<path d="M${x} 0V${H}" stroke="var(--line)" stroke-width=".05"/>`;
    for (let y = 0; y <= H; y += 2) g += `<path d="M0 ${y}H${L.w}" stroke="var(--line)" stroke-width=".05"/>`;
    for (const k of ['nwell', 'ndiff', 'pdiff', 'poly', 'metal', 'ct']) if (on[k]) for (const r of L.r.filter(r => r[0] === k)) g += `<rect x="${r[1]}" y="${H - r[2] - r[4]}" width="${r[3]}" height="${r[4]}" style="${ST[k]}"/>`;
    for (const [t, x, y] of L.t) g += `<text x="${x}" y="${H - y + .6}" font-size="1.7" font-weight="700" text-anchor="middle" fill="var(--ink)">${t}</text>`;
    $('lyLay').innerHTML = g;
    const lam = v.node / 2 / 1000, area = L.w * L.h;
    ro('r-ly', [['Cell size', `${L.w}λ × ${L.h}λ`], ['λ', (lam * 1000).toFixed(1) + ' nm'], ['Area', (area * lam * lam).toFixed(3) + ' µm²', 1], ['Transistors', G === 'INV' ? 2 : 4], ['Gates per mm²', sci(1e6 / (area * lam * lam))]]);
    LAST.ly = { lab: 'Layout', in: `${G}, A=${A}, B=${B}, node=${v.node} nm`, out: `Y=${Y}, area=${(area * lam * lam).toFixed(3)} um2` };
    if (level >= 2) MOD.le();
  };
  const GT = { INV: [1, 1], NAND2: [4 / 3, 2], NAND3: [5 / 3, 3], NOR2: [5 / 3, 2], NOR3: [7 / 3, 3] };
  const op = [['INV', 'Inverter (g=1, p=1)'], ['NAND2', 'NAND2 (g=4/3, p=2)'], ['NAND3', 'NAND3 (g=5/3, p=3)'], ['NOR2', 'NOR2 (g=5/3, p=2)'], ['NOR3', 'NOR3 (g=7/3, p=3)']];
  const getL = panel('c-le', [{ id: 'le-1', k: 's1', l: 'Stage 1', opts: op, v: 'NAND2' }, { id: 'le-2', k: 's2', l: 'Stage 2', opts: op, v: 'INV' }, { id: 'le-3', k: 's3', l: 'Stage 3', opts: [['-', '— none —'], ...op], v: 'NOR2' }, { id: 'le-4', k: 's4', l: 'Stage 4', opts: [['-', '— none —'], ...op], v: 'INV' }, { id: 'le-H', k: 'H', l: 'Electrical effort H = C_out/C_in', min: 0, max: 3, st: .05, v: 1.8, log: 1, f: v => v.toFixed(1) }, { id: 'le-L', k: 'Ln', l: 'Process (for τ)', opts: [['180', '180 nm'], ['90', '90 nm'], ['45', '45 nm'], ['22', '22 nm']], v: '90', num: 1 }], () => MOD.le());
  MOD.le = () => {
    const v = getL(), st = [v.s1, v.s2, v.s3, v.s4].filter(s => s && s !== '-'), N = st.length;
    const Gp = st.reduce((p, s) => p * GT[s][0], 1), P = st.reduce((p, s) => p + GT[s][1], 0), F = Gp * v.H, fh = F ** (1 / N), D = N * fh + P, tau = 72e-12 * v.Ln / 1000 / 5 * 5 / 5;
    const tauP = 72 * v.Ln / 1000 / 5 * 1e-9 * 1e3; // ps: FO4 ≈ 0.36 ns/µm × L, τ = FO4/5
    let cout = v.H; const cin = []; for (let i = N - 1; i >= 0; i--) { const c = GT[st[i]][0] * cout / fh; cin.unshift(c); cout = c; }
    ro('r-le', [['Path effort F', F.toFixed(1)], ['Stage effort f̂', fh.toFixed(2), 1], ['Delay D', D.toFixed(1) + ' τ', 1], ['Delay', (D * tauP).toFixed(1) + ' ps'], ['Best N ≈ log₄F', Math.max(1, Math.log(F) / Math.log(4)).toFixed(1)]]);
    const mx = Math.max(...cin, v.H);
    $('leBars').innerHTML = cin.map((c, i) => `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span style="width:70px;font-size:13px">${st[i]}</span><span style="height:16px;border-radius:4px;background:var(--c2);width:${Math.max(3, c / mx * 70)}%"></span><span class="mono" style="font-size:12.5px">${c.toFixed(2)}×</span></div>`).join('') + `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span style="width:70px;font-size:13px">Load</span><span style="height:16px;border-radius:4px;background:var(--acc);width:${v.H / mx * 70}%"></span><span class="mono" style="font-size:12.5px">${v.H.toFixed(1)}×</span></div><p class="cap">Input capacitance of each stage relative to stage 1, sized for equal effort f̂.</p>`;
  };
}

// ================= 6. INTERCONNECT =================
let icSim = null, icT0 = 0;
{
  const get = panel('c-ic', [
    { id: 'ic-L', k: 'L', l: 'Wire length', min: 1, max: 4.3, st: .02, v: 3, log: 1, f: v => v < 1000 ? v.toFixed(0) + ' µm' : (v / 1000).toFixed(2) + ' mm' },
    { id: 'ic-W', k: 'W', l: 'Width W', min: .03, max: 2, st: .01, v: .2, f: v => (v * 1000).toFixed(0) + ' nm' },
    { id: 'ic-t', k: 't', l: 'Thickness t', min: .03, max: 2, st: .01, v: .36, f: v => (v * 1000).toFixed(0) + ' nm' },
    { id: 'ic-H', k: 'H', l: 'Dielectric to ground H', min: .05, max: 2, st: .01, v: .3, f: v => (v * 1000).toFixed(0) + ' nm' },
    { id: 'ic-S', k: 'S', l: 'Spacing to neighbours S', min: .03, max: 2, st: .01, v: .2, f: v => (v * 1000).toFixed(0) + ' nm' },
    { id: 'ic-m', k: 'm', l: 'Metal', opts: [['Cu', 'Copper (1.7 µΩ·cm)'], ['Al', 'Aluminium (2.7 µΩ·cm)']], v: 'Cu' },
    { id: 'ic-k', k: 'k', l: 'Dielectric constant k', min: 1.5, max: 4.2, st: .1, v: 2.7, f: v => v.toFixed(1) },
    { id: 'ic-R0', k: 'R0', l: 'Driver resistance R₀', min: .5, max: 30, st: .5, v: 8, f: v => v + ' kΩ' },
    { id: 'ic-C0', k: 'C0', l: 'Repeater input cap C₀', min: .3, max: 5, st: .1, v: 1.5, lv: 2, f: v => v.toFixed(1) + ' fF' },
    { id: 'ic-CL', k: 'CL', l: 'Load C_L', min: 1, max: 100, st: 1, v: 10, f: v => v + ' fF' }
  ], () => MOD.interconnect());
  const model = v => {
    const lam = .039, rho0 = v.m === 'Cu' ? 1.7e-2 : 2.7e-2, rho = v.m === 'Cu' ? rho0 * (1 + .375 * lam / v.t * .75 + 1.5 * lam / v.W * .3 / .7) : rho0;
    const e = v.k * 8.854e-18, th = v.t / v.H, cg = e * (1.15 * v.W / v.H + 2.8 * th ** .222), cc = Math.max(e * (.03 * v.W / v.H + .83 * th - .07 * th ** .222) * (v.S / v.H) ** -1.34, 0);
    return { rho, r: rho / (v.W * v.t), c: cg + 2 * cc, cc, cg };
  };
  const delays = (v, M, L) => {
    const R0 = v.R0 * 1e3, C0 = (level >= 2 ? v.C0 : 1.5) * 1e-15, CL = v.CL * 1e-15, Rw = M.r * L, Cw = M.c * L;
    const d0 = .69 * R0 * (C0 + Cw + CL) + .38 * Rw * Cw + .69 * Rw * CL;
    const k = Math.max(1, Math.sqrt(.38 * Rw * Cw / (.69 * R0 * C0))), hh = Math.max(1, Math.sqrt(R0 * Cw / (Rw * C0)));
    const dr = k * (.69 * (R0 / hh) * (hh * C0 + Cw / k) + .38 * (Rw / k) * (Cw / k) + .69 * (Rw / k) * hh * C0);
    return { Rw, Cw, R0, C0, CL, d0, k, hh, dr: Math.min(dr, d0) };
  };
  const simulate = (D) => { // backward-Euler RC ladder
    const N = 24, n = N + 1, Rs = D.Rw / N, Tend = 3 * D.d0, S = 240, dt = Tend / S;
    const Cn = Array.from({ length: n }, (_, i) => i === 0 ? D.C0 + D.Cw / (2 * N) : i === N ? D.Cw / (2 * N) + D.CL : D.Cw / N);
    const G0 = 1 / D.R0, Gs = 1 / Rs; let vv = new Float64Array(n); const hist = [Array.from(vv)];
    const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
    for (let s = 0; s < S; s++) {
      for (let i = 0; i < n; i++) { const gl = i === 0 ? G0 : Gs, gr = i < N ? Gs : 0; a[i] = i ? -Gs : 0; c[i] = i < N ? -Gs : 0; b[i] = Cn[i] / dt + gl + gr; d[i] = Cn[i] / dt * vv[i] + (i === 0 ? G0 : 0); }
      for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
      const x = new Float64Array(n); x[N] = d[N] / b[N]; for (let i = N - 1; i >= 0; i--) x[i] = (d[i] - c[i] * x[i + 1]) / b[i];
      vv = x; hist.push(Array.from(x));
    }
    let t50 = NaN; for (let s = 1; s < hist.length; s++) if (hist[s][N] >= .5 && hist[s - 1][N] < .5) { t50 = dt * (s - 1 + (.5 - hist[s - 1][N]) / (hist[s][N] - hist[s - 1][N])); break; }
    return { hist, dt, Tend, N, t50 };
  };
  MOD.interconnect = () => {
    const v = get(), M = model(v), D = delays(v, M, v.L);
    icSim = simulate(D); icSim.D = D; icT0 = performance.now();
    const Ls = range(10, 2e4, 80, 1), du = D.d0 < 1e-9 ? [1e12, 'ps'] : [1e9, 'ns'];
    plot($('icD'), { title: 'Delay vs length', x: { min: 10, max: 2e4, log: 1, label: 'length (µm)' }, y: { min: 1e-13, max: 1e-7, log: 1, label: 'delay (s)' }, series: [{ pts: Ls.map(L => [L, delays(v, M, L).d0]), col: C.acc, label: 'unbuffered' }, { pts: Ls.map(L => [L, delays(v, M, L).dr]), col: C.c3, label: 'optimal repeaters', lv: 2 }].filter(s => level >= 2 || !s.lv), marks: [{ x: v.L, y: D.d0 }] });
    ro('r-ic', [['r', (M.r).toFixed(2) + ' Ω/µm'], ['c', (M.c * 1e15).toFixed(3) + ' fF/µm'], ['R_wire', eng(D.Rw, 'Ω')], ['C_wire', eng(D.Cw, 'F')], ['Elmore delay', eng(D.d0, 's'), 1], ['Simulated t₅₀', eng(icSim.t50, 's')], ['Repeaters k, size h', `${Math.round(D.k)}, ${D.hh.toFixed(0)}×`, 0, 2], ['Delay with repeaters', eng(D.dr, 's'), 1, 2], ['Coupling share', (2 * M.cc / M.c * 100).toFixed(0) + ' %', 0, 3], ['ρ_eff (size effect)', (M.rho * 100).toFixed(2) + ' µΩ·cm', 0, 3]]);
    const wd = .38 * D.Rw * D.Cw / D.d0;
    $('w-ic').innerHTML = wd > .5 ? `<strong>Wire-dominated:</strong> ${Math.round(wd * 100)} % of the delay is the wire's own RC, which grows as L². ${level >= 2 ? `Cutting it into ${Math.round(D.k)} segments with repeaters gives ${eng(D.dr, 's')} — ${(D.d0 / D.dr).toFixed(1)}× faster.` : 'Switch to M.Tech to see repeater insertion.'}` : `<strong>Driver-dominated:</strong> the ${v.R0} kΩ driver charging ${eng(D.Cw + D.CL, 'F')} sets most of the ${eng(D.d0, 's')} delay. A bigger driver helps more than a better wire.`;
    LAST.ic = { lab: 'Interconnect', in: `L=${v.L.toFixed(0)} um, W=${v.W}, t=${v.t}, H=${v.H}, S=${v.S}, ${v.m}, k=${v.k}, R0=${v.R0}k, CL=${v.CL}f`, out: `Rw=${eng(D.Rw, 'Ohm')}, Cw=${eng(D.Cw, 'F')}, Elmore=${eng(D.d0, 's')}, t50=${eng(icSim.t50, 's')}, rep=${eng(D.dr, 's')}` };
    drawIC(performance.now());
  };
  $('icPlay').onclick = () => { icT0 = performance.now(); kick(); };
}
function drawIC(t) {
  if (!icSim) return; const F = fit($('icW')); if (!F) return;
  const { g, w, h } = F, S = icSim.hist.length - 1, fr = RM ? S : clamp(Math.floor((t - icT0) / 2600 * S), 0, S), V = icSim.hist[fr], N = icSim.N;
  const top = 14, bh = h * .2, L = 70, R = w - 50;
  g.fillStyle = C.ink; g.font = '600 12px "Red Hat Text",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.beginPath(); g.moveTo(14, top); g.lineTo(14, top + bh); g.lineTo(50, top + bh / 2); g.closePath(); g.fillStyle = C.c2; g.fill(); g.fillStyle = '#fff'; g.font = '600 10px "Red Hat Text",sans-serif'; g.fillText('drv', 27, top + bh / 2);
  const mix = x => { const a = C.c2.match(/\d+/g).map(Number), b = C.acc.match(/\d+/g).map(Number); return `rgb(${a.map((u, i) => Math.round(u + (b[i] - u) * x)).join(',')})`; };
  for (let i = 0; i <= N; i++) { const x = L + (R - L) * i / (N + 1); g.fillStyle = mix(clamp(V[i], 0, 1)); g.fillRect(x, top + bh * .25, (R - L) / (N + 1) + .5, bh * .5); }
  g.fillStyle = C.mute; g.fillRect(R + 6, top + bh * .2, 12, bh * .6); g.font = '11px "Red Hat Text",sans-serif'; g.fillStyle = C.mute; g.fillText('C_L', R + 30, top + bh / 2);
  g.textAlign = 'left'; g.fillText(`t = ${eng(fr * icSim.dt, 's')}   far end ${(V[N] * 100).toFixed(0)} %`, L, top + bh + 6);
  const tu = icSim.Tend < 1e-9 ? [1e12, 'ps'] : [1e9, 'ns'], pick = i => icSim.hist.map((h_, s) => [s * icSim.dt * tu[0], h_[i]]);
  const P = plot(null, { box: { x: 0, y: top + bh + 14, w, h: h - top - bh - 14 }, x: { min: 0, max: icSim.Tend * tu[0], label: 't (' + tu[1] + ')' }, y: { min: 0, max: 1.05, label: 'V / V_step' }, series: [{ pts: pick(0), col: C.c2, label: 'near end' }, { pts: pick(N >> 1), col: C.c4, label: 'middle' }, { pts: pick(N), col: C.acc, w: 3, label: 'far end' }], vl: [{ x: fr * icSim.dt * tu[0], col: C.mute, dash: [2, 3] }, isFinite(icSim.t50) && { x: icSim.t50 * tu[0], col: C.acc, txt: 't₅₀' }, { x: icSim.D.d0 * tu[0], col: C.c3, txt: 'Elmore', dy: 14 }].filter(Boolean), hl: [{ y: .5, col: C.line }], legendLeft: 0 }, F);
  return fr < S;
}

// ================= 7. FAB =================
const FSTEPS = [
  { t: 'Wafer & crystal growth', d: 'A Czochralski boule is pulled from molten silicon with boron added, then sliced, lapped and polished into p-type wafers about 10 Ω·cm.', meta: [['Tool', 'CZ puller, wire saw, polisher'], ['Watch for', 'Dopant segregation along the boule, oxygen precipitates']] },
  { t: 'Pad oxide & nitride', d: 'A thin thermal pad oxide relieves stress; LPCVD silicon nitride on top acts as the oxidation mask and the CMP stop layer.', meta: [['Tool', 'Oxidation furnace, LPCVD'], ['Watch for', 'Oxide thickness uniformity, nitride stress']] },
  { t: 'Lithography — isolation mask', d: 'Photoresist is spun, exposed through mask 1 and developed, opening windows where isolation trenches will go.', meta: [['Mask', '#1 Active / STI'], ['Tool', 'Scanner (stepper), track'], ['Watch for', 'CD, overlay, focus (DOF)']] },
  { t: 'STI etch, fill & CMP', d: 'Trenches are plasma-etched into silicon, filled with HDP oxide and planarised by chemical-mechanical polishing down to the nitride.', meta: [['Tool', 'RIE etcher, HDP-CVD, CMP'], ['Watch for', 'Sidewall angle, dishing, nitride loss']] },
  { t: 'Twin-well implants & drive-in', d: 'High-energy phosphorus forms the n-well for pMOS and boron the p-well for nMOS; an anneal drives and activates the dopants.', meta: [['Mask', '#2 n-well, #3 p-well'], ['Tool', 'High-energy implanter, furnace'], ['Watch for', 'Well depth, latch-up']] },
  { t: 'Threshold-adjust implant', d: 'A shallow, low-dose implant sets the surface doping under each gate so that V_th lands on target.', meta: [['Mask', '#4 nVt, #5 pVt'], ['Tool', 'Medium-current implanter'], ['Watch for', 'Dose accuracy → V_th spread']] },
  { t: 'Gate oxidation', d: 'The pad oxide is stripped and a thin, ultra-clean dry oxide (or a high-k stack at advanced nodes) is grown as the gate dielectric.', meta: [['Tool', 'Dry oxidation / ALD'], ['Watch for', 'Thickness to ±0.1 nm, interface traps, tunnelling']] },
  { t: 'Poly-silicon deposition', d: 'LPCVD poly-silicon from silane at about 620 °C is deposited over the whole wafer as gate material.', meta: [['Tool', 'LPCVD furnace'], ['Watch for', 'Grain size, thickness uniformity']] },
  { t: 'Gate patterning', d: 'Mask 6 defines the gates; an anisotropic plasma etch removes poly and stops on the thin gate oxide. Gate length is set here.', meta: [['Mask', '#6 Poly'], ['Tool', 'Scanner, plasma etcher'], ['Watch for', 'CD control, oxide punch-through']] },
  { t: 'LDD implant & spacers', d: 'Light, shallow drain extensions soften the drain field; a conformal oxide/nitride film is etched back to leave sidewall spacers.', meta: [['Mask', '#7 nLDD, #8 pLDD'], ['Tool', 'Implanter, CVD, etch-back'], ['Watch for', 'Hot-carrier reliability, spacer width']] },
  { t: 'Source/drain implant & RTA', d: 'Heavy arsenic (n⁺) and boron (p⁺) implants self-align to gate and spacers; a rapid thermal anneal activates them with little diffusion.', meta: [['Mask', '#9 n⁺, #10 p⁺'], ['Tool', 'High-current implanter, RTA'], ['Watch for', 'Junction depth, sheet resistance']] },
  { t: 'Self-aligned silicide', d: 'A metal (Ti, Co or Ni) is deposited and reacted with exposed silicon only, cutting the resistance of gate, source and drain.', meta: [['Tool', 'PVD, RTA, selective wet strip'], ['Watch for', 'Bridging, junction leakage']] },
  { t: 'ILD, CMP & tungsten contacts', d: 'An inter-layer dielectric is deposited and polished flat; contact holes are etched and filled with tungsten plugs.', meta: [['Mask', '#11 Contact'], ['Tool', 'CVD, CMP, W-CVD'], ['Watch for', 'Contact resistance, open contacts']] },
  { t: 'Copper metal 1 (damascene)', d: 'Trenches in low-k dielectric are lined with a barrier, filled with electroplated copper and polished — this wires the inverter together.', meta: [['Mask', '#12 Metal 1'], ['Tool', 'PVD barrier, ECP, Cu CMP'], ['Watch for', 'Electromigration, dishing']] },
  { t: 'Passivation, probe & yield', d: 'A nitride passivation layer seals the chip; every die is probed on the wafer and failing dies are inked or mapped.', meta: [['Mask', '#13 Pad'], ['Tool', 'PECVD, wafer prober'], ['Watch for', 'Defect density D₀, parametric yield']] },
  { t: 'Dicing & packaging', d: 'Good dies are sawn out, attached and connected by wire bonds or flip-chip bumps, then sealed, tested and shipped.', meta: [['Tool', 'Dicing saw, bonder, final test'], ['Watch for', 'Junction temperature, thermal resistance']] }
];
let fabS = 0, fabT0 = 0;
function drawFab(t) {
  const F = fit($('fabX')); if (!F) return false;
  const { g, w, h } = F, sx = w / 1000, sy = h / 420, s = fabS, A = RM ? 1 : clamp((t - fabT0) / 700, 0, 1);
  const R = (x, y, ww, hh, col, alpha = 1, newL) => { g.globalAlpha = alpha * (newL ? A : 1); g.fillStyle = col; g.fillRect(x * sx, y * sy, ww * sx, hh * sy); g.globalAlpha = 1; if (newL && A < 1) { g.strokeStyle = C.acc; g.lineWidth = 2; g.strokeRect(x * sx, y * sy, ww * sx, hh * sy); } };
  const T = (txt, x, y, col = C.ink, al = 'center') => { g.fillStyle = col; g.font = '600 11.5px "Red Hat Text",sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(txt, x * sx, y * sy); };
  const dk = C.dark, sub = dk ? '#34497e' : '#b8c6e6', pw = dk ? '#3d5591' : '#a6b8e2', nw = dk ? '#2b6b5c' : '#9fd3c0', ox = dk ? '#7d93c4' : '#e6f1ff', nit = '#c9b37a';
  g.fillStyle = C.panel; g.fillRect(0, 0, w, h);
  R(0, 230, 1000, 190, sub);
  const STI = [[30, 110], [465, 535], [890, 970]], GN = [262, 312], GP = [688, 738];
  if (s >= 4) { R(0, 230, 500, 120, pw, 1, s === 4); R(500, 230, 500, 120, nw, 1, s === 4); }
  if (s >= 1 && s < 6) R(0, 226, 1000, 4, ox, 1, s === 1);
  if (s >= 1 && s <= 3) R(0, 212, 1000, 14, nit, 1, s === 1);
  if (s === 2) { for (const [a, b] of [[0, 30], [110, 465], [535, 890], [970, 1000]]) R(a, 190, b - a, 22, '#e89ac0', .9, 1); R(0, 40, 1000, 12, dk ? '#9aa6c2' : '#4a5570'); for (const [a, b] of STI) { R(a, 40, b - a, 12, C.panel); for (let k = 0; k < 3; k++) { const x = a + (b - a) * (k + .5) / 3; g.strokeStyle = '#7b4ae2'; g.lineWidth = 2; g.beginPath(); g.moveTo(x * sx, 60 * sy); g.lineTo(x * sx, 180 * sy); g.stroke(); g.beginPath(); g.moveTo(x * sx - 5, 172 * sy); g.lineTo(x * sx, 182 * sy); g.lineTo(x * sx + 5, 172 * sy); g.stroke(); } } T('mask 1 + 193 nm light', 500, 30, C.mute); T('photoresist', 290, 201, '#7a1747'); }
  if (s >= 3) for (const [a, b] of STI) R(a, s === 3 ? 212 : 224, b - a, s === 3 ? 88 : 76, ox, 1, s === 3);
  if (s === 4) { for (let x = 560; x < 880; x += 40) { g.strokeStyle = C.c3; g.lineWidth = 2; g.beginPath(); g.moveTo(x * sx, 120 * sy); g.lineTo(x * sx, 210 * sy); g.stroke(); } T('P⁺ ions → n-well', 715, 105, C.c3); }
  if (s >= 5) { g.setLineDash([4, 4]); g.strokeStyle = C.acc; g.lineWidth = 1.5; for (const [a, b] of [[110, 465], [535, 890]]) { g.beginPath(); g.moveTo(a * sx, 240 * sy); g.lineTo(b * sx, 240 * sy); g.stroke(); } g.setLineDash([]); }
  if (s >= 6) for (const [a, b] of [[110, 465], [535, 890]]) R(a, 225, b - a, 5, ox, 1, s === 6);
  if (s === 7) R(0, 190, 1000, 35, '#e0115f', .85, 1);
  if (s >= 8) for (const [a, b] of [GN, GP]) R(a, 190, b - a, 35, '#e0115f', .9, s === 8);
  if (s >= 9) { for (const [a, b] of [GN, GP]) { R(a - 16, 194, 16, 31, dk ? '#c3cde6' : '#dfe6f3', 1, s === 9); R(b, 194, 16, 31, dk ? '#c3cde6' : '#dfe6f3', 1, s === 9); }
    for (const [a, b, c] of [[GN[0] - 30, GN[0], '#2f8f5b'], [GN[1], GN[1] + 30, '#2f8f5b'], [GP[0] - 30, GP[0], '#b8663a'], [GP[1], GP[1] + 30, '#b8663a']]) R(a, 230, b - a, 10, c, .8, s === 9); }
  if (s >= 10) for (const [a, b, c] of [[110, GN[0] - 16, '#2f8f5b'], [GN[1] + 16, 465, '#2f8f5b'], [535, GP[0] - 16, '#b8663a'], [GP[1] + 16, 890, '#b8663a']]) R(a, 230, b - a, 32, c, 1, s === 10);
  if (s >= 11) { for (const [a, b] of [[110, GN[0] - 16], [GN[1] + 16, 465], [535, GP[0] - 16], [GP[1] + 16, 890], GN, GP]) R(a, a === GN[0] || a === GP[0] ? 184 : 226, b - a, 6, '#555b66', 1, s === 11); }
  if (s >= 12) { R(0, 90, 1000, 134, ox, .55, s === 12); for (const x of [170, 382, 598, 810]) R(x, 90, 18, 136, '#8a8f99', 1, s === 12); }
  if (s >= 13) { for (const [a, b] of [[140, 220], [360, 640], [780, 860]]) R(a, 66, b - a, 24, '#c87533', 1, s === 13); }
  if (s >= 14) R(0, 46, 1000, 20, '#d8c58e', .85, s === 14);
  if (s >= 15) { g.globalAlpha = A; g.fillStyle = '#9aa0aa'; g.beginPath(); g.arc(500 * sx, 30 * sy, 18 * Math.min(sx, sy) * 1.4, Math.PI, 0); g.fill(); g.globalAlpha = 1; R(470, 40, 60, 6, '#c87533'); T('solder bump (flip-chip)', 610, 26, C.mute); }
  if (s === 10 || s === 9 || s === 5) { for (let x = 140; x < 880; x += 46) { if (x > 465 && x < 535) continue; g.strokeStyle = s === 5 ? C.acc : C.c3; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x * sx, 120 * sy); g.lineTo(x * sx, 175 * sy); g.stroke(); } }
  // labels
  T('p-substrate', 500, 395, C.mute);
  if (s >= 4) { T('p-well → nMOS', 250, 330, C.ink); T('n-well → pMOS', 750, 330, C.ink); }
  if (s >= 3) T('STI', 70, 270, C.ink);
  if (s >= 8) { T('poly gate', 287, s >= 12 ? 160 : 175, s >= 12 ? C.ink : C.ink); }
  if (s >= 10) { T('n⁺', 190, 248, '#fff'); T('n⁺', 395, 248, '#fff'); T('p⁺', 600, 248, '#fff'); T('p⁺', 820, 248, '#fff'); }
  if (s >= 13) { T('GND', 180, 78, '#fff'); T('OUT', 500, 78, '#fff'); T('VDD', 820, 78, '#fff'); if (s < 15) T('IN → both gates (out of plane)', 500, 115, C.mute); }
  g.fillStyle = C.acc; g.font = '700 13px "Red Hat Display",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(`Step ${s + 1}/16 · ${FSTEPS[s].t}`, 10, 8);
  return A < 1;
}
// step widgets
const FW = [
  { // 0 CZ
    ctl: [{ id: 'f0-d', k: 'dp', l: 'Dopant', opts: [['.8', 'Boron (k₀ = 0.8)'], ['.35', 'Phosphorus (k₀ = 0.35)'], ['.3', 'Arsenic (k₀ = 0.3)'], ['.023', 'Antimony (k₀ = 0.023)']], v: '.8', num: 1 }, { id: 'f0-c', k: 'C0', l: 'Melt concentration C₀', min: 14, max: 17, st: .1, v: 15.2, log: 1, f: v => sci(v) + ' cm⁻³' }],
    eq: '<p>Scheil: <var>C</var><sub>s</sub> = <var>k</var><sub>0</sub><var>C</var><sub>0</sub>(1 − <var>f</var><sub>s</sub>)<sup><var>k</var><sub>0</sub>−1</sup> &nbsp; (<var>k</var><sub>0</sub> = segregation coefficient, <var>f</var><sub>s</sub> = fraction solidified)</p>',
    run: (v, cv) => { const k = v.dp, fs = range(0, .95, 80); plot(cv, { x: { min: 0, max: 1, label: 'fraction of boule solidified' }, y: { min: 1e13, max: 1e18, log: 1, label: 'C_s (cm⁻³)' }, series: [{ pts: fs.map(f => [f, k * v.C0 * (1 - f) ** (k - 1)]), col: C.acc, w: 3 }], hl: [{ y: v.C0, col: C.mute, txt: 'melt C₀' }] }); const a = k * v.C0, b = k * v.C0 * .1 ** (k - 1); return { ro: [['Seed end C_s', sci(a), 1], ['At 90 % C_s', sci(b)], ['Rise along boule', (b / a).toFixed(1) + '×']], why: k > .7 ? `<strong>Boron</strong> segregates little, so doping varies only ${(b / a).toFixed(1)}× from seed to tail — one reason p-type wafers are standard.` : `<strong>k₀ = ${k}</strong> pushes dopant into the melt; the tail is ${(b / a).toFixed(0)}× more doped than the seed end, so wafers are sorted by position.`, cap: 'Dopant concentration along the ingot.', rec: `k0=${k}, C0=${sci(v.C0)} -> Cs(0)=${sci(a)}, Cs(0.9)=${sci(b)}` }; }
  },
  { // 1 DG
    ctl: [{ id: 'f1-a', k: 'wet', l: 'Ambient', opts: [['0', 'Dry O₂'], ['1', 'Wet H₂O (steam)']], v: '0', num: 1 }, { id: 'f1-T', k: 'T', l: 'Temperature', min: 800, max: 1200, st: 25, v: 1000, f: v => v + ' °C' }, { id: 'f1-t', k: 't', l: 'Time', min: .5, max: 3, st: .02, v: 1.3, log: 1, f: v => v.toFixed(0) + ' min' }, { id: 'f1-o', k: 'o', l: 'Orientation', opts: [['1', '⟨100⟩'], ['0', '⟨111⟩']], v: '1', num: 1 }],
    eq: '<p>Deal–Grove: <var>x</var>² + <var>Ax</var> = <var>B</var>(<var>t</var> + τ) &nbsp; <var>B</var> = <var>C</var><sub>1</sub>e<sup>−<var>E</var><sub>1</sub>/<var>kT</var></sup>, &nbsp; <var>B</var>/<var>A</var> = <var>C</var><sub>2</sub>e<sup>−<var>E</var><sub>2</sub>/<var>kT</var></sup></p><p>Thin: <var>x</var> ≈ (<var>B</var>/<var>A</var>)<var>t</var> (linear, reaction-limited) &nbsp; thick: <var>x</var> ≈ √(<var>Bt</var>) (parabolic, diffusion-limited) &nbsp; Si consumed = 0.44<var>x</var></p>',
    run: (v, cv) => { const th = v.t / 60, dry = dealGrove(v.T, th, 0, v.o), wet = dealGrove(v.T, th, 1, v.o), m = v.wet ? wet : dry, ts = range(0, 2 * th, 80); plot(cv, { x: { min: 0, max: 2 * v.t, label: 't (min)' }, y: { min: 0, max: Math.max(wet.x(2 * th), 1e-3) * 1000 * 1.05, label: 'oxide (nm)' }, series: [{ pts: ts.map(t => [t * 60, dry.x(t) * 1000]), col: C.c2, w: v.wet ? 1.5 : 3, label: 'dry O₂' }, { pts: ts.map(t => [t * 60, wet.x(t) * 1000]), col: C.c3, w: v.wet ? 3 : 1.5, label: 'wet H₂O' }], marks: [{ x: v.t, y: m.xf * 1000, txt: (m.xf * 1000).toFixed(0) + ' nm' }] }); const lin = m.xf < m.A; return { ro: [['Oxide thickness', (m.xf * 1000).toFixed(1) + ' nm', 1], ['B', sci(m.B) + ' µm²/h'], ['B/A', sci(m.BA) + ' µm/h'], ['Si consumed', (m.xf * 440).toFixed(1) + ' nm'], ['Regime', lin ? 'linear' : 'parabolic']], why: `<strong>${(m.xf * 1000).toFixed(0)} nm</strong> in ${v.t.toFixed(0)} min at ${v.T} °C. ${lin ? 'Growth is still reaction-limited at the interface.' : 'Oxidant diffusion through the oxide now limits growth.'} Wet oxidation grows ${(wet.xf / dry.xf).toFixed(1)}× faster here.`, cap: 'Oxide thickness versus time, dry and wet.', rec: `${v.wet ? 'wet' : 'dry'}, ${v.T} C, ${v.t.toFixed(0)} min -> ${(m.xf * 1000).toFixed(1)} nm` }; }
  },
  { // 2 litho
    ctl: [{ id: 'f2-l', k: 'lam', l: 'Exposure wavelength', opts: [['436', 'g-line 436 nm'], ['365', 'i-line 365 nm'], ['248', 'KrF 248 nm'], ['193', 'ArF 193 nm'], ['134', 'ArF immersion (193/n = 134 nm)'], ['13.5', 'EUV 13.5 nm']], v: '193', num: 1 }, { id: 'f2-NA', k: 'NA', l: 'Numerical aperture NA', min: .25, max: .95, st: .01, v: .85, f: v => v.toFixed(2) }, { id: 'f2-cd', k: 'cd', l: 'Target line width (half-pitch)', min: 1, max: 3, st: .01, v: 2.1, log: 1, f: v => v.toFixed(0) + ' nm' }, { id: 'f2-th', k: 'th', l: 'Resist threshold', min: .2, max: .8, st: .01, v: .5, lv: 2, f: v => v.toFixed(2) }],
    eq: '<p>Rayleigh: <var>CD</var> = <var>k</var><sub>1</sub>λ/<var>NA</var> &nbsp; <var>DOF</var> = <var>k</var><sub>2</sub>λ/<var>NA</var>² &nbsp; <var>k</var><sub>1</sub> ≥ 0.25 for a single exposure</p><p data-lv="2">Image: <var>I</var>(<var>x</var>) = ½ + Σ <var>a</var><sub>n</sub>·MTF(<var>n</var>/<var>p</var>)·cos(2π<var>nx</var>/<var>p</var>), cut-off 2<var>NA</var>/λ (incoherent model)</p>',
    run: (v, cv) => { const lam = v.lam === 134 ? 193 : v.lam, NA = v.lam === 134 ? v.NA * 1.44 : v.NA, ai = aerial(lam, NA, v.cd), p = ai.p, xs = range(-p, p, 300), th = level >= 2 ? v.th : .5; let lw = 0; for (let i = 0; i < 300; i++) { const x = -p / 2 + p * i / 300; if (ai.I(x) > th) lw += p / 300; } const k1 = v.cd * NA / lam, dof = .5 * lam / NA ** 2; plot(cv, { x: { min: -p, max: p, label: 'x (nm)' }, y: { min: 0, max: 1.3, label: 'intensity' }, series: [{ pts: xs.map(x => [x, (((x / p % 1) + 1) % 1 < .25 || ((x / p % 1) + 1) % 1 > .75) ? 1 : 0]), col: C.line, w: 2, label: 'mask (clear = 1)' }, { pts: xs.map(x => [x, ai.I(x)]), col: C.acc, w: 3, label: 'aerial image' }], hl: [{ y: th, col: C.c2, txt: 'resist threshold' }] }); const ok = k1 >= .25 && ai.contrast > .2; return { ro: [['k₁', k1.toFixed(2), 1], ['Image contrast', (ai.contrast * 100).toFixed(0) + ' %'], ['Printed width', ok ? lw.toFixed(0) + ' nm' : 'not resolved', 1], ['Depth of focus', dof.toFixed(0) + ' nm'], ['Min CD at k₁ = 0.25', (.25 * lam / NA).toFixed(1) + ' nm']], why: !ok ? `<strong>Not printable in one exposure:</strong> k₁ = ${k1.toFixed(2)}${k1 < .25 ? ' is below the 0.25 physical limit' : ' leaves too little contrast'}. Use a shorter wavelength, higher NA, or split the pattern (multi-patterning).` : `<strong>${v.cd.toFixed(0)} nm lines</strong> print with ${(ai.contrast * 100).toFixed(0)} % contrast at k₁ = ${k1.toFixed(2)}${k1 < .4 ? ', which needs OPC and phase-shift masks in practice' : ''}. The depth of focus is only ${dof.toFixed(0)} nm, so the wafer must be flat — one reason CMP exists.`, cap: 'Aerial image through a line/space mask.', rec: `lambda=${v.lam}, NA=${v.NA}, CD=${v.cd.toFixed(0)} -> k1=${k1.toFixed(2)}, contrast=${(ai.contrast * 100).toFixed(0)}%` }; }
  },
  { // 3 STI
    ctl: [{ id: 'f3-d', k: 'dep', l: 'Trench depth target', min: 200, max: 500, st: 10, v: 350, f: v => v + ' nm' }, { id: 'f3-v', k: 'rv', l: 'Vertical etch rate', min: 50, max: 500, st: 10, v: 200, f: v => v + ' nm/min' }, { id: 'f3-l', k: 'rl', l: 'Lateral etch rate', min: 0, max: 100, st: 1, v: 12, f: v => v + ' nm/min' }, { id: 'f3-P', k: 'P', l: 'CMP pressure', min: 10, max: 50, st: 1, v: 20, f: v => v + ' kPa' }, { id: 'f3-s', k: 'sp', l: 'Pad velocity', min: .2, max: 2, st: .05, v: 1, f: v => v.toFixed(2) + ' m/s' }, { id: 'f3-o', k: 'ob', l: 'Oxide overburden', min: 200, max: 1000, st: 10, v: 500, f: v => v + ' nm' }],
    eq: '<p>Anisotropy <var>A</var> = 1 − <var>r</var><sub>lat</sub>/<var>r</var><sub>vert</sub> &nbsp; undercut = <var>r</var><sub>lat</sub>·<var>t</var><sub>etch</sub></p><p>Preston (CMP): removal rate = <var>K</var><sub>p</sub>·<var>P</var>·<var>v</var></p>',
    run: (v, cv) => { const te = v.dep / v.rv, uc = v.rl * te, A = 1 - v.rl / v.rv, rr = 1e-13 * v.P * 1e3 * v.sp * 1e9 * 60, tc = v.ob / rr, ang = Math.atan(v.rv / Math.max(v.rl, 1e-9)) * 180 / Math.PI, wtop = 200; plot(cv, { x: { min: -250, max: 250, label: 'x (nm)' }, y: { min: -v.dep * 1.2, max: 40, label: 'depth (nm)' }, series: [{ pts: [[-250, 0], [-wtop / 2 - uc, 0], [-wtop / 2, -v.dep], [wtop / 2, -v.dep], [wtop / 2 + uc, 0], [250, 0]], col: C.acc, w: 3, label: 'trench profile' }, { pts: [[-wtop / 2, 0], [-wtop / 2, 20], [wtop / 2, 20], [wtop / 2, 0]], col: C.mute, w: 1.5, dash: [4, 3], label: 'mask opening' }] }); return { ro: [['Etch time', te.toFixed(2) + ' min'], ['Undercut / side', uc.toFixed(0) + ' nm'], ['Anisotropy A', A.toFixed(2), 1], ['Sidewall angle', ang.toFixed(1) + '°'], ['CMP rate', rr.toFixed(0) + ' nm/min'], ['CMP time', tc.toFixed(1) + ' min', 1]], why: A > .9 ? `<strong>Near-vertical trench</strong> (A = ${A.toFixed(2)}): ion bombardment in the plasma drives the etch straight down, which keeps isolation narrow.` : `<strong>Too isotropic</strong> (A = ${A.toFixed(2)}): ${uc.toFixed(0)} nm of undercut per side eats into the active area. Raise ion energy or add sidewall passivation.`, cap: 'Etched trench profile.', rec: `depth=${v.dep}, rv=${v.rv}, rl=${v.rl} -> A=${A.toFixed(2)}, CMP ${tc.toFixed(1)} min` }; }
  },
  { // 4 wells
    ctl: [{ id: 'f4-s', k: 'sp', l: 'Species', opts: [['P', 'Phosphorus → n-well'], ['B', 'Boron → p-well']], v: 'P' }, { id: 'f4-E', k: 'E', l: 'Implant energy', min: 20, max: 400, st: 5, v: 180, f: v => v + ' keV' }, { id: 'f4-D', k: 'dose', l: 'Dose Φ', min: 11.5, max: 14, st: .05, v: 12.7, log: 1, f: v => sci(v) + ' cm⁻²' }, { id: 'f4-T', k: 'T', l: 'Drive-in temperature', min: 900, max: 1150, st: 10, v: 1100, f: v => v + ' °C' }, { id: 'f4-t', k: 'tm', l: 'Drive-in time', min: 0, max: 600, st: 10, v: 180, f: v => v + ' min' }, { id: 'f4-b', k: 'Nb', l: 'Substrate background', min: 14, max: 16.5, st: .1, v: 15, log: 1, f: v => sci(v) + ' cm⁻³' }],
    eq: '<p>As implanted: <var>N</var>(<var>x</var>) = Φ/(√(2π)Δ<var>R</var><sub>p</sub>)·exp[−(<var>x</var>−<var>R</var><sub>p</sub>)²/2Δ<var>R</var><sub>p</sub>²]</p><p>After anneal: Δ<var>R</var><sub>p</sub>² → Δ<var>R</var><sub>p</sub>² + 2<var>Dt</var>, &nbsp; <var>D</var> = <var>D</var><sub>0</sub>e<sup>−<var>E</var><sub>a</sub>/<var>kT</var></sup>; &nbsp; junction where <var>N</var>(<var>x</var><sub>j</sub>) = <var>N</var><sub>B</sub></p><p data-lv="2"><var>R</var><sub>s</sub> = 1 / ∫<var>q</var>μ(<var>N</var>)[<var>N</var>(<var>x</var>) − <var>N</var><sub>B</sub>]d<var>x</var></p>',
    run: (v, cv) => implantRun(v, cv, v.sp, v.E, v.dose, v.T, v.tm, v.Nb, 'well')
  },
  { // 5 Vt adjust
    ctl: [{ id: 'f5-D', k: 'dose', l: 'Boron dose D_I', min: 11, max: 13, st: .02, v: 12.1, log: 1, f: v => sci(v) + ' cm⁻²' }, { id: 'f5-x', k: 'tox', l: 'Gate oxide tₒₓ', min: 1, max: 20, st: .1, v: 5, f: v => v.toFixed(1) + ' nm' }],
    eq: '<p>Δ<var>V</var><sub>th</sub> = <var>qD</var><sub>I</sub>/<var>C</var><sub>ox</sub> &nbsp; (shallow implant treated as a sheet charge at the surface)</p>',
    run: (v, cv) => { const Cx = t => EOX / (t * 1e-7), ds = range(1e11, 1e13, 60, 1); plot(cv, { x: { min: 1e11, max: 1e13, log: 1, label: 'dose (cm⁻²)' }, y: { min: 0, max: 4, label: 'ΔV_th (V)' }, series: [2, 5, 10].map((t, i) => ({ pts: ds.map(d => [d, Q * d / Cx(t)]), col: [C.c3, C.c2, C.c4][i], label: `tₒₓ = ${t} nm` })).concat([{ pts: ds.map(d => [d, Q * d / Cx(v.tox)]), col: C.acc, w: 3, label: 'yours' }]), marks: [{ x: v.dose, y: Q * v.dose / Cx(v.tox) }] }); const dv = Q * v.dose / Cx(v.tox); return { ro: [['ΔV_th', '+' + dv.toFixed(3) + ' V', 1], ['Cₒₓ', (Cx(v.tox) * 1e7).toFixed(2) + ' fF/µm²']], why: `<strong>${sci(v.dose)} cm⁻²</strong> of boron raises the nMOS threshold by ${dv.toFixed(2)} V. Open lab 3 and move the "V<sub>t</sub>-adjust implant" slider to see the same effect on I–V.`, cap: 'Threshold shift versus implant dose.', rec: `dose=${sci(v.dose)}, tox=${v.tox} -> dVt=${dv.toFixed(3)} V` }; }
  },
  { // 6 gate ox
    ctl: [{ id: 'f6-T', k: 'T', l: 'Temperature (dry O₂)', min: 750, max: 1000, st: 10, v: 850, f: v => v + ' °C' }, { id: 'f6-t', k: 't', l: 'Time', min: 1, max: 120, st: 1, v: 30, f: v => v + ' min' }, { id: 'f6-k', k: 'k', l: 'High-k dielectric constant', min: 3.9, max: 30, st: .1, v: 22, lv: 3, f: v => v.toFixed(1) }, { id: 'f6-p', k: 'tp', l: 'High-k physical thickness', min: 1, max: 5, st: .1, v: 2, lv: 3, f: v => v.toFixed(1) + ' nm' }],
    eq: '<p>Thin dry oxide follows Deal–Grove with τ ≈ initial 25 nm offset; <var>C</var><sub>ox</sub> = 3.9ε<sub>0</sub>/<var>t</var><sub>ox</sub></p><p data-lv="3"><var>EOT</var> = <var>t</var><sub>high-k</sub>·(3.9/<var>k</var>) &nbsp; — same capacitance, thicker film, ~10⁴× less tunnelling</p>',
    run: (v, cv) => { const m = dealGrove(v.T, v.t / 60, 0, 1), x0 = m.x(0), tx = Math.max((m.xf - x0) * 1000, .3), ts = range(0, 120, 80); plot(cv, { x: { min: 0, max: 120, label: 't (min)' }, y: { min: 0, max: Math.max((m.x(2) - x0) * 1000, 1) * 1.1, label: 'grown oxide (nm)' }, series: [{ pts: ts.map(t => [t, (m.x(t / 60) - x0) * 1000]), col: C.acc, w: 3 }], marks: [{ x: v.t, y: tx, txt: tx.toFixed(2) + ' nm' }] }); const eot = v.tp * 3.9 / v.k; return { ro: [['tₒₓ grown', tx.toFixed(2) + ' nm', 1], ['Cₒₓ', (EOX / (tx * 1e-7) * 1e7).toFixed(2) + ' fF/µm²'], ['High-k EOT', eot.toFixed(2) + ' nm', 1, 3]], why: tx < 2 ? `<strong>Below 2 nm</strong> SiO₂ leaks by direct tunnelling (roughly 10× per 0.2 nm thinner). ${level >= 3 ? `A ${v.tp} nm film with k = ${v.k} gives EOT ${eot.toFixed(2)} nm while staying physically thick.` : 'Advanced nodes switch to high-k (HfO₂) dielectrics.'}` : `<strong>${tx.toFixed(1)} nm</strong> of dense dry oxide — at low temperature growth is linear and easy to control to a few ångströms.`, cap: 'Gate-oxide growth at your temperature.', rec: `${v.T} C, ${v.t} min -> tox=${tx.toFixed(2)} nm` }; }
  },
  { // 7 poly
    ctl: [{ id: 'f7-T', k: 'T', l: 'Deposition temperature', min: 550, max: 760, st: 5, v: 620, f: v => v + ' °C' }, { id: 'f7-h', k: 'hg', l: 'Gas-phase transfer h_g', min: -1, max: 1, st: .05, v: 0, log: 1, f: v => v.toFixed(2) + ' cm/s' }, { id: 'f7-th', k: 'th', l: 'Target thickness', min: 50, max: 300, st: 5, v: 150, f: v => v + ' nm' }],
    eq: '<p>Grove model: <var>v</var> = (<var>k</var><sub>s</sub><var>h</var><sub>g</sub>/(<var>k</var><sub>s</sub> + <var>h</var><sub>g</sub>))·<var>C</var><sub>g</sub>/<var>N</var> &nbsp; <var>k</var><sub>s</sub> = <var>k</var><sub>0</sub>e<sup>−<var>E</var><sub>a</sub>/<var>kT</var></sup>, <var>E</var><sub>a</sub> ≈ 1.7 eV</p><p><var>k</var><sub>s</sub> ≪ <var>h</var><sub>g</sub>: reaction-limited (uniform, LPCVD) &nbsp; <var>k</var><sub>s</sub> ≫ <var>h</var><sub>g</sub>: mass-transport-limited</p>',
    run: (v, cv) => { const ks = T => 1e9 * Math.exp(-1.7 / (KB * (T + 273.15))), rate = (T, hg) => 49 * ks(T) * hg / (ks(T) + hg), Ts = range(500, 800, 80); plot(cv, { x: { min: 500, max: 800, label: 'T (°C)' }, y: { min: .1, max: 1000, log: 1, label: 'rate (nm/min)' }, series: [{ pts: Ts.map(T => [T, rate(T, v.hg)]), col: C.acc, w: 3, label: 'Grove model' }, { pts: Ts.map(T => [T, 49 * ks(T)]), col: C.c2, dash: [4, 4], label: 'reaction limit k_s' }, { pts: Ts.map(T => [T, 49 * v.hg]), col: C.c3, dash: [4, 4], label: 'transport limit h_g' }], marks: [{ x: v.T, y: rate(v.T, v.hg) }] }); const r = rate(v.T, v.hg), reg = ks(v.T) < v.hg / 3 ? 'reaction-limited' : ks(v.T) > 3 * v.hg ? 'transport-limited' : 'mixed'; return { ro: [['Deposition rate', r.toFixed(1) + ' nm/min', 1], ['k_s', sci(ks(v.T)) + ' cm/s'], ['Regime', reg], ['Time for target', (v.th / r).toFixed(1) + ' min']], why: reg === 'reaction-limited' ? `<strong>Reaction-limited:</strong> the rate depends on temperature, not gas flow, so 100–200 wafers stacked in one tube all get the same thickness. This is why LPCVD runs at about 620 °C.` : `<strong>${reg}:</strong> the rate now depends on gas delivery, so wafers near the gas inlet grow thicker films. Lower the temperature for uniformity.`, cap: 'Deposition rate versus temperature.', rec: `T=${v.T} C, hg=${v.hg.toFixed(2)} -> ${r.toFixed(1)} nm/min, ${reg}` }; }
  },
  { // 8 gate etch
    ctl: [{ id: 'f8-cd', k: 'cd', l: 'Gate CD on mask', min: 20, max: 500, st: 5, v: 180, f: v => v + ' nm' }, { id: 'f8-th', k: 'th', l: 'Poly thickness', min: 50, max: 300, st: 5, v: 150, f: v => v + ' nm' }, { id: 'f8-v', k: 'rv', l: 'Vertical rate', min: 50, max: 400, st: 5, v: 150, f: v => v + ' nm/min' }, { id: 'f8-l', k: 'rl', l: 'Lateral rate', min: 0, max: 60, st: 1, v: 5, f: v => v + ' nm/min' }, { id: 'f8-o', k: 'oe', l: 'Over-etch', min: 0, max: 100, st: 5, v: 30, f: v => v + ' %' }, { id: 'f8-s', k: 'sel', l: 'Selectivity poly : oxide', min: .7, max: 2.3, st: .05, v: 1.7, log: 1, f: v => v.toFixed(0) + ' : 1' }, { id: 'f8-g', k: 'gox', l: 'Gate oxide', min: 1, max: 10, st: .1, v: 5, f: v => v.toFixed(1) + ' nm' }],
    eq: '<p><var>CD</var><sub>final</sub> = <var>CD</var><sub>mask</sub> − 2<var>r</var><sub>lat</sub><var>t</var> &nbsp; oxide loss = <var>r</var><sub>vert</sub><var>t</var><sub>over</sub>/<var>S</var> &nbsp; <var>A</var> = 1 − <var>r</var><sub>lat</sub>/<var>r</var><sub>vert</sub></p>',
    run: (v, cv) => { const tm = v.th / v.rv, cdf = oe => v.cd - 2 * v.rl * tm * (1 + oe / 100), ol = v.rv * tm * v.oe / 100 / v.sel, oes = range(0, 100, 50); plot(cv, { x: { min: 0, max: 100, label: 'over-etch (%)' }, y: { min: 0, max: v.cd * 1.1, label: 'final gate CD (nm)' }, series: [{ pts: oes.map(o => [o, cdf(o)]), col: C.acc, w: 3, label: 'final CD' }, { pts: oes.map(o => [o, v.rv * tm * o / 100 / v.sel]), col: C.c2, label: 'gate-oxide loss (nm)' }], hl: [{ y: v.gox, col: C.c4, txt: 'gate oxide thickness' }], marks: [{ x: v.oe, y: cdf(v.oe) }] }); const pt = ol >= v.gox; return { ro: [['Main etch time', (tm * 60).toFixed(0) + ' s'], ['Final CD', cdf(v.oe).toFixed(1) + ' nm', 1], ['CD loss', (v.cd - cdf(v.oe)).toFixed(1) + ' nm'], ['Oxide loss', ol.toFixed(2) + ' nm', pt], ['Anisotropy', (1 - v.rl / v.rv).toFixed(2)]], why: pt ? `<strong>Punch-through:</strong> the over-etch removes ${ol.toFixed(1)} nm of the ${v.gox} nm gate oxide and starts etching the silicon. Raise selectivity or cut the over-etch.` : `<strong>Gate length is set here:</strong> ${cdf(v.oe).toFixed(0)} nm final, with ${(v.gox - ol).toFixed(1)} nm of oxide left as the etch stop. The over-etch clears poly stringers on topography.`, cap: 'Final gate CD and oxide loss versus over-etch.', rec: `CD=${v.cd}, oe=${v.oe}%, sel=${v.sel.toFixed(0)} -> CDf=${cdf(v.oe).toFixed(1)} nm, oxide loss=${ol.toFixed(2)} nm` }; }
  },
  { // 9 LDD
    ctl: [{ id: 'f9-E', k: 'E', l: 'LDD arsenic energy', min: 5, max: 40, st: 1, v: 15, f: v => v + ' keV' }, { id: 'f9-D', k: 'dose', l: 'LDD dose', min: 13, max: 14.7, st: .05, v: 13.7, log: 1, f: v => sci(v) + ' cm⁻²' }, { id: 'f9-b', k: 'Nb', l: 'Well doping', min: 16, max: 18, st: .1, v: 17, log: 1, f: v => sci(v) + ' cm⁻³' }, { id: 'f9-s', k: 'sp', l: 'Spacer film (conformal)', min: 20, max: 150, st: 5, v: 70, f: v => v + ' nm' }],
    eq: '<p>Same Gaussian implant model, low energy and dose → shallow, lightly doped extension</p><p>Spacer width ≈ 0.8–0.9 × deposited film thickness after anisotropic etch-back</p>',
    run: (v, cv) => { const r = implantRun({}, cv, 'As', v.E, v.dose, 0, 0, v.Nb, 'ldd'); r.ro.push(['Spacer width', (.85 * v.sp).toFixed(0) + ' nm', 1]); r.why = `<strong>LDD junction ${isFinite(r.xj) ? (r.xj * 1e7).toFixed(0) + ' nm' : '—'} deep</strong> grades the drain doping so the peak lateral field drops, reducing hot-carrier damage. The ${(.85 * v.sp).toFixed(0)} nm spacer then pushes the heavy S/D implant away from the channel.`; return r; }
  },
  { // 10 S/D
    ctl: [{ id: 'fa-s', k: 'sp', l: 'Species', opts: [['As', 'Arsenic → n⁺ (nMOS)'], ['B', 'Boron → p⁺ (pMOS)']], v: 'As' }, { id: 'fa-E', k: 'E', l: 'Energy', min: 2, max: 80, st: 1, v: 30, f: v => v + ' keV' }, { id: 'fa-D', k: 'dose', l: 'Dose', min: 14.5, max: 16, st: .05, v: 15.5, log: 1, f: v => sci(v) + ' cm⁻²' }, { id: 'fa-T', k: 'T', l: 'RTA temperature', min: 900, max: 1100, st: 5, v: 1050, f: v => v + ' °C' }, { id: 'fa-t', k: 'ts', l: 'RTA time', min: 1, max: 60, st: 1, v: 10, f: v => v + ' s' }, { id: 'fa-b', k: 'Nb', l: 'Well doping', min: 16, max: 18, st: .1, v: 17, log: 1, f: v => sci(v) + ' cm⁻³' }],
    eq: '<p>Gaussian implant + anneal broadening (<var>D</var> = <var>D</var><sub>0</sub>e<sup>−<var>E</var><sub>a</sub>/<var>kT</var></sup>) &nbsp; <var>R</var><sub>s</sub> = 1/∫<var>q</var>μ<var>N</var>d<var>x</var> &nbsp; ≈ ρ̄/<var>x</var><sub>j</sub></p>',
    run: (v, cv) => implantRun(v, cv, v.sp, v.E, v.dose, v.T, v.ts / 60, v.Nb, 'sd')
  },
  { // 11 silicide
    ctl: [{ id: 'fb-s', k: 'sil', l: 'Silicide', opts: [['Ti', 'TiSi₂ (C54)'], ['Co', 'CoSi₂'], ['Ni', 'NiSi']], v: 'Ni' }, { id: 'fb-t', k: 't', l: 'Metal thickness', min: 5, max: 30, st: 1, v: 10, f: v => v + ' nm' }],
    eq: '<p><var>R</var><sub>s</sub> = ρ<sub>silicide</sub>/<var>t</var><sub>silicide</sub> &nbsp; NiSi: 1 nm Ni consumes 1.83 nm Si and forms 2.34 nm NiSi</p>',
    run: (v, cv) => { const S = { Ti: [15, 2.27, 2.51, 'TiSi₂'], Co: [16, 3.64, 3.52, 'CoSi₂'], Ni: [14, 1.83, 2.34, 'NiSi'] }, ts = range(5, 30, 40); plot(cv, { x: { min: 5, max: 30, label: 'metal deposited (nm)' }, y: { min: 0, max: 15, label: 'R_s (Ω/□)' }, series: Object.entries(S).map(([k, s], i) => ({ pts: ts.map(t => [t, s[0] * 1e-8 / (t * s[2] * 1e-9) * 1e-0 * 1e2 / 1e2]), col: [C.c2, C.c3, C.acc][i], w: k === v.sil ? 3 : 1.5, label: s[3] })), marks: [{ x: v.t, y: S[v.sil][0] * 1e-8 / (v.t * S[v.sil][2] * 1e-9) }] }); const s = S[v.sil], ts_ = v.t * s[2], Rs = s[0] * 1e-8 / (ts_ * 1e-9); return { ro: [['Silicide thickness', ts_.toFixed(1) + ' nm'], ['Si consumed', (v.t * s[1]).toFixed(1) + ' nm'], ['R_s', Rs.toFixed(2) + ' Ω/□', 1], ['ρ', s[0] + ' µΩ·cm']], why: `<strong>${Rs.toFixed(1)} Ω/□</strong> versus roughly 50–100 Ω/□ for bare n⁺ silicon. ${v.sil === 'Ni' ? 'NiSi consumes the least silicon, so it suits shallow junctions — the choice from 65 nm onward.' : v.sil === 'Ti' ? 'TiSi₂ forms poorly on narrow lines (the C49→C54 phase problem), which ended its use below 0.25 µm.' : 'CoSi₂ consumes a lot of silicon, risking leakage on shallow junctions.'}`, cap: 'Sheet resistance versus deposited metal thickness.', rec: `${s[3]}, ${v.t} nm metal -> Rs=${Rs.toFixed(2)} ohm/sq` }; }
  },
  { // 12 contacts
    ctl: [{ id: 'fc-N', k: 'N', l: 'Surface doping under contact', min: 19, max: 21, st: .05, v: 20.3, log: 1, f: v => sci(v) + ' cm⁻³' }, { id: 'fc-b', k: 'phi', l: 'Schottky barrier φ_B', min: .3, max: .8, st: .01, v: .6, f: v => v.toFixed(2) + ' eV' }, { id: 'fc-a', k: 'a', l: 'Contact size (square)', min: 1.3, max: 2.7, st: .02, v: 1.9, log: 1, f: v => v.toFixed(0) + ' nm' }],
    eq: '<p>Field emission: ρ<sub>c</sub> ∝ exp(φ<sub>B</sub>/<var>E</var><sub>00</sub>), &nbsp; <var>E</var><sub>00</sub> = 18.5×10⁻¹² √(<var>N</var>/(<var>m</var>*<sub>r</sub>ε<sub>r</sub>)) eV &nbsp; <var>R</var><sub>c</sub> = ρ<sub>c</sub>/<var>A</var></p>',
    run: (v, cv) => { const rc = (N, p) => 1e-9 * Math.exp(p / (18.5e-12 * Math.sqrt(N / (.26 * 11.7)))), Ns = range(1e19, 1e21, 60, 1); plot(cv, { x: { min: 1e19, max: 1e21, log: 1, label: 'N (cm⁻³)' }, y: { min: 1e-9, max: 1e2, log: 1, label: 'ρ_c (Ω·cm²)' }, series: [.4, .6, .8].map((p, i) => ({ pts: Ns.map(N => [N, rc(N, p)]), col: [C.c3, C.c2, C.c4][i], label: `φ_B = ${p} eV` })).concat([{ pts: Ns.map(N => [N, rc(N, v.phi)]), col: C.acc, w: 3, label: 'yours' }]), marks: [{ x: v.N, y: rc(v.N, v.phi) }] }); const r = rc(v.N, v.phi), A = (v.a * 1e-7) ** 2, E00 = 18.5e-12 * Math.sqrt(v.N / (.26 * 11.7)); return { ro: [['E₀₀', (E00 * 1000).toFixed(0) + ' meV'], ['ρ_c', sci(r) + ' Ω·cm²', 1], ['Contact R', eng(r / A, 'Ω'), 1]], why: r / A > 1e3 ? `<strong>${eng(r / A, 'Ω')} per contact</strong> is far above the channel resistance. Dope the surface harder so carriers tunnel through the barrier.` : `<strong>Heavy doping thins the barrier</strong> so electrons tunnel through it: ρ<sub>c</sub> = ${sci(r)} Ω·cm² gives ${eng(r / A, 'Ω')} for a ${v.a.toFixed(0)} nm contact. Contacts shrink with every node, so ρ<sub>c</sub> must keep falling.`, cap: 'Specific contact resistivity versus surface doping.', rec: `N=${sci(v.N)}, phiB=${v.phi} -> rhoc=${sci(r)}, Rc=${eng(r / A, 'Ohm')}` }; }
  },
  { // 13 EM
    ctl: [{ id: 'fd-mt', k: 'm', l: 'Metal', opts: [['Cu', 'Copper (E_a ≈ 0.9 eV)'], ['Al', 'Al-Cu (E_a ≈ 0.6 eV)']], v: 'Cu' }, { id: 'fd-J', k: 'J', l: 'Current density J', min: -1, max: 1.3, st: .02, v: 0, log: 1, f: v => v.toFixed(2) + ' MA/cm²' }, { id: 'fd-T2', k: 'T', l: 'Operating temperature', min: 25, max: 150, st: 5, v: 105, f: v => v + ' °C' }],
    eq: '<p>Black\'s equation: <var>MTTF</var> = <var>A</var>·<var>J</var><sup>−<var>n</var></sup>·exp(<var>E</var><sub>a</sub>/<var>kT</var>), &nbsp; <var>n</var> ≈ 2 (normalised to 10 years at 1 MA/cm², 105 °C)</p>',
    run: (v, cv) => { const Ea = v.m === 'Cu' ? .9 : .6, mt = (J, T) => 10 * J ** -2 * Math.exp(Ea / KB * (1 / (T + 273.15) - 1 / 378.15)), Js = range(.1, 20, 60, 1); plot(cv, { x: { min: .1, max: 20, log: 1, label: 'J (MA/cm²)' }, y: { min: 1e-3, max: 1e5, log: 1, label: 'MTTF (years)' }, series: [{ pts: Js.map(J => [J, mt(J, v.T)]), col: C.acc, w: 3, label: `${v.T} °C` }, { pts: Js.map(J => [J, mt(J, 125)]), col: C.c4, dash: [4, 4], label: '125 °C' }], hl: [{ y: 10, col: C.c3, txt: '10-year target' }], marks: [{ x: v.J, y: mt(v.J, v.T) }] }); const y = mt(v.J, v.T); return { ro: [['MTTF', y > 1 ? y.toFixed(1) + ' years' : (y * 365).toFixed(0) + ' days', 1], ['E_a', Ea + ' eV']], why: y >= 10 ? `<strong>Meets 10 years</strong> at ${v.J.toFixed(2)} MA/cm² and ${v.T} °C. Electron momentum drives metal atoms along the wire; copper's higher activation energy makes it far more robust than aluminium.` : `<strong>Fails early:</strong> at ${v.J.toFixed(2)} MA/cm² the wire voids in ${y > 1 ? y.toFixed(1) + ' years' : (y * 365).toFixed(0) + ' days'}. Widen the wire or cut current — every 10 °C hotter costs about ${((1 - Math.exp(Ea / KB * (1 / 388.15 - 1 / 378.15))) * 100).toFixed(0)} % of life.`, cap: 'Electromigration lifetime versus current density.', rec: `${v.m}, J=${v.J.toFixed(2)}, T=${v.T} -> MTTF=${y.toFixed(2)} y` }; }
  },
  { // 14 yield
    ctl: [{ id: 'fe-d', k: 'd', l: 'Wafer diameter', opts: [['150', '150 mm'], ['200', '200 mm'], ['300', '300 mm']], v: '300', num: 1 }, { id: 'fe-A', k: 'A', l: 'Die area', min: 0, max: 2.9, st: .02, v: 2, log: 1, f: v => v.toFixed(0) + ' mm²' }, { id: 'fe-D', k: 'D0', l: 'Defect density D₀', min: -2, max: .3, st: .02, v: -1, log: 1, f: v => v.toFixed(2) + ' /cm²' }, { id: 'fe-c', k: 'cost', l: 'Processed wafer cost', min: 500, max: 20000, st: 100, v: 10000, f: v => '$' + v.toLocaleString() }, { id: 'fe-m', k: 'mdl', l: 'Yield model', lv: 2, opts: [['murphy', 'Murphy'], ['poisson', 'Poisson'], ['seeds', 'Seeds']], v: 'murphy' }],
    eq: '<p><var>DPW</var> = π(<var>d</var>/2)²/<var>A</var> − π<var>d</var>/√(2<var>A</var>) &nbsp; Poisson <var>Y</var> = e<sup>−<var>AD</var><sub>0</sub></sup></p><p data-lv="2">Murphy <var>Y</var> = [(1 − e<sup>−<var>AD</var></sup>)/<var>AD</var>]² &nbsp; Seeds <var>Y</var> = 1/(1 + <var>AD</var>) &nbsp; cost per good die = wafer cost/(<var>DPW</var>·<var>Y</var>)</p>',
    run: (v, cv) => { const F = fit(cv); const dpw = diesPerWafer(v.d, v.A), Y = yieldModels(v.A / 100, v.D0), y = Y[level >= 2 ? v.mdl : 'murphy'];
      if (F) { const { g, w, h } = F, R = Math.min(w, h) / 2 - 12, cx = w / 2, cy = h / 2, s = Math.sqrt(v.A) / v.d * 2 * R, r = rng(Math.round(v.A * 7 + v.D0 * 1000 + v.d)); const nd = Math.round(v.D0 * Math.PI * (v.d / 20) ** 2), defs = []; for (let i = 0; i < nd; i++) { const a = r() * 2 * Math.PI, rr = R * Math.sqrt(r()); defs.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
        g.fillStyle = C.dark ? '#3a4f86' : '#c9d4ee'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); let good = 0, tot = 0;
        if (s > 1.2) for (let y0 = cy - R; y0 < cy + R; y0 += s) for (let x0 = cx - R; x0 < cx + R; x0 += s) { if ([[x0, y0], [x0 + s, y0], [x0, y0 + s], [x0 + s, y0 + s]].some(([a, b]) => Math.hypot(a - cx, b - cy) > R)) continue; tot++; const bad = defs.some(([a, b]) => a >= x0 && a < x0 + s && b >= y0 && b < y0 + s); if (!bad) good++; g.fillStyle = bad ? C.acc : C.c3; g.fillRect(x0 + .5, y0 + .5, s - 1, s - 1); }
        g.fillStyle = C.ink; for (const [a, b] of defs) { g.beginPath(); g.arc(a, b, 1.6, 0, 7); g.fill(); } g.fillStyle = C.ink; g.font = '600 12px "Red Hat Text",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(`This wafer: ${good}/${tot} good`, 8, 8); }
      return { ro: [['Dies per wafer', dpw], ['Yield', (y * 100).toFixed(1) + ' %', 1], ['Good dies', Math.round(dpw * y)], ['Cost per good die', '$' + (v.cost / Math.max(dpw * y, 1e-9)).toFixed(2), 1], ['Poisson / Murphy / Seeds', `${(Y.poisson * 100).toFixed(0)} / ${(Y.murphy * 100).toFixed(0)} / ${(Y.seeds * 100).toFixed(0)} %`, 0, 2]], why: `<strong>A·D₀ = ${(v.A / 100 * v.D0).toFixed(2)}.</strong> ${v.A / 100 * v.D0 > 1 ? 'Large dies collect defects fast — this is why big GPUs and CPUs move to chiplets.' : 'Small dies dodge most defects, so cost scales roughly with area.'} Every defect (black dot) kills the die it lands on.`, cap: 'Simulated wafer map: green = pass, red = defect.', rec: `${v.d} mm, A=${v.A.toFixed(0)} mm2, D0=${v.D0.toFixed(2)} -> DPW=${dpw}, Y=${(y * 100).toFixed(1)}%` }; }
  },
  { // 15 package
    ctl: [{ id: 'ff-p', k: 'pk', l: 'Package', opts: [['40', 'QFN, wire-bond (θja ≈ 40 °C/W)'], ['20', 'BGA, wire-bond (≈ 20 °C/W)'], ['8', 'Flip-chip BGA (≈ 8 °C/W)'], ['0.4', 'Flip-chip + lid + heat sink (≈ 0.4 °C/W)']], v: '20', num: 1 }, { id: 'ff-P', k: 'P', l: 'Chip power', min: -1, max: 2.5, st: .02, v: .3, log: 1, f: v => v.toFixed(v < 10 ? 2 : 0) + ' W' }, { id: 'ff-a', k: 'Ta', l: 'Ambient', min: 0, max: 70, st: 1, v: 40, f: v => v + ' °C' }],
    eq: '<p><var>T</var><sub>j</sub> = <var>T</var><sub>a</sub> + <var>P</var>·θ<sub>ja</sub> &nbsp; θ<sub>ja</sub> = θ<sub>jc</sub> + θ<sub>ca</sub></p>',
    run: (v, cv) => { const Ps = range(.1, 300, 60, 1); plot(cv, { x: { min: .1, max: 300, log: 1, label: 'power (W)' }, y: { min: 0, max: 200, label: 'T_j (°C)' }, series: [{ pts: Ps.map(P => [P, v.Ta + P * v.pk]), col: C.acc, w: 3, label: 'junction temperature' }], hl: [{ y: 105, col: C.c4, txt: 'T_j max ≈ 105 °C' }], marks: [{ x: v.P, y: v.Ta + v.P * v.pk }] }); const Tj = v.Ta + v.P * v.pk, Pm = (105 - v.Ta) / v.pk; return { ro: [['T_j', Tj.toFixed(0) + ' °C', 1], ['Max power', Pm.toFixed(Pm < 10 ? 2 : 0) + ' W']], why: Tj > 105 ? `<strong>Too hot:</strong> ${Tj.toFixed(0)} °C will throttle the chip and speed up electromigration. Choose a package with lower θ<sub>ja</sub> or cut power.` : `<strong>${Tj.toFixed(0)} °C</strong> is within limits; this package can dissipate up to ${Pm.toFixed(1)} W at ${v.Ta} °C ambient. The chip is finished.`, cap: 'Junction temperature versus power.', rec: `thetaJA=${v.pk}, P=${v.P.toFixed(2)} W -> Tj=${Tj.toFixed(0)} C` }; }
  }
];
function implantRun(v, cv, sp, E, dose, T, tm, Nb, kind) {
  const im = implant(sp, E, dose, T, tm, Nb), raw = implant(sp, E, dose, 0, 0, Nb), xmax = Math.max(isFinite(im.xj) ? im.xj * 1.5 : 0, im.Rp + 4 * im.s) * 1e4, xs = range(0, xmax, 200);
  const ser = [{ pts: xs.map(x => [x, im.N(x / 1e4)]), col: C.acc, w: 3, label: T > 0 && tm > 0 ? 'after anneal' : 'as implanted' }];
  if (T > 0 && tm > 0) ser.push({ pts: xs.map(x => [x, raw.N(x / 1e4)]), col: C.c2, dash: [4, 4], label: 'as implanted' });
  plot(cv, { x: { min: 0, max: xmax, label: 'depth (µm)' }, y: { min: Nb / 10, max: Math.max(raw.pk, im.pk) * 3, log: 1, label: 'N (cm⁻³)' }, series: ser, hl: [{ y: Nb, col: C.c4, txt: 'background' }], vl: isFinite(im.xj) ? [{ x: im.xj * 1e4, col: C.c3, txt: 'x_j' }] : [] });
  const nm = x => (x * 1e7).toFixed(0) + ' nm';
  const out = { xj: im.xj, ro: [['R_p', nm(im.Rp)], ['ΔR_p', nm(im.dR)], ['Peak', sci(im.pk) + ' cm⁻³'], ['√(2Dt)', T > 0 && tm > 0 ? nm(Math.sqrt(2 * im.Dt)) : '—'], ['Junction x_j', isFinite(im.xj) ? (im.xj > 1e-4 ? (im.xj * 1e4).toFixed(2) + ' µm' : nm(im.xj)) : 'none', 1], ['Sheet R_s', isFinite(im.Rs) ? eng(im.Rs, 'Ω/□') : '—', 0, 2]], cap: 'Doping profile on a log scale.', rec: `${sp} ${E} keV ${sci(dose)}, ${T > 0 ? T + ' C ' + (tm * 60).toFixed(0) + ' s' : 'no anneal'} -> xj=${isFinite(im.xj) ? (im.xj * 1e7).toFixed(0) + ' nm' : '-'}, Rs=${eng(im.Rs, 'ohm/sq')}` };
  out.why = kind === 'well' ? `<strong>${ION[sp].name}</strong> lands ${nm(im.Rp)} deep; the ${T} °C drive-in spreads it to a ${isFinite(im.xj) ? (im.xj * 1e4).toFixed(2) + ' µm' : 'shallow'} well. ${sp === 'P' ? 'pMOS transistors are built inside it.' : 'nMOS transistors are built inside it.'}` : `<strong>Shallow, heavily doped junction</strong> (${isFinite(im.xj) ? nm(im.xj) : '—'}): a short RTA activates the dopant with only ${T > 0 && tm > 0 ? nm(Math.sqrt(2 * im.Dt)) : '0 nm'} of diffusion. Deeper junctions would worsen short-channel effects.`;
  return out;
}
{
  $('fabSteps').innerHTML = FSTEPS.map((s, i) => `<button role="tab" data-s="${i}">${i + 1}. ${s.t}</button>`).join('');
  $('fabSteps').onclick = e => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); };
  $('fbPrev').onclick = () => go(Math.max(0, fabS - 1)); $('fbNext').onclick = () => go(Math.min(15, fabS + 1)); $('fbAll').onclick = () => go(15);
  let getF = null;
  function go(s) { fabS = s; fabT0 = performance.now(); build(); MOD.fab(); kick(); }
  function build() { const W = FW[fabS]; getF = panel('c-fb', W.ctl, () => calc()); $('fbEq').innerHTML = W.eq; }
  function calc() { const r = FW[fabS].run(getF(), $('fbPlot')); ro('r-fb', r.ro); $('w-fb').innerHTML = r.why; $('fbCap').textContent = r.cap; LAST.fb = { lab: 'Fab step ' + (fabS + 1), in: FSTEPS[fabS].t, out: r.rec }; }
  MOD.fab = () => {
    if (!getF) build();
    const S = FSTEPS[fabS];
    document.querySelectorAll('#fabSteps button').forEach((b, i) => { b.classList.toggle('done', i < fabS); i === fabS ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    document.querySelector('#fabSteps [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('fbNum').textContent = `Step ${fabS + 1} of 16`; $('fbT').textContent = S.t; $('fbD').textContent = S.d;
    $('fbMeta').innerHTML = S.meta.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    calc(); drawFab(performance.now());
  };
}

// ================= 8. SCALING =================
{
  const getD = panel('c-dn', [{ id: 'dn-k', k: 'k', l: 'Scaling factor κ', min: 1, max: 10, st: .1, v: 2, f: v => v.toFixed(1) }], () => MOD.scaling());
  const NODES = [['10 µm', 10000, 1971, 'Planar pMOS/nMOS'], ['3 µm', 3000, 1977, 'Planar'], ['1 µm', 1000, 1985, 'Planar CMOS'], ['0.5 µm', 500, 1993, 'Planar CMOS'], ['250 nm', 250, 1997, 'STI, salicide'], ['130 nm', 130, 2001, 'Copper interconnect'], ['90 nm', 90, 2003, 'Strained silicon'], ['45 nm', 45, 2007, 'High-k / metal gate'], ['22 nm', 22, 2011, 'FinFET'], ['7 nm', 7, 2018, 'FinFET + EUV (2019)'], ['3 nm', 3, 2022, 'FinFET / first GAA'], ['2 nm', 2, 2025, 'GAA nanosheet']];
  $('nodeBars').innerHTML = NODES.map(([l, n, y, a]) => `<div style="display:grid;grid-template-columns:52px 64px 1fr;gap:8px;align-items:center;margin:3px 0;font-size:13.5px"><span class="mono">${y}</span><b>${l}</b><span style="display:flex;align-items:center;gap:8px"><span style="flex:none;height:14px;border-radius:3px;background:${n <= 22 ? 'var(--acc)' : 'var(--c2)'};width:${Math.max(3, Math.log10(n) / 4 * 60)}%"></span><span style="color:var(--mute);font-size:12.5px">${a}</span></span></div>`).join('');
  const getA = panel('c-ar', [{ id: 'ar-L', k: 'L', l: 'Gate length L_g', min: .7, max: 2, st: .01, v: 1.3, log: 1, f: v => v.toFixed(0) + ' nm' }, { id: 'ar-t', k: 'tox', l: 'Oxide EOT', min: .5, max: 3, st: .05, v: 1, f: v => v.toFixed(2) + ' nm' }, { id: 'ar-s', k: 'tsi', l: 'Body thickness / fin width', min: 3, max: 20, st: .5, v: 7, f: v => v.toFixed(1) + ' nm' }], () => MOD.scaling());
  const AR = [['Planar (bulk)', 1], ['Double-gate', 2], ['FinFET (tri-gate)', 3], ['GAA nanosheet', 4]];
  $('arSvg').innerHTML = (() => { const g = (x, t, body) => `<g transform="translate(${x} 0)">${body}<text x="90" y="180" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink)">${t}</text></g>`; const ch = 'fill="#5aa2ff"', gt = 'fill="#e0115f" opacity=".85"', ox = 'fill="#f4f1d0"';
    return g(0, 'Planar', `<rect x="20" y="90" width="140" height="60" ${ch} opacity=".5"/><rect x="50" y="80" width="80" height="8" ${ox}/><rect x="50" y="40" width="80" height="40" ${gt}/><text x="90" y="125" text-anchor="middle" font-size="11" fill="var(--ink)">channel at surface</text>`) +
      g(200, 'FinFET', `<rect x="20" y="130" width="140" height="20" ${ch} opacity=".5"/><rect x="40" y="60" width="100" height="70" ${gt}/><rect x="74" y="56" width="32" height="74" ${ox}/><rect x="78" y="60" width="24" height="70" ${ch}/><text x="90" y="50" text-anchor="middle" font-size="11" fill="var(--ink)">gate on 3 sides</text>`) +
      g(400, 'GAA nanosheet', `<rect x="20" y="138" width="140" height="12" ${ch} opacity=".5"/><rect x="40" y="40" width="100" height="98" ${gt}/>${[56, 84, 112].map(y => `<rect x="54" y="${y - 3}" width="72" height="16" ${ox}/><rect x="57" y="${y}" width="66" height="10" ${ch}/>`).join('')}<text x="90" y="32" text-anchor="middle" font-size="11" fill="var(--ink)">gate all around</text>`) +
      g(600, 'CFET (research)', `<rect x="20" y="138" width="140" height="12" ${ch} opacity=".5"/><rect x="40" y="30" width="100" height="108" ${gt}/>${[48, 70].map(y => `<rect x="57" y="${y}" width="66" height="10" fill="#3fd1a3"/>`).join('')}${[100, 122].map(y => `<rect x="57" y="${y}" width="66" height="10" ${ch}/>`).join('')}<text x="160" y="58" font-size="10" fill="var(--mute)">p</text><text x="160" y="112" font-size="10" fill="var(--mute)">n</text><text x="90" y="22" text-anchor="middle" font-size="11" fill="var(--ink)">nFET + pFET stacked</text>`); })();
  MOD.scaling = () => {
    const k = getD().k, rows = [['Dimensions (L, W, tₒₓ, x_j)', 1 / k, 1 / k], ['Supply voltage', 1 / k, 1], ['Doping', k, k * k], ['Current per device', 1 / k, k], ['Capacitance', 1 / k, 1 / k], ['Gate delay (CV/I)', 1 / k, 1 / (k * k)], ['Power per device', 1 / (k * k), k], ['Device density', k * k, k * k], ['Power density', 1, k ** 3]];
    $('dnT').innerHTML = `<thead><tr><th>Quantity</th><th>Constant field</th><th>Constant voltage</th></tr></thead><tbody>${rows.map(([n, a, b]) => `<tr><td>${n}</td><td class="mono">${a.toPrecision(3)}×</td><td class="mono" style="${b > 1.5 && n.startsWith('Power') ? 'color:var(--acc);font-weight:700' : ''}">${b.toPrecision(3)}×</td></tr>`).join('')}</tbody>`;
    const v = getA(), lam = N => Math.sqrt(11.7 / 3.9 * v.tsi * v.tox / N), SS = (L, N) => { const e = 2 * Math.exp(-L / (2 * lam(N))); return e >= .95 ? NaN : 60 / (1 - e); }, Ls = range(5, 100, 120, 1), cols = [C.c4, C.c2, C.c3, C.acc];
    plot($('arSS'), { x: { min: 5, max: 100, log: 1, label: 'L_g (nm)' }, y: { min: 55, max: 200, label: 'SS (mV/dec)' }, series: AR.map(([n, N], i) => ({ pts: Ls.map(L => [L, SS(L, N)]), col: cols[i], label: n, w: 2.5 })), hl: [{ y: 60, col: C.mute, txt: '60 mV/dec limit' }], marks: AR.map(([n, N], i) => ({ x: v.L, y: SS(v.L, N), col: cols[i], r: 4 })) });
    ro('r-ar', AR.map(([n, N]) => [n, `λ ${lam(N).toFixed(1)} nm · SS ${isFinite(SS(v.L, N)) ? SS(v.L, N).toFixed(0) : '∞'} · DIBL ${Math.min(999, 600 * Math.exp(-v.L / (2 * lam(N)))).toFixed(0)} mV/V`, N === 4]));
    LAST.ar = { lab: 'Scaling', in: `Lg=${v.L.toFixed(0)} nm, EOT=${v.tox}, tsi=${v.tsi}`, out: AR.map(([n, N]) => `${n}: SS=${SS(v.L, N).toFixed(0)}`).join('; ') };
  };
}

// ================= 9. RESEARCH =================
{
  function erfc(x) { if (x < 3) return 1 - erf(x); return Math.exp(-x * x) / (x * Math.sqrt(Math.PI)) * (1 - 1 / (2 * x * x) + 3 / (4 * x ** 4)); }
  let seed = 11;
  const get = panel('c-mc', [{ id: 'mc-A', k: 'A', l: 'Pelgrom A_Vt', min: .8, max: 5, st: .1, v: 2, f: v => v.toFixed(1) + ' mV·µm' }, { id: 'mc-W', k: 'W', l: 'Device width W', min: 1.3, max: 3, st: .02, v: 1.9, log: 1, f: v => v.toFixed(0) + ' nm' }, { id: 'mc-L', k: 'L', l: 'Device length L', min: 1.1, max: 2.7, st: .02, v: 1.5, log: 1, f: v => v.toFixed(0) + ' nm' }, { id: 'mc-m', k: 'm', l: 'Allowed |ΔV_th| margin', min: 20, max: 300, st: 5, v: 150, f: v => v + ' mV' }, { id: 'mc-M', k: 'M', l: 'Memory bits that must all pass', min: 3, max: 10, st: .1, v: 6.5, log: 1, f: v => sci(v) }, { id: 'mc-n', k: 'n', l: 'Monte Carlo samples', min: 2000, max: 50000, st: 1000, v: 20000, f: v => v.toLocaleString() }], () => MOD.research());
  $('mcRun').onclick = () => { seed++; MOD.research(); };
  const getC = panel('c-co', [{ id: 'co-V', k: 'V', l: 'V_DD', min: .5, max: 1.8, st: .05, v: 1, f: v => v.toFixed(2) + ' V' }, { id: 'co-t', k: 'dvt', l: 'Corner ΔV_th', min: 0, max: 100, st: 5, v: 40, f: v => '±' + v + ' mV' }, { id: 'co-u', k: 'du', l: 'Corner Δμ', min: 0, max: 25, st: 1, v: 10, f: v => '±' + v + ' %' }], () => MOD.research());
  const PJ = [['B.Tech', 'Characterise an inverter in the twin', 'Sweep V_DD and Wp/Wn in lab 4, record V_M, noise margins and delay, and compare with hand calculations.'], ['B.Tech', 'Process-flow poster', 'Use lab 7 to document all 16 steps with one equation and one calculated number per step.'], ['M.Tech', 'Repeater-optimised global bus', 'Size a 5 mm bus at 45 nm with lab 6; compare Elmore with the RC-ladder simulation and an EDA tool.'], ['M.Tech', 'Implant-to-device link', 'Choose V_t-adjust dose and t_ox in lab 7, carry them to lab 3, and validate I_on/I_off against a TCAD run.'], ['Research', 'Minimum-energy operation', 'Explore the energy minimum in lab 4 against logic depth and activity; relate it to near-threshold IoT processors.'], ['Research', 'Variability-aware SRAM', 'Use the Pelgrom Monte Carlo to set cell sizing for a 6σ array yield, then compare with published 7 nm data.'], ['Research', 'Beyond-GAA devices', 'Extend the scale-length model to 2D-material channels (MoS₂) and CFET; identify where SS saturates.'], ['Research', 'Interconnect size effects', 'Model Cu versus Ru/Co at sub-20 nm widths with the size-effect equation and estimate the RC penalty.']];
  $('proj').innerHTML = PJ.map(([l, t, d]) => `<div style="border-top:1px solid var(--line);padding:8px 0"><span class="tag">${l}</span> <b>${t}</b><br><small style="color:var(--mute)">${d}</small></div>`).join('');
  MOD.research = () => {
    const v = get(), s = v.A / Math.sqrt(v.W / 1000 * v.L / 1000), r = rng(seed * 7919), n = v.n, nb = 60, lo = -5 * s, hi = 5 * s, bw = (hi - lo) / nb, H = new Array(nb).fill(0); let fail = 0;
    for (let i = 0; i < n; i += 2) { const u1 = Math.max(r(), 1e-12), u2 = r(), R = Math.sqrt(-2 * Math.log(u1)); for (const z of [R * Math.cos(2 * Math.PI * u2), R * Math.sin(2 * Math.PI * u2)]) { const x = z * s; if (Math.abs(x) > v.m) fail++; const b = Math.floor((x - lo) / bw); if (b >= 0 && b < nb) H[b]++; } }
    plot($('mcH'), { x: { min: lo, max: hi, label: 'ΔV_th (mV)' }, y: { min: 0, max: Math.max(...H) * 1.15, label: 'count' }, series: [{ pts: H.map((c, i) => [lo + (i + .5) * bw, c]), bars: bw, col: C.c2 }], vl: [{ x: -v.m, col: C.acc, txt: '−margin' }, { x: v.m, col: C.acc, txt: '+margin' }] });
    const k = v.m / s, pf = erfc(k / Math.SQRT2), ya = Math.exp(v.M * Math.log1p(-Math.min(pf, .999999)));
    ro('r-mc', [['σ(ΔV_th)', s.toFixed(1) + ' mV', 1], ['Margin / σ', k.toFixed(2) + ' σ'], ['P(fail) per cell', sci(pf)], ['Array yield', (ya * 100).toPrecision(3) + ' %', 1], ['Fails in sample', `${fail} / ${n}`]]);
    $('w-mc').innerHTML = ya > .9 ? `<strong>The array survives:</strong> a ${k.toFixed(1)}σ margin leaves ${sci(pf)} failure probability per cell, enough for ${sci(v.M)} bits.` : `<strong>The array fails:</strong> with ${sci(v.M)} bits, even a ${sci(pf)} per-cell failure rate leaves ${(ya * 100).toPrecision(2)} % yield. A ${sci(v.M)}-bit memory needs roughly ${Math.sqrt(2) * (function () { let a = 0, b = 10; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; Math.exp(v.M * Math.log1p(-erfc(m / Math.SQRT2))) > .9 ? b = m : a = m; } return b / Math.SQRT2; })().toFixed(1)}σ. Increase W·L, or add redundancy and assist circuits.`;
    LAST.mc = { lab: 'Monte Carlo', in: `AVt=${v.A}, W=${v.W.toFixed(0)} nm, L=${v.L.toFixed(0)} nm, margin=${v.m} mV, bits=${sci(v.M)}`, out: `sigma=${s.toFixed(1)} mV, Pfail=${sci(pf)}, Yarray=${(ya * 100).toPrecision(3)}%` };
    const c = getC(), CL = 5e-15, base = { n: 1.4, lam: .1 }, kn = 300e-6 * 2, corners = [['TT', 0, 0], ['FF', -1, -1], ['SS', 1, 1], ['FS', -1, 1], ['SF', 1, -1]];
    const res = corners.map(([nm, a, b]) => { const vtn = .4 + a * c.dvt / 1000, vtp = .4 + b * c.dvt / 1000, un = 1 - a * c.du / 100, up = 1 - b * c.du / 100; const In = ekv(c.V, c.V, { ...base, vt: vtn, beta: kn * un }), Ip = ekv(c.V, c.V, { ...base, vt: vtp, beta: kn / 2.5 * 2.5 * up }); return [nm, .52 * CL * c.V / In, .52 * CL * c.V / Ip]; });
    const mx = Math.max(...res.flatMap(r => [r[1], r[2]]));
    $('coBars').innerHTML = res.map(([n, hl, lh]) => `<div style="display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;margin:6px 0"><b>${n}</b><div><div style="display:flex;gap:6px;align-items:center"><span style="height:10px;border-radius:3px;background:var(--c2);width:${hl / mx * 75}%"></span><small class="mono">t_pHL ${eng(hl, 's')}</small></div><div style="display:flex;gap:6px;align-items:center;margin-top:2px"><span style="height:10px;border-radius:3px;background:var(--acc);width:${lh / mx * 75}%"></span><small class="mono">t_pLH ${eng(lh, 's')}</small></div></div></div>`).join('');
  };
}

// ================= NOTEBOOK =================
let NB = [];
try { NB = JSON.parse(localStorage.getItem('vlsi-nb') || '[]'); } catch (e) { NB = []; }
const saveNB = () => { try { localStorage.setItem('vlsi-nb', JSON.stringify(NB)); } catch (e) { } };
function drawNB() {
  $('nbT').innerHTML = NB.length ? `<thead><tr><th>#</th><th>Time</th><th>Lab</th><th>Inputs</th><th>Results</th></tr></thead><tbody>${NB.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.t)}</td><td>${esc(r.lab)}</td><td>${esc(r.in)}</td><td>${esc(r.out)}</td></tr>`).join('')}</tbody>` : '<tbody><tr><td>No records yet. Press “Record to notebook” in any lab.</td></tr></tbody>';
}
MOD.notebook = drawNB;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rec]'); if (!b) return; const r = LAST[b.dataset.rec]; if (!r) return;
  const d = new Date(); NB.push({ t: d.toLocaleDateString() + ' ' + d.toLocaleTimeString(), ...r }); saveNB();
  const o = b.textContent; b.textContent = `Saved (${NB.length} in notebook)`; setTimeout(() => b.textContent = o, 1500);
});
$('nbCopy').onclick = async () => { const csv = ['Time,Lab,Inputs,Results', ...NB.map(r => [r.t, r.lab, r.in, r.out].map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n'); try { await navigator.clipboard.writeText(csv); $('nbMsg').textContent = 'Copied ' + NB.length + ' rows.'; } catch (e) { $('nbMsg').textContent = 'Copy was blocked here — select the table and copy it instead.'; } };
$('nbClear').onclick = () => { if ($('nbClear').dataset.arm) { NB = []; saveNB(); drawNB(); $('nbClear').textContent = 'Clear notebook'; delete $('nbClear').dataset.arm; } else { $('nbClear').dataset.arm = 1; $('nbClear').textContent = 'Press again to clear'; setTimeout(() => { delete $('nbClear').dataset.arm; $('nbClear').textContent = 'Clear notebook'; }, 3000); } };
addEventListener('claude:export', e => e.detail.setRows('#nbT', NB.map(r => ({ Time: r.t, Lab: r.lab, Inputs: r.in, Results: r.out }))));

// ================= loop, resize, theme =================
let running = false;
function frame(t) {
  let more = false;
  if (cur === 'mosfet' && !RM) { drawMosX(t); more = true; }
  if (cur === 'interconnect' && !RM) more = drawIC(t) || more;
  if (cur === 'fab' && !RM) more = drawFab(t) || more;
  if (more) requestAnimationFrame(frame); else running = false;
}
function kick() { if (!running && !RM) { running = true; requestAnimationFrame(frame); } }
let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { redraw(); kick(); }); }).observe(document.querySelector('main'));
const reTheme = () => { readColors(); redraw(); kick(); };
new MutationObserver(reTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reTheme);
readColors(); setLevel(level); show();
if (document.fonts) document.fonts.ready.then(() => redraw());
}
