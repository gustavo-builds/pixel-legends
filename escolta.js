// Onde: no campo aberto logo depois da largada (230 a 740 m do tracado), que acaba no morro do tunel. Ele vem de tras, mergulha por cima de voce, voa baixo na sua frente pelas duas curvas abertas, balanca as asas, sobe por cima do morro e vai embora para o lado do vale.
// So conta, sem desenho (vivos.js desenha): da para testar sem navegador.
import { NOVAS } from './mata-da-descida.js'
import { naPista, morroDoTunel, lim, mix, suave } from './estrada.js'
const { hypot, max, min, abs, sin, cos, atan, atan2, floor, exp, PI } = Math

export const ESCOLTA = {
  trecho: [230, 740],     // metros do tracado: o campo aberto
  chega: [-330, -30],     // voce passa por aqui (metros antes do campo): ele sai de tras
  atras: 92,              // de quanto atras de voce ele vem
  frente: 52,             // quanto ele fica na sua frente enquanto acompanha
  solta: 480,             // a partir daqui (metros dentro do campo) ele para de acompanhar e segue o proprio voo
  v: [38, 98], cruzeiro: 60, puxa: 15, segura: 7, // m/s: o minimo e o maximo, a velocidade de quem vai embora, e quanto ele acelera e freia
  meiaAsa: 11,            // meia envergadura (8,6 m) e uma folga: nada pode estar mais perto que isso
  // [metros no campo, para o lado do vale, altura sobre a pista]
  passa: [[-520, 95, 74], [-440, 74, 66], [-360, 54, 56], [-280, 35, 46], [-200, 19, 36], [-120, 8, 27], [-50, 1, 20], [20, -2, 16], [90, -2, 14.5], [160, 0, 14], [230, 2, 13.5], [300, 2, 13.5], [365, 1, 14], [425, 1, 15], [480, 3, 20], [535, 10, 32], [595, 26, 47], [655, 52, 60], [715, 84, 72]],
  vira: 38, raio: 330, longe: 1500 // depois ele abre mais uns graus para o vale e segue reto, subindo, ate sumir na distancia
}
const COPA = { sequoia: 48, pinheiro: 12, palmeira: 11, araucaria: 15, mata: 8, ipe: 8, iperosa: 8, ...Object.fromEntries(Object.entries(NOVAS).map(([k, v]) => [k, v.alto])) }

export function fazEscolta(e, ter, matas = []) {
  const F = ESCOLTA, [A] = e.trecho(...F.trecho), N = e.N, vale = -e.s, m = k => ((k % N) + N) % N
  const noEixo = u => { const f = A + u / e.passo, i = m(floor(f)), j = m(i + 1), t = f - floor(f), tx = mix(e.tx[i], e.tx[j], t), tz = mix(e.tz[i], e.tz[j], t); return { x: mix(e.x[i], e.x[j], t), z: mix(e.z[i], e.z[j], t), y: mix(e.y[i], e.y[j], t), tx, tz } }
  // 1) os pontos de passagem no mundo: [x, y, z, u]
  const C = F.passa.map(([u, q, h]) => { const p = noEixo(u); return [p.x - p.tz * q * vale, p.y + h, p.z + p.tx * q * vale, u] })
  { const a = C.at(-2), b = C.at(-1); let h = atan2(b[2] - a[2], b[0] - a[0]), [x, y, z, u] = b, gira = 0; const D = 60; for (let s = 0; s < F.longe; s += D) { if (gira < F.vira) { const g = min(D / F.raio, (F.vira - gira) * PI / 180); gira += g * 180 / PI; h += g * vale } x += cos(h) * D; z += sin(h) * D; y += D * mix(.16, .03, suave(0, 500, s)); u += D; C.push([x, y, z, u]) } }
  // 2) curva lisa por entre eles (B-spline cubica: a curvatura nunca da degrau, entao a asa tambem nao)
  const P = [], n = C.length; for (let i = 0; i < n - 1; i++) { const a = C[max(0, i - 1)], b = C[i], c = C[i + 1], d = C[min(n - 1, i + 2)]; for (let k = 0; k < 16; k++) { const t = k / 16, w0 = (1 - t) ** 3 / 6, w1 = (3 * t ** 3 - 6 * t * t + 4) / 6, w2 = (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, w3 = t ** 3 / 6; P.push([0, 1, 2, 3].map(j => a[j] * w0 + b[j] * w1 + c[j] * w2 + d[j] * w3)) } }
  { const V = 14, b = P.map(p => [...p]), M = P.length; for (let r = 0; r < 2; r++) { const a = b.map(p => [...p]); for (let i = 0; i < M; i++) { const w = min(V, i, M - 1 - i); for (const j of [0, 1, 2]) { let v = 0; for (let k = -w; k <= w; k++) v += a[i + k][j]; b[i][j] = v / (2 * w + 1) } } } for (let i = 0; i < M; i++) for (const j of [0, 1, 2]) P[i][j] = b[i][j] } // e mais uma alisada: aviao nao corrige o rumo aos trancos
  // 3) a folga: chao, asfalto, morro do tunel e copas embaixo da asa. Onde o desenho passa perto demais, o voo sobe antes e desce depois, macio
  const M = P.length, sobra = new Float32Array(M), W = F.meiaAsa; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = min(x0, p[0]); x1 = max(x1, p[0]); z0 = min(z0, p[2]); z1 = max(z1, p[2]) }
  const altas = matas.filter(o => COPA[o.tipo] && o.x > x0 - W && o.x < x1 + W && o.z > z0 - W && o.z < z1 + W)
  for (let i = 0; i < M; i++) { const p = P[i], a = P[max(0, i - 1)], b = P[min(M - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, tx = (b[0] - a[0]) / l, tz = (b[2] - a[2]) / l; let alto = -1e9
    for (let q = -W; q <= W; q += W / 2) { const x = p[0] - tz * q, z = p[2] + tx * q; alto = max(alto, ter.altura(x, z) + 9); if (p[3] < 900) { const c = naPista(e, x, z); if (abs(c.q) < 14) alto = max(alto, c.y + 11); if (c.i > e.tunel.a - 4 && c.i < e.tunel.b + 4 && abs(c.q) < 90) alto = max(alto, morroDoTunel(e, c.i, c.q) + 27 ) } }
    for (const o of altas) { const dx = o.x - p[0], dz = o.z - p[2]; if (dx * dx + dz * dz < W * W * 1.4) alto = max(alto, o.y + COPA[o.tipo] * o.tam + 3.5) }
    sobra[i] = max(0, alto - p[1]) }
  let S = sobra.map((_, i) => { let v = 0; for (let j = -9; j <= 9; j++) v = max(v, sobra[lim(i + j, 0, M - 1)]); return v }); for (let r = 0; r < 3; r++) S = S.map((_, i) => { let v = 0; for (let j = -10; j <= 10; j++) v += S[lim(i + j, 0, M - 1)]; return v / 21 }); P.forEach((p, i) => { p[1] += S[i] })
  // 4) distancia ao longo do voo e curvatura no chao
  const d = new Float32Array(M), K = new Float32Array(M); for (let i = 1; i < M; i++) d[i] = d[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])
  for (let i = 3; i < M - 3; i++) { const a = P[i - 3], b = P[i], c = P[i + 3], g = atan2(c[2] - b[2], c[0] - b[0]) - atan2(b[2] - a[2], b[0] - a[0]); K[i] = atan2(sin(g), cos(g)) / (hypot(c[0] - a[0], c[2] - a[2]) / 2) }
  const L = d[M - 1], onde = s => { let a = 0, b = M - 1; while (b - a > 1) { const k = (a + b) >> 1; d[k] <= s ? a = k : b = k } return [a, lim((s - d[a]) / (d[b] - d[a] || 1), 0, 1)] }
  const em = s => { const [i, t] = onde(lim(s, 0, L)), a = P[i], b = P[i + 1], z = P[max(0, i - 1)], c = P[min(M - 1, i + 2)], T = [0, 1, 2].map(j => mix(b[j] - z[j], c[j] - a[j], t)), l = hypot(...T) || 1; return { p: [0, 1, 2].map(j => mix(a[j], b[j], t)), t: T.map(v => v / l), u: mix(a[3], b[3], t), k: mix(K[i], K[i + 1], t) } }
  const doU = u => { let a = 0, b = M - 1; while (b - a > 1) { const k = (a + b) >> 1; P[k][3] <= u ? a = k : b = k } return d[a] + (d[b] - d[a]) * lim((u - P[a][3]) / (P[b][3] - P[a][3] || 1), 0, 1) }
  const metros = i => { let u = (i - A) * e.passo; const V = N * e.passo; u = ((u + V / 2) % V + V) % V - V / 2; return u } // onde voce esta, em metros dentro do campo

  // ---- o voo, quadro a quadro. c = o seu carro; pode = dia e sem chuva; ve(x, y, z) = a camera enxerga esse ponto?
  const Z = { voa: false, s: 0, v: 0, gira: 0, rola: 0, arfa: 0, t: 0, aceno: 0, u: 0, pronto: true, L, P, d, em, doU, metros, x: 0, y: 0, z: 0, tx: 1, ty: 0, tz: 0 }
  Z.passou = 0; Z.vez = 1; Z.ja = false; Z.dentro = false
  Z.novaCorrida = (voltas = 3) => { Z.passou = 0; Z.ja = false; Z.dentro = false; Z.vez = 1 + floor(Math.random() * Math.max(1, voltas)) } // a volta em que ele aparece
  Z.anda = (dt, c, pode, ve) => {
    const proprio = !c.via, uc = proprio ? metros(c.p.i) : 1e9, v = max(0, c.v), naChegada = uc > F.chega[0] && uc < F.chega[1]
    if (!naChegada) { Z.pronto = true; Z.dentro = false } else if (!Z.dentro) { Z.dentro = true; if (proprio) Z.passou++ } // quantas vezes quem a camera segue chegou ao campo nesta corrida
    if (naChegada && Z.pronto && pode && v > 14 && !Z.ja && Z.passou >= Z.vez) {  const s = max(4, doU(uc - F.atras)), o = em(s); if ((!Z.voa || !ve(Z.x, Z.y, Z.z)) && !ve(...o.p)) { Z.voa = true; Z.pronto = false; Z.ja = true; Z.s = s; Z.v = lim(v + 14, F.v[0], 80); Z.rola = Z.arfa = Z.gira = Z.t = 0; Z.aceno = 0; Z.perto = 0 } }
    if (!Z.voa) return false
    Z.t += dt; let o = em(Z.s); Z.u = o.u
    let quer = F.cruzeiro; if (o.u < F.solta && abs(uc) < 900) { const falta = uc + F.frente - o.u; quer = lim(v + lim(falta * .42, -16, 30), ...F.v) } Z.v += lim((quer - Z.v) * 2.2, -F.segura, F.puxa) * dt; Z.s += Z.v * dt
    if (Z.s >= L - 2 || Z.t > 6 && !pode && !ve(Z.x, Z.y, Z.z)) { Z.voa = false; return false }
    o = em(Z.s); const a = em(Z.s + Z.v * .5) // a asa deita um instante ANTES de virar, como aviao de verdade
    // o aceno: duas balancadas de asa quando ele ja esta firme na sua frente
    if (o.u > uc + 28 && o.u < F.solta) Z.perto += dt; if (!Z.aceno && Z.perto > 1.5 && abs(a.k) < 1 / 260 && o.u < F.solta - 60) Z.aceno = .001; if (Z.aceno > 0 && Z.aceno < 2) Z.aceno += dt
    const g = Z.aceno > 0 && Z.aceno < 1.9 ? .36 * sin(Z.aceno / 1.9 * 4 * PI) * sin(Z.aceno / 1.9 * PI) : 0, T = Z.t, vento = .035 * sin(T * 1.7) + .02 * sin(T * 3.1 + 1)
    const rolar = lim(atan(Z.v * Z.v * a.k / 9.81), -.86, .86) + g + vento; Z.gira += (lim((rolar - Z.rola) * 3.4, -1.25, 1.25) - Z.gira) * (1 - exp(-dt * 7)); Z.rola += Z.gira * dt // a asa leva um tempo para deitar: no maximo 70 graus por segundo
    const sobe = Math.asin(lim(o.t[1], -1, 1)) + .055 * suave(75, 45, Z.v) + .07 * abs(sin(Z.rola)) + .008 * sin(T * 2.3); Z.arfa += (sobe - Z.arfa) * (Z.t < .1 ? 1 : 1 - exp(-dt * 5)) // devagar ele voa de nariz um pouco para cima; na curva tambem
    const h = hypot(o.t[0], o.t[2]) || 1; Z.tx = o.t[0] / h; Z.tz = o.t[2] / h; Z.x = o.p[0]; Z.y = o.p[1] + .35 * sin(T * 1.1) + .15 * sin(T * 2.7 + 2); Z.z = o.p[2]; return true }
  return Z
}
