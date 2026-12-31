// Cada peca vira uma lista de pontos com a cor de cada ponto (a cor do material vezes a cor do vertice, como no arquivo), para o jogo desenhar com a mesma luz das pecas de obra.
// Peca de dois lados (doubleSided) ganha os triangulos do avesso, para ser vista igual por tras. O paredao e o arco guardam a textura (o atlas 256 do pacote, Nearest).
import { THREE } from './estudio.js'
import { GLTFLoader } from './lib/GLTFLoader.js'
export const PEDRA_MAPA = { value: null }, BARRO_MAPA = { value: null } // as duas texturas do pacote; os dois visuais (arte.js e mundo.js) leem daqui
export const PEDRA_VERT = 'attribute vec3 cor;varying vec3 w,n,tom;varying vec2 u;void main(){tom=cor;u=uv;vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}' // o paredao e o arco: a peca de obra com a textura
const srgb = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055
const ARQ = ['carnauba', 'mandacaru', 'xique-xique', 'arvore-seca', 'juazeiro', 'arbusto-seco', 'roseta', 'capim-seco', 'pedras', 'paredao', 'arco', 'coluna-pedra', 'margem', 'garca', 'catavento'].map(n => ['sertao-' + n, n]).concat([['cenario-poste', 'poste'], ['cenario-torre', 'torre'], ['cenario-outdoor', 'outdoor']])
const SO_FRENTE = new Set(['paredao']) // o modulo do paredao so e visto de frente: nao precisa do avesso
// junta as malhas de um no (e dos filhos) numa peca so, no espaco do no 'raiz' (que fica na origem)
export function achata(raiz, nome, pula = () => false, porNome = null) { const P = [], N = [], C = [], U = [], I = [], p = new THREE.Vector3(), nm = new THREE.Matrix3(), cv = new THREE.Color(); let comUV = false
  raiz.updateMatrixWorld(true); const volta = new THREE.Matrix4().copy(raiz.matrixWorld).invert()
  raiz.traverse(o => { if (!o.isMesh || pula(o)) return; const M = new THREE.Matrix4().multiplyMatrices(volta, o.matrixWorld); nm.getNormalMatrix(M); const g = o.geometry, ps = g.attributes.position, ns = g.attributes.normal, cs = g.attributes.color, uv = g.attributes.uv, m = o.material, e = m.emissive, acende = e && (e.r + e.g + e.b) > .01, b = P.length / 3
    if (uv) comUV = true
    for (let i = 0; i < ps.count; i++) { p.fromBufferAttribute(ps, i).applyMatrix4(M); P.push(p.x, p.y, p.z); p.fromBufferAttribute(ns, i).applyMatrix3(nm).normalize(); N.push(p.x, p.y, p.z); U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
      if (porNome?.[m.name]) C.push(...porNome[m.name]) ; else if (acende) C.push(1 + srgb(e.r), 1 + srgb(e.g), 1 + srgb(e.b)) /* acima de 1 = brilha sozinho (lampada do poste) */; else { cv.copy(m.color); if (cs) cv.multiply(new THREE.Color(cs.getX(i), cs.getY(i), cs.getZ(i))); if (m.transparent && m.opacity < 1) cv.multiplyScalar(m.opacity) /* vidro: a cor que ele mostra sobre o escuro de dentro (o jogo desenha opaco) */; C.push(srgb(cv.r), srgb(cv.g), srgb(cv.b)) } }
    const ix = g.index, n = ix ? ix.count : ps.count, t = []; for (let i = 0; i < n; i++) t.push(b + (ix ? ix.getX(i) : i)); I.push(...t)
    if (m.side === THREE.DoubleSide && !SO_FRENTE.has(nome)) { const b2 = P.length / 3; for (let i = b * 3; i < b2 * 3; i++) { P.push(P[i]); N.push(-N[i]); C.push(C[i]) } for (let i = b * 2; i < b2 * 2; i++) U.push(U[i]); for (let i = 0; i < t.length; i += 3) I.push(t[i] - b + b2, t[i + 2] - b + b2, t[i + 1] - b + b2) } })
  const caixa = new THREE.Box3(); for (let i = 0; i < P.length; i += 3) caixa.expandByPoint(p.set(P[i], P[i + 1], P[i + 2]))
  return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), U: comUV ? new Float32Array(U) : null, I, caixa, tris: I.length / 3 } }
let pronto = null; export let PECAS = null
// busca uma vez so. Se a rede falhar, devolve null: a pista abre sem o cenario e tenta de novo na proxima vez
export const carregaSertao = () => pronto ||= Promise.all(ARQ.map(([a]) => new GLTFLoader().loadAsync('sertao/' + a + '.glb')).concat([new THREE.TextureLoader().loadAsync('sertao/barro-rachado-512.jpg')])).then(L => { const barro = L.pop(), K = {}
  L.forEach((g, j) => { const nome = ARQ[j][1], cena = g.scene
    if (nome === 'pedras') cena.children.forEach(o => { o.position.set(0, 0, 0); K[o.name.replace('_', '')] = achata(o, nome) }) // pedra1 .. pedra6: a posicao de cada no era so a vitrine do pacote
    else if (nome === 'catavento') { const roda = cena.getObjectByName('roda'); K.catavento = achata(cena, nome, o => { for (let a = o; a; a = a.parent) if (a === roda) return true; return false }); K.roda = achata(roda, 'roda'); K.roda.eixo = roda.position.clone() }
    else if (nome === 'outdoor') { K.outdoor = achata(cena, nome); const f = cena.getObjectByName('face_em_branco'); K.outdoor.face = new THREE.Box3().setFromObject(f) }
    else K[nome] = achata(cena, nome)
    if (!PEDRA_MAPA.value) cena.traverse(o => { if (o.material?.map) { const t = o.material.map; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace /* o jogo pinta em sRGB direto */; t.needsUpdate = true; PEDRA_MAPA.value = t } }) })
  barro.wrapS = barro.wrapT = THREE.RepeatWrapping; barro.colorSpace = THREE.NoColorSpace; barro.anisotropy = 4; barro.needsUpdate = true; BARRO_MAPA.value = barro
  if (!PEDRA_MAPA.value || Object.keys(K).length < 22) throw Error('sertao incompleto'); return PECAS = K }).catch(er => { console.warn('sertao', er); pronto = null; return null })
