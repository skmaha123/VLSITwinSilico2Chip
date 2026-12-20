// VLSI Twin — physics and process models (compact textbook forms)
const Q = 1.602e-19, KB = 8.617e-5, E0 = 8.854e-14, ESI = 11.7 * E0, EOX = 3.9 * E0;

const MAT = {
  Si:   { Eg0: 1.170, a: 4.73e-4, b: 636, Nc: 2.8e19, Nv: 1.04e19, er: 11.7, mn: [68.5, 1414, 9.2e16, .711], mp: [44.9, 470.5, 2.23e17, .719] },
  Ge:   { Eg0: .7437, a: 4.774e-4, b: 235, Nc: 1.04e19, Nv: 6e18, er: 16, mn: [150, 3900, 1e17, .6], mp: [90, 1900, 1e17, .6] },
  GaAs: { Eg0: 1.519, a: 5.405e-4, b: 204, Nc: 4.7e17, Nv: 7e18, er: 12.9, mn: [500, 8500, 6e16, .5], mp: [20, 400, 2e17, .5] }
};
function Eg(m, T) { const M = MAT[m]; return M.Eg0 - M.a * T * T / (T + M.b); }
function niOf(m, T) {
  if (m === 'Si') return 5.29e19 * Math.pow(T / 300, 2.54) * Math.exp(-6726 / T); // Sproul–Green fit
  const M = MAT[m], s = Math.pow(T / 300, 1.5);
  return Math.sqrt(M.Nc * s * M.Nv * s) * Math.exp(-Eg(m, T) / (2 * KB * T));
}
function mob(m, N, T, c) {
  const M = MAT[m][c === 'n' ? 'mn' : 'mp']; N = Math.max(N, 1);
  return M[0] + (M[1] * Math.pow(T / 300, -2.3) - M[0]) / (1 + Math.pow(N / M[2], M[3]));
}
function carriers(m, T, Nd, Na) {
  const ni = niOf(m, T), N = Nd - Na; let n, p;
  if (N >= 0) { n = N / 2 + Math.sqrt(N * N / 4 + ni * ni); p = ni * ni / n; }
  else { p = -N / 2 + Math.sqrt(N * N / 4 + ni * ni); n = ni * ni / p; }
  const kT = KB * T, M = MAT[m], mn = mob(m, Nd + Na, T, 'n'), mp = mob(m, Nd + Na, T, 'p');
  return { ni, n, p, Eg: Eg(m, T), eiOff: kT / 2 * Math.log(M.Nv / M.Nc), efi: kT * Math.log(n / ni), mn, mp, rho: 1 / (Q * (n * mn + p * mp)) };
}

// pn junction (Si)
function pnj(Na, Nd, V, T = 300) {
  const ni = niOf('Si', T), Vt = KB * T, Vbi = Vt * Math.log(Na * Nd / ni / ni), Ve = Math.max(Vbi - V, .02);
  const W = Math.sqrt(2 * ESI * Ve / Q * (1 / Na + 1 / Nd)), xn = W * Na / (Na + Nd), xp = W * Nd / (Na + Nd);
  const Em = Q * Nd * xn / ESI, mn = mob('Si', Na, T, 'n'), mp = mob('Si', Nd, T, 'p');
  const Dn = mn * Vt, Dp = mp * Vt, tau = 1e-6, Ln = Math.sqrt(Dn * tau), Lp = Math.sqrt(Dp * tau), A = 1e-4;
  const Is = Q * A * ni * ni * (Dn / (Ln * Na) + Dp / (Lp * Nd)), Ig = Q * A * ni * W / (2 * tau);
  const I = Is * (Math.exp(V / Vt) - 1) + Ig * (Math.exp(V / (2 * Vt)) - 1);
  const Nmin = Math.min(Na, Nd), Ecr = 4e5 * Math.pow(Nmin / 1e16, 1 / 8);
  return { Vbi, W, xn, xp, Em, Is, Ig, I, Cj: ESI * A / W, VBR: ESI * Ecr * Ecr / (2 * Q * Nmin), Vt, A };
}

// smooth EKV-type interpolation
function F2(v) { const h = v / 2, l = h > 30 ? h : Math.log1p(Math.exp(h)); return l * l; }
function ekv(vgs, vds, d) {
  const Vt = .02585, vp = (vgs - d.vt) / d.n;
  return 2 * d.n * d.beta * Vt * Vt * (F2(vp / Vt) - F2((vp - vds) / Vt)) * (1 + d.lam * vds);
}

// MOSFET device from process parameters
function mosDev(p) {
  const ni = niOf('Si', 300), Vt = .02585, Cox = EOX / (p.tox * 1e-7), phiF = Vt * Math.log(p.Na / ni);
  const phims = -(0.56 + phiF), Vfb = phims - Q * p.Nox / Cox, gamma = Math.sqrt(2 * Q * ESI * p.Na) / Cox;
  const Wdep = Math.sqrt(2 * ESI * 2 * phiF / (Q * p.Na)), lt = Math.sqrt(11.7 / 3.9 * p.tox * 1e-7 * Wdep);
  const Lcm = p.L * 1e-4, ex = Math.exp(-Lcm / (2 * lt)), Vbi = Vt * Math.log(p.Na * 1e20 / ni / ni);
  const mu0 = .55 * mob('Si', p.Na, 300, 'n'), theta = 1 / p.tox;
  const vth = (vds, vsb) => Vfb + 2 * phiF + gamma * Math.sqrt(2 * phiF + vsb) + Q * p.DI / Cox - (p.sc ? (2 * Math.max(Vbi - 2 * phiF, 0) + vds) * ex : 0);
  const nf = vsb => 1 + gamma / (2 * Math.sqrt(2 * phiF + vsb));
  const id = (vgs, vds, vsb = 0) => {
    const vt = vth(vds, vsb), n = nf(vsb), vov = vgs - vt, mu = mu0 / (1 + theta * Math.max(vov, 0));
    const beta = mu * Cox * p.W / p.L, lam = Math.min(.3, .02 / p.L);
    let i = ekv(vgs, vds, { vt, beta, n, lam });
    if (p.sc) {
      const EcL = 2 * 1e7 / mu * Lcm, vdsat = vov > 0 ? vov * EcL / (vov + EcL) : 0;
      const vdse = vdsat > 0 ? vds / Math.pow(1 + Math.pow(vds / vdsat, 4), .25) : vds;
      i /= (1 + vdse / EcL);
    }
    return i;
  };
  const vdsat = (vgs, vsb = 0) => {
    const vt = vth(0, vsb), vov = Math.max(vgs - vt, 0) / nf(vsb);
    if (!p.sc) return vov;
    const mu = mu0 / (1 + theta * vov), EcL = 2e7 / mu * Lcm; return vov * EcL / (vov + EcL);
  };
  return { Cox, phiF, Vfb, gamma, Wdep, lt, ex, Vbi, mu0, vth, nf, id, vdsat };
}

// ---------- process models ----------
// Deal–Grove (Jaeger/Plummer constants, <111>; <100> divides B/A by 1.68)
function dealGrove(Tc, tHours, wet, ori100) {
  const kT = KB * (Tc + 273.15);
  const B = wet ? 386 * Math.exp(-.71 / kT) : 772 * Math.exp(-1.23 / kT);
  let BA = wet ? 1.63e8 * Math.exp(-2.05 / kT) : 6.23e6 * Math.exp(-2.0 / kT);
  if (ori100) BA /= 1.68;
  const A = B / BA, xi = wet ? 0 : .025, tau = (xi * xi + A * xi) / B;
  const x = t => A / 2 * (Math.sqrt(1 + (t + tau) / (A * A / (4 * B))) - 1);
  return { B, BA, A, tau, x, xf: x(tHours) };
}
// LSS-fitted projected range (nm) and straggle for E in keV
const ION = {
  B:  { Rp: e => 3.4 * Math.pow(e, .97), dR: e => 3.2 * Math.pow(e, .67), D0: .76, Ea: 3.46, name: 'Boron', type: 'p' },
  P:  { Rp: e => 1.2 * e, dR: e => .9 * Math.pow(e, .84), D0: 3.85, Ea: 3.66, name: 'Phosphorus', type: 'n' },
  As: { Rp: e => .75 * Math.pow(e, .95), dR: e => .42 * Math.pow(e, .85), D0: .066, Ea: 3.44, name: 'Arsenic', type: 'n' }
};
function implant(sp, E, dose, Tc, tMin, Nb) {
  const I = ION[sp], Rp = I.Rp(E) * 1e-7, dR = I.dR(E) * 1e-7;
  const D = Tc > 0 ? I.D0 * Math.exp(-I.Ea / (KB * (Tc + 273.15))) : 0, Dt = D * tMin * 60;
  const s = Math.sqrt(dR * dR + 2 * Dt), pk = dose / (Math.sqrt(2 * Math.PI) * s);
  const N = x => pk * Math.exp(-((x - Rp) ** 2) / (2 * s * s));
  const xj = pk > Nb ? Rp + s * Math.sqrt(2 * Math.log(pk / Nb)) : NaN;
  let G = 0; const n = 400, top = isNaN(xj) ? Rp + 4 * s : xj, dx = top / n;
  for (let i = 0; i < n; i++) { const x = (i + .5) * dx, c = Math.max(N(x) - Nb, 0); G += Q * mob('Si', N(x), 300, I.type) * c * dx; }
  return { Rp, dR, s, pk, N, xj, D, Dt, Rs: G > 0 ? 1 / G : NaN };
}
// incoherent 1D aerial image of an equal line/space grating
function aerial(lam, NA, cd) {
  const p = 2 * cd, fc = 2 * NA / lam, mtf = f => { const v = f / fc; return v >= 1 ? 0 : 2 / Math.PI * (Math.acos(v) - v * Math.sqrt(1 - v * v)); };
  const I = x => { let s = .5; for (let n = 1; n < 40; n++) { const a = 2 / (n * Math.PI) * Math.sin(n * Math.PI / 2); if (a) s += a * mtf(n / p) * Math.cos(2 * Math.PI * n * x / p); } return s; };
  const imax = I(0), imin = I(p / 2);
  return { p, I, contrast: (imax - imin) / (imax + imin) };
}
function yieldModels(A_cm2, D0) {
  const AD = A_cm2 * D0;
  return { poisson: Math.exp(-AD), murphy: AD > 0 ? ((1 - Math.exp(-AD)) / AD) ** 2 : 1, seeds: 1 / (1 + AD) };
}
function diesPerWafer(dmm, Amm2) { return Math.max(0, Math.floor(Math.PI * (dmm / 2) ** 2 / Amm2 - Math.PI * dmm / Math.sqrt(2 * Amm2))); }

// seeded RNG
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function erf(x) { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
