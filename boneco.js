// Quem decide para onde ele vai e ape.js; aqui so a malha, a tinta de cada visual, a sombra no chao e a mistura dos passos.
import { THREE, comSombra } from './estudio.js'
import { GLTFLoader } from './lib/GLTFLoader.js'
import { CLIMA } from './mundo.js'
import { SOL, lim, suave } from './estrada.js'
const { min, max, sin, cos, exp, PI } = Math
export const PASSADA = { andar: 1.8, correr: 2.68 } // metros que cada ciclo cobre com o pe firme no chao (medido no modelo)
const VERT = `#include <common>
#include <skinning_pars_vertex>
varying vec3 w,n;varying vec2 u_;void main(){u_=uv;vec3 objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 transformed=position;
#include <skinning_vertex>
vec4 q=modelMatrix*vec4(transformed,1.);w=q.xyz;n=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*q;}`
// a mesma conta das obras da pista, com a cor vindo da foto do modelo
const TINTA = `varying vec3 w,n;varying vec2 u_;uniform sampler2D foto;uniform float claro;void main(){vec3 tom=pow(texture(foto,u_).rgb,vec3(1./2.2)),m=normalize(n);float v=max(dot(m,sol),0.)*.75*mix(.25,1.,claro)+m.y*.18+.22;v=mix(v,.45+m.y*.15,chuva);vec3 c=tom*mix(vec3(.80,.77,.88),vec3(1.),dg(.34,v))*mix(1.,1.06,dg(.72,v));o0=vec4(noAr(nublado(c),w),1.);}`
// a sombra: uma capsula que sai dos pes para o lado contrario do sol; sem sol, vira uma mancha redonda. n = quantas numa peca so (a gente do mirante divide uma)
const LONGO = new THREE.Vector2(-SOL[0], -SOL[2]).normalize()
function fazSombra(n = 0) {
  const US = { rumo: { value: new THREE.Vector2() }, forca: { value: .5 } }, g = new THREE.PlaneGeometry(4.4, 4.4).rotateX(-PI / 2), t = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: US, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*${n ? 'instanceMatrix*' : ''}vec4(position,1.);}`, fragmentShader: 'precision highp float;layout(location=0) out vec4 o;varying vec2 p;uniform vec2 rumo;uniform float forca;void main(){float l=max(dot(rumo,rumo),1e-4),t=clamp(dot(p,rumo)/l,0.,1.),d=length(p-rumo*t),r=mix(.25,.20,t);o=vec4(.05,.06,.14,forca*(1.-smoothstep(r-.05,r+.10,d))*(1.-.25*t));}' })
  const m = n ? new THREE.InstancedMesh(g, t, n) : new THREE.Mesh(g, t); m.renderOrder = 1; m.frustumCulled = false; if (n) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  return { m, luz(luz, senta = 0) { const sol = (1 - CLIMA.chuva.value) * (1 - CLIMA.noite.value) * luz; US.rumo.value.copy(LONGO).multiplyScalar(1.35 * suave(.2, .7, sol)); US.forca.value = (.30 + .24 * sol) * (1 - .8 * senta) } } }
const GESTOS = ['acenar', 'apontar', 'torcer', 'comemorar'], EM_PE = new THREE.Vector3(0, 1, 0)
// um = false: faz parte de um grupo (a sombra e o contorno sao do grupo, e nao dela)
export async function trazBoneco(arte, url = 'boneco.glb', um = true) {
  const g = await new GLTFLoader().loadAsync(url), posto = new THREE.Group(), dentro = g.scene, mix_ = new THREE.AnimationMixer(dentro), claro = { value: 1 }; let malha = null
  dentro.traverse(o => { if (o.isSkinnedMesh) malha = o }); malha.frustumCulled = false; const foto = malha.material.map, geo = malha.geometry; geo.setAttribute('_ao', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1), 1))
  const real = malha.material = comSombra(new THREE.MeshStandardMaterial({ map: foto, roughness: .85, metalness: 0 })); arte.gente(malha, M => M(VERT, TINTA, {}, { foto: { value: foto }, claro }))
  const sombra = um ? fazSombra() : null; if (sombra) posto.add(sombra.m); posto.add(dentro); posto.visible = false
  const A = Object.fromEntries(g.animations.map(c => { const a = mix_.clipAction(c); a.play(); a.setEffectiveWeight(0); return [c.name, a] })), peso = { parado: 1, andar: 0, correr: 0, sentar: 0, pular: 0, acenar: 0, apontar: 0, torcer: 0, comemorar: 0 }, alvo = { ...peso }, cabeca = dentro.getObjectByName('Cabeca'), reta = cabeca.quaternion.clone(), Qp = new THREE.Quaternion(), eixo = new THREE.Vector3(); let fase = 0, tempo = um ? 0 : Math.random() * 3
  const recorte = { get visible() { return posto.visible }, matrixWorld: new THREE.Matrix4() }, E = new THREE.Vector3(.19, .9, .45), Q = new THREE.Quaternion(); if (um) arte.recorta(recorte)
  return { posto, mats: { boneco: real }, malha,
    // v = m/s; senta = 0 em pe, 1 encolhido (saindo do carro); pulo = 0..1 de quanto do salto ja passou (ou nada)
    // gesto = nome do gesto, gt = segundos desde que comecou; olha = quanto a cabeca vira para a direita do corpo (rad)
    anda(dt, { x, y, z, h, v, senta = 0, pulo = null, luz = 1, gesto = '', gt = 0, olha = 0 }) {
      posto.position.set(x, y, z); dentro.rotation.y = PI / 2 - h; tempo += dt
      const corre = suave(2.3, 3.7, v), mexe = suave(.05, .7, v), _ = 0; for (const k in alvo) alvo[k] = 0; alvo.parado = 1 - mexe; alvo.andar = mexe * (1 - corre); alvo.correr = mexe * corre; if (gesto) { alvo.parado = alvo.andar = alvo.correr = 0; alvo[gesto] = 1 } if (senta > 0) { for (const k in alvo) alvo[k] *= 1 - senta; alvo.sentar = senta } if (pulo !== null) { for (const k in alvo) alvo[k] *= .1; alvo.pular = .9 }
      const k_ = 1 - exp(-dt * 11); for (const k in peso) { peso[k] += (alvo[k] - peso[k]) * (senta > 0 ? 1 : k_); A[k].setEffectiveWeight(peso[k] < .004 ? 0 : peso[k]) }
      fase = (fase + dt * v / (PASSADA.andar + (PASSADA.correr - PASSADA.andar) * corre)) % 1; A.andar.time = fase * A.andar.getClip().duration; A.correr.time = fase * A.correr.getClip().duration; A.parado.time = tempo % A.parado.getClip().duration; A.sentar.time = tempo % A.sentar.getClip().duration; if (pulo !== null) A.pular.time = pulo * A.pular.getClip().duration * .999; for (const k of GESTOS) if (k === gesto) A[k].time = gt % A[k].getClip().duration
      cabeca.quaternion.copy(reta); mix_.update(0); reta.copy(cabeca.quaternion); if (olha) { cabeca.parent.getWorldQuaternion(Qp); eixo.copy(EM_PE).applyQuaternion(Qp.invert()); cabeca.quaternion.premultiply(Qp.setFromAxisAngle(eixo, -olha)) } // o misturador so escreve no osso quando a animacao muda: a cabeca volta ao lugar antes, senao o giro iria somando
      claro.value = luz * (1 - CLIMA.noite.value); sombra?.luz(luz, senta); real.envMapIntensity = .55 + .45 * luz
      recorte.matrixWorld.compose(posto.position, Q, E) },
    get fase() { return fase }, get pesos() { return { ...peso } } }
}
// A GENTE DO MIRANTE: um corpo por pessoa, uma sombra para todas e uma caixa de contorno para o deque inteiro. Quem decide o que elas fazem e gente.js
export async function trazGente(arte, ids) {
  const L = await Promise.all(ids.map(id => trazBoneco(arte, `gente-${id}.glb`, false))), sombra = fazSombra(L.length), M = new THREE.Matrix4(), NADA = new THREE.Matrix4().makeScale(0, 0, 0), X = new THREE.Vector3(), F = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Vector3(9.3, .9, 2.7), falta = L.map(() => 0), caixa = { visible: false, matrixWorld: new THREE.Matrix4() }; let vez = 0; arte.recorta(caixa, true); sombra.m.visible = false
  const some = () => { if (sombra.m.visible) { sombra.m.visible = caixa.visible = false; for (const b of L) b.posto.visible = false } }
  return { L, sombra: sombra.m, some, mostra(dt, G, cam) { const d0 = X.set(...G.meio).distanceTo(cam.position); vez++; if (d0 > 175) return some(); cam.getWorldDirection(F); let n = 0
      G.gente.forEach((p, i) => { const b = L[i]; X.set(p.x, p.y + .9, p.z).sub(cam.position); const d = X.length(), ve = d < 150 && X.dot(F) > d * .15 - 1.2; falta[i] += dt; b.posto.visible = ve; sombra.m.setMatrixAt(i, ve && p.senta < .5 ? M.makeTranslation(p.x, p.y + .012, p.z) : NADA); if (!ve) return; n++
        if (d > 40 && (vez + i) % 2) { b.posto.position.set(p.x, p.y - p.senta * .02, p.z); return } b.anda(falta[i], { x: p.x, y: p.y, z: p.z, h: p.h, v: p.v, senta: p.senta, gesto: p.gesto, gt: p.gt, olha: p.cabeca * G.L }); falta[i] = 0 }) // de longe, a animacao anda quadro sim, quadro nao
      sombra.m.visible = n > 0; if (n) { sombra.m.instanceMatrix.needsUpdate = true; sombra.luz(1) } caixa.visible = n > 0 && d0 < 60; if (caixa.visible) caixa.matrixWorld.compose(X.set(G.meio[0] - Math.sin(G.rumo) * G.L * (G.Q0 + 3.1), G.meio[1] - .02, G.meio[2] + Math.cos(G.rumo) * G.L * (G.Q0 + 3.1)), Q.setFromAxisAngle(EM_PE, -G.rumo), E) } }
}
