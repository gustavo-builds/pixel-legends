// Um trecho de rodovia sertaneja: carnaubal em grupos, caatinga dos dois lados, o paredao vermelho a direita, o ARCO de pedra sobre a estrada, a coluna de pedra como marco,
// o acude com barro rachado na margem, plantas de margem e garcas, o catavento girando devagar. Da estrada moderna, so tres pecas do pacote da rodovia: poste, torre de energia e outdoor.
// As pecas vem de pacote-sertao.js (ja carregadas antes da pista ser montada). Forma e cor sao as do pacote; aqui so se escolhe lugar, giro e tamanho.
// O arco e o paredao crescem por igual (a mesma forma, maior), so o que a estrada pede: o arco para as pernas ficarem fora do guard-rail, o paredao para subir ao lado do carro.
// Peso: as pecas paradas de cada pedaco do mapa viram uma malha so (um desenho por pedaco); o que e pequeno some a 140 m, o que e alto a 560 m. Nada e criado durante a corrida.
// E O AVIAO AGRICOLA: na saida do arco ele cruza baixo por cima da estrada, uma vez por volta, com a sombra correndo no chao. So de dia e no fim de tarde: sem chuva, sem noite. Sem som (so gravacao real).
import { TEMPO_LONGE } from './ceu-fotos.js'
import { THREE } from './estudio.js'
import { SERTAO, ruido, mix, suave, pecasNoSertao } from './estrada.js'
import { peca, sombraDeAviao } from './vivos.js'
import { PECAS } from './pacote-sertao.js'
import { NOITE } from './noite.js'
import { CLIMA } from './mundo.js'
const { sin, cos, PI, min, max, hypot, abs, floor, sqrt, atan2 } = Math
const dedo = globalThis.matchMedia?.('(pointer: coarse)').matches
export const ESCALA = { arco: 0, paredao: 3 } // o arco sai da conta das pernas (abaixo); o paredao: 3 vezes o modulo de 4 m, 11,7 m de altura
export const PESO = { tris: 0, desenhos: 0 } // para conferir o peso no teste
const BAIXO = /capim|arbusto|roseta|xique|margem|garca/, CEL = 160
const pedacos = [] // as malhas por pedaco do mapa, para escolher o que se ve

// junta varias copias de pecas numa malha so. lista = [[peca, Matrix4], ...]. Copia espelhada (escala negativa) vira o triangulo do avesso para continuar de frente
export function junta(lista, tinta, nome) {
  let nv = 0, ni = 0; for (const [k] of lista) { nv += k.P.length / 3; ni += k.I.length } if (!ni) return null
  const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = tinta === 'pedra' ? new Float32Array(nv * 2) : null, I = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0
  for (const [k, M] of lista) { nm.getNormalMatrix(M); const vira = M.determinant() < 0, n = k.P.length / 3
    for (let i = 0; i < n; i++) { v.fromArray(k.P, i * 3).applyMatrix4(M); v.toArray(P, (o + i) * 3); v.fromArray(k.N, i * 3).applyMatrix3(nm).normalize(); v.toArray(Nn, (o + i) * 3); C[(o + i) * 3] = k.C[i * 3]; C[(o + i) * 3 + 1] = k.C[i * 3 + 1]; C[(o + i) * 3 + 2] = k.C[i * 3 + 2]; if (U) { U[(o + i) * 2] = k.U[i * 2]; U[(o + i) * 2 + 1] = k.U[i * 2 + 1] } }
    for (let i = 0; i < k.I.length; i += 3) { I[q++] = o + k.I[i]; I[q++] = o + k.I[vira ? i + 2 : i + 1]; I[q++] = o + k.I[vira ? i + 1 : i + 2] } o += n }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); G.setAttribute('cor', new THREE.BufferAttribute(C, 3)); if (U) G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere()
  const m = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial(), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.computeBoundingSphere(); m.userData.tinta = tinta; m.name = nome; m.userData.tris = ni / 3; return m }
// a matriz de uma copia: lugar, giro em volta do prumo (ou uma base pronta) e tamanho
const M4 = (x, y, z, giro, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(sx, sy, sz))
// base com o Z ao longo de (fx, fz) e o Y para cima
const naDirecao = (x, y, z, fx, fz, sx, sy = sx, sz = sx) => M4(x, y, z, atan2(fx, fz), sx, sy, sz)

export function cenarioDoSertao(e, ter) {
  const K = PECAS; pedacos.length = 0; PESO.tris = PESO.desenhos = 0; if (!K) return [] // sem o pacote (rede), a pista abre limpa
  const N = e.N, le = i => ((i % N) + N) % N, val = (v, i) => { const a = floor(i), o = i - a; return mix(v[le(a)], v[le(a + 1)], o) }, chao = (x, z) => ter.altura(x, z)
  const lugar = (i, q) => [val(e.x, i) - val(e.tz, i) * q, val(e.z, i) + val(e.tx, i) * q], idx = m => e.em(m), saida = []
  const grade = new Map(), poe = (k, M, x, z, tinta = 'obra') => { const c = floor(x / CEL) + ',' + floor(z / CEL) + (tinta === 'obra' ? BAIXO.test(k) ? 'b' : 'a' : tinta); grade.has(c) || grade.set(c, { L: [], tinta, baixo: tinta === 'obra' && BAIXO.test(k) }); grade.get(c).L.push([K[k], M]) }

  // ---- AS PLANTAS E PEDRAS (estrada.js, pecasNoSertao): tamanho 0,8 a 1,15, giro qualquer ----
  const PECA = { capim: 'capim-seco', arbusto: 'arbusto-seco', roseta: 'roseta', xique: 'xique-xique', mandacaru: 'mandacaru', seca: 'arvore-seca', juazeiro: 'juazeiro', carnauba: 'carnauba', margem: 'margem' }
  for (const p of pecasNoSertao(e, ter, dedo ? .55 : 1)) { const k = p.tipo === 'pedra' ? 'pedra' + (1 + p.qual) : PECA[p.tipo]; poe(k, M4(p.x, p.y - (p.tipo === 'pedra' ? .25 * p.tam : .05), p.z, p.gira, p.tam), p.x, p.z) }

  // ---- O PAREDAO: modulo de 4 m (face +Z) repetido do lado direito, de 605 m ate o arco. Alternados espelhados, um pouco para frente e para tras, um pouco mais altos e mais baixos ----
  { const S = ESCALA.paredao, mod = K.paredao, frente = mod.caixa.max.z * S, passo = 3.8 * S /* 0,2 m de sobra por modulo: na curva a fresta nao abre */, r = (k, s) => ruido(k * .73 + s, s * 1.3)
    const ponto = (m, k) => { const i = idx(m), q = 13.2 + frente + (r(k, 1) - .5) * .3 * S; return lugar(i, q) }
    for (let m = SERTAO.paredao[0], k = 0; m < SERTAO.arco - 10; m += passo, k++) { const a = ponto(m, k), b = ponto(m + passo, k), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1
      const y = min(chao(x, z), chao(...lugar(idx(m + passo / 2), 12))) - .6 - .35 * S * r(k, 9) /* enterrado um pouco, cada um de um jeito: a linha de cima nao fica reta */, M = naDirecao(x, y, z, dz / l, -dx / l, S, S * mix(.95, 1.05, r(k, 4)), S); if (k % 2) M.multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); poe('paredao', M, x, z, 'pedra')
      for (let j = 0; j < 3; j++) { const mm = m + passo * (j + r(k, 20 + j)) / 3, i = idx(mm), q = 12.3 + 1.2 * r(k, 30 + j), [px, pz] = lugar(i, q), t = .9 + 1.4 * r(k, 40 + j) // no pe do paredao: pedra caida e mato seco, que escondem a emenda de baixo
        if (j === 1) poe('arbusto-seco', M4(px, chao(px, pz) - .05, pz, k * 2.3, .9 + .3 * r(k, 50)), px, pz); else poe('pedra' + (1 + ((k + j) % 3)), M4(px, chao(px, pz) - .3 * t, pz, k * 1.7 + j, t * .7), px, pz) } } }

  // ---- O ARCO: o mesmo arco do pacote, maior por igual so ate as pernas ficarem fora do guard-rail (que ali aperta para SERTAO.estreita). Vao em X, a estrada passa em Z ----
  { const a = K.arco; let dentro = 1e9; for (let i = 0; i < a.P.length; i += 3) if (a.P[i + 1] < 1.2 && abs(a.P[i + 2]) < a.caixa.max.z) dentro = min(dentro, abs(a.P[i])) // a meia largura livre rente ao chao
    const S = ESCALA.arco = (SERTAO.estreita + .9) / dentro, i = idx(SERTAO.arco), x = e.x[i], z = e.z[i], y = min(chao(...lugar(i, -12)), chao(...lugar(i, 12)), e.y[i]) - .4
    poe('arco', naDirecao(x, y, z, e.tx[i], e.tz[i], S), x, z, 'pedra') }

  // ---- A COLUNA DE PEDRA: marco, poucas. Uma na saida do arco a esquerda, uma do outro lado do acude, uma na caatinga ----
  for (const [m, q, t, g] of [[SERTAO.arco + 46, -27, 1.25, .4], [SERTAO.acude[0] + 30, SERTAO.acude[1] - 52, 1.05, 2.1], [1560, 34, 1.15, 4]]) { const [x, z] = lugar(idx(m), q); poe('coluna-pedra', M4(x, chao(x, z) - .3, z, g, t), x, z) }

  // ---- O ACUDE: a agua e a dos lagos do jogo (estrada.js abre a bacia); aqui o barro rachado na margem, as garcas na agua rasa e o catavento ----
  const A = e.acude; if (A) { const n = 72, P = [], Nn = [], C = [], I = []; for (let k = 0; k <= n; k++) { const g = k / n * 2 * PI; for (const [o, dy] of [[.9, .02], [1.12, .05], [1.34, .05]]) { const x = A.x + cos(g) * A.a * o, z = A.z + sin(g) * A.b * o; P.push(x, max(chao(x, z), A.y) + dy, z); Nn.push(0, 1, 0); C.push(1, 1, 1) } if (k < n) for (const j of [0, 1]) { const b = k * 3 + j; I.push(b, b + 1, b + 4, b, b + 4, b + 3) } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); G.setAttribute('cor', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeBoundingSphere()
    const b = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial(), 1); b.setMatrixAt(0, new THREE.Matrix4()); b.computeBoundingSphere(); b.userData.tinta = 'barro'; b.name = 'barro-rachado'; b.userData.tris = I.length / 3; saida.push(b)
    const pe_ = atan2((e.z[idx(SERTAO.acude[0])] - A.z) / A.b, (e.x[idx(SERTAO.acude[0])] - A.x) / A.a); for (let k = 0; k < 6; k++) { const g = pe_ - .55 + k * .22 + ruido(k, 3) * .12, o = .80 + .1 * ruido(k, 7), x = A.x + cos(g) * A.a * o, z = A.z + sin(g) * A.b * o; poe('garca', M4(x, A.y - .12, z, k * 1.9, 1), x, z) } // as garcas em pe na agua rasa, do lado de quem passa
    const ir = idx(SERTAO.acude[0] - 22), [x, z] = lugar(ir, -(e.esq[ir] + 7)), giro = atan2(e.x[ir] - x, e.z[ir] - z) + .9; /* o catavento na beira, entre a pista e a agua, onde o olho passa */ poe('catavento', M4(x, chao(x, z) - .1, z, giro, 1), x, z)
    catavento.M = M4(x, chao(x, z) - .1, z, giro, 1); catavento.eixo = K.roda.eixo }

  // ---- A ESTRADA MODERNA (pacote da rodovia): postes acesos na entrada (largada), a linha de transmissao pela esquerda, o outdoor no carnaubal ----
  for (let m = -150; m <= 150; m += 38) for (const s of [-1, 1]) { if (s > 0 && m % 76) continue; const i = idx((m + e.L) % e.L), q = s * (e.dir[i] + 1.6), [x, z] = lugar(i, q); poe('poste', M4(x, chao(x, z) - .1, z, atan2(-e.tz[i] * -s, e.tx[i] * -s) - PI / 2, 1), x, z) } // braco (+X) para a pista
  { const T = K.torre; let bx = 0, by = 0, top = 0; for (let i = 0; i < T.P.length; i += 3) { bx = max(bx, abs(T.P[i])); top = max(top, T.P[i + 1]) } by = 1e9; for (let i = 0; i < T.P.length; i += 3) if (abs(T.P[i]) > bx - .6) by = min(by, T.P[i + 1])
    const fio = new Kit(), lin = []; for (let m = 3500; m < 4181 + 1700; m += 270) { const i = idx(m % e.L), q = -62 - 12 * ruido(m * .01, 2), [x, z] = lugar(i, q); lin.push([x, chao(x, z) - .2, z, e.tx[i], e.tz[i]]) }
    lin.forEach(([x, y, z, tx, tz]) => poe('torre', naDirecao(x, y, z, tx, tz, 1), x, z))
    for (let k = 0; k + 1 < lin.length; k++) { const [x0, y0, z0, a0, b0] = lin[k], [x1, y1, z1, a1, b1] = lin[k + 1]; for (const [w, h] of [[-bx + .3, by], [bx - .3, by], [0, top - .4]]) { const p0 = [x0 + b0 * w, y0 + h, z0 - a0 * w], p1 = [x1 + b1 * w, y1 + h, z1 - a1 * w]; let ant = p0; for (let t = 1; t <= 10; t++) { const f = t / 10, p = [mix(p0[0], p1[0], f), mix(p0[1], p1[1], f) - 7 * 4 * f * (1 - f), mix(p0[2], p1[2], f)]; fio.pau(ant, p, .045, [.06, .065, .07]); ant = p } } }
    const f = fio.malha('fios'); if (f) saida.push(f) }
  { const m = 300, i = idx(m), q = -(e.esq[i] + 9), [x, z] = lugar(i, q), giro = atan2(-e.tx[i], -e.tz[i]) + .35; poe('outdoor', M4(x, chao(x, z) - .1, z, giro, 1), x, z) // de frente para quem vem
    const F = K.outdoor.face, c = cos(giro), s_ = sin(giro), u0 = F.min.x, u1 = F.max.x, cz = F.max.z + .03, pt = (u, v) => [x + c * u + s_ * cz, chao(x, z) - .1 + v, z - s_ * u + c * cz]
    saida.push(placa(pt(u0, F.min.y), pt(u1, F.min.y), pt(u1, F.max.y), pt(u0, F.max.y), 'RECAPAGEM ARCO VERMELHO', 'PNEU NOVO E USADO  ·  PRÓXIMA SAÍDA', '#e9e2cf', '#7a2614')) }

  // ---- O HORIZONTE: chapadas baixas, longe, em duas camadas (a de tras mais alta e mais apagada pelo ar). Forma simples por codigo: so silhueta ----
  { let cx = 0, cz = 0, y0 = 1e9; for (let i = 0; i < N; i++) { cx += e.x[i] / N; cz += e.z[i] / N; y0 = min(y0, e.y[i]) } const mesa = new Kit(), COR = [[.42, .20, .11], [.50, .26, .15], [.36, .17, .10]]
    for (const [R, n, h0, h1] of [[1250, 9, 40, 75], [1850, 8, 70, 125]]) for (let k = 0; k < n; k++) { const a = k / n * 2 * PI + .6 * ruido(k * 1.7, R * .01), d = R * (.9 + .25 * ruido(k, R)), x = cx + cos(a) * d, z = cz + sin(a) * d, H = mix(h0, h1, ruido(k * 3.1, 5)), L = mix(260, 620, ruido(k * 2.3, 9)), W = L * mix(.35, .6, ruido(k, 11))
      mesa.chapada([x, y0 - 6, z], a + PI / 2 + .4 * ruido(k, 13), L, W, H + 6, COR[k % 3]) }
    const m = mesa.malha('chapadas'); m.frustumCulled = false; saida.push(m) }

  // ---- monta: uma malha por pedaco do mapa (e por tipo de tinta) ----
  for (const [c, G] of grade) { const m = junta(G.L, G.tinta, 'sertao-' + c); if (!m) continue; m.userData.baixo = G.baixo; m.userData.c = m.boundingSphere.center.clone(); m.userData.r = m.boundingSphere.radius; pedacos.push(m); saida.push(m) }
  catavento.roda = null; if (A) { const r = junta([[K.roda, new THREE.Matrix4()]], 'obra', 'catavento-roda'); r.instanceMatrix.setUsage(THREE.DynamicDrawUsage); r.frustumCulled = false; catavento.roda = r; saida.push(r) }
  for (const o of saida) { PESO.tris += o.userData.tris || 0; PESO.desenhos++ } return saida
}
// o que se ve: o pedaco baixo (capim, arbusto) ate 140 m, o alto ate 560 m. A roda do catavento gira devagar
const catavento = { M: null, eixo: null, roda: null, giro: 0 }, R_ = new THREE.Matrix4()
export function escolheNoSertao(cam, dt = 0) { poeLua(cam); for (const m of pedacos) { const d = m.userData.c.distanceTo(cam.position) - m.userData.r; m.visible = d < (m.userData.baixo ? 140 : 560) }
  if (catavento.roda && catavento.M) { catavento.giro += dt * .9; R_.makeRotationZ(catavento.giro).setPosition(catavento.eixo); catavento.roda.setMatrixAt(0, R_.premultiply(catavento.M)); catavento.roda.instanceMatrix.needsUpdate = true } }


// Uma lua fina, baixa, no mesmo lugar da lua do jogo (do lado do poente), com o lado aceso para baixo, como se ve perto do equador. Venus ao lado, um ponto so.
// Ela toma o lugar do disco palido que o jogo punha no fim de tarde (desligado em mundo.js): uma lua so no ceu
// Tamanho: 0,9 grau, pouco mais que a lua de verdade (0,5): menor que isso, o filtro de pixel apaga a fina. So no fim de tarde sem chuva; de noite a lua e a do jogo
const LUA = (() => { const g = new THREE.Group(), U = { forca: { value: 0 } }
  const disco = (frag, tam) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float forca;varying vec2 u;void main(){' + frag + '}' })); m.renderOrder = -1; m.frustumCulled = false; return m }
  const D = 3500 /* atras dos morros de longe: quem esta na frente esconde a lua */, grau = PI / 180, lua = disco('float r=length(u),a=1.-smoothstep(.86,1.,r),s=length(u-vec2(0.,.36));a*=smoothstep(.86,1.0,s);gl_FragColor=vec4(vec3(1.,.93,.80)*1.25,a*forca);', 2 * D * Math.tan(.45 * grau) / .93)
  const venus = disco('float r=length(u);gl_FragColor=vec4(vec3(1.,.97,.92),(1.-smoothstep(.2,1.,r))*forca);', 2 * D * Math.tan(.16 * grau))
  g.add(lua, venus); g.userData = { U, lua, venus, D }; g.visible = false; return g })()
export const luaNova = () => LUA
const SOL_ = new THREE.Vector3(), Y_ = new THREE.Vector3(0, 1, 0), dir = (az, el, v) => v.set(cos(el) * cos(az), sin(el), cos(el) * sin(az))
export function poeLua(cam, grande = 1) { LUA.visible = false; return
  const { U, lua, venus, D } = LUA.userData, t = NOITE.tarde.value * (1 - NOITE.noite.value) * (1 - CLIMA.chuva.value); U.forca.value = suave(.35, .9, t); LUA.visible = t > .3; if (!LUA.visible) return
  const [lx, ly, lz] = NOITE.luaP.value, tk = TEMPO_LONGE.tempK.value , az = atan2(lz, lx) + .74 * tk, el = Math.asin(ly) * .8 + .20 * tk, v = new THREE.Vector3() // no lugar da lua do jogo (a mesma em que ela brilha de noite), so um pouco mais baixa
  lua.position.copy(cam.position).addScaledVector(dir(az, el, v), D); lua.quaternion.copy(cam.quaternion); lua.scale.setScalar(grande); venus.scale.setScalar(grande)
  venus.position.copy(cam.position).addScaledVector(dir(az + 6 * PI / 180, el + 6 * PI / 180, v), D); venus.quaternion.copy(cam.quaternion) }

// fios: paus finos juntos numa malha so (tinta 'obra')
class Kit { constructor() { this.P = []; this.N = []; this.C = []; this.I = [] }
  pau(a, b, r, cor) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), t = d.map(k => k / l), s0 = abs(t[1]) < .95 ? [0, 1, 0] : [1, 0, 0], u = nrm(cruz(t, s0)), v = cruz(t, u), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let k = 0; k < 4; k++) { const [i0, j0] = R[k], [i1, j1] = R[(k + 1) % 4], o = this.P.length / 3, nn = nrm([u[0] * (i0 + i1) + v[0] * (j0 + j1), u[1] * (i0 + i1) + v[1] * (j0 + j1), u[2] * (i0 + i1) + v[2] * (j0 + j1)])
      for (const [p, i, j] of [[a, i0, j0], [a, i1, j1], [b, i1, j1], [b, i0, j0]]) { this.P.push(p[0] + (u[0] * i + v[0] * j) * r, p[1] + (u[1] * i + v[1] * j) * r, p[2] + (u[2] * i + v[2] * j) * r); this.N.push(...nn); this.C.push(...cor) } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3) } }
  // uma chapada: base larga, topo plano um pouco menor, beiradas recortadas
  chapada([x, y, z], giro, L, W, H, cor) { const n = 12, c = cos(giro), s = sin(giro), base = [], topo = []
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = 1 + .12 * ruido(i * 1.3 + x * .01, z * .01), u = cos(a) * L / 2 * k, w = sin(a) * W / 2 * k; base.push([x + c * u - s * w, y, z + s * u + c * w]); const t = .72 + .08 * ruido(i, x * .02); topo.push([x + c * u * t - s * w * t, y + H * (.92 + .08 * ruido(i * 2.1, 7)), z + s * u * t + c * w * t]) }
    const tri = (a, b, d) => { let nn = nrm(cruz([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])); const g = [(a[0] + b[0] + d[0]) / 3 - x, (a[1] + b[1] + d[1]) / 3 - y - H * .45, (a[2] + b[2] + d[2]) / 3 - z]; if (nn[0] * g[0] + nn[1] * g[1] + nn[2] * g[2] < 0) { [b, d] = [d, b]; nn = nn.map(k => -k) } /* sempre virado para fora */ const o = this.P.length / 3; for (const p of [a, b, d]) { this.P.push(...p); this.N.push(...nn); this.C.push(...cor) } this.I.push(o, o + 1, o + 2) }
    let cy = 0; for (const p of topo) cy += p[1] / n; const meio = [x, cy, z]
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(base[i], topo[j], topo[i]); tri(base[i], base[j], topo[j]); tri(meio, topo[i], topo[j]) } }
  malha(nome) { if (!this.I.length) return null; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); G.setAttribute('cor', new THREE.Float32BufferAttribute(this.C, 3)); G.setIndex(this.I); G.computeBoundingSphere()
    const o = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial(), 1); o.setMatrixAt(0, new THREE.Matrix4()); o.computeBoundingSphere(); o.userData.tinta = 'obra'; o.userData.tris = this.I.length / 3; o.name = nome; return o } }
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = v => { const l = hypot(...v) || 1; return v.map(k => k / l) }

// a placa do outdoor: texto inventado, sem marca, pintado num quadro e posto na face em branco do outdoor do pacote. Quatro cantos: baixo esq, baixo dir, cima dir, cima esq
function placa(a, b, c, d, l1, l2, fundo, letra) {
  const larg = hypot(b[0] - a[0], b[2] - a[2]), alto = d[1] - a[1], cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * alto / larg); const g = cv.getContext('2d'); g.fillStyle = fundo; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = letra; g.textAlign = 'center'; g.textBaseline = 'middle'
  const H = cv.height; g.font = `600 ${Math.round(H * .30)}px Jost, sans-serif`; let w = g.measureText(l1).width; if (w > cv.width * .9) g.font = `600 ${Math.round(H * .30 * cv.width * .9 / w)}px Jost, sans-serif`; g.fillText(l1, cv.width / 2, H * .40)
  g.font = `500 ${Math.round(H * .14)}px Jost, sans-serif`; w = g.measureText(l2).width; if (w > cv.width * .9) g.font = `500 ${Math.round(H * .14 * cv.width * .9 / w)}px Jost, sans-serif`; g.fillText(l2, cv.width / 2, H * .74); g.fillRect(cv.width * .1, H * .58, cv.width * .8, H * .015)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); G.setIndex([0, 1, 2, 0, 2, 3]); G.computeVertexNormals(); G.computeBoundingSphere()
  const o = new THREE.Mesh(G, new THREE.MeshBasicMaterial()); o.userData = { tinta: 'placa', t, tris: 2 }; o.name = 'outdoor-placa'; return o
}

// O mesmo aviao amarelo da Rodovia (vivos.js), que e o tipo que voa baixo de verdade. Quando quem a camera segue passa o arco, ele vem da direita, por cima da caatinga,
export function aviaoDoSertao(e, ter) {
  const GR = 1.4, corpo = peca('cmelak', 1, {}, GR), helice = peca('cmelakH', 1, {}, GR), eixo = [1.93, 2.02, 0].map(x => x * GR), sombra = sombraDeAviao(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
  { const g = corpo.geometry, n = g.attributes.normal, c = g.attributes.cor; for (let i = 0; i < c.count; i++) if (n.getY(i) < -.2 && c.getX(i) > .85 && c.getZ(i) < .3) c.setXYZ(i, .999, .77, .20) } // a barriga clara, como na Rodovia
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), F = new THREE.Vector3(), U = new THREE.Vector3(), Lt = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0)
  const cruza = e.em(SERTAO.arco + 250), VEL = 46, ANTES = 260, DEPOIS = 420; let t = -1, ja = false, giro = 0
  const sai = () => { corpo.setMatrixAt(0, ZERO); helice.setMatrixAt(0, ZERO); corpo.instanceMatrix.needsUpdate = helice.instanceMatrix.needsUpdate = true; sombra.some() }; sai()
  // o caminho: atravessa a estrada na diagonal, andando um pouco no mesmo sentido de quem corre. d = metros do ponto de cruzar
  const onde = d => { const tx = e.tx[cruza], tz = e.tz[cruza], nx = -tz, nz = tx, a = -.86, b = .5, dx = nx * a + tx * b, dz = nz * a + tz * b, cur = .00055 * max(0, d) ** 2 /* depois de cruzar ele vai abrindo para a esquerda */; return { x: e.x[cruza] + dx * d + nx * -cur, z: e.z[cruza] + dz * d + nz * -cur, y: e.y[cruza] + 13.5 + .00018 * d * d + .045 * max(0, d) } }
  return { pecas: [corpo, helice, sombra.grupo],
    anda(dt, c, cam, noite = 0, chuva = 0) { if (!c?.p) return; const m = e.metro(floor(c.p.i))
      if (m < SERTAO.arco - 300 || m > SERTAO.arco + 600) ja = false; if (!ja && t < 0 && m > SERTAO.arco - 60 && m < SERTAO.arco + 10) { ja = true; if (noite < .3 && chuva < .1) t = 0 } // na chuva e de noite ele nao voa
      if (t < 0) return; t += dt; const d = -ANTES + VEL * t; if (d > DEPOIS) { t = -1; sai(); return }
      const p = onde(d), q = onde(d + 2); F.set(q.x - p.x, q.y - p.y, q.z - p.z).normalize(); const rola = .42 * suave(-60, 20, d) * suave(260, 120, d) /* inclina as asas na curva logo depois de cruzar */
      Lt.crossVectors(F, CIMA).normalize(); U.crossVectors(Lt, F).normalize(); U.multiplyScalar(cos(rola)).addScaledVector(Lt, -sin(rola)); Lt.crossVectors(F, U).normalize(); M.makeBasis(F, U, Lt).setPosition(p.x, p.y, p.z)
      corpo.setMatrixAt(0, M); giro += 31 * dt; M2.makeRotationX(giro).setPosition(...eixo); helice.setMatrixAt(0, M2.premultiply(M)); corpo.instanceMatrix.needsUpdate = helice.instanceMatrix.needsUpdate = true
      sombra.poe(e, ter, { x: p.x, y: p.y, z: p.z, tx: F.x / (hypot(F.x, F.z) || 1), tz: F.z / (hypot(F.x, F.z) || 1) }, cos(rola), (1 - noite) * (1 - .8 * chuva)) },
    escolhe() { } }
}
