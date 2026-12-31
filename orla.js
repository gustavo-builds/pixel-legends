//   do lado do mar: o calcadao colado na pista (mureta virada para o mar), postes, bancos olhando o mar, chuveiros, quiosques na areia de frente para o calcadao,
//                   guarda-sois perto da agua e as jangadas puxadas na areia no fim da praia, perto do penhasco
//   do lado de dentro: a vila da praia (pousada e casas de frente para a estrada) no terreno vazio atras da areia
//   coqueiros em grupos de 2 a 5, soltos, no lugar das duas filas retas
//   no pico: a casa do faroleiro e o mirante, ao lado do farol (o farol mesmo e o de vivos.js, que gira o facho)
// Nada entra na pista: tudo fica alem do guard-rail. Peso: cada pedaco de 200 m vira poucas malhas (pecas iguais juntas); o miudo some a 260 m, o resto a 900 m.
import { THREE } from './estudio.js'
import { AVIAO, ondeAviao } from './estrada.js'
import { dado, topoDoFarol, BANCO } from './estrada.js'
import { pedrasDoCostao } from './rodovia.js'
import { junta } from './sertao.js'
import { ORLA } from './pacote-orla.js'
const { sin, cos, PI, min, max, hypot, abs, floor, atan2 } = Math
export const ORLA_PRAIA = { de: 2600, ate: 3150, liga: true } // metros da volta onde fica o calcadao
const MIUDO = new Set(['banco', 'chuveiro-praia', 'guarda-sol-cadeiras', 'poste-orla', 'jangada']), CEL = 200
const pedacos = []
const M4 = (x, y, z, giro, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(s, s, s))
const frente = (fx, fz) => atan2(fx, fz) // o giro que vira a frente (+Z) da peca para (fx, fz)

// onde fica o submarino: metro da praia, metros da beira da pista (lado do mar), quanto gira contra o rumo da pista e quanto fica enterrado
export const POSTES = []
// os pontos fortes da areia: guarda-sois juntos e mais gente (metros da praia)
export const PONTOS_FORTES = [[2700, 2745], [2825, 2875], [2995, 3045]]
// a gente da praia (vivos.js desenha): { x, y, z, giro, pose, modelo, fase, noite (fica de noite e na chuva) }
export const GENTE_DA_ORLA = []
export const GRUPOS_DA_ORLA = []
export const SUBMARINO = { liga: true, metro: BANCO.metro, longe: BANCO.longe, vistoDe: 2590, vira: 25, enterra: .8, deita: 9 /* graus de lado */, proa: 5 /* graus de proa levantada */ }
export function cenarioDaOrla(e, ter) {
  pedacos.length = 0; POSTES.length = 0; GENTE_DA_ORLA.length = 0; GRUPOS_DA_ORLA.length = 0; e.solidos = null; if (!ORLA || !ORLA_PRAIA.liga || !/^rodovia/.test(e.id)) return []
  const duro = new Map(), solido = (x, z, r) => { const k = floor(x / 8) * 4096 + floor(z / 8); duro.has(k) || duro.set(k, []); duro.get(k).push([x, z, r]) } // o que o carro solto no calcadao nao atravessa (direcao.js, esbarra)
  const r = dado(2026), S = e.s, mar = S > 0 ? e.esq : e.dir, terra = S > 0 ? e.dir : e.esq, L = e.N * e.passo
  // o ponto a d metros da beira da pista, do lado do mar (lado = -1) ou de dentro (lado = 1), no metro m
  const onde = (m, d, lado) => { const i = floor(e.em(((m % L) + L) % L)) % e.N, W = (lado < 0 ? mar : terra)[i], q = lado * S * (W + d); return { i, x: e.x[i] - e.tz[i] * q, z: e.z[i] + e.tx[i] * q, y: e.y[i], mx: e.tz[i] * S, mz: -e.tx[i] * S /* para o mar */ } }
  const chao = (x, z) => ter.altura(x, z)
  const extra = []
  const lista = new Map(), poe = (nome, M, x, z) => { const k = floor(x / CEL) + ',' + floor(z / CEL) + ',' + (MIUDO.has(nome) ? 1 : 0); lista.has(k) || lista.set(k, []); lista.get(k).push([ORLA[nome], M]) }
  const ocupado = [], livre = (x, z, raio) => ocupado.every(([a, b, c]) => hypot(x - a, z - b) > raio + c), marca = (x, z, raio) => ocupado.push([x, z, raio])
  // apoiada no chao: desce ate a beira mais baixa, para nao ficar no ar em ladeira
  const assenta = (x, z, raio) => { let h = 1e9; for (let k = 0; k < 8; k++) h = min(h, chao(x + cos(k * PI / 4) * raio, z + sin(k * PI / 4) * raio)); return min(h, chao(x, z)) - .05 }

  // ---- O CALCADAO: um modulo de 4 m depois do outro, colado na beira do lado do mar, mureta para o mar (+Z do modulo) ----
  const DC = 3.4 // metros da beira da pista ate o meio do modulo: o guard-rail fica entre os dois
  const naBorda = (p, d) => { const q = -S * (mar[p.i] + d); return e.y[p.i] - Math.max(-13, Math.min(13, q)) * e.inc[p.i] } // a altura do plano da pista ali do lado (o calcadao acompanha a inclinacao da pista)
  for (let m = ORLA_PRAIA.de; m < ORLA_PRAIA.ate; m += 4) { const p = onde(m, DC, -1), i = p.i, W = mar[i], q = -S * (W + DC), y = e.y[i] - Math.max(-13, Math.min(13, q)) * e.inc[i] - .02 /* rente a pista, um dedo acima: assim aparece por cima do guard-rail; a areia ali fica mais baixa (estrada.js, CALCADAO) */
    const g = frente(p.mx, p.mz), sx = Math.cos(g) * e.tx[i] - Math.sin(g) * e.tz[i], Mt = M4(p.x, y, p.z, g).multiply(new THREE.Matrix4().makeRotationZ(Math.atan(e.rampa[i] * sx))).multiply(new THREE.Matrix4().makeRotationX(Math.atan(e.inc[i] * Math.sign(q)))); poe('calcadao-modulo', Mt, p.x, p.z); marca(p.x, p.z, 2) }
  for (let m = ORLA_PRAIA.de + 10, k = 0; m < ORLA_PRAIA.ate - 6; m += 30, k++) { if (SUBMARINO.liga && m > SUBMARINO.vistoDe - 10 && m < SUBMARINO.metro + 25) continue /* sem poste na frente do submarino */; const p = onde(m, DC - 1.25, -1), y = naBorda(p, DC - 1.25) + .2; poe('poste-orla', M4(p.x, y, p.z, frente(-p.mx, -p.mz) /* o braco para a pista */), p.x, p.z); solido(p.x, p.z, .22); { const q = onde(m, DC - 3.2, -1), i = q.i; POSTES.push([q.x, naBorda(q, DC - 3.2) + .2, q.z, e.rampa[i] * e.tx[i] + e.inc[i] * e.tz[i], e.rampa[i] * e.tz[i] - e.inc[i] * e.tx[i]]) }
    if (k % 2 === 0) { const b = onde(m + 12, DC + .9, -1), yb = naBorda(b, DC + .9) + .2; poe('banco', M4(b.x, yb, b.z, frente(b.mx, b.mz) /* sentado olhando o mar */), b.x, b.z); for (const u of [-.55, .55]) solido(b.x + b.mz * u, b.z - b.mx * u, .42) } }

  if (ORLA.submarino && SUBMARINO.liga) { const p = onde(SUBMARINO.metro, SUBMARINO.longe, -1), v = onde(SUBMARINO.vistoDe, 0, 0), giro = atan2(p.x - v.x, p.z - v.z) + SUBMARINO.vira * PI / 180 /* o comprido de lado para quem chega (de vistoDe), um pouco virado */, y = chao(p.x, p.z) - SUBMARINO.enterra
    const Mt = M4(p.x, y, p.z, giro).multiply(new THREE.Matrix4().makeRotationZ(SUBMARINO.proa * PI / 180)).multiply(new THREE.Matrix4().makeRotationX(-SUBMARINO.deita * PI / 180)) /* deitado de lado para a pista e de proa levantada */
    poe('submarino', Mt, p.x, p.z); marca(p.x, p.z, 26); for (let t = .15; t < .9; t += .1) marca(v.x + (p.x - v.x) * t, v.z + (p.z - v.z) * t, 7) /* nada na frente, do jeito que o carro chega */ }
  // Frente dos grupos: +Z. 'praRua' vira para a pista, 'praMar' para o mar. Quem anda (anda) vai e volta devagar no calcadao ou na calcada (vivos.js)
  if (Object.keys(ORLA.pessoas || {}).length) {
  const G = GRUPOS_DA_ORLA, PR = ORLA.pessoas, praRua = p => frente(-p.mx, -p.mz), praMar = p => frente(p.mx, p.mz)
    const grupo = (tipo, p, giro, { y = null, noite = false, chuva = false, anda = null, raio = 2, forca = false } = {}) => { if (!PR[tipo]) return; if (!anda && !forca && !livre(p.x, p.z, raio * .6)) return; G.push({ tipo, x: p.x, y: y ?? assenta(p.x, p.z, raio * .5), z: p.z, giro: giro + (r() - .5) * .3, s: .95 + .1 * r(), fase: r(), noite, chuva, anda }); if (!anda) marca(p.x, p.z, raio) }
    const naAreia_ = (m, d0) => { for (let d = d0; d <= d0 + 16; d += 2) { const c = onde(m, d, -1); if (chao(c.x, c.z) > e.mar + 1.3) return c } return null }
    // ponto 1, logo depois do submarino: futevolei e familias, de frente para quem chega
    { const p = naAreia_(2722, 9.6); if (p) grupo('futevolei', p, praRua(p), { raio: 5 }) } for (const [m, d] of [[2702, 8.8], [2746, 8.8]]) { const p = naAreia_(m, d); if (p) grupo('familia-guarda-sol', p, praMar(p) + .5, { raio: 2.5 }) }
    // ponto 2, no meio da reta, em volta do quiosque: vendedor de coco na beira do calcadao virado para a rua, a rodinha de conversa e a foto
    { const p = onde(2850, DC + 1.8, -1); grupo('vendedor-coco', p, praRua(p), { y: p.y + .08, noite: true, raio: 2, forca: true }) } /* embaixo do poste do 2850 */ { const p = onde(2862, 8.6, -1); grupo('conversando', p, praRua(p) + .6, { noite: true, chuva: true, raio: 2, forca: true }) } { const p = onde(2822, DC + .6, -1); grupo('tirando-foto', p, praMar(p) + PI / 2, { y: p.y + .08, noite: true, raio: 1.5, forca: true }) } /* embaixo do poste do 2820 */
    { const p = naAreia_(2838, 8.8); if (p) grupo('familia-guarda-sol', p, praMar(p) - .4, { raio: 2.5 }) } { const p = naAreia_(2905, 16); if (p) grupo('pipa', p, praMar(p), { raio: 2 }) }
    // ponto 3, perto do fim da reta: familia, conversa perto do outro quiosque, e o pescador na beira da agua, antes das pedras
    { const p = naAreia_(3020, 8.8); if (p) grupo('familia-guarda-sol', p, praMar(p) + .3, { raio: 2.5 }) } { const p = onde(3040, DC + 1.6, -1); grupo('conversando', p, praRua(p) - .5, { y: p.y + .08, noite: true, chuva: true, raio: 2, forca: true }) } /* embaixo do poste do 3040 */ { const p = naAreia_(3002, 8.8); if (p) grupo('familia-guarda-sol', p, praMar(p) + .6, { raio: 2.5 }) }
    { const L = pedrasDoCostao(e, ter).filter(([, , R, H]) => H < 2.6 && R > 3); const pd = L[0]; if (pd) { const [x, z, R, H, sx, sz] = pd; grupo('pescador', { x: x + sx * 1.9, z: z + sz * 1.9 } /* a origem fica na frente da pessoa: ela fica no alto da pedra */, atan2(sx, sz), { y: e.mar + H * 1.18, raio: 1, forca: true }) } } /* em cima de uma pedra do costao, com a vara e a linha para o mar */
    // no calcadao e na calcada da vila: gente andando, correndo e de bicicleta, de um lado para o outro
    for (const [tipo, m0, m1, lado, d, v] of [['caminhando-calcadao', 2690, 2790, -1, DC - .2, 1.2], ['corrida-bicicleta', 2760, 2960, -1, DC + .5, 3.4], ['caminhando-calcadao', 2930, 3040, -1, DC - .4, 1.1], ['caminhando-calcadao', 2800, 2900, 1, 1.4, 1.2], ['corrida-bicicleta', 2900, 3080, 1, 1.5, 3.2]]) grupo(tipo, onde(m0, d, lado), 0, { noite: tipo === 'caminhando-calcadao', anda: { m0, m1, lado, d, v, u: r() } })
    { const p = onde(2958, 2.2, 1); grupo('conversando', p, frente(p.mx, p.mz), { y: p.y + .2, noite: true, raio: 2, forca: true }) } { const p = onde(3050, 2.2, 1); grupo('tirando-foto', p, frente(p.mx, p.mz) - PI / 2, { y: p.y + .2, raio: 1.5, forca: true }) } /* do lado da vila tambem */ }
  // ---- NA AREIA: quiosques de frente para o calcadao, chuveiros, guarda-sois perto da agua, jangadas no fim da praia ----
  const naAreia = (x, z) => chao(x, z) > e.mar + .45
  for (const m of [2808, 2846, 3078]) { const p = onde(m, 9.2, -1);  if (!naAreia(p.x, p.z)) continue; poe('quiosque', M4(p.x, assenta(p.x, p.z, 3), p.z, frente(-p.mx, -p.mz) + (r() - .5) * .2), p.x, p.z); marca(p.x, p.z, 6); solido(p.x, p.z, 2.6) }
  for (const m of [2700, 2860, 3010, 3120]) { const p = onde(m, 7.6, -1); if (!naAreia(p.x, p.z)) continue; poe('chuveiro-praia', M4(p.x, assenta(p.x, p.z, .6), p.z, r() * 6.28), p.x, p.z); marca(p.x, p.z, 1.5); solido(p.x, p.z, .35) }
  const ponto = m => PONTOS_FORTES.some(([a, b]) => m >= a && m <= b)
  for (let m = ORLA_PRAIA.de + 110; m < 3110; m += ponto(m) ? 6 + 3 * r() : 40 + 30 * r()) { const n = ponto(m) ? 2 : 1; for (let k = 0; k < n; k++) { let p = null; for (let d = (k ? 19 : 12) + 4 * r(); d <= 30; d += 3) { const c = onde(m + (r() - .5) * 3, d, -1); if (chao(c.x, c.z) > e.mar + 1.3) { p = c; break }  } if (!p || !livre(p.x, p.z, 2)) continue; poe('guarda-sol-cadeiras', M4(p.x, assenta(p.x, p.z, 1.4), p.z, frente(-p.mx, -p.mz) + (r() - .5) * .9), p.x, p.z); marca(p.x, p.z, 2) } }
  for (const [m, d, giro] of [[3108, 0, .3], [3122, 3, -.2], [3138, -2, .5]]) { let p = null; for (let dd = 16; dd <= 30; dd += 2) { const c = onde(m, dd + d, -1); if (naAreia(c.x, c.z)) { p = c; break } } /* puxadas na areia, perto da pista */ if (!p || !livre(p.x, p.z, 3)) continue; poe('jangada', M4(p.x, assenta(p.x, p.z, 1.2) + .05, p.z, frente(p.mx, p.mz) + giro /* a proa para o mar */), p.x, p.z); marca(p.x, p.z, 3.5) }

  // ---- A VILA, do lado de dentro, no terreno vazio atras da areia: de frente para a estrada (+Z para a pista) ----
  for (const [peca, m, d, raio] of [['pousada', 2830, 15, 6.5], ['casa-praia', 2800, 13, 4.5], ['casa-praia', 2862, 13.5, 4.5], ['casa-praia', 2893, 19, 4.5], ['casa-praia', 3052, 13, 4.5], ['casa-praia', 3098, 15, 4.5], ['casa-praia', 2935, 12, 4.5], ['quiosque', 2962, 9.5, 4], ['pousada', 2998, 15, 6.5], ['casa-praia', 3026, 12, 4.5], ['quiosque', 3072, 9.5, 4]] ) /* dois pontos com vida, colados na estrada: a vila (2800 a 2900) e a dos pescadores (3050 a 3100) */ { const p = onde(m, d, 1); if (!livre(p.x, p.z, raio)) continue; const h = assenta(p.x, p.z, raio); if (chao(p.x, p.z) - h > 3) continue /* ladeira demais: fica de fora */; poe(peca, M4(p.x, h, p.z, frente(p.mx, p.mz) /* virada para a pista: do lado de dentro, a pista fica para o lado do mar */ + (r() - .5) * .12), p.x, p.z); marca(p.x, p.z, raio + 2); solido(p.x, p.z, peca === 'quiosque' ? 2.6 : raio - .8) }

  // ---- COQUEIROS EM GRUPOS: na areia e na vila, de 2 a 5, cada um de um jeito ----
  const grupo = (x, z, n) => { for (let k = 0; k < n; k++) { const a = r() * 6.28, d = k ? 2.5 + 4 * r() : 0, px = x + cos(a) * d, pz = z + sin(a) * d; if (!livre(px, pz, 1.5) || chao(px, pz) < e.mar + .5) continue; poe('coqueiro-' + (1 + floor(r() * 3)), M4(px, chao(px, pz) - .1, pz, r() * 6.28, .85 + .3 * r()), px, pz); marca(px, pz, .8); solido(px, pz, .3) } }
  for (let m = ORLA_PRAIA.de - 60; m < ORLA_PRAIA.ate + 20; m += 30 + 40 * r()) { const lado = r() < .55 ? -1 : 1, p = onde(m, lado < 0 ? 9 + 18 * r() : 10 + 40 * r(), lado); grupo(p.x, p.z, 1 + floor(r() * 3)) }
  for (const [m0, m1] of [[2780, 2910], [3030, 3115]]) for (let m = m0; m < m1; m += 14 + 12 * r()) for (const lado of [-1, 1]) { const p = onde(m, lado < 0 ? 7 + 10 * r() : 7 + 22 * r(), lado); grupo(p.x, p.z, 2 + floor(r() * 3)) } // nos dois pontos com vida, mais coqueiros, dos dois lados

  // ---- NO PICO: a casa do faroleiro e o mirante, ao lado do farol (vivos.js), no chao mais plano por perto ----
  const T = topoDoFarol(e, ter); if (T) { const plano = (dmin, dmax) => { let b = null; for (let k = 0; k < 24; k++) for (let d = dmin; d <= dmax; d += 3) { const a = k / 24 * 2 * PI, x = T.x + cos(a) * d, z = T.z + sin(a) * d, h = chao(x, z); let v = 0; for (let j = 0; j < 6; j++) v = max(v, abs(chao(x + cos(j) * 4, z + sin(j) * 4) - h)); const nota = v + (T.h - h) * .15; if (!b || nota < b.nota) b = { x, z, h, nota, a } } return b }
    const c = plano(13, 26); if (c) { const ed = estradinha(e, ter, T, c, onde(3165, 2, 1)); if (ed) extra.push(ed); const fi = floor(e.em(3330)); poe('casa-do-faroleiro', M4(c.x, assenta(c.x, c.z, 4), c.z, frente(e.tz[fi] * S, -e.tx[fi] * S) /* o alpendre para o mar */), c.x, c.z); marca(c.x, c.z, 5) }
    const i = floor(e.em(3330)), sx = e.tz[i] * S, sz = -e.tx[i] * S; let v = null; for (let d = 8; d <= 22 && !v; d += 2) { const x = T.x + sx * d, z = T.z + sz * d; if (livre(x, z, 4)) v = { x, z } } if (v) poe('mirante', M4(v.x, assenta(v.x, v.z, 3.2), v.z, frente(sx, sz) /* vista aberta para o mar */), v.x, v.z) }

  { const A = ORLA.aviao && ondeAviao(e); if (A) { let y = chao(A.x, A.z); for (let k = 0; k < 8; k++) y += chao(A.x + cos(k * PI / 4) * 5, A.z + sin(k * PI / 4) * 5); y = y / 9 - AVIAO.enterra; const Mt = M4(A.x, y, A.z, A.giro, AVIAO.escala).multiply(new THREE.Matrix4().makeRotationZ(.06)).multiply(new THREE.Matrix4().makeRotationX(-AVIAO.ergue * PI / 180)) /* ergue: a ponta de la sobe, o lado de quem vem afunda no chao. Quem vem ve as asas de cima, como numa queda de bico */; poe('aviao', Mt, A.x, A.z) } }
  if (ORLA['poste-orla']) e.solidos = duro
  // ---- junta por pedaco ----
  const saida = [...extra]; for (const [k, L_] of lista) { const miudo = k.endsWith(',1'), m = junta(L_, 'obra', 'orla ' + k); if (!m) continue; m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; m.userData.c = b.center.clone(); m.userData.r = b.radius; m.userData.miudo = miudo; m.frustumCulled = true; m.boundingSphere = b.clone(); pedacos.push(m); saida.push(m) }
  return saida
}
// o que se ve de onde a camera esta. longe = quanto mais longe a camera enxerga (a camera livre de analise passa mais)
export function escolheNaOrla(cam, longe = 1) { for (const m of pedacos) { const d = m.userData.c.distanceTo(cam.position) - m.userData.r; m.visible = d < (m.userData.miudo ? 200 : 600) * longe  } }

// So cenario: nao liga com o tracado da corrida. As pernas cruzam a encosta de um lado ao outro, e nas pontas a estradinha vira
export const ESTRADINHA = { liga: true, pernas: 6, abre: 42 /* metros para cada lado do eixo pista-casa */, largo: 3.2 }
function estradinha(e, ter, T, casa, ini) {
  if (!ESTRADINHA.liga) return null; const chao = (x, z) => ter.altura(x, z), longeDaPista = (x, z) => abs(ter.dist[ter.celula(x, z)])
  const ax = casa.x - ini.x, az = casa.z - ini.z, D = hypot(ax, az) || 1, ux = ax / D, uz = az / D, lx = -uz, lz = ux, n = ESTRADINHA.pernas, B = ESTRADINHA.abre
  const P = []; for (let k = 0; k <= n; k++) { const t = k / n, lado = k === 0 || k === n ? 0 : (k % 2 ? 1 : -1) * B * min(1, (1 - t) * 2.6); let o = lado, x, z
    for (let v = 0; v < 30; v++) { x = ini.x + ax * t + lx * o; z = ini.z + az * t + lz * o; if (k === 0 || longeDaPista(x, z) >= 14) break; o *= .85 } P.push([x, z]) }
  let Q = P; for (let it = 0; it < 3; it++) { const R = [Q[0]]; for (let k = 0; k < Q.length - 1; k++) { const [a, b] = Q[k], [c, d] = Q[k + 1]; R.push([.75 * a + .25 * c, .75 * b + .25 * d], [.25 * a + .75 * c, .25 * b + .75 * d]) } R.push(Q[Q.length - 1]); Q = R } // as curvas arredondadas
  const L = [Q[0]]; for (const p of Q) { const u = L[L.length - 1], d = hypot(p[0] - u[0], p[1] - u[1]); if (d < 2) continue; const k = Math.ceil(d / 2); for (let j = 1; j <= k; j++) L.push([u[0] + (p[0] - u[0]) * j / k, u[1] + (p[1] - u[1]) * j / k]) } // um ponto a cada 2 m, para deitar no morro if (L.length < 4) return null
  const NC = 4, W = ESTRADINHA.largo / 2, pos = [], luz = [], dd = [], I = []
  for (let k = 0; k < L.length; k++) { const a = L[max(0, k - 1)], b = L[min(L.length - 1, k + 1)], tx = b[0] - a[0], tz = b[1] - a[1], tl = hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl
    for (let j = 0; j <= NC; j++) { const s = j / NC * 2 - 1, x = L[k][0] + nx * W * s, z = L[k][1] + nz * W * s, y = chao(x, z) + .2; pos.push(x, y, z); luz.push(ter.luz(x, y + .5, z)); dd.push(s, k * 2, 0); if (k && j < NC) { const o = (k - 1) * (NC + 1) + j, p = o + NC + 1; I.push(o, p, o + 1, o + 1, p, p + 1) } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('luz', new THREE.Float32BufferAttribute(luz, 1)); G.setAttribute('dado', new THREE.Float32BufferAttribute(dd, 3)); G.setIndex(I); G.computeVertexNormals()
  { const N = G.attributes.normal; for (let k = 0; k < N.count; k++) if (N.getY(k) < 0) N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k)) } G.computeBoundingSphere()
  const o = new THREE.Mesh(G, new THREE.MeshBasicMaterial()); o.userData.tinta = 'trilha'; o.name = 'estradinha do farol'; o.userData.trilha = L; return o
}
