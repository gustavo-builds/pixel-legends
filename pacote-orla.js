// Frente das pecas: +Z (ao contrario dos carros).
import { GLTFLoader } from './lib/GLTFLoader.js'
import { THREE } from './estudio.js'
import { achata } from './pacote-sertao.js'
export const ARQ_ORLA = ['farol', 'casa-do-faroleiro', 'mirante', 'quiosque', 'guarda-sol-cadeiras', 'jangada', 'calcadao-modulo', 'banco', 'poste-orla', 'chuveiro-praia', 'coqueiro-1', 'coqueiro-2', 'coqueiro-3', 'pousada', 'casa-praia']
const JANELA = [3.95, 3.70, 3.40], VITRINE = [3.98, 3.78, 3.45]
const LAMPADA_DE_NOITE = [3.98, 3.9, 3.72] /* acima de 3 = acesa so de noite (mundo.js, tinta obra) */
const NOITE_DA_ORLA = { 'casa-praia': { vidro: JANELA }, pousada: { vidro: JANELA }, 'casa-do-faroleiro': { vidro: JANELA }, quiosque: { amarelo: VITRINE } }
let pronto = null; export let ORLA = null
// o corpo dobrado pelos ossos vira uma malha parada com a cor da foto em cada ponto. Assim a praia inteira desenha com poucos desenhos (vivos.js), sem esqueleto rodando
export const GENTE_IDS = ['homem-cinza', 'homem-vermelho', 'mulher-rosa', 'mulher-roxa', 'mulher-verde'], POSES = [['parado', 0], ['parado', .5], ['andar', .25], ['acenar', .4], ['sentar', .99], ['apontar', .5], ['torcer', .3]]
async function congela(id) { const g = await new GLTFLoader().loadAsync('gente-' + id + '.glb'); let malha = null; g.scene.traverse(o => { if (o.isSkinnedMesh) malha = o }); if (!malha) return null
  const img = malha.material.map?.image, cv = document.createElement('canvas'), T = 64; cv.width = cv.height = T; const cx = cv.getContext('2d', { willReadFrequently: true }); if (img) cx.drawImage(img, 0, 0, T, T); const px = cx.getImageData(0, 0, T, T).data
  const geo = malha.geometry, pos = geo.attributes.position, uv = geo.attributes.uv, ix = geo.index, mix_ = new THREE.AnimationMixer(g.scene), v = new THREE.Vector3(), saida = {}
  const cor = []; for (let i = 0; i < pos.count; i++) { const x = Math.min(T - 1, Math.max(0, Math.floor((uv.getX(i) % 1) * T))), y = Math.min(T - 1, Math.max(0, Math.floor((uv.getY(i) % 1) * T))), k = (y * T + x) * 4; cor.push(px[k] / 255, px[k + 1] / 255, px[k + 2] / 255) }
  for (const [nome, t] of POSES) { const clip = g.animations.find(c => c.name === nome); if (!clip) continue; mix_.stopAllAction(); const a = mix_.clipAction(clip); a.reset().play(); mix_.setTime(t * clip.duration); g.scene.updateMatrixWorld(true); malha.skeleton.update()
    const P = [], C = [], n = ix ? ix.count : pos.count; for (let j = 0; j < n; j++) { const i = ix ? ix.getX(j) : j; v.fromBufferAttribute(pos, i); malha.applyBoneTransform(i, v); v.applyMatrix4(malha.matrixWorld); P.push(v.x, v.y, v.z); C.push(cor[i * 3], cor[i * 3 + 1], cor[i * 3 + 2]) }
    saida[nome + t] = { P: new Float32Array(P), C: new Float32Array(C) } }
  return saida }
export let GENTE = null
// Cada grupo vira uma lista de pontos com a cor de cada material (achata), como as pecas da orla: o grupo parado num desenho so. A bola do futevolei e a pipa ficam a parte, para mexer
export const ARQ_PESSOAS = ['familia-guarda-sol', 'futevolei', 'caminhando-calcadao', 'corrida-bicicleta', 'vendedor-coco', 'conversando', 'tirando-foto', 'pescador', 'pipa']
const MEXE = ['bola', 'pipa']
const carregaPessoas = () => Promise.all(ARQ_PESSOAS.map(n => new GLTFLoader().loadAsync('pessoas/' + n + '.glb').catch(() => null))).then(L => { const K = {}
  L.forEach((g, j) => { if (!g) return; const nome = ARQ_PESSOAS[j], raiz = g.scene, grupo = raiz.children[0], moveis = grupo.children.filter(c => MEXE.includes(c.name.replace(/_\d+$/, ''))) /* a bola e a pipa: filhos diretos do grupo (o grupo da pipa tambem se chama pipa) */
    const dentro = (o, no) => { for (let f = o; f && f !== raiz; f = f.parent) if (f === no) return true; return false }, item = { fixo: achata(raiz, nome, o => moveis.some(no => dentro(o, no))) }
    for (const no of moveis) { raiz.updateMatrixWorld(true); const c = new THREE.Vector3().setFromMatrixPosition(no.matrixWorld), A = achata(raiz, nome, o => !dentro(o, no))
      for (let i = 0; i < A.P.length; i += 3) { A.P[i] -= c.x; A.P[i + 1] -= c.y; A.P[i + 2] -= c.z } A.centro = c; item[no.name.replace(/_\d+$/, '')] = A } K[nome] = item })
  return K })
export const carregaGente = () => Promise.all(GENTE_IDS.map(id => congela(id).catch(() => null))).then(L => GENTE = L.some(Boolean) ? L : null).catch(() => null)
// busca uma vez so. Se a rede falhar, devolve null: a pista abre sem a orla (e com o farol feito de conta) e tenta de novo na proxima vez
export const GENTE_NA_PRAIA = false
export const carregaOrla = () => pronto ||= Promise.all(ARQ_ORLA.map(n => new GLTFLoader().loadAsync('orla/' + n + '.glb')).concat(['submarino', 'cruzeiro', 'cruzeiro-luzes'].map(n => new GLTFLoader().loadAsync('navios/' + n + '.glb').catch(() => null)))).then(async L => { const K = {}; const cl = L.pop(), cr = L.pop(), sub = L.pop(); if (cr && cl) { K.cruzeiro = achata(cr.scene, 'cruzeiro'); K.cruzeiroLuzes = achata(cl.scene, 'cruzeiro-luzes') }  if (sub) K.submarino = achata(sub.scene, 'submarino')
  L.forEach((g, j) => { const nome = ARQ_ORLA[j]; K[nome] = achata(g.scene, nome, undefined, { lampada: LAMPADA_DE_NOITE, ...NOITE_DA_ORLA[nome] }) ; if (nome === 'farol') { let y = 0; g.scene.traverse(o => { if (o.isMesh && o.material.name === 'lampada') { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); y = (b.min.y + b.max.y) / 2 } }); K.farol.lampada = y || 26.9 } })
  K.pessoas = GENTE_NA_PRAIA ? await carregaPessoas() : {} ; return ORLA = K }).catch(er => { console.warn('orla', er); pronto = null; return null })
