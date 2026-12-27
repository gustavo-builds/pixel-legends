// OBRAS NA PISTA: cones que voam e barreiras que seguram. Onde ficam, o desenho e a pancada.
// Regra: tudo voa quando o carro atropela. Peca leve nao mexe no carro; barreira e carreta da seta sao pesadas: voam menos, tiram um pouco da velocidade e empurram as vizinhas. A direcao (direcao.js) nao sabe de nada disto.
import { THREE } from './estudio.js'
import { PROPS as PECAS } from './props.js'
import { VEICULOS } from './transito.js'
import { altoDaPista, naPista, suave } from './estrada.js'
const { abs, min, max, sin, cos, hypot, random, PI, floor, round } = Math, PROPS = { ...PECAS, ...VEICULOS }
// quantas obras em cada pista e o que elas tem. fecha = metros de asfalto que os cones tomam; barreira = so onde o carro nao passa de lado
const PLANO = { campo: { quantas: 2, fecha: 2.5, soltos: [[8, 5], [26, 9], [44, 5], [62, 9]] /* slalom */, barreira: false }, rodovia: { quantas: 4, linha: 1.5, /* o tracado passa perto, no lado de la: quem erra um pouco ou briga por posicao leva cone */ fecha: 3.9, soltos: [[12, 3.1], [21, 2.2], [30, 3.3], [38, .9], [47, 2.7], [56, 1.7]], barreira: true }, serra: { quantas: 3, fecha: 1.5, soltos: [[16, 3.4], [31, 2.1], [45, 3.8]], barreira: false } }, COMPRE = 64 // metros de cada obra
const MB = { m: .62, y: .4, tira: .035, raio: .55 }, LEVES = { cone: { m: 1, y: .35 }, tambor: { m: .7, y: .5 }, cavalete: { m: .6, y: .5 }, desvio: { m: .5, y: .8 }, barreira: MB, barreiraB: MB, seta: { m: .4, y: .9, tira: .10, raio: .8 }, carro: { m: .34, y: 0, tira: .26, raio: 2.2, largo: .95, roda: true }, van: { m: .24, y: 0, tira: .34, raio: 2.6, largo: 1.05, roda: true }, guincho: { m: .2, y: 0, tira: .38, raio: 2.6, largo: 1.1, roda: true } } // m: quanto da velocidade do carro a peca leva; y: meio da altura; tira: quanto o carro perde; roda: veiculo parado, que nao voa: leva o tranco, escorrega e gira no chao

// escolhe os trechos retos, longe de salto, ponte, arvore caida, largada e garagem, do lado de fora do tracado de corrida
export function ondeTemObra(e) {
  const P = PLANO[e.id], N = e.N, le = i => ((i % N) + N) % N, n = COMPRE / e.passo, longe = (i, j, d) => { const a = abs(le(i) - le(j)); return min(a, N - a) * e.passo > d }, boas = []
  for (let i = 0; i < N; i += 2) { let ok = longe(i, 0, 130) && longe(i, e.alto, 130) && longe(i, e.vitrine, 90) && (e.saltos || []).every(s => longe(i, s, 190)) && !(e.tunel && le(i) > e.tunel.a - 60 && le(i) < e.tunel.b + 60), torto = 0, linha = 0
    for (let j = -22; j < n + 14 && ok; j++) { const c = le(i + j); if (e.ponte[c]) ok = false; torto = max(torto, abs(e.k[c])); if (j >= 0 && j < n) linha += (e.linha?.[c] || 0) / Math.ceil(n) }
    if (ok && torto < 1 / 260) boas.push({ i, torto, lado: linha > 0 ? -1 : 1, livre: abs(linha) }) }
  const L = []; for (const b of boas.sort((a, b) => (e.linha ? abs(a.livre - P.linha) - abs(b.livre - P.linha) : 0) || a.torto - b.torto)) if (L.length < P.quantas && L.every(o => longe(o.i, b.i, 420))) L.push(b)
  return L.sort((a, b) => a.i - b.i) }

// ILHA NO MEIO DA PISTA (v83): cones que abrem e barreiras no centro; tem de escolher um lado. So onde o tracado ja passa longe do meio (os rivais seguem pelo lado deles) e com 120 m de vista antes
export function ondeTemIlha(e, zonas) { if (!e.voltas) return []; const N = e.N, le = i => ((i % N) + N) % N, longe = (i, j, d) => { const a = abs(le(i) - le(j)); return min(a, N - a) * e.passo > d }, L = [], boas = []
  for (let i = 0; i < N; i += 3) { if (!longe(i, 0, 260) || !longe(i, e.alto, 200) || !longe(i, e.vitrine, 120) || !e.saltos.every(s => longe(i, s, 220)) || le(i) > e.tunel.a - 80 && le(i) < e.tunel.b + 80 || !zonas.every(z => longe(i, z.i + 16, 190))) continue
    let folga = 99, torto = 0; for (let j = -45; j < 28; j++) { const c = le(i + j); torto = max(torto, abs(e.k[c])); if (j > -14 && j < 26) folga = min(folga, abs(e.linha[c])) } if (torto < 1 / 235 && folga > 5.2) boas.push({ i, folga }) }
  for (const b of boas.sort((a, b) => b.folga - a.folga)) if (L.length < 3 && L.every(o => longe(o.i, b.i, 600))) L.push({ i: b.i, lado: 1, ilha: true })
  return L }

// CARRO QUEBRADO no acostamento, com cones atras: longe das obras, do tunel, dos saltos e da largada. Fica fora do tracado: so pega quem abre demais
export function ondeTemQuebrado(e, zonas) { if (!e.voltas) return []; const N = e.N, le = i => ((i % N) + N) % N, longe = (i, j, d) => { const a = abs(le(i) - le(j)); return min(a, N - a) * e.passo > d }, L = []
  for (const ideal of [.18, .42, .60, .90]) { let bom = null; for (let i = 0; i < N; i += 2) { const d = abs(i / N - ideal); if (d > .09 || (bom && d > bom.d) || !longe(i, 0, 150) || !longe(i, e.vitrine, 90) || !e.saltos.every(s => longe(i, s, 130)) || (i > e.tunel.a - 60 && i < e.tunel.b + 60) || !zonas.every(z => longe(i, z.i + 16, 170)) || !L.every(o => longe(i, o.i, 420))) continue
      let torto = 0, linha = 0; for (let j = -16; j < 10; j++) { const c = le(i + j); torto = max(torto, abs(e.k[c])); linha += e.linha[c] / 26 } if (torto < 1 / 240) bom = { i, d, lado: linha > 0 ? -1 : 1 } } if (bom) L.push(bom) }
  return L }

const VERT = 'attribute vec3 cor;varying vec3 w,n,tom;void main(){tom=cor;vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}'
export const OBRA_VERT = VERT
function malha(id, quantos) { const { p, c, cores } = PROPS[id], n = p.length / 3, P = new Float32Array(p.length), M = new Float32Array(p.length), C = new Float32Array(p.length)
  for (let i = 0; i < n; i++) { P[i * 3] = -p[i * 3 + 2] / 100; P[i * 3 + 1] = p[i * 3 + 1] / 100; P[i * 3 + 2] = p[i * 3] / 100; const h = parseInt(cores[c[floor(i / 3)]], 16); C[i * 3] = (h >> 16) / 255; C[i * 3 + 1] = (h >> 8 & 255) / 255; C[i * 3 + 2] = (h & 255) / 255 } // a frente da peca olha para quem vem
  for (let t = 0; t < p.length; t += 9) { const u = [0, 1, 2].map(k => P[t + 3 + k] - P[t + k]), v = [0, 1, 2].map(k => P[t + 6 + k] - P[t + k]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...q) || 1; for (let k = 0; k < 9; k++) M[t + k] = q[k % 3] / l }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M, 3)); g.setAttribute('cor', new THREE.BufferAttribute(C, 3)); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), quantos); m.userData.tinta = 'obra'; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m }

export function novasObras(e) {
  const P = PLANO[e.id], N = e.N, le = i => ((i % N) + N) % N, zonas = ondeTemObra(e), pecas = [], g = new THREE.Group(), W0 = e.asfalto
  const val = (v, i) => { const a = floor(i), o = i - a; return v[le(a)] * (1 - o) + v[le(a + 1)] * o }
  const poe = (id, i, q, torce = 0) => { const y = altoDaPista({ y: val(e.y, i), inc: val(e.inc, i), esq: val(e.esq, i), dir: val(e.dir, i) }, q), x = val(e.x, i) - val(e.tz, i) * q, z = val(e.z, i) + val(e.tx, i) * q, h = -Math.atan2(val(e.tz, i), val(e.tx, i)) + torce; pecas.push({ id, i, x, y, z, h, casa: [x, y, z, h], leve: LEVES[id], solto: false, t: 0, vx: 0, vy: 0, vz: 0, g: [0, 0, 0], gv: [0, 0, 0] }) }
  for (const o of zonas) { const s = o.lado, m = k => o.i + k / e.passo, dentro = W0 - P.fecha, beira = (k, a = W0 + .1) => a - (a - dentro) * suave(0, 20, k) * suave(COMPRE, COMPRE - 12, k)
    poe('desvio', m(-34), s * (W0 + .75)); poe('cavalete', m(-3), s * (W0 - .1))
    for (let k = 0; k <= COMPRE; k += k < 20 ? 2.9 : 4.6) poe('cone', m(k), s * beira(k))
    for (const [k, q] of P.soltos) poe('cone', m(k), s * q) // cones que escaparam para dentro da faixa: feitos para atropelar
    if (P.barreira) { const Q = W0 - .75, a = 22, b = COMPRE - 14
      let n = 0; for (let k = a; k < b; k += 1.27) poe(n++ % 2 ? 'barreiraB' : 'barreira', m(k), s * Q, PI / 2) // enfileiradas ao longo da pista
      poe('seta', m(a + 14), s * (W0 + .95)); for (const k of [a - 2.4, a - 1.2]) poe('tambor', m(k), s * (Q + .3 + (a - k) * .35)) } else for (const k of [24, 32, 40]) poe('tambor', m(k), s * (W0 - .15)) }
  // o caminhao da equipe, estacionado atras das barreiras, em uma obra sim, outra nao
  if (P.barreira) zonas.forEach((o, n) => { if (n % 2 === 0) poe('guincho', o.i + 46 / e.passo, o.lado * (W0 + .82), PI) })
  const ilhas = ondeTemIlha(e, zonas); e.ilhas = ilhas.map(o => o.i) /* os rivais leem daqui (parceiros.js) */; e.obras = zonas.map(o => ({ i: o.i, lado: o.lado })) /* e quem passeia, daqui (passeio.js) */; for (const o of ilhas) { const m = k => o.i + k / e.passo; for (const s of [-1, 1]) for (let k = 0; k <= 20; k += 4) poe('cone', m(k), s * (.1 + 1.25 * k / 20)) // a ponta da seta de cones
    poe('tambor', m(23), 0); poe('seta', m(25), 0); for (const s of [-1, 1]) for (let k = 27; k < 43; k += 1.27) poe(round(k) % 2 ? 'barreiraB' : 'barreira', m(k), s * .95, PI / 2); for (const s of [-1, 1]) for (const k of [45, 49]) poe('cone', m(k), s * (1.2 - (k - 43) * .14)); const L_ = e.linha[le(o.i)] > 0 ? 1 : -1; poe('desvio', m(-70), L_ * (W0 + .8)) }
  // O ATALHO: barreiras separam a terra do asfalto; a seta e os tambores mostram a entrada
  if (e.atalho) { const { a, b, lado } = e.atalho, V = lado > 0 ? e.dir : e.esq; let ini = -1, fim = -1; for (let i = a; i <= b; i++) if (V[le(i)] > 25.5) { if (ini < 0) ini = i; fim = i } const n = floor((fim - ini) * e.passo / 5); for (let k = 0; k <= n; k++) poe(k % 2 ? 'barreiraB' : 'barreira', ini + (fim - ini) * k / n, lado * 11.6, PI / 2); for (const i of [ini, fim]) for (const d of [2, 5]) poe('tambor', i + (i === ini ? -d : d) / e.passo, lado * 11.6); poe('seta', ini - 5, lado * 11.6) }
  // O BICO DA ESTRADA DO MIRANTE: tambores antes da ponta do guard-rail. Ficam atras da cerca fechada das corridas
  if (e.mirante) { const { bico: [b], lado } = e.mirante; for (const [d, q] of [[3.4, 10.95], [5, 11], [3.8, 12.1]]) poe('tambor', b.i - d / e.passo, lado * q) }
  const quebrados = ondeTemQuebrado(e, [...zonas, ...ilhas, ...(e.atalho ? [{ i: (e.atalho.a + e.atalho.b) / 2 }] : [])]); quebrados.forEach((o, n) => { const s = o.lado, Q = W0 + .55; poe(n % 2 ? 'van' : 'carro', o.i, s * Q, PI + s * .05); for (const [k, q] of [[7, .9], [12, .3], [18, -.35]]) poe('cone', o.i - k / e.passo, s * (Q + q)) })
  const porTipo = {}; for (const p of pecas) (porTipo[p.id] ||= []).push(p); const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), UM = new THREE.Vector3(1, 1, 1), QT = new THREE.Quaternion(), EU = new THREE.Euler()
  const escreve = p => { const k = p.leve ? p.leve.y : 0; EU.set(p.g[0], p.h + p.g[1], p.g[2], 'YXZ'); QT.setFromEuler(EU); V.set(0, k, 0).applyQuaternion(QT); const baixo = k * abs(cos(p.g[2])) + .19 * abs(sin(p.g[2])); p.malha.setMatrixAt(p.n, M4.compose(new THREE.Vector3(p.x - V.x, p.y + baixo - V.y, p.z - V.z), QT, UM)); p.malha.instanceMatrix.needsUpdate = true }
  for (const [id, L] of Object.entries(porTipo)) { const m = malha(id, L.length); L.forEach((p, n) => { p.malha = m; p.n = n; escreve(p) }); g.add(m) }
  const soltas = pecas.filter(p => p.leve), O = { grupo: g, zonas, ilhas, quebrados, pecas, derrubados: 0,
    volta() { for (const p of soltas) if (p.solto) { [p.x, p.y, p.z, p.h] = p.casa; p.solto = false; p.g = [0, 0, 0]; escreve(p) } O.derrubados = 0 },
    // carros = [{ c, F }]: c anda na fisica, F.quina e meio tamanho dele. bateu(forca, peca, carro) avisa quem faz o som
    anda(dt, carros, bateu) { if (!(dt > 0)) return; for (const p of soltas) { let livre = p.solto
      for (const { c, F } of carros) { const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > (p.leve.roda ? 42 : p.solto ? 9 : 16) || c.voa && c.alto > .6 || p.solto && (p.t < .5 || p.y > .5 + p.piso)) continue; const u = cos(c.h), w = sin(c.h), a = dx * u + dz * w, b = -dx * w + dz * u; if (abs(a) > F.quina[0] + (p.leve.raio || .16) || abs(b) > F.quina[1] + (p.leve.largo || (p.leve.raio ? .3 : .16))) continue
        const v = hypot(c.v, c.vy); if (v < .8) continue; const k = p.leve.m * min(.85, .5 + v / 110), sai = (b > 0 ? 1 : -1) * (1.2 + random() * 2.4) * min(1, v / 14); p.vx = (u * c.v - w * c.vy) * k - w * sai; p.vz = (w * c.v + u * c.vy) * k + u * sai; p.vy = min(6.5, 1.2 + v * .11) * (.7 + random() * .6); const r = min(16, 3 + v * .35); p.gv = [(random() - .5) * r, (random() - .5) * r * .5, -r * (.4 + random() * .6)]
        if (p.leve.roda) { p.vy = 0; p.gv = [0, sai * .16 + (random() - .5) * .8, 0] }
        if (p.leve.tira && !p.solto) { const f = 1 - p.leve.tira * min(1, v / 12); c.v *= f; c.vy *= f }
        if (!p.solto) O.derrubados++; p.solto = livre = true; p.t = 0; p.piso ??= p.y; bateu?.(min(1, v / 45) * (p.id === 'cone' ? .55 : p.leve.tira ? 1.3 : .9), p, c); break }
      if (!livre) continue; p.t += dt
      if (p.t > 9) { let perto = false; for (const { c } of carros) if (hypot(p.x - c.x, p.z - c.z) < 170) perto = true; if (!perto) { [p.x, p.y, p.z, p.h] = p.casa; p.solto = false; p.g = [0, 0, 0]; escreve(p) } } // ninguem por perto: alguem da obra poe o cone de volta
      if (p.t > 6 || !p.solto) continue; p.vy -= 13 * dt; const ar = Math.exp(-dt * .7); p.vx *= ar; p.vz *= ar; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; for (let j = 0; j < 3; j++) p.g[j] += p.gv[j] * dt
      const q = naPista(e, p.x, p.z, p.i); p.i = q.i; const piso = altoDaPista(q, q.q); p.piso = piso; const W = (q.q > 0 ? e.dir[floor(q.i) % N] : e.esq[floor(q.i) % N]) - .3; if (abs(q.q) > W && p.y < piso + 1) { const s = q.q > 0 ? 1 : -1, nx = -q.tz * s, nz = q.tx * s, vn = p.vx * nx + p.vz * nz; if (vn > 0) { p.vx -= nx * vn * 1.4; p.vz -= nz * vn * 1.4 } p.x -= nx * (abs(q.q) - W); p.z -= nz * (abs(q.q) - W) }
      if (p.y < piso) { p.y = piso; if (p.vy < -1.2) { p.vy *= -.38; for (let j = 0; j < 3; j++) p.gv[j] *= .6 } else p.vy = 0; const a = Math.exp(-dt * 3.2); p.vx *= a; p.vz *= a; for (let j = 0; j < 3; j++) p.gv[j] *= Math.exp(-dt * 4); if (p.vy === 0 && !p.leve.roda) { const alvo = [0, 0]; alvo[1] = -PI / 2 + Math.round((p.g[2] + PI / 2) / PI) * PI; const f = 1 - Math.exp(-dt * 7); p.g[2] += (alvo[1] - p.g[2]) * f; p.g[0] += (Math.round(p.g[0] / (2 * PI)) * 2 * PI - p.g[0]) * f; p.deita = 1 } }
      if (p.leve.raio && !p.leve.roda && hypot(p.vx, p.vz) > 3) for (const o of soltas) if (!o.solto && o.leve.raio && !o.leve.roda && hypot(o.x - p.x, o.z - p.z) < 1.15) { o.solto = true; O.derrubados++; o.t = 0; o.piso ??= o.y; o.vx = p.vx * .5; o.vz = p.vz * .5; o.vy = .8; o.gv = p.gv.map(x => x * .5); p.vx *= .75; p.vz *= .75 } // efeito domino
      escreve(p) } } }
  return O }
