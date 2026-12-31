// A malha e guardada em ordem: [miudos][carroceria][luzes de longe][rodas de longe]. A distancia so escolhe o trecho desenhado, sem segundo modelo e sem tinta nova:
//   perto  (ate ~26 m): miudos + carroceria; lentes, placa, pneus e rodas sao as pecas de verdade
//   medio  (ate ~80 m): miudos + carroceria + luzes; as rodas giram, uma malha cada
//   longe  (depois):    carroceria + luzes + rodas paradas. Uma malha e a sombra
// As pecas originais saem da cena mas ficam guardadas: a oficina chama desfaz(), mexe nelas, e junta() refaz.
import { THREE, comSombra } from './estudio.js'
import { colaNaTinta, uniformesExtras } from './adesivos.js'
const { abs, tan, min, max, PI, floor } = Math
export const N = 30 // quantos materiais cabem na tabela
const ACRILICO = 14, MIUDO = /cromado|metal|pinca|led/

// ---------- a tinta unica do visual 3D ----------
export function tintaUnica() {
  const T = { cor: { value: new Float32Array(N * 4) }, mat: { value: new Float32Array(N * 4) }, luz: { value: new Float32Array(N * 4) }, sinal: { value: new Float32Array(N * 4) }, lado: { value: new THREE.Vector2(1, 1) }, tipo: { value: new Float32Array(N) }, extras: uniformesExtras() /* acabamento, faixa e adesivo (adesivos.js) */ }
  const m = comSombra(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: .03 })), antes = m.onBeforeCompile; m.userData.unica = T; const C = THREE.ShaderChunk
  m.onBeforeCompile = s => { antes(s); Object.assign(s.uniforms, { uCor: T.cor, uMat: T.mat, uLuz: T.luz, uSin: T.sinal, uLado: T.lado })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 _q;uniform vec4 uCor[${N}],uMat[${N}],uLuz[${N}],uSin[${N}];uniform vec2 uLado;varying vec3 vqC,vqL;varying vec4 vqM;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{int k=int(_q.x+.5);float lw=_q.y>1.5?uLado.y:_q.y>.5?uLado.x:1.;vqC=uCor[k].rgb;vqM=vec4(uMat[k].xyz,uCor[k].w);vqL=uLuz[k].rgb*mix(uLuz[k].w,1.,lw)+uSin[k].rgb*lw;}')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vqC,vqL;varying vec4 vqM;').replace('#include <color_fragment>', 'diffuseColor.rgb=vqC;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vqM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vqM.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vqL;\n#include <emissivemap_fragment>').replace('#include <lights_physical_fragment>', C.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = vqM.z;')).replace('#include <envmap_physical_pars_fragment>', C.envmap_physical_pars_fragment.replaceAll('envMapIntensity', '(envMapIntensity*vqM.w)')); if (m.userData.extra) colaNaTinta(s, T.extras) /* so o carro customizado paga esta conta */ }
  m.customProgramCacheKey = () => m.userData.extra ? 'unica+' : 'unica'; return m }

// a luz de uma lente vista de longe: a media do que a lente desenha de perto (lentes.js)
const AMBAR = [1, .22, .012], NADA = [0, 0, 0]
function luzDe(nome, m, L, S, k) { const e = m.emissive, I = m.emissiveIntensity, u = m.userData, pf = u.pf?.value; let r, g, b, w = 1, s = 0
  if (pf && u.lente) { if (/frente/.test(nome)) { const f = (pf.x * .8 + pf.y * 1.6); r = f; g = f * .72; b = f * .42 } else { const f = pf.x * .40 + pf.y * .80; r = f; g = f * .006; b = f * .002; s = pf.z * .9 } w = u.sl ? u.sl.value.z : 1 }
  else { const G = u.lente ? /^luz_(frente|aux|neblina|rali)/.test(nome) ? .75 : .70 : 1, f = m.isMeshStandardMaterial ? I * G : 0; r = e.r * f; g = e.g * f; b = e.b * f; if (u.sl) w = u.sl.value.z }
  L[k] = r; L[k + 1] = g; L[k + 2] = b; L[k + 3] = w; S[k] = AMBAR[0] * s; S[k + 1] = AMBAR[1] * s; S[k + 2] = AMBAR[2] * s; S[k + 3] = s }

// ---------- a malha ----------
const invertida = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3()
// partes = [{ o, raiz, faixa }]. Devolve a geometria e onde termina cada faixa
function funde(partes, raiz, slotDe, tampa = 0 /* 1 = tampa do farol que sobe: a faixa do capo continua nela */) { partes.sort((a, b) => a.faixa - b.faixa); let nv = 0, ni = 0; for (const { o } of partes) { nv += o.geometry.attributes.position.count; ni += (o.geometry.index || o.geometry.attributes.position).count }
  const P = new Float32Array(nv * 3), D = new Int16Array(nv * 4), A = new Uint8Array(nv * 4), Q = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), fim = [0, 0, 0, 0]; let a = 0, b = 0; raiz.updateWorldMatrix(true, false); invertida.copy(raiz.matrixWorld).invert()
  for (const { o, faixa } of partes) { o.updateWorldMatrix(true, false); M.multiplyMatrices(invertida, o.matrixWorld); nm.getNormalMatrix(M); const troca = M.determinant() < 0, g = o.geometry, p = g.attributes.position, n = g.attributes.normal, ao = g.attributes._ao, ld = g.attributes._ld, k = slotDe(o.userData.tinta || o.userData.m0), x = g.index, c = x ? x.count : p.count
    for (let i = 0; i < p.count; i++) { const j = a + i; v.fromBufferAttribute(p, i).applyMatrix4(M); P[j * 3] = v.x; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); D[j * 4] = v.x * 32767; D[j * 4 + 1] = v.y * 32767; D[j * 4 + 2] = v.z * 32767; A[j * 4] = ao ? min(1, max(0, ao.getX(i))) * 255 + .5 : 255; A[j * 4 + 1] = ao ? 255 : 0 /* peca sem sombreamento gravado: o Colorido pinta mais escura, como sempre foi */; const l = ld ? ld.getX(i) : 0; Q[j * 4] = k; Q[j * 4 + 1] = l > 0 ? 1 : l < 0 ? 2 : 0; Q[j * 4 + 2] = tampa }
    for (let i = 0; i < c; i += 3) { const q = d => a + (x ? x.getX(i + d) : i + d); I[b + i] = q(0); I[b + i + 1] = q(troca ? 2 : 1); I[b + i + 2] = q(troca ? 1 : 2) } a += p.count; b += c; for (let f = faixa; f < 4; f++) fim[f] = b }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); G.setAttribute('_ao', new THREE.BufferAttribute(A, 4, true)); G.setAttribute('_q', new THREE.BufferAttribute(Q, 4)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); return { G, fim } }

function gruda(L, raiz) { const nomes = Object.keys(L[0].geometry.attributes).filter(n => L.every(o => o.geometry.attributes[n])); let nv = 0, ni = 0; for (const o of L) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count } const G = new THREE.BufferGeometry(), I = new Uint32Array(ni), X = Object.fromEntries(nomes.map(n => [n, new Float32Array(nv * L[0].geometry.attributes[n].itemSize)])); let a = 0, b = 0; raiz.updateWorldMatrix(true, false); invertida.copy(raiz.matrixWorld).invert()
  for (const o of L) { o.updateWorldMatrix(true, false); M.multiplyMatrices(invertida, o.matrixWorld); nm.getNormalMatrix(M); const troca = M.determinant() < 0, g = o.geometry, c = g.attributes.position.count, x = g.index, t = x ? x.count : c; for (const n of nomes) { const A = g.attributes[n], z = A.itemSize; for (let i = 0; i < c; i++) if (n === 'position' || n === 'normal') { v.fromBufferAttribute(A, i); n === 'position' ? v.applyMatrix4(M) : v.applyMatrix3(nm).normalize(); v.toArray(X[n], (a + i) * 3) } else for (let q = 0; q < z; q++) X[n][(a + i) * z + q] = A.getComponent(i, q) }
    for (let i = 0; i < t; i += 3) { const q = d => a + (x ? x.getX(i + d) : i + d); I[b + i] = q(0); I[b + i + 1] = q(troca ? 2 : 1); I[b + i + 2] = q(troca ? 1 : 2) } a += c; b += t }
  for (const n of nomes) G.setAttribute(n, new THREE.BufferAttribute(X[n], L[0].geometry.attributes[n].itemSize)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); return G }

const desenhavel = o => o.isMesh && o.visible && !o.isSprite && o.geometry.attributes.normal
// recolhe as malhas visiveis debaixo de um no, sem entrar em `fora`
const recolhe = (no, fora, L = []) => { if (fora.includes(no)) return L; if (!no.visible) return L; if (desenhavel(no)) L.push(no); for (const f of no.children) recolhe(f, fora, L); return L }

export function junta(K, mats) {
  desfaz(K); K.posto.traverse(o => { if (o.isMesh) o.userData.m0 ??= o.userData.tinta || o.material }); const u = mats.unica, lat = K.corpo.getObjectByName('lataria'); if (!u || !lat) return; const T = u.userData.unica, nomes = new Map(Object.entries(mats).map(([n, m]) => [m, n])), slots = [], slotDe = m => { let k = slots.findIndex(s => s.m === m); if (k < 0) { k = slots.length; if (k >= N) return N - 1; slots.push({ m, nome: nomes.get(m) || 'preto', foto: !!m.map }) } return k }
  // tudo na posicao de repouso enquanto junta
  const volta = [K.corpo, ...K.rodas, ...K.rodas.map(r => r.children[0]), ...(K.caixa ? [K.caixa] : [])].map(o => [o, o.position.clone(), o.rotation.clone()]); K.corpo.position.set(0, 0, 0); K.corpo.rotation.set(0, 0, 0); for (const r of K.rodas) { r.position.y = r.userData.y0 ?? r.position.y; r.rotation.y = 0; r.children[0].rotation.z = 0 }; K.posto.updateMatrixWorld(true)
  const J = K.junto = { novas: [], tiradas: [], lentes: [], pneus: [], pincas: [], rodas: [], slots, nivel: -1 }, nova = (G, tinta, pai, nome) => { const o = new THREE.Mesh(G, tinta); o.name = nome; o.userData = { junto: true, tinta }; pai.add(o); J.novas.push(o); return o }, tira = o => { J.tiradas.push([o, o.parent]) }
  const de = o => o.userData.tinta || o.userData.m0 /* a tinta de verdade: no Colorido o material da peca e outro */, separado = m => m.userData.lente || m.userData.sl || m.map || m.transparent, faixaDe = m => m.userData.lente === ACRILICO || m.transparent ? -1 : separado(m) ? 2 : MIUDO.test(nomes.get(m) || '') ? 0 : 1
  const corpo = recolhe(lat, K.caixa ? [K.caixa] : []).filter(o => !/^(chama|rastro)/.test(o.name)), rodas = K.rodas.map(r => recolhe(r, []).filter(o => de(o) !== mats.borrao))
  const partes = corpo.map(o => ({ o, faixa: faixaDe(de(o)) })).filter(p => p.faixa >= 0); for (const L of rodas) for (const o of L) if (de(o) !== mats.r_pinca) partes.push({ o, faixa: 3 })
  { const { G, fim } = funde(partes, lat, slotDe); J.corpo = nova(G, u, lat, 'junto corpo'); J.fim = fim }
  if (K.caixa) { const L = recolhe(K.caixa, []); const { G, fim } = funde(L.map(o => ({ o, faixa: faixaDe(de(o)) })).filter(p => p.faixa >= 0), K.caixa, slotDe, 1); J.caixa = nova(G, u, K.caixa, 'junto caixa'); J.fimCaixa = fim; lentes(L, K.caixa) }
  lentes(corpo, lat)
  K.rodas.forEach((r, i) => { const gira = r.children[0], L = rodas[i], roda = L.filter(o => { for (let p = o; p && p !== r; p = p.parent) if (p === gira) return true; return false }), preso = L.filter(o => !roda.includes(o)); if (roda.length) { const { G, fim } = funde(roda.map(o => ({ o, faixa: separado(de(o)) || de(o) === mats.r_pneu ? 2 : 1 })), gira, slotDe); J.rodas.push({ o: nova(G, u, gira, 'junto roda ' + roda.map(o => o.name).join(' ')), fim, no: r }); for (const o of roda) if (separado(de(o)) || de(o) === mats.r_pneu) J.pneus.push(o); else tira(o) }
    if (preso.length) { const { G } = funde(preso.map(o => ({ o, faixa: 1 })), r, slotDe); J.pincas.push(nova(G, u, r, 'junto pinca')); for (const o of preso) tira(o) } })
  for (const o of corpo) if (!separado(de(o))) tira(o); if (K.caixa) for (const o of recolhe(K.caixa, [])) if (!o.userData.junto && !separado(de(o))) tira(o)
  for (const [o] of J.tiradas) o.removeFromParent(); for (const [o, p, r] of volta) { o.position.copy(p); o.rotation.copy(r) }
  // lentes de verdade, uma malha por tinta; ponta: 1 so na frente, -1 so atras, 0 as duas
  function lentes(L, raiz) { const por = new Map(); for (const o of L) if (separado(de(o))) por.has(de(o)) ? por.get(de(o)).push(o) : por.set(de(o), [o]); for (const [m, G] of por) { let o = G[0]; if (G.length > 1) { o = nova(gruda(G, raiz), m, raiz, 'junto ' + nomes.get(m)); for (const x of G) tira(x) } o.updateWorldMatrix(true, false); M.multiplyMatrices(invertida.copy(lat.matrixWorld).invert(), o.matrixWorld); const p = o.geometry.attributes.position; let a = 1e9, b = -1e9; for (let i = 0; i < p.count; i++) { const x = v.fromBufferAttribute(p, i).applyMatrix4(M).x; a = min(a, x); b = max(b, x) } J.lentes.push({ o, ponta: a > 1.1 ? 1 : b < -1.1 ? -1 : 0 }) } }
  for (let i = 0; i < slots.length; i++) { const { m, nome } = slots[i]; T.tipo.value[i] = m.userData.lente ? 6 : /pneu/.test(nome) ? 5 : /vidro|fume|espelho/.test(nome) ? 2 : /^luz_|led|miolo|lente|pisca/.test(nome) ? 3 : /pintura/.test(nome) ? 0 : /roda|cromado|metal|prata|disco|filete|aro/.test(nome) ? 4 : 1; m.userData.ceu0 ??= m.envMapIntensity }
  J.corpo.geometry.setDrawRange(0, J.fim[1]); if (J.caixa) J.caixa.geometry.setDrawRange(0, J.fimCaixa[1]); for (const r of J.rodas) r.o.geometry.setDrawRange(0, r.fim[1])
}
export function desfaz(K) { const J = K.junto; if (!J) return; for (const o of J.novas) { o.removeFromParent(); o.geometry.dispose() } for (const [o, pai] of J.tiradas) pai.add(o); for (const { o } of J.lentes) o.visible = true; for (const o of J.pneus) o.visible = true; for (const r of J.rodas) r.no.visible = true; for (const r of K.rodas) if (r.userData.borrao) r.userData.borrao.layers.mask = 1; K.junto = null }

// a face da roda (raios, pinca, veu do giro) so aparece para quem esta do lado de fora dela. De tras do carro nenhuma das quatro aparece
const porFora = (K, i) => { const r = K.rodas[i], a = r.rotation.y, s = i % 2 ? -1 : 1; return s * ((v.x - r.position.x) * Math.sin(a) + (v.z - r.position.z) * Math.cos(a)) > 0 }
// a cada quadro, so para carro a vista: escolhe o trecho e atualiza a tabela de cores e luzes
// o carro que a camera segue (jogo.js poe a cada quadro) e, para os rivais, onde o trecho medio comeca: [volta para o perto abaixo de, vai para o medio acima de] (m). A folga entre os dois e para nao piscar na divisa
export const FOCO = { K: null }, RIVAL_MEDIO = [13, 17]
export function escolheCarro(K, mats, cam, estilo) { const J = K.junto; if (!J) return
  K.posto.updateMatrixWorld(); const E = cam.matrixWorld.elements; v.set(E[12], E[13], E[14]); const zoom = tan(cam.fov * PI / 360) / .4663, d = v.distanceTo(K.posto.position) * zoom; K.posto.worldToLocal(v)
  const era = J.nivel, R_ = K !== FOCO.K , n = d > (era === 2 ? 78 : 84) ? 2 : d > (R_ ? (era >= 1 ? RIVAL_MEDIO[0] : RIVAL_MEDIO[1]) : (era >= 1 ? 25 : 28)) ? 1 : 0; J.nivel = n
  const F = J.fim, trecho = (G, a, b) => { G.drawRange.start = a; G.drawRange.count = b - a }; trecho(J.corpo.geometry, n === 2 ? F[0] : 0, n === 2 ? F[3] : n ? F[2] : F[1]); if (J.caixa) trecho(J.caixa.geometry, 0, n ? J.fimCaixa[2] : J.fimCaixa[1])
  for (const { o, ponta } of J.lentes) o.visible = !n && !(abs(v.z) < 1 && v.x * ponta < 0) /* de tras do carro nao se ve a lente da frente */; for (const o of J.pneus) o.visible = !n; J.pincas.forEach((o, i) => { o.visible = !n && porFora(K, i) }); for (let i = 0; i < K.rodas.length; i++) { const b = K.rodas[i].userData.borrao; if (b) b.layers.mask = !n && porFora(K, i) ? 1 : 0 } /* pela camada, sem mexer no visible: em pausa ninguem o liga de novo */ for (const r of J.rodas) { r.no.visible = n < 2; trecho(r.o.geometry, 0, n ? r.fim[2] : r.fim[1]) }
  const u = mats.unica.userData.unica, C = u.cor.value, A = u.mat.value, L = u.luz.value, S = u.sinal.value; for (let i = 0, k = 0; i < J.slots.length; i++, k += 4) { const { m, nome, foto } = J.slots[i], c = m.color, q = foto ? .55 : 1; C[k] = c.r * q; C[k + 1] = c.g * q; C[k + 2] = c.b * q; C[k + 3] = m.userData.ceu0; A[k] = m.roughness; A[k + 1] = m.metalness; A[k + 2] = m.clearcoat || 0; A[k + 3] = m.emissiveIntensity * .45; luzDe(nome, m, L, S, k) }
  { const s = mats.r_pisca.userData.sl?.value; if (s) u.lado.value.set(s.x, s.y); else u.lado.value.set(1, 1) } }
// O CENARIO: pecas paradas da mesma tinta (tunel, cimento) que estao no mesmo quarteirao viram uma so. A placa com letra fica como esta: cada uma tem a propria imagem
export function agrupa(g, lado = 220) { const por = new Map(); for (const o of [...g.children]) { const { tinta, t } = o.userData; if (!o.isMesh || o.isInstancedMesh || t || tinta !== 'tunel' && tinta !== 'cimento') continue; const c = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere), k = [tinta, floor(c.center.x / lado), floor(c.center.z / lado), Object.keys(o.geometry.attributes).sort(), o.renderOrder].join(); por.has(k) || por.set(k, []); por.get(k).push(o) }
  for (const L of por.values()) { if (L.length < 2) continue; const G = gruda(L, g), o = new THREE.Mesh(G, L[0].material); o.renderOrder = L[0].renderOrder; Object.assign(o.userData, L[0].userData); o.name = L[0].name; for (const x of L) { x.removeFromParent(); x.geometry.dispose() } g.add(o) } }
