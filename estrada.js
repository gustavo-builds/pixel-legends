// A ESTRADA E A SERRA, so em numeros (sem 3D), para dar para testar sem abrir o navegador.
// x e z no chao, y para cima, tudo em metros. q = distancia do meio da pista: positivo = direita (barranco), negativo = esquerda (vale).
const { min, max, abs, hypot, floor, sin, cos, atan2, exp, sqrt, PI } = Math
export const lim = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const PASSO = 2
import { fazMirante } from './mirante.js'
import { fazFazenda, terraplana, FAZENDA, CAMPO, dentroDe } from './fazenda-pista.js'
import { fazTrilho, TRILHO } from './trilho.js'
import { plantaDescida, trocaRedondas, NOVAS, DESCIDA as MATA_ } from './mata-da-descida.js'
export const SOL = (() => { const v = [-.62, .50, -.60], l = hypot(...v); return v.map(k => k / l) })()

const sorte = (x, z) => { let h = (x | 0) * 374761393 + (z | 0) * 668265263; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function ruido(x, z) { const i = floor(x), j = floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(sorte(i, j), sorte(i + 1, j), a), mix(sorte(i, j + 1), sorte(i + 1, j + 1), a), b) }
export const ruidos = (x, z) => ruido(x, z) * .55 + ruido(x * 2.1 + 9, z * 2.1) * .28 + ruido(x * 4.3, z * 4.3 + 5) * .17
export function dado(semente) { let s = semente >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// ---------- O tracado ----------
// Feito de retas e de curvas de raio constante, que e o que deixa segurar um drift: [metros] = reta; [graus, raio] = curva (positivo = direita).
// O ultimo numero e quanto desce, em %. Dois caracois (um para cada lado) em que a estrada passa por baixo dela mesma, cinco curvas em S e dois grampos.
const DESCIDA = [[150, , 3.2], [75, 90, 3.6], [-90, 74, 3.4], [130, , 2.1], [276, 76, 2.15], [100, , 2.3], [48, 115, 3], [-92, 64, 3], [94, 64, 3], [-76, 66, 3], [56, 90, 3], [124, , 2.1], [-276, 70, 2.15], [300, , 2.7], [168, 38, 3], [70, , 3.4], [-152, 40, 3], [28, 120, 2.4], [130, , 1.6]]
const SUBIDA = [[31, 200], [190.97], [90, 140], [40], [-26, 190], [52, 190], [-26, 190], [167.68], [180, 185], [20]] // a volta para o alto da serra
// RODOVIA: a pista de corrida. Um anel de 5 km: larga na reta do alto, entre pinheiros, atravessa o morro por um tunel, desce ate a praia, contorna o penhasco e sobe de volta.
// Largada e chegada sao a mesma linha, no meio da reta de cima: por isso da para correr quantas voltas quiser e tambem ao contrario. Quase tudo e pe embaixo em curva aberta; so ha uma chicane, um S rapido e dois cotovelos (raio 36 e 50).
const RODA_DESCE = [[247.8, , 1.6], [30.66, 420, 3], [86.99, , 3.4], [-42.93, 300, 3.2], [379.4, , 2.8], [55.78, 270, 3], [109.01, , 2.6], [-32.44, 95, 2], [19.42, , 2], [85.29, 90, 2], [24.66, , 2], [-24.18, 120, 2.4], [76.52, , 2.6], [115.54, 36, 1.6], [197.28, , 3.2], [-36.71, 380, 3], [120.33, , 2.4], [44.28, 290, 1], [396.51, , 0]]
const RODA_SOBE = [[-44.35, 150], [25.31], [51.48, 140], [247.74], [-53.07, 260], [101.16], [97.2, 50], [89.9], [113.44, 300], [199.5]]
// os lugares da rodovia, em metros desde o comeco do tracado
// Uma cadeia do lado de dentro, depois da praia: sobe do fim da praia ate o pico, por cima do paredao do penhasco, e desce para o planalto. [metro, metros para dentro, raio, altura]. O primeiro e o pico
export const SERRA_DO_FAROL = [[3300, 74, 50, 34]]
export const CORTE = { de: 3190, ate: 3420, sobe: 3.1 }
// o topo do pico: quantos metros o plato fica abaixo do pico liso, e a altura dos degraus nos lados
export const PROMONTORIO = { desce: 2.6, degraus: 0 }
// a faixa de areia larga da praia (do lado do mar): metros e quantos metros de areia seca ate a agua
// os metros da praia sem guard-rail (mundo.js): no lugar, meio-fio, calcada do lado da vila e a mureta do calcadao do lado do mar. A batida invisivel continua igual
// as janelas para o mar na descida (metros). TAPA: o que sai delas, do lado do mar
export const JANELAS_DO_MAR = { liga: true, trechos: [[1985, 2065], [2150, 2250], [2325, 2420]] }
// TODA a largura do trecho mora AQUI. de/ate = metros em que ela ja esta fechada; entra/sai = metros para fechar e para abrir; borda = do meio ate a mureta; asfalto = do meio ate a linha da beira;
// folga = quanto fica da area de escape das curvas fechadas. Quem precisa da largura num ponto le e.esq/e.dir (mureta) ou meiaPista(e, i) (asfalto); quem quer so saber quantos metros o asfalto perdeu le aperto(e, i): 0 fora do trecho
export const SERRA_ESTREITA = { liga: true, de: 1700, ate: 2020, entra: 60, sai: 80, borda: 6.4, asfalto: 5, folga: .35 }
export const aperto = (e, i) => { const v = e.estreito; if (!v) return 0; const n = v.length; return v[((floor(i) % n) + n) % n] }
export const meiaPista = (e, i) => (e.asfalto || 6.6) - aperto(e, i)
const TAPA = /^(mata|moita|samambaia|ipe|iperosa|hortensia|capim|platano|acacia|nogueira|faia|carpino|aveleira)$/
export const PRAIA_SEM_FERRO = { de: 2565, ate: 3170 }
export const PRAIA_LARGA = { de: 2540, ate: 3165, largo: 52 }
export const BANCO = { metro: 2660, longe: 12.5, raio: 15, alto: 2.6 }
export const CALCADAO = { de: 2594, ate: 3156, largo: 6.6 }
export const AVIAO = { liga: false, metro: 3782, longe: 15, visto: 3670, vira: 90, ergue: 6, escala: 1.2, enterra: .15, limpa: 22, corredor: 8 }
export function ondeAviao(e) { if (!AVIAO.liga || !e.metro || !e.em || !/^rodovia/.test(e.id || '')) return null; const i = e.em(AVIAO.metro), W = (e.s > 0 ? e.dir : e.esq)[i], q = e.s * (W + AVIAO.longe), x = e.x[i] - e.tz[i] * q, z = e.z[i] + e.tx[i] * q, v = e.em(AVIAO.visto); return { i, x, z, vx: e.x[v], vz: e.z[v], giro: atan2(x - e.x[v], z - e.z[v]) + AVIAO.vira * PI / 180 } }
// do lado do mar, a mureta do calcadao (orla.js: o modulo vai de 1,8 a 5 m da beira, a mureta na ponta de fora); nas duas pontas, sem calcadao, um pouco de areia; do lado da vila, o fim da calcada.
// Metros a mais que a batida anda para fora, contados da beira de sempre (e.esq, e.dir). Fora do asfalto o carro perde velocidade aos poucos (direcao.js, pisoDe) e a areia puxa ele de volta
export const MURO_DA_PRAIA = { mar: 4.55, areia: 6.5, vila: 5.6, entra: 12 /* metros para abrir e fechar nas pontas */ }
export function muroDaPraia(e) { const N = e.N; e.muroE = Float32Array.from(e.esq); e.muroD = Float32Array.from(e.dir); e.praia = new Uint8Array(N) /* 1 calcadao, 2 areia, do lado do mar */
  for (let i = 0; i < N; i++) { const m = e.metro(i), { de, ate } = PRAIA_SEM_FERRO; if (m <= de || m >= ate) continue; const abre = suave(de, de + MURO_DA_PRAIA.entra, m) * suave(ate, ate - MURO_DA_PRAIA.entra, m), cf = suave(2586, 2600, m) * suave(3162, 3148, m), calc = cf > .5, mar = mix(MURO_DA_PRAIA.areia, MURO_DA_PRAIA.mar, cf) * abre /* a areia das pontas fecha em cunha ate a quina do calcadao */, vila = MURO_DA_PRAIA.vila * abre
    e.praia[i] = calc ? 1 : 2; if (e.s > 0) { e.muroE[i] += mar; e.muroD[i] += vila } else { e.muroD[i] += mar; e.muroE[i] += vila } } }
// o ponto mais alto em volta do pico: onde fica o farol (vivos.js), e de onde a casa do faroleiro e o mirante se orientam (orla.js)
export function topoDoFarol(e, ter) { if (!e.farol) return null; const [cx, cz] = e.farol; let melhor = null; for (let u = -70; u <= 70; u += 5) for (let v = -70; v <= 70; v += 5) { const x = cx + u, z = cz + v, h = ter.altura(x, z); if (!melhor || h > melhor.h) melhor = { x, z, h } } return melhor }
export const ATOS = { sequoias: [4000, 1420], tunel: [745, 975], praia: [2560, 3180], penhasco: [3190, 3420] }
// SALTOS da rodovia, sempre em reta: [onde (m), subida em %, comprimento da subida, descida em %, comprimento da descida]. A pista sobe forte e curto (e a rampa que joga o carro para cima), quebra numa crista e desce; quem passa rapido sai do chao, quem passa devagar so sente aliviar.
// A crista tem 8 m: abaixo de uns 140 km/h ninguem voa
export const SALTOS = { rodovia: [[1008, 12, 14, 4.6, 62], [2806, 8.5, 12, 3.4, 20], [2890, 10.5, 14, 4.6, 50], [3498, 9, 20, 6.4, 78]],
  aoContrario: [[1008, 12, 14, 4.6, 62], [2890, 8.5, 12, 3.4, 20], [2806, 10.5, 14, 4.6, 50], [3498, 9, 20, 6.4, 78]] /* no sentido contrario a rampa vira para o outro lado; nas duas ondas da praia, a pequena continua vindo primeiro */ } // saida do tunel, duas ondas na reta da praia e a crista depois do penhasco
// asfalto = meia largura; borda = onde fica o guard-rail; inclina = quanto a pista deita na curva; rumo = para onde aponta a reta de saida
export const PISTAS = {
  serra: { nome: 'Serra', desce: null, sobe: null, largada: 12, chegada: 2680, fundo: 26, asfalto: 6.6, borda: 8, inclina: 4.2, rumo: 0, vitrine: 418 },
  rodovia: { nome: 'Rodovia', desce: RODA_DESCE, sobe: RODA_SOBE, largada: 16, chegada: 24, fundo: 7, asfalto: 8.4, borda: 10.4, inclina: 13, rumo: .145, vitrine: 2778 /* em metros */, voltas: 3, mar: 3, grip: 1.34 } }
PISTAS.campo = { nome: 'Campo', campo: true, desce: [[600, , 0], [180, 75, 0], [150, , 0], [-35, 80, 0], [70, 80, 0], [-35, 80, 0]], sobe: [[266.5], [90, 30], [90], [90, 30]], largada: 60, chegada: 40, fundo: 12, asfalto: 15, borda: 19, inclina: 0, rumo: .145, vitrine: 90, grip: 1.34 }
// Largada no posto (metro 0), carnaubal alagado, o paredao a direita, o ARCO no metro 980, caatinga, acude, a reta do trem, as pedras, a reta dos ipes e a volta ao carnaubal. Por enquanto plano: o relevo vem depois
PISTAS.sertao = { nome: 'Sertão', sertao: true, desce: [[405.9], [-15.5, 380], [65.5], [84.2, 220], [170.2], [-39.1, 150], [140.7], [56.5, 130], [82.0], [45.2, 170], [313.8], [76.3, 100], [523.4]], sobe: [[-31.0, 160], [97.2], [87.6, 48], [117.3], [-99.2, 60], [117.6], [89.1, 140], [257.0], [105.8, 150], [207.5]], largada: 30, chegada: 0, fundo: 10, asfalto: 7.4, borda: 10.6, inclina: 6, rumo: .145, vitrine: 120, grip: 1.34 }
export const SERTAO = { carnaubal: [[3696, 4181], [0, 470]], paredao: [605, 890], arco: 980, posto: 0, caatinga: [1068, 1521], acude: [1240, -50, 40, 26] /* metro, lado (- esquerda), meio eixo ao longo e de lado */, estreita: 9.4 /* no arco o guard-rail chega a 9,4 m do meio: as pernas ficam fora */ } // os lugares, em metros da volta (largada no posto)
// grip = pneu de corrida: so a rodovia tem. O carro anda grudado e so sai de lado com freio de mao, ou freio forte junto com muito volante (direcao.js)
export const RECUO = [70, 182], RECUO_FUNDO = 14, VAGA = { angulo: PI / 3, torce: 1 / Math.tan(PI / 3), passo: 3.7, q: 18.4 } // o recuo: metros do tracado, quanto a cerca se afasta; as vagas: o bico aponta para a pista e um pouco para a frente
export const META = 240
export const naChegada = (e, i, antes = 0, depois = 0) => { if (e.meta === undefined) return false; const d = (((i - e.meta) % e.N) + 1.5 * e.N) % e.N - e.N / 2; return d * e.passo > -antes && d * e.passo < META + (RECUO[1] - RECUO[0]) + depois } // este ponto esta no trecho entre a linha e o fim do recuo?
export const ASFALTO = 6.6, BORDA = 8 // meia largura do asfalto e distancia do guard-rail onde nao tem area de escape
export const LAGOS = [{ x: 545, z: -75, a: 44, b: 85, y: 21 }, { x: 358, z: -511, a: 47, b: 47, y: 0 }] // o segundo fica no meio do caracol de cima; a altura sai da estrada

// contra = a mesma estrada no sentido contrario: o que era direita vira esquerda, a subida vira descida. e.s = 1 ou -1 (para que lado fica o que foi escrito olhando no sentido normal)
export function fazEstrada(id = 'serra', contra = false) {
  const F = PISTAS[id], DESCE = F.desce || DESCIDA, SOBE = F.sobe || SUBIDA, CHEGADA = F.chegada, LARGADA = F.largada, FUNDO = F.fundo, BORDA = F.borda, rapida = !!F.voltas
  // 1) curvatura, metro a metro: a curva entra e sai aos poucos, em 30 m
  const dx = .5, K = [], D = [], trechos = []; let desce = 0, sobe = 0; const RAD = PI / 180
  for (const [lista, vai] of [[DESCE, 1], [SOBE, 0]]) for (const [m, r, d = 0] of lista) { const n = Math.round((r ? abs(m) * RAD * r : m) / dx), k = r ? m * RAD / (n * dx) : 0; trechos.push({ s: K.length * dx, L: n * dx, r: r || 0, lado: Math.sign(k), graus: r ? abs(m) : 0 }); if (vai) desce += n * dx * d / 100; else sobe += n * dx; for (let i = 0; i < n; i++) { K.push(k); D.push(vai ? -d / 100 : NaN) } }
  while (K.length % 4) { K.push(0); D.push(NaN) } sobe = K.length * dx - trechos[DESCE.length].s; for (let i = 0; i < D.length; i++) if (D[i] !== D[i]) D[i] = desce / sobe
  const n = K.length, media = (v, w) => { const s = new Float64Array(2 * n + 1); for (let i = 0; i < 2 * n; i++) s[i + 1] = s[i] + v[i % n]; return v.map((_, i) => { const a = (i - (w >> 1) + n) % n; return (s[a + w] - s[a]) / w }) }, k = media(K, 60), g = media(media(D, 160), 80)
  // 2) anda pela curvatura e desenha o eixo; o erro do fechamento (uns 20 cm em 4 km) e repartido pela volta toda
  const X = new Float64Array(n), Z = new Float64Array(n), Y = new Float64Array(n); let x = 0, z = 0, y = 0, h = F.rumo; for (let i = 0; i < n; i++) { X[i] = x; Z[i] = z; Y[i] = y; const m = h + k[i] * dx / 2; x += cos(m) * dx; z += sin(m) * dx; y += g[i] * dx; h += k[i] * dx }
  for (let i = 0; i < n; i++) { X[i] -= x * i / n; Z[i] -= z * i / n; Y[i] -= y * i / n } let baixo = 1e9; for (const v of Y) baixo = min(baixo, v)
  if (contra) { for (const v of [X, Y, Z]) v.subarray(1).reverse(); k.reverse(); for (let i = 0; i < n; i++) k[i] = -k[i]; for (const t of trechos) { t.s = n * dx - t.s - t.L; t.lado = -t.lado } }
  // 3) um ponto a cada 2 m. O indice zero e a linha de chegada; e.alto e a largada
  const N = n / 4, L = N * PASSO, S = contra ? -1 : 1, zero = contra ? N - CHEGADA / PASSO : CHEGADA / PASSO, posto = contra ? L - 2 * CHEGADA + LARGADA : LARGADA, novo = () => new Float32Array(N), e = { id, s: S, grip: F.grip || 0, voltas: F.voltas || 0, asfalto: F.asfalto, mar: F.mar, vitrine: F.vitrine ?? N - 30, lagos: rapida || F.campo || F.sertao ? [] : LAGOS, morros: F.campo || F.sertao ? [] : MORROS, plano: !!F.sertao, N, L, passo: PASSO, alto: (Math.round(posto / PASSO) - zero + N) % N, x: novo(), z: novo(), y: novo(), tx: novo(), tz: novo(), k: novo(), inc: novo(), rampa: novo(), esq: novo(), dir: novo(), ponte: novo(), cruza: [] }, de = i => ((i + zero) % N) * 4
  for (let i = 0; i < N; i++) { const j = de(i); e.x[i] = X[j]; e.z[i] = Z[j]; e.y[i] = Y[j] - baixo + FUNDO; e.k[i] = k[j] }
  const saltos = (contra ? SALTOS.aoContrario.map(([s, ...r]) => [L - s, ...r]) : SALTOS[id]) || []; e.saltos = saltos.map(([s]) => ((Math.round(s / PASSO) - zero) % N + N) % N); if (saltos.length) { const M = 4, onda = new Float32Array(N * M); for (const [s0, sobe_, a, cai, b] of saltos) { const S = sobe_ / 100, C = cai / 100, liso = 4, vale = 26, inc = t => { // inclinacao em cada metro, com o zero na crista
        const sobeA = S * suave(-a - vale, -a, t), quebra = suave(-liso, liso, t); return mix(sobeA, -C * suave(b + vale * 1.6, b, t), quebra) }
      let h = 0; const de_ = -a - vale - 2, ate = b + vale * 1.6 + 2, hs = []; for (let t = de_; t <= ate; t += PASSO / M) { h += inc(t) * PASSO / M; hs.push(h) } const sobra = h; let n_ = 0; for (let t = de_; t <= ate; t += PASSO / M, n_++) { const i = Math.round(((s0 + t) / PASSO - zero) * M); onda[((i % (N * M)) + N * M) % (N * M)] += hs[n_] - sobra * suave(8, ate, t) } }
    e.onda = Float32Array.from({ length: N }, (_, i) => onda[i * M]); for (let i = 0; i < N; i++) e.y[i] += e.onda[i] }
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, u = e.x[b] - e.x[a], w = e.z[b] - e.z[a], l = hypot(u, w); e.tx[i] = u / l; e.tz[i] = w / l; e.rampa[i] = (e.y[b] - e.y[a]) / l; let s = 0; for (let j = -8; j <= 8; j++) s += lim(e.k[(i + j + N) % N] * F.inclina, -.085, .085); e.inc[i] = s / 17 } // pista inclinada para dentro da curva
  // 4) onde a estrada passa por cima dela mesma nasce uma ponte
  for (let i = 0; i < N; i += 3) for (let j = i + 60; j < min(N, i + N - 60); j += 3) if (abs(e.x[i] - e.x[j]) < 4 && abs(e.z[i] - e.z[j]) < 4) { let m = 1e9, a = i, b = j; for (let u = i - 4; u <= i + 4; u++) for (let w = j - 4; w <= j + 4; w++) { const p = (u + N) % N, q = (w + N) % N, d = hypot(e.x[p] - e.x[q], e.z[p] - e.z[q]); if (d < m) { m = d; a = p; b = q } } if (e.y[a] < e.y[b]) [a, b] = [b, a]; if (!e.cruza.some(c => abs(c.cima - a) < 20)) e.cruza.push({ cima: a, baixo: b }) }
  for (const c of e.cruza) for (let j = -12; j <= 12; j++) e.ponte[(c.cima + j + N) % N] = 1
  // 5) area de escape: do lado de fora das curvas fortes o guard-rail se afasta, abre devagar e fecha devagar depois da curva
  const folga = [new Float32Array(N), new Float32Array(N)] // [esquerda, direita]
  for (const t of trechos) { if (!t.r || t.r > 130 || t.graus < 25) continue; const mais = rapida ? (t.r < 60 ? 8.5 : 5) : t.r < 45 ? 8 : t.r < 80 ? 5 : 3, a = t.s + .12 * t.L, b = t.s + t.L + 8, lado = folga[t.lado > 0 ? 0 : 1]; for (let i = 0; i < N; i++) { const s = de(i) * dx, abre = mais * 6, v = mais * suave(a - abre, a, s) * suave(b + abre * 1.3, b, s); lado[i] = max(lado[i], v) } }
  if (rapida) { const t = trechos.find(t => t.r === 50), lado = t.lado, A = t.s - 26, B_ = t.s + t.L + 26, v = folga[lado > 0 ? 1 : 0], dentro = []; for (let i = 0; i < N; i++) { const s = de(i) * dx, f = 16 * suave(A - 34, A + 14, s) * suave(B_ + 34, B_ - 14, s); v[i] = max(v[i], f); if (f > .3) dentro.push(i) } e.atalho = { a: dentro[0], b: dentro.at(-1), lado } }
  if (rapida) { const lado = -S, v = folga[lado > 0 ? 1 : 0], [A, B_] = contra ? [L - RECUO[1], L - RECUO[0]] : RECUO, de_ = i => (i * PASSO + (contra ? L - CHEGADA : CHEGADA)) % L; let a = -1, b = -1; for (let i = 0; i < N; i++) { const s = de_(i), f = RECUO_FUNDO * suave(A - 30, A, s) * suave(B_ + 30, B_, s); if (f > v[i]) v[i] = f }
    a = Math.round(((A - (contra ? L - CHEGADA : CHEGADA) + L) % L) / PASSO); b = a + Math.round((B_ - A) / PASSO); e.recuo = { a, b, lado, vagas: [] }; e.meta = ((a - META / PASSO) % N + N) % N; for (let n = Math.ceil((a * PASSO + 12 + VAGA.torce * VAGA.q) / VAGA.passo); ; n++) { const m = n * VAGA.passo - VAGA.torce * VAGA.q; if (m > b * PASSO - 10) break; e.recuo.vagas.push({ i: m / PASSO, q: lado * VAGA.q, h: -lado * VAGA.angulo }) } }
  for (let i = 0; i < N; i++) { let c = 1; for (const p of e.cruza) for (const m of [p.cima, p.baixo]) { const d = min((i - m + N) % N, (m - i + N) % N) * PASSO; c = min(c, suave(m === p.cima ? 25 : 14, m === p.cima ? 74 : 64, d)) } let bo = BORDA; if (id === 'rodovia' && SERRA_ESTREITA.liga) { const E_ = SERRA_ESTREITA, m = ((CHEGADA + S * i * PASSO) % L + L) % L, f = suave(E_.de - E_.entra, E_.de, m) * suave(E_.ate + E_.sai, E_.ate, m); (e.estreito ||= novo())[i] = f * (F.asfalto - E_.asfalto); bo = mix(BORDA, E_.borda, f); c *= mix(1, E_.folga, f) } e.esq[i] = bo + folga[0][i] * c; e.dir[i] = bo + folga[1][i] * c }
  if (rapida) { fazLinha(e); e.em = s => ((Math.round((contra ? L - s : s) / PASSO) - zero) % N + N) % N; e.trecho = (a, b) => contra ? [e.em(b), e.em(a)] : [e.em(a), e.em(b)]; e.vitrine = e.em(F.vitrine); e.nevoas = [[4170, 3], [4470, -4], [4760, 2], [120, -3], [420, 4], [690, -2], [1290, 3]].map(([m, q], n) => { const i = e.em(m % L), Q = q * S; return [e.x[i] - e.tz[i] * Q, e.y[i] + .6, e.z[i] + e.tx[i] * Q, 9 + n % 3 * 1.5] }) /* neblina baixa entre os pinheiros */; e.metro = i => ((CHEGADA + S * i * PASSO) % L + L) % L // de metros do tracado para indice, e o contrario
    { const [a, b] = e.trecho(...ATOS.tunel); e.tunel = { a, b } } e.escuro = new Float32Array(N); for (let i = e.tunel.a; i <= e.tunel.b; i++) e.escuro[i] = suave(e.tunel.a, e.tunel.a + 5, i) * suave(e.tunel.b, e.tunel.b - 5, i)
    const morro = (s, q, raio, alto) => { const i = e.em(s), Q = q * S; return [e.x[i] - e.tz[i] * Q, e.z[i] + e.tx[i] * Q, raio, alto] }; e.morros = [morro(850, 96, 62, 34), morro(850, -92, 58, 24), ...SERRA_DO_FAROL.map(([s, q, raio, alto]) => morro(s, q, raio, alto)), morro(3650, 120, 58, 26), ...(FAZENDA.liga ? [morro(1130, 330, 66, 22)] : [morro(1200, 150, 58, 24)]) , morro(1950, 90, 50, 18), morro(4500, 150, 58, 30)]; e.farol = morro(...SERRA_DO_FAROL[0]).slice(0, 2) /* o pico: o farol procura o ponto mais alto em volta daqui (vivos.js) */; e.mirante = fazMirante(e); if (FAZENDA.liga) e.fazenda = fazFazenda(e); e.trilho = fazTrilho(e); muroDaPraia(e); return e }
  if (F.campo) { fazLinha(e); return e }
  if (F.sertao) { { const i = ((Math.round(SERTAO.acude[0] / PASSO) - zero) % N + N) % N, q = SERTAO.acude[1], x = e.x[i] - e.tz[i] * q, z = e.z[i] + e.tx[i] * q; e.acude = { x, z, a: SERTAO.acude[2], b: SERTAO.acude[3], y: e.y[i] - 1.1 }; e.lagos = [e.acude] } // o acude: o terreno abre a bacia e a agua e a dos lagos
    { const c = ((Math.round(SERTAO.arco / PASSO) - zero) % N + N) % N; for (let k = -30; k <= 30; k++) { const i = (c + k + N) % N, f = suave(30, 12, abs(k)); e.esq[i] = mix(e.esq[i], SERTAO.estreita, f); e.dir[i] = mix(e.dir[i], SERTAO.estreita, f) } } // no arco o guard-rail aperta um pouco
    fazLinha(e); e.em = s => ((Math.round(s / PASSO) - zero) % N + N) % N; e.metro = i => ((CHEGADA + i * PASSO) % L + L) % L; e.escuro = new Float32Array(N); { const a = e.em(SERTAO.arco - 7), b = e.em(SERTAO.arco + 7); for (let i = a - 4; i <= b + 4; i++) e.escuro[(i + N) % N] = .62 * suave(a - 4, a + 1, i) * suave(b + 4, b - 1, i) } return e } /* a sombra do arco cai na pista e em quem passa */
  let m = 1e9; for (let i = 0; i < N; i++) if (hypot(e.x[i] - LAGOS[1].x, e.z[i] - LAGOS[1].z) < 74) m = min(m, e.y[i]); LAGOS[1].y = m - 1.6; return e
}
// TRACADO DE CORRIDA: por onde passar para a curva ficar a mais aberta possivel (abre, encosta por dentro, abre de novo).
// E como esticar um arame de aco dentro da estrada: cada ponto anda para o lado ate o arame entortar o minimo. Primeiro com poucos pontos, depois com mais.
export function fazLinha(e) {
  const { N, passo } = e, cabeEm = i => meiaPista(e, i) - 1.9; let q = null
  for (const salto of [32, 16, 8, 4]) { const n = floor(N / salto), i = j => floor(((j % n) + n) % n * N / n), v = new Float32Array(n); if (q) for (let j = 0; j < n; j++) v[j] = q[i(j)]
    const X = j => { const a = i(j), k = ((j % n) + n) % n; return [e.x[a] - e.tz[a] * v[k], e.z[a] + e.tx[a] * v[k]] }
    for (let volta = 0; volta < 700; volta++) for (let j = 0; j < n; j++) { const a = X(j - 2), b = X(j - 1), c = X(j), d = X(j + 1), f = X(j + 2), k = i(j), cabe = cabeEm(k), gx = a[0] - 4 * b[0] + 6 * c[0] - 4 * d[0] + f[0], gz = a[1] - 4 * b[1] + 6 * c[1] - 4 * d[1] + f[1]; v[j] = lim(v[j] - 1.25 * (gx * -e.tz[k] + gz * e.tx[k]) / 6, -cabe, cabe) }
    q = new Float32Array(N); for (let a = 0; a < N; a++) { const cabe = cabeEm(a), u = a * n / N, j = floor(u), o = u - j, p = m => v[((j + m) % n + n) % n]; q[a] = lim(p(0) + .5 * o * (p(1) - p(-1) + o * (2 * p(-1) - 5 * p(0) + 4 * p(1) - p(2) + o * (3 * (p(0) - p(1)) + p(2) - p(-1)))), -cabe, cabe) } }
  const M = (v, w) => v.map((_, i) => { let s = 0; for (let j = -w; j <= w; j++) s += v[(i + j + N) % N]; return s / (2 * w + 1) }); q = M(M(q, 3), 3); const k = new Float32Array(N), torce = new Float32Array(N)
  for (let i = 0; i < N; i++) { const a = (i + N - 4) % N, b = (i + 4) % N, P = m => [e.x[m] - e.tz[m] * q[m], e.z[m] + e.tx[m] * q[m]], A = P(a), B = P(i), C = P(b), h1 = atan2(B[1] - A[1], B[0] - A[0]), h2 = atan2(C[1] - B[1], C[0] - B[0]); k[i] = atan2(sin(h2 - h1), cos(h2 - h1)) / (hypot(C[0] - A[0], C[1] - A[1]) / 2); torce[i] = (q[b] - q[a]) / (8 * passo) }
  e.linha = q; e.klinha = M(k, 2); e.torce = torce // faixa, curvatura e quanto ela cruza a pista em cada ponto
}
// Onde um ponto do chao cai na pista: indice (com fracao) e distancia do meio. perto = ultimo indice conhecido (procura so em volta)
// o = um objeto ja pronto para receber a resposta: quem pergunta centenas de vezes por quadro (folhas, cones) nao cria um novo a cada vez
export function naPista(e, x, z, perto = -1, o = null) {
  let b = 1e18, m = 0; const { N } = e
  if (perto >= 0) { const c = floor(perto); for (let j = -14; j <= 14; j++) { const i = (c + j + N) % N, d = (e.x[i] - x) ** 2 + (e.z[i] - z) ** 2; if (d < b) { b = d; m = i } } }
  else for (let i = 0; i < N; i++) { const d = (e.x[i] - x) ** 2 + (e.z[i] - z) ** 2; if (d < b) { b = d; m = i } }
  const dx = x - e.x[m], dz = z - e.z[m], ao = lim((dx * e.tx[m] + dz * e.tz[m]) / e.passo, -.5, .5), i = (m + ao + N) % N, a = floor(i) % N, c = (a + 1) % N, t = i - floor(i), v = q => mix(q[a], q[c], t), tx = v(e.tx), tz = v(e.tz), l = hypot(tx, tz)
  if (o) { o.i = i; o.q = -(x - v(e.x)) * tz / l + (z - v(e.z)) * tx / l; o.tx = tx / l; o.tz = tz / l; o.y = v(e.y); o.k = v(e.k); o.inc = v(e.inc); o.rampa = v(e.rampa); o.px = v(e.x); o.pz = v(e.z); o.esq = v(e.esq); o.dir = v(e.dir); o.ponte = e.ponte[m]; return o }
  return { i, q: -(x - v(e.x)) * tz / l + (z - v(e.z)) * tx / l, tx: tx / l, tz: tz / l, y: v(e.y), k: v(e.k), inc: v(e.inc), rampa: v(e.rampa), px: v(e.x), pz: v(e.z), esq: v(e.esq), dir: v(e.dir), ponte: e.ponte[m] }
}
// Agua em cima do asfalto: uma pelicula por igual, sem poca (as manchas sairam do desenho, entao sairam do pneu tambem). FILME = a media que as pocas davam. 0 = so umido, 1 = agua funda
export const FILME = { v: .31 }
export function poca(e, i, q) { if (e.espelho) return poca(e.mae, e.de(i), -q); const n = e.N, s = ((i % n) + n) % n * e.passo, borda = e.voltas ? 1 - (e.escuro?.[((Math.round(i) % n) + n) % n] || 0) /* no tunel nao chove */ : suave(0, 24, min(s, n * e.passo - s)); if (abs(q) > (e.asfalto || ASFALTO) - aperto(e, i)) return 0
  return FILME.v * borda }
// Altura do chao que se ve num ponto: asfalto ate o guard-rail; dali para fora o barranco desce (ou sobe) ate encontrar a serra
export const SAIA = 10
export function morroDoTunel(e, i, q) { const { a, b } = e.tunel, d = max(0, min(i - a, b - i) * e.passo), n = e.N, j = floor(i), y = mix(e.y[(j + n) % n], e.y[(j + 1) % n], i - j), f = max(0, abs(q) - 14); return y + 10.2 + 17 * (1 - exp(-d / 34)) - .62 * f * (1 + f * .004) + (ruido(i * .11 + 7, q * .06) - .5) * 9 * suave(3, 30, d) + (ruido(i * .5, q * .27) - .5) * 2.2 * suave(2, 9, d + f * .4) }
export function altoDaPista(p, q) { return p.y - lim(q, -min(p.esq, 13), min(p.dir, 13)) * p.inc }
// quanto o carro sobe ou desce em relacao ao plano da pista, solto na praia: meio-fio e calcadas um palmo acima; na areia, o chao do terreno
export function sobeNaPraia(e, t, p, x, z) { if (!e.praia || !t) return 0; const n = ((Math.round(p.i) % e.N) + e.N) % e.N, P = e.praia[n]; if (!P) return 0; const W = p.q > 0 ? e.dir[n] : e.esq[n], d = abs(p.q) - W; if (d <= 0) return 0
  const meio = .17 * suave(0, .12, d), mar = p.q * e.s < 0, areia = mar ? (P === 1 ? 4.95 : 1.2) : 2.75; if (d < areia) return meio; return mix(meio, solo(t, p, x, z) + .03 - altoDaPista(p, p.q), suave(areia, areia + 1.2, d)) } /* o chao que se ve ali e a saia da pista (mundo.js), que vai da pista ao terreno: o mesmo solo() */
export function solo(t, p, x, z) { const W = p.q > 0 ? p.dir : p.esq, a = abs(p.q) - W - .5, serra = t.altura(x, z); if (a <= 0) return altoDaPista(p, p.q); return p.ponte || a > SAIA ? serra : mix(altoDaPista(p, p.q), serra + .25, suave(0, SAIA - .5, a)) }

// ---------- A serra em volta ----------
const MORROS = [[150, -270, 205, 92], [474, 160, 36, 27], [250, 210, 120, -14], [640, -430, 70, 26]]  // x, z, raio, altura
export function fazTerreno(e0, passo = 6) {
  const e = comMirante(e0)
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const { N } = e, V_ = e.volta || N; for (let i = 0; i < N; i++) { x0 = min(x0, e.x[i]); x1 = max(x1, e.x[i]); z0 = min(z0, e.z[i]); z1 = max(z1, e.z[i]) } x0 -= 230; x1 += 230; z0 -= 230; z1 += 230
  const nx = Math.ceil((x1 - x0) / passo) + 1, nz = Math.ceil((z1 - z0) / passo) + 1, T = nx * nz, h = new Float32Array(T), dist = new Float32Array(T), perto = new Uint16Array(T), quad = new Float32Array(T).fill(1e9), piso = new Float32Array(T).fill(-1e9), teto = new Float32Array(T).fill(1e9), dentro = new Uint8Array(T), PS = 3
  // 1) cada ponto da estrada marca a serra em volta: quem esta mais perto, ate onde o chao pode subir e ate onde pode descer
  const LONGE = 250, R = Math.ceil(LONGE / passo)
  const corte = k => { if (!/^rodovia/.test(e0.id || '') || !e0.metro || k >= e0.N) return 0; const m = e0.metro(k), x = (m - CORTE.de) / (CORTE.ate - CORTE.de); return x <= 0 || x >= 1 ? 0 : suave(0, .22, x) * suave(1, .74, x) } // o mesmo desenho da altura do paredao (rodovia.js)
  for (let k = 0; k < N; k += PS) { const x = e.x[k], z = e.z[k], y = e.y[k], ci = Math.round((x - x0) / passo), cj = Math.round((z - z0) / passo), nq = -e.tz[k], mq = e.tx[k], cg = corte(k), orla = /^rodovia/.test(e0.id || '') && e0.metro && k < e0.N && (m => m > CALCADAO.de && m < CALCADAO.ate)(e0.metro(k))
    for (let j = max(0, cj - R); j <= min(nz - 1, cj + R); j++) for (let i = max(0, ci - R), c = j * nx + i; i <= min(nx - 1, ci + R); i++, c++) { const u = x0 + i * passo - x, v = z0 + j * passo - z, d = u * u + v * v; if (d < quad[c]) { quad[c] = d; perto[c] = k }
      if (d < 6400) { const q = u * nq + v * mq, f = sqrt(d) - (q > 0 ? e.dir[k] : e.esq[k]) - 1.2, yb = y - lim(q, -12, 12) * e.inc[k] // perto da estrada o corte tem limite: nem paredao em cima da pista, nem pista pendurada no ar
        if (e.ponte[k]) { if (f < 1.5) teto[c] = min(teto[c], yb - 3) } else { teto[c] = min(teto[c], yb + mix(1.25 * max(0, f), CORTE.sobe * max(0, f - 3.5), q * e.s > 0 ? cg : 0) - 3.2 * suave(SAIA + 1, 5, f)); if (orla && q * e.s < 0 && f < CALCADAO.largo) teto[c] = min(teto[c], yb - .3); piso[c] = max(piso[c], yb - .85 * max(0, f)) } } } }
  // 2) o que fica por dentro da volta: linha por linha, contando quantas vezes a estrada foi cruzada
  for (let j = 0; j < nz; j++) { const z = z0 + j * passo, X = []; for (let k = 0; k < V_; k += PS) { const b = min(V_, k + PS) % V_; if (e.z[k] > z !== e.z[b] > z) X.push((e.x[b] - e.x[k]) * (z - e.z[k]) / (e.z[b] - e.z[k]) + e.x[k]) } X.sort((a, b) => a - b); for (let c = 0; c + 1 < X.length; c += 2) for (let i = max(0, Math.ceil((X[c] - x0) / passo)); i < nx && x0 + i * passo < X[c + 1]; i++) dentro[j * nx + i] = 1 }
  // 3) altura media das estradas em volta: muda devagar, entao basta calcular a cada 24 m
  const G = 4, gx = Math.ceil((nx - 1) / G) + 1, gz = Math.ceil((nz - 1) / G) + 1, base = new Float32Array(gx * gz); for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { const x = x0 + i * G * passo, z = z0 + j * G * passo; let s = 0, w = 0; for (let k = 0; k < N; k += 6) { const u = x - e.x[k], v = z - e.z[k], p = 1 / ((u * u + v * v + 900) ** 2); s += p * e.y[k]; w += p } base[j * gx + i] = s / w }
  // 4) junta tudo
  const BC = /^rodovia/.test(e0.id || '') && e0.em ? (i => { i = floor(i) % e0.N; const W = (e0.s > 0 ? e0.esq : e0.dir)[i], q = -e0.s * (W + BANCO.longe); return [e0.x[i] - e0.tz[i] * q, e0.z[i] + e0.tx[i] * q, e0.y[i]] })(e0.em(BANCO.metro)) : null
  const M_ = e.mirante, mira = M_ && (m => ({ x: M_.x[m], z: M_.z[m], y: M_.y[m], tx: M_.tx[m], tz: M_.tz[m], lado: M_.mirante.lado }))((M_.mirante.a + M_.mirante.b) >> 1)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i, x = x0 + i * passo, z = z0 + j * passo, a = min(floor(i / G), gx - 2), b = min(floor(j / G), gz - 2), u = i / G - a, v = j / G - b, k = b * gx + a, k0 = perto[c], q = (x - e.x[k0]) * -e.tz[k0] + (z - e.z[k0]) * e.tx[k0], W = q > 0 ? e.dir[k0] : e.esq[k0], f = max(0, min(sqrt(quad[c]), LONGE - 5) - W)
    const r = ruidos(x * .012, z * .012), g = ruidos(x * .045 + 30, z * .045), serra = e.id === 'serra', miolo = dentro[c] || (serra && ((x - 360) ** 2 + (z + 511) ** 2 < 4900 || (x - 474) ** 2 + (z - 160) ** 2 < 5700))
    let alto = mix(mix(base[k], base[k + 1], u), mix(base[k + gx], base[k + gx + 1], u), v) + ((r - .5) * 30 + (g - .5) * 11) * suave(4, 50, f) * (e.plano ? .4 : 1); for (const [mx, mz, raio, sobe] of e.morros) { const o = ((x - mx) ** 2 + (z - mz) ** 2) / (raio * raio); if (o < 9) alto += sobe * exp(-o) * (raio < 60 ? 1 : mix(.75, 1.25, r)) }
    if (serra && (x - 360) ** 2 + (z + 511) ** 2 < 4900) alto = min(alto, e.y[k0] - .5 - .34 * f) // no segundo caracol o chao desce ate o lago, para a agua aparecer da pista
    if (!miolo && !e.plano) alto = mix(alto, -34 + 40 * r, 1 - exp(-((max(0, f - 4) / 105) ** 1.35)))
    if (e.tunel && !miolo && e.y[k0] < 28) alto = mix(alto, min(alto, e.y[k0] - 1.2 - mix(.13, .5, suave(8, 15, e.y[k0])) * f), suave(28, 18, e.y[k0])) // do lado do mar o chao desce ate a agua, para ela aparecer da pista
    if (/^rodovia/.test(e0.id || '') && e0.metro && k0 < e0.N && q * e.s < 0 && !miolo) { const m = e0.metro(k0), env = suave(PRAIA_LARGA.de, PRAIA_LARGA.de + 40, m) * suave(PRAIA_LARGA.ate, PRAIA_LARGA.ate - 30, m)
      if (env > 0) { const yb = e.y[k0], A = PRAIA_LARGA.largo * (.8 + .4 * r) + (g - .5) * 10, alvo = f < A ? mix(yb - .12, e.mar + 1.1, (max(0, f - 11) / (A - 11)) ** 2.2) : e.mar + 1.1 - .26 * (f - A); /* rente ao calcadao ate 11 m da pista (a gente ali nao fica cortada pela mureta), depois desce para a agua */ /* fica alta perto da pista (o carro ve a areia) e desce mais perto da agua */ alto = mix(alto, alvo, env) } }
    if (BC && hypot(x - BC[0], z - BC[1]) < BANCO.raio * 2.5 && f > 5 && q * e.s < 0) alto = max(alto, BC[2] - .2 + BANCO.alto * exp(-((hypot(x - BC[0], z - BC[1]) / BANCO.raio) ** 2)) - .9) // o banco de areia do submarino
    if (mira) { const u = (x - mira.x) * mira.tx + (z - mira.z) * mira.tz, v = ((z - mira.z) * mira.tx - (x - mira.x) * mira.tz) * mira.lado - 26; if (v > -6) alto = mix(alto, min(alto, max(mira.y - 2.2 - .62 * max(0, v), mix(24, 9, suave(90, 200, v)) + 14 * (r - .5))), suave(150 + v * .5, 70 + v * .5, abs(u))) } // da beira do mirante o morro cai: e para ver a pista de baixo e o mar
    alto = min(max(alto, piso[c]), teto[c]); for (const l of e.lagos) { const o = hypot((x - l.x) / l.a, (z - l.z) / l.b); if (o < 1.5) alto = o < 1 ? min(alto, mix(l.y - 4, l.y + 1.2, suave(.78, 1, o))) : max(alto, l.y + 1.2 - 14 * (o - 1)) }
    h[c] = min(alto, teto[c]); dist[c] = (miolo ? 1 : -1) * (min(sqrt(quad[c]), LONGE - 5) - W) }
  if (e0.farol && /^rodovia/.test(e0.id || '')) { const [fx, fz] = e0.farol, ci = Math.round((fx - x0) / passo), cj = Math.round((fz - z0) / passo), R = Math.ceil(230 / passo); let topo = -1e9
    for (let j = max(0, cj - R); j <= min(nz - 1, cj + R); j++) for (let i = max(0, ci - R); i <= min(nx - 1, ci + R); i++) if ((i - ci) ** 2 + (j - cj) ** 2 < (120 / passo) ** 2) topo = max(topo, h[j * nx + i])
    const corte = topo - PROMONTORIO.desce
    for (let j = max(0, cj - R); j <= min(nz - 1, cj + R); j++) for (let i = max(0, ci - R), c = j * nx + i; i <= min(nx - 1, ci + R); i++, c++) { const x = x0 + i * passo, z = z0 + j * passo, d = hypot(x - fx, z - fz); if (d > 230 || dist[c] < 0) continue
      const lado = suave(230, 150, d), degrau = (ruido(x * .045 + 3, z * .045 + 7) - .5) * PROMONTORIO.degraus + (ruido(x * .11, z * .11 + 4) - .5) * PROMONTORIO.degraus * .45 // os lados quebrados
      let a = h[c] + degrau * lado * suave(-.15, .25, (h[c] - corte + 40) / 80); if (a > corte) a = corte + (a - corte) * .12 + 1.6 * (ruido(x * .07, z * .07) - .5) /* o plato */; h[c] = min(a, teto[c]) } }
  terraplana(e0, { h, nx, nz, x0, z0, passo, dist, perto })
  if (/^rodovia/.test(e0.id || '') && e0.mar != null) { const mar = e0.mar, comp = new Int32Array(nx * nz).fill(-1), tam = []; for (let s = 0; s < nx * nz; s++) { if (comp[s] >= 0 || h[s] <= mar) continue; const id = tam.length, pilha = [s]; let n = 0; comp[s] = id
      while (pilha.length) { const k = pilha.pop(); n++; const i = k % nx, j = (k / nx) | 0; for (const q of [i + 1 < nx ? k + 1 : -1, i > 0 ? k - 1 : -1, j + 1 < nz ? k + nx : -1, j > 0 ? k - nx : -1]) if (q >= 0 && comp[q] < 0 && h[q] > mar) { comp[q] = id; pilha.push(q) } } tam.push(n) }
    for (let k = 0; k < nx * nz; k++) if (comp[k] >= 0 && tam[comp[k]] < 2000) h[k] = mar - 1.5 }
  if (/^rodovia/.test(e0.id || '') && e0.mar != null) { const mar = e0.mar, comp = new Int32Array(nx * nz).fill(-1), borda = [], tam = []; for (let s = 0; s < nx * nz; s++) { if (comp[s] >= 0 || h[s] > mar) continue; const id = tam.length, pilha = [s]; let n = 0, b = false; comp[s] = id
      while (pilha.length) { const k = pilha.pop(); n++; const i = k % nx, j = (k / nx) | 0; if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) b = true; for (const q of [i + 1 < nx ? k + 1 : -1, i > 0 ? k - 1 : -1, j + 1 < nz ? k + nx : -1, j > 0 ? k - nx : -1]) if (q >= 0 && comp[q] < 0 && h[q] <= mar) { comp[q] = id; pilha.push(q) } } tam.push(n); borda.push(b) }
    const grande = tam.indexOf(max(...tam, 0)), lago = (x, z) => (e0.lagos || []).some(l => hypot((x - l.x) / l.a, (z - l.z) / l.b) < 1.6)
    for (let k = 0; k < nx * nz; k++) { const c = comp[k]; if (c < 0 || c === grande || borda[c] || tam[c] > 4000) continue; const x = x0 + (k % nx) * passo, z = z0 + ((k / nx) | 0) * passo; if (!lago(x, z)) h[k] = mar + 1.3 /* acima da faixa molhada da beira, que o chao pinta de espuma */ } }
  const altura = (x, z) => { const u = lim((x - x0) / passo, 0, nx - 1.001), v = lim((z - z0) / passo, 0, nz - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * nx + i; return a + b < 1 ? h[k] + a * (h[k + 1] - h[k]) + b * (h[k + nx] - h[k]) : h[k + nx + 1] + (1 - a) * (h[k + nx] - h[k + nx + 1]) + (1 - b) * (h[k + 1] - h[k + nx + 1]) }
  const luz = (x, y, z) => { let l = 1; for (let d = 9; d < 190; d *= 1.32) { const a = altura(x + SOL[0] * d, z + SOL[2] * d) - (y + SOL[1] * d); l = min(l, suave(.05 * d, -.05 * d - .5, a)); if (l < .02) return 0 } return l } // sombra de um morro no outro
  const celula = (x, z) => Math.round(lim((z - z0) / passo, 0, nz - 1)) * nx + Math.round(lim((x - x0) / passo, 0, nx - 1))
  return { nx, nz, x0, z0, passo, h, dist, perto, altura, luz, celula }
}
// Arvores e moitas: onde ficam, de que tipo e de que tamanho. As araucarias dao a cara da serra
export function planta(e, t, quantas = 10500) {
  if (e.id === 'rodovia') return plantaNaRodovia(e, t)
  if (e.id === 'sertao') return []
  const r = dado(1974), L = [], X = (t.nx - 1) * t.passo, Z = (t.nz - 1) * t.passo
  for (let c = 0; c < 130000 && L.length < quantas; c++) { const x = t.x0 + r() * X, z = t.z0 + r() * Z, cel = t.celula(x, z), a = abs(t.dist[cel]), sorteio = r(), t1 = r(), t2 = r()
    if (a < 2 || a > 190) continue; if (sorteio > (suave(.26, .52, ruidos(x * .02 + 70, z * .02)) * .9 + .16) * mix(1, .22, suave(30, 160, a))) continue
    const p = naPista(e, x, z, t.perto[cel]), fora = hypot(x - p.px, z - p.pz) - (p.q > 0 ? p.dir : p.esq), tipo = t1 < .13 ? 'araucaria' : t1 < .60 ? 'mata' : 'moita'; if (fora < (tipo === 'moita' ? 3.2 : 5.5)) continue
    if (e.id === 'serra' && (x - 358) ** 2 + (z + 511) ** 2 < 4000 && t2 > .22) continue // em volta do lago de cima, pouca arvore: quem faz o circulo ve a agua
    if (e.lagos.some(g => hypot((x - g.x) / g.a, (z - g.z) / g.b) < 1.06) || (tipo !== 'moita' && e.cruza.some(k => hypot(x - e.x[k.cima], z - e.z[k.cima]) < 26))) continue
    const y = solo(t, p, x, z); L.push({ x, y: y - .25, z, tipo, tam: tipo === 'araucaria' ? mix(.75, 1.25, t2) : tipo === 'mata' ? mix(.7, 1.35, t2) : mix(.6, 1.3, t2), gira: r() * 2 * PI, tom: r(), luz: t.luz(x, y + 5, z) }) }
  return L
}

const TRECHOS = [['pinhal', 4180, 5400], ['campo', 230, 740], ['ipes', 990, 1420], ['mata', 1420, 2440], ['praia', 2440, 3200], ['costa', 3200, 3480], ['altos', 3480, 4180]]
const MISTURA = {
  pinhal: { juntas: 1.25, tipos: [['pinheiro', .42], ['sequoia', .10], ['samambaia', .28], ['mata', .10], ['moita', .10]] },
  campo: { juntas: .34, tipos: [['capim', .60], ['pedra', .13], ['ipe', .05], ['iperosa', .03], ['araucaria', .06], ['moita', .13]] },
  ipes: { juntas: .75, tipos: [['ipe', .16], ['iperosa', .13], ['mata', .28], ['capim', .22], ['moita', .21]] },
  mata: { juntas: 1.35, tipos: [['mata', .50], ['araucaria', .11], ['samambaia', .24], ['iperosa', .02], ['moita', .13]] },
  praia: { juntas: .8, tipos: [['palmeira', .34], ['capim', .46], ['moita', .20]] },
  costa: { juntas: .8, tipos: [['mata', .34], ['capim', .30], ['pedra', .12], ['moita', .24]] },
  mirante: { juntas: .9, tipos: [['pinheiro', .20], ['araucaria', .16], ['mata', .16], ['hortensia', .20], ['samambaia', .12], ['moita', .16]] },
  altos: { juntas: .55, tipos: [['araucaria', .26], ['capim', .42], ['pedra', .12], ['hortensia', .06], ['moita', .14]] } }
export const RASTEIRA = /moita|samambaia|capim|hortensia|pedra/
const comMirante = e => { const B = e.mirante; if (!B) return e; const a = B.bico[0].j, n = B.bico[1].j - a + 1, r = { ...e, N: e.N + n, volta: e.N }; for (const k of ['x', 'z', 'y', 'tx', 'tz', 'inc', 'esq', 'dir', 'ponte']) { r[k] = new Float32Array(e.N + n); r[k].set(e[k]); r[k].set(B[k].subarray(a, a + n), e.N) } return r } // as duas estradas numa lista so, para o terreno
function plantaNaRodovia(e, t) {
  const r = dado(2026), L = [], X = (t.nx - 1) * t.passo, Z = (t.nz - 1) * t.passo, TAM = { sequoia: [.32, .50] /* 15 a 23 m */, pinheiro: [.7, 1.25], palmeira: [.85, 1.25], samambaia: [.8, 1.6], araucaria: [.75, 1.25], mata: [.7, 1.35], moita: [.6, 1.3], ipe: [.8, 1.25], iperosa: [.8, 1.25], capim: [.7, 1.3], hortensia: [.7, 1.1], pedra: [.5, 1.7] }, noTunel = i => i > e.tunel.a - 9 && i < e.tunel.b + 9
  const noRecuo = (p, folga) => { const R = e.recuo; return !!R && p.q * R.lado > 0 && p.i > R.a - folga && p.i < R.b + folga } // do recuo para o vale so planta baixa: e para ver longe
  const trecho = m => (TRECHOS.find(([, a, b]) => m >= a && m < b || m + e.L >= a && m + e.L < b) || ['mata'])[0]
  const nasce = (tipo, x, z, p, tam) => { let y = solo(t, p, x, z); if (!p.ramal && p.i > e.tunel.a && p.i < e.tunel.b) y = max(y, morroDoTunel(e, p.i, p.q)); L.push({ x, y: y - (tipo === 'pedra' ? .45 : .25), z, tipo, tam: tam ?? mix(...TAM[tipo], r()), gira: r() * 2 * PI, tom: r(), luz: t.luz(x, y + 5, z) }) }
  const fila = (de_, ate, cada, tipo, perto, longe, chance = 1) => { for (let m = de_; m < ate; m += cada) for (const s of [-1, 1]) { const i = e.em(m + (s > 0 ? cada / 2 : 0) + (r() - .5) * cada * .5); if (noTunel(i) || r() > chance) continue; const q = s * ((s > 0 ? e.dir[i] : e.esq[i]) + mix(perto, longe, r())), x = e.x[i] - e.tz[i] * q, z = e.z[i] + e.tx[i] * q, p = naPista(e, x, z, i); if (abs(p.q) - (p.q > 0 ? p.dir : p.esq) < perto - .8) continue; if (e.praia && m > PRAIA_SEM_FERRO.de - 6 && m < PRAIA_SEM_FERRO.ate + 6) { const d = abs(p.q) - (p.q > 0 ? p.dir : p.esq); if (p.q * e.s < 0 ? (m > CALCADAO.de - 6 && m < CALCADAO.ate + 6 ? d < 6.2 : d < 1.4) : d < 3.1) continue }  if (noRecuo(p, 12) && ![].concat(tipo).every(k => RASTEIRA.test(k))) continue; nasce(typeof tipo === 'string' ? tipo : tipo[floor(r() * tipo.length)], x, z, p) } }
  // A ESTRADA DO MIRANTE: naB acha o ponto dela mais perto e quanto falta ate a cerca. Do mirante para o mar so fica planta que nao tampa a vista
  const B = e.mirante, [J1, J2] = B.bico.map(b => b.j), naB = (x, z) => { let b = 1e9, m = J1; for (let j = J1; j <= J2; j += 8) { const d = (B.x[j] - x) ** 2 + (B.z[j] - z) ** 2; if (d < b) { b = d; m = j } } if (b > 9000) return null; const p = naPista(B, x, z, m); p.ramal = true; p.fora = hypot(x - p.px, z - p.pz) - (p.q > 0 ? p.dir : p.esq); return p }
  const VM = B.vista, COPA_ = { sequoia: 48, pinheiro: 12, palmeira: 11, araucaria: 15, mata: 8, ipe: 8, iperosa: 8 }, tampa = o => { const u = (o.x - B.x[VM]) * B.tx[VM] + (o.z - B.z[VM]) * B.tz[VM], v = ((o.z - B.z[VM]) * B.tx[VM] - (o.x - B.x[VM]) * B.tz[VM]) * B.mirante.lado - 24; return v > -4 && v < 330 && abs(u) < 75 + v && o.y + (COPA_[o.tipo] || NOVAS[o.tipo]?.alto || 1) * o.tam > B.y[VM] - .6 - .13 * max(0, v) }
  const limpa = () => { let k = 0; for (const o of L) { const p = naB(o.x, o.z); if (p && p.fora < (RASTEIRA.test(o.tipo) || o.tipo === 'aveleira' ? 1.3 : 3.2) || tampa(o)) continue; L[k++] = o } L.length = k }
  const filaB = (cada, tipos, perto, longe, chance = 1) => { for (let j = J1 + 5; j < J2 - 5; j += cada / 2) for (const s of [-1, 1]) { const i = min(J2 - 5, j + r() * cada * .3) | 0, q = s * ((s > 0 ? B.dir[i] : B.esq[i]) + mix(perto, longe, r())), x = B.x[i] - B.tz[i] * q, z = B.z[i] + B.tx[i] * q, tipo = tipos[floor(r() * tipos.length)]; if (r() > chance) continue; const p = naB(x, z), pe = naPista(e, x, z, i < B.n / 2 ? B.bico[0].i : B.bico[1].i); if (p.fora < perto - .8 || abs(pe.q) - (pe.q > 0 ? pe.dir : pe.esq) < 3) continue; nasce(tipo, x, z, p) } }
  fila(4180, e.L + 240, 8.5, ['pinheiro', 'pinheiro', 'pinheiro', 'sequoia'], 3.4, 8); fila(4180, e.L + 240, 15, 'pinheiro', 9, 15); fila(4180, e.L + 240, 9, ['samambaia', 'hortensia'], 1.6, 3)
  fila(240, 740, 5, 'capim', 1.3, 4.5); fila(260, 740, 46, ['ipe', 'araucaria', 'pedra'], 6, 13)
  fila(990, 1420, 14, ['ipe', 'iperosa'], 3.6, 5); fila(990, 1420, 7, ['capim', 'hortensia', 'moita'], 1.4, 2.8)
  fila(1420, 2430, 10, 'mata', 4.4, 7.5); fila(1420, 2430, 30, 'araucaria', 8, 15, .8); fila(1420, 2430, 8, 'samambaia', 1.6, 3.4)
   fila(2440, 3190, 6, 'capim', 1.6, 5, .75)
  fila(3480, 4180, 5.5, 'capim', 1.3, 4.5, .85); fila(3480, 4180, 34, ['araucaria', 'araucaria', 'pedra'], 5, 11); fila(3900, 4180, 6, 'hortensia', 1.4, 2.4)
  filaB(4.4, ['hortensia', 'hortensia', 'hortensia', 'moita', 'samambaia'], 1.4, 3); filaB(17, ['pinheiro', 'araucaria', 'araucaria', 'ipe'], 4.5, 11, .8)
  for (let c = 0; c < 170000 && L.length < 9500; c++) { const x = t.x0 + r() * X, z = t.z0 + r() * Z, cel = t.celula(x, z), a = abs(t.dist[cel]), sorteio = r(), t1 = r()
    if (t.perto[cel] >= e.N) { const p = naB(x, z); if (!p || a > 90 || sorteio > (suave(.26, .52, ruidos(x * .02 + 70, z * .02)) * .9 + .16) * mix(1, .3, suave(30, 90, a)) * MISTURA.mirante.juntas) continue; let tipo = 'moita', soma = 0; for (const [k, parte] of MISTURA.mirante.tipos) { soma += parte; if (t1 < soma) { tipo = k; break } } if (p.fora < (RASTEIRA.test(tipo) ? 3.2 : 5.5)) continue; nasce(tipo, x, z, p); continue }
    const p = naPista(e, x, z, t.perto[cel]), emCima = p.i > e.tunel.a + 2 && p.i < e.tunel.b - 2; if ((a < 2 && !emCima) || a > 190) continue; const m = e.metro(p.i), B = MISTURA[emCima ? 'pinhal' : trecho(m)]; if (sorteio > (suave(.26, .52, ruidos(x * .02 + 70, z * .02)) * .9 + .16) * mix(1, .22, suave(30, 160, a)) * (a > 90 ? 1 : B.juntas)) continue
    const h = t.altura(x, z), fora = hypot(x - p.px, z - p.pz) - (p.q > 0 ? p.dir : p.esq), praia = h < 9.5; if (h < e.mar + .9 || (praia && r() > .45)) continue
    const costa = p.q * e.s < 0 && m > 2440 && m < 3520; if (costa && r() > .4) continue // do lado do mar so planta baixa e palmeira: a vista fica aberta
    let tipo = 'moita', soma = 0; for (const [k, parte] of (praia || costa ? MISTURA.praia : B).tipos) { soma += parte; if (t1 < soma) { tipo = k; break } } if (a > 60 && RASTEIRA.test(tipo) && tipo !== 'moita') tipo = r() < .5 ? 'moita' : praia || costa ? 'palmeira' : 'mata' // longe da pista ninguem ve planta baixa
    if (tipo === 'palmeira' && costa && !praia && r() > .4) continue
    if (noRecuo(p, 8) && fora < 70 && !RASTEIRA.test(tipo)) continue
    if ((!emCima && fora < (RASTEIRA.test(tipo) ? 3.2 : 5.5)) || (noTunel(p.i) && (p.i < e.tunel.a + 3 || p.i > e.tunel.b - 3) && fora < 22) || (p.q * e.s > 0 && m > ATOS.penhasco[0] - 10 && m < ATOS.penhasco[1] + 10 && fora < 14) || (p.q * e.s < 0 && m > CALCADAO.de && m < CALCADAO.ate && fora < 8) /* em cima do calcadao, nada */ || (e.farol && hypot(x - e.farol[0], z - e.farol[1]) < 75 && hypot(x - e.farol[0], z - e.farol[1]) < 34 + 40 * r())) continue; nasce(tipo, x, z, p) }
  trocaRedondas(L, t, o => { const c = t.perto[t.celula(o.x, o.z)]; if (c >= e.N) { const p = naB(o.x, o.z); return { zona: 'mirante', fora: p ? p.fora : 99 } } const p = naPista(e, o.x, o.z, c), m = e.metro(Math.round(p.i) % e.N), fora = hypot(o.x - p.px, o.z - p.pz) - (p.q > 0 ? p.dir : p.esq); if (m >= MATA_[0] && m < MATA_[1]) return { zona: 'descida' }
    const z = trecho(m); return { zona: z === 'mata' ? 'pinhal' : z, fora, baixo: noRecuo(p, 8) || (p.q * e.s < 0 && m > 2440 && m < 3520) || (e.farol && hypot(o.x - e.farol[0], o.z - e.farol[1]) < 75) } }, { dado, mix, ruidos })
  limpa(); if (e.trilho && TRILHO.viaduto) { let k = 0; for (const o of L) { const [d, i] = e.trilho.perto(o.x, o.z); if (d < (RASTEIRA.test(o.tipo) ? 4.5 : 7.5) && t.altura(e.trilho.x[i], e.trilho.z[i]) < e.trilho.y + 9) continue; L[k++] = o } L.length = k } /* o trem passa ali */
  plantaDescida(e, t, L, { dado, naPista, solo, mix, ruidos })
  // para emoldurar. Entre as janelas a mata continua fechada: cada uma abre, fecha e entrega algo novo (a ilha e a agua; a praia e o cruzeiro; o submarino e o farol)
  if (JANELAS_DO_MAR.liga && e.metro) { let k = 0; for (const o of L) { if (TAPA.test(o.tipo)) { const kk = t.perto[t.celula(o.x, o.z)], m = e.metro(kk % e.N), q = (o.x - e.x[kk]) * -e.tz[kk] + (o.z - e.z[kk]) * e.tx[kk]
        if (q * e.s < 0 && JANELAS_DO_MAR.trechos.some(([a, b]) => m > a && m < b)) continue } L[k++] = o } L.length = k }
  if (e.fazenda) { let k = 0, v = 0; for (const o of L) { const kk = t.perto[t.celula(o.x, o.z)] % e.N, m = e.metro(kk), q = ((o.x - e.x[kk]) * -e.tz[kk] + (o.z - e.z[kk]) * e.tx[kk]) * e.s, fila = q > 0 && q < 17, p = e.fazenda.perto(o.x, o.z, 13); if (p) continue
      if (q > 0 && dentroDe(CAMPO, o.x, o.z) && !(fila && /ipe/.test(o.tipo) && m < 1105)) { if (!(fila && /capim|hortensia/.test(o.tipo) && m < 1200)) continue } if (q > 0 && m > 1105 && m < 1560 && q < 60 && !/capim|hortensia/.test(o.tipo)) continue; L[k++] = o } L.length = k }
  { const A = ondeAviao(e); if (A) { const ux = A.x - A.vx, uz = A.z - A.vz, uu = ux * ux + uz * uz, naVista = (x, z) => { const s = lim(((x - A.vx) * ux + (z - A.vz) * uz) / uu, 0, 1); return hypot(x - A.vx - ux * s, z - A.vz - uz * s) < AVIAO.corredor && s > .25 }
      let k = 0; for (const o of L) { const longe = hypot(o.x - A.x, o.z - A.z); if ((longe < AVIAO.limpa && !/capim|pedra/.test(o.tipo)) || (naVista(o.x, o.z) && !/capim/.test(o.tipo))) continue; L[k++] = o } L.length = k
      const fx = sin(A.giro), fz = cos(A.giro), poe_ = (tipo, x, z) => { const p = naPista(e, x, z, A.i); if (abs(p.q) - (p.q > 0 ? p.dir : p.esq) > 6 && !(tipo !== 'capim' && naVista(x, z))) nasce(tipo, x, z, p) }
      for (let n = 0; n < 30; n++) { const a = r() * 2 * PI, d = 2 + 8 * r() ** .7; poe_('capim', A.x + cos(a) * d * 1.2, A.z + sin(a) * d) }
      for (let d = 14; d < 50; d += 3 + 3 * r()) { const l = (r() - .5) * 5; poe_(r() < .55 ? 'moita' : 'capim', A.x + fx * d + fz * l, A.z + fz * d - fx * l) } } }
  return L
}

// caatinga dos dois lados (arbusto e capim de enchimento, arvore seca, juazeiro, mandacaru, xique-xique, roseta, pedras). Tamanho 0,8 a 1,15 e giro qualquer, como pede o pacote.
// Perto do paredao, do lado da pedra, nada cresce; na beira do acude, so planta de margem
export function pecasNoSertao(e, t, menos = 1) {
  const r = dado(1984), L = [], X = (t.nx - 1) * t.passo, Z = (t.nz - 1) * t.passo, noCarnaubal = m => SERTAO.carnaubal.some(([a, b]) => m >= a && m <= b), A = e.acude
  const PERTO = { capim: 1.2, arbusto: 2.5, roseta: 1.5, xique: 2, mandacaru: 3.5, seca: 4, juazeiro: 6, carnauba: 5, pedra: 3, margem: 0 }
  for (let c = 0; c < 260000 && L.length < 11000 * menos; c++) { const x = t.x0 + r() * X, z = t.z0 + r() * Z, cel = t.celula(x, z), a = abs(t.dist[cel]); if (a < 2 || a > 230) continue
    const p = naPista(e, x, z, t.perto[cel]), m = e.metro(floor(p.i)), fora = hypot(x - p.px, z - p.pz) - (p.q > 0 ? p.dir : p.esq), grupo = ruidos(x * .028 + 11, z * .028), moita = ruidos(x * .07 + 3, z * .07 + 9), s1 = r(), s2 = r(), s3 = r()
    if (m > SERTAO.paredao[0] - 30 && m < SERTAO.arco + 14 && p.q > 0 && fora < 60) continue // o paredao ocupa a direita ate o arco
    if (abs(m - SERTAO.arco) < 14 && fora < 22) continue // as pernas do arco
    const o = A ? hypot((x - A.x) / A.a, (z - A.z) / A.b) : 9; if (o < 1.02) continue; let tipo
    if (o < 1.16) { if (s1 < .30) tipo = 'margem'; else continue } // so as plantas de margem na beira da agua (o barro rachado vai ali)
    else { const longe = mix(1, .35, suave(70, 260, a)), cn = noCarnaubal(m) || o < 2.2 ? 1 : .12, mato = .35 + .9 * moita
      if (grupo > .55 && s1 < .62 * cn * longe) tipo = 'carnauba'
      else if (s1 < .55 * longe * mato) tipo = s2 < .36 ? 'capim' : s2 < .58 ? 'arbusto' : s2 < .66 ? 'roseta' : s2 < .74 ? 'xique' : s2 < .81 ? 'mandacaru' : s2 < .88 ? 'seca' : s2 < .92 ? 'juazeiro' : 'pedra'
      else continue }
    if (fora < PERTO[tipo]) continue; if (menos < 1 && /capim|arbusto|roseta/.test(tipo) && s3 > menos) continue
    const y = solo(t, p, x, z); L.push({ x, y, z, tipo, tam: tipo === 'pedra' ? .6 + .7 * s3 : .8 + .35 * s3, gira: r() * 2 * PI, qual: floor(r() * 6) /* qual das 6 pedras */, longe: a }) }
  return L
}

export function cabeNaMae(e, c, i0) { const ME = e.muroE || e.esq, MD = e.muroD || e.dir, N = e.N, f = Math.cos(c.h), g = Math.sin(c.h); for (const [a, b] of [[2.3, 1], [2.3, -1], [-2.3, 1], [-2.3, -1]]) { const x = c.x + f * a - g * b, z = c.z + g * a + f * b, p = naPista(e, x, z, i0), k = ((Math.round(p.i) % N) + N) % N; if (p.q > MD[k] - .05 || -p.q > ME[k] - .05) return false } return true }
