// (kernelCAD, CC0, licenca em aereo/jato-kernelcad.txt), usada como veio: so a cor do material e do vertice, como as pecas de obra.
import { THREE } from './estudio.js'
import { GLTFLoader } from './lib/GLTFLoader.js'
import { achata } from './pacote-sertao.js'
export const JATO = { k: null }, HELI = { corpo: null, rotor: null, cauda: null, cRotor: null, cCauda: null }
let pronto = null
export const HELI_NO_JOGO = false
export const carregaJato = () => pronto ||= Promise.all([new GLTFLoader().loadAsync('aereo/cenario-jato.glb'), (HELI_NO_JOGO ? new GLTFLoader().loadAsync('aereo/helicoptero-bell.glb') : Promise.resolve(null))]).then(([g, h]) => { JATO.k = achata(g.scene, 'jato')
  if (h) { const R = h.scene.getObjectByName('Layer0__0_1'), C = h.scene.getObjectByName('Layer0__0_2'), so = o => q => q !== o
  HELI.corpo = achata(h.scene, 'heli', q => q === R || q === C); HELI.rotor = achata(h.scene, 'heli', q => q !== R); HELI.cauda = achata(h.scene, 'heli', q => q !== C); HELI.cRotor = HELI.rotor.caixa.getCenter(new THREE.Vector3()); HELI.cCauda = HELI.cauda.caixa.getCenter(new THREE.Vector3()); HELI.comp = HELI.corpo.caixa.max.x - HELI.corpo.caixa.min.x }
  return JATO.k }).catch(er => { console.warn('jato', er); pronto = null; return null })
// a malha: uma copia, escondida ate a hora (tinta 'obra'). A frente do modelo e -Z
export function malhaDoJato(k = JATO.k) { if (!k) return null; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(k.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(k.N, 3)); G.setAttribute('cor', new THREE.BufferAttribute(k.C, 3)); G.setIndex(k.I)
  const m = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial(), 1); m.userData.tinta = 'obra'; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); m.name = 'jatinho'; return m }
