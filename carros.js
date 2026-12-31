// OS CARROS NA TELA: as tintas, o pneu e a montagem. Quem e cada carro esta em garagem.js; como ele anda, em direcao.js.
import { THREE, comSombra, carregaCarro, luzesDoCarro } from './estudio.js'
import { sombraDoCarro } from './mundo.js'
import { CARROS, CORES } from './garagem.js'
import { tintaUnica } from './juntos.js'
import { poeAcabamento, PLACA_LIVRE } from './adesivos.js'
import { poeCapa, tintasDeLuz, medeLentes, separa, tintaDaPlaca, poePlaca, poePingo, poeRepetidor, poeAvant, poeMarcas, poeVidro, montaCaixa, acendeLentes, provoca } from './lentes.js'
const { abs, tan, atan, PI } = Math
// Pneu: borracha cinza-escura, sulcos na banda de rodagem, frisos e letras em relevo na lateral. Rodando depressa, letras e gomos viram um borrao, como no olho
const GIRANDO = { value: 0 }; let letras
function textoDoPneu() { if (letras) return letras; const c = document.createElement('canvas'); c.width = 4096; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 4096, 96); x.fillStyle = '#fff'; x.textBaseline = 'middle'
  for (let i = 0; i < 2; i++) { x.font = 'italic 800 84px "Arial Black", Arial, sans-serif'; x.fillText('SERRA SPORT', 60 + i * 2048, 50); x.font = '700 44px Arial, sans-serif'; x.fillText('245/35 ZR20  95Y', 960 + i * 2048, 50); x.fillText('RADIAL TUBELESS', 1480 + i * 2048, 50) }
  letras = new THREE.CanvasTexture(c); letras.wrapS = THREE.RepeatWrapping; letras.anisotropy = 4; return letras }
function pneu(m, r0, z0) { const antes = m.onBeforeCompile, U = { letras: { value: null }, girando: GIRANDO, medida: { value: new THREE.Vector2(r0, z0) } } // r0: onde a lateral encosta na roda; z0: meia largura (o raio do pneu vale 1)
  m.onBeforeCompile = s => { antes(s); U.letras.value = textoDoPneu(); Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPn,vNn;varying float vEsp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPn=position;vNn=objectNormal;vEsp=sign(determinant(mat3(modelMatrix)));')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPn,vNn;varying float vEsp;uniform sampler2D letras;uniform float girando;uniform vec2 medida;\nfloat sulco(float x,float larg){float w=fwidth(x)+1e-5,d=abs(fract(x)-.5);return (1.-smoothstep(larg-w,larg+w,d))*(1.-smoothstep(.25,.7,w));}').replace('#include <color_fragment>', `#include <color_fragment>
      { float r=length(vPn.xy),a=atan(vPn.y,vPn.x)/6.2831853,z=vPn.z/medida.y,lado=(vPn.z>0.?1.:-1.)*sign(vEsp),banda=smoothstep(.45,.75,abs(dot(normalize(vNn).xy,vPn.xy/r)))*smoothstep(.93,.97,r);
        float t=(r-medida.x)/(1.-medida.x);vec3 cor=vec3(1.);
        float frisos=sulco(t*22.,.16)*(smoothstep(.02,.05,t)*(1.-smoothstep(.16,.20,t))+smoothstep(.74,.78,t)*(1.-smoothstep(.90,.94,t)));
        float ombro=sulco(a*96.,.14)*smoothstep(.84,.90,t)*(1.-girando*.9);
        vec2 q=vec2(-a*lado,(t-.28)/.40);float txt=q.y>0.&&q.y<1.?textureGrad(letras,q,vec2(dFdx(vPn.x)+dFdx(vPn.y),0.)*.16,vec2(dFdy(vPn.x)+dFdy(vPn.y),0.)*.16).r:0.;float media=q.y>.15&&q.y<.85?.22:0.;
        cor*=1.-.55*frisos;cor*=1.-.45*ombro;cor+=mix(txt,media,girando)*3.6;
        float canais=sulco(z*2.5+.5,.055),gomos=sulco(a*62.+abs(z)*1.6,.07)*(1.-girando*.85)*smoothstep(.12,.2,abs(z));
        vec3 rod=vec3(1.18,1.16,1.12)*(1.-.80*max(canais,gomos*.8));diffuseColor.rgb*=mix(cor,rod,banda); }`) }
  m.customProgramCacheKey = () => 'pneu'; return m }
const RODA = '#a9adb3', vazia = () => { const t = new THREE.DataTexture(new Uint8Array([160, 163, 168, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t }
export function materiaisDosCarros(id) {
  const M = o => comSombra(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o })), { corRoda = RODA, corDisco = '#7f8388', pneu: [r0, z0] } = CARROS[id] // dos dois lados: chapa fina aparece por dentro tambem
  return { unica: tintaUnica() /* a tinta da malha unica (juntos.js) */,
    r_pintura: comSombra(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: '#b9bcc0', roughness: .32, metalness: .35, clearcoat: 1, clearcoatRoughness: .03 })), r_vidro: M({ color: '#1d2229', roughness: .04, envMapIntensity: .40 }),
    r_pintura_faixa: M({ color: '#eceae4', roughness: .34, metalness: .1 }), // a segunda cor da lataria (o branco da M3): mesma tinta, mas nao muda com a cor escolhida
    r_preto: M({ color: '#25221d', roughness: .28, envMapIntensity: .62 }), r_fosco: M({ color: '#27241f', roughness: .6, envMapIntensity: .75 }), preto: M({ color: '#12110f', roughness: .6, envMapIntensity: .5 }), r_branco: M({ color: '#e6e4de', roughness: .5 }),
    r_cromado: M({ color: '#c9cdd2', roughness: .14, metalness: 1 }), r_metal: M({ color: '#7d8188', roughness: .32, metalness: .9 }), r_roda: M({ color: corRoda, roughness: .28, metalness: .92 }), r_disco: M({ color: corDisco, roughness: .32, metalness: .9 }), r_pinca: M({ color: '#b3120d', roughness: .35 }),
    r_face: M({ color: '#c3c7cc', roughness: .30, metalness: .75 }), r_borda: M({ color: '#dfe2e6', roughness: .14, metalness: .95 }), r_freio: M({ color: '#8b8f95', roughness: .32, metalness: .8 }), r_foto: M({ map: vazia(), alphaTest: .5, roughness: .4, metalness: .2 }), r_foto2: M({ map: vazia(), alphaTest: .5, roughness: .5, metalness: .2 }), // pecas da oficina (rodas.js)
    r_pneu: pneu(M({ color: '#414143', roughness: .82, envMapIntensity: .9 }), r0, z0), borrao: new THREE.MeshStandardMaterial({ color: new THREE.Color(corRoda).multiplyScalar(.10), roughness: 1, metalness: 0, transparent: true, opacity: 0, depthWrite: false }),
    luz_frente: M({ color: '#f4f8ff', roughness: .3, emissive: '#e6efff', emissiveIntensity: 1.3 }), r_led: M({ color: '#f4f7fb', roughness: .2, emissive: '#fff3e2', emissiveIntensity: .9 }), luz_tras: M({ color: '#9d0a09', roughness: .2, envMapIntensity: .5, emissive: '#ff1206', emissiveIntensity: .12 }), r_vermelho: M({ color: '#8f1210', roughness: .3 }), r_pisca: M({ color: '#d9760f', roughness: .3 }), ...(CARROS[id].vidros && tintasDeLuz(CARROS[id])), ...((CARROS[id].placa || PLACA_LIVRE[id]) && { foto_placa: tintaDaPlaca((CARROS[id].placa || PLACA_LIVRE[id]).tipo) }) }
}
export function pinta(mats, id, i) { const acab = mats.r_pintura.userData.acab; if (acab) for (const m of [mats.r_pintura, mats.r_pintura_faixa]) poeAcabamento(m, ''); const [, cor, metal] = CORES[id][i] || CORES[id][0]; mats.r_pintura.color.set(cor); mats.r_pintura.metalness = metal; const baixo = (CORES[id][i] || CORES[id][0])[3]; if (baixo) { mats.r_pintura_faixa.color.set(baixo); mats.r_pintura_faixa.metalness = metal * .6 } if (acab) for (const m of [mats.r_pintura, mats.r_pintura_faixa]) poeAcabamento(m, acab) /* fosco continua fosco na cor nova */ }
// Rodando depressa, um veu escuro amacia os raios. Ele e da cor da roda, mas bem escuro e sem brilho: assim o fundo preto continua preto (com cor clara, a roda virava um prato cinza)
function rodagem(rodas, mats, F) {
  const L = F.eixo * 2, W = F.meia * 2, geo = new THREE.RingGeometry(F.aro[0], F.aro[1], 48)
  rodas.forEach((no, i) => { const b = new THREE.Mesh(geo, mats.borrao), lado = i % 2 ? -1 : 1; b.position.z = lado * F.aro[2]; if (lado < 0) b.rotation.y = PI; b.visible = false; no.children[0].add(b); no.userData.borrao = b })
  return { anda(v) { GIRANDO.value = THREE.MathUtils.smoothstep(abs(v), 3, 12); const q = THREE.MathUtils.smoothstep(abs(v), 3, 11); mats.borrao.opacity = q * .38; for (let i = 0; i < 4; i++) rodas[i].userData.borrao.visible = q > .01 },
    esterca(graus) { const t = tan(graus * PI / 180); for (let i = 2; i < 4; i++) rodas[i].rotation.y = -atan(t / (1 - (i === 2 ? 1 : -1) * W / 2 * t / L)) } }
}
// Carrega um carro e devolve tudo o que o jogo mexe: corpo que balanca, rodas, sombra e luzes. leve = a versao com menos detalhe, para os rivais
export async function monta(id, mats, aoCarregar, leve = false) {
  const F = CARROS[id], [{ carro, rodas }, chao] = await Promise.all([carregaCarro(leve ? id + '-leve.glb' : F.arquivo, mats, aoCarregar), sombraDoCarro(F.chao)]), posto = new THREE.Group(), lataria = carro.getObjectByName('lataria'), corpo = new THREE.Group()
  lataria.parent.add(corpo); corpo.add(lataria); posto.add(carro, chao); chao.position.y = .015; posto.visible = false
  let caixa = null; if (F.vidros) { if (F.pecas) separa(lataria, mats, F.pecas); if (F.placa) poePlaca(lataria, mats, F.placa); if (F.pingo) poePingo(lataria, mats, F.pingo); if (F.vidro) poeVidro(lataria, mats, F.vidro); if (F.capa) poeCapa(lataria, mats, F.capa); if (F.repetidor) poeRepetidor(lataria, mats, F.repetidor); poeMarcas(lataria, mats, F); lataria.traverse(o => { if (o.isMesh && (o.material.userData.lente || o.material.userData.sl)) medeLentes(o) }); if (F.avant) poeAvant(lataria, mats, F.avant); if (F.escamote) caixa = montaCaixa(lataria, F.escamote) }
  const clarao = { value: new THREE.Vector4() }; const fogo = { value: new THREE.Vector4() }, fogoCor = { value: new THREE.Vector3() }, luzPlaca = { value: new THREE.Vector4() }; for (const m of Object.values(mats)) Object.assign(m.userData, { clarao, fogo, fogoCor, luzPlaca })
  let temPisca = null; if (F.xenon || F.rali || F.faixas /* Delta: os dois redondos de dentro sao so farol alto, nao neblina */ || F.discos || F.olhos || F.semNeblina) Object.defineProperty(mats, 'semNeblina', { value: true, configurable: true }); /* em que ponta existe lente de pisca: o R34, por exemplo, so tem na frente */ lataria.updateMatrixWorld(true); { const v = new THREE.Vector3(), volta = lataria.matrixWorld.clone().invert(); lataria.traverse(o => { const pos = F.vidros && o.material === mats.luz_pos /* RX-7: a lente da seta da frente e a da posicao. Sem contar ela, um brilho de reserva aparecia em cima da tampa do farol */; if (!o.isMesh || o.material !== mats.r_pisca && !pos) return; temPisca ||= { frente: false, tras: false }; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(volta); if (v.x > 1.2) temPisca.frente = true; else if (v.x < -1.2 && !pos) temPisca.tras = true } }) }
  if (F.discos || F.rubis) (temPisca ||= {}).frente = true /* a seta da frente e a mesma lente da posicao (luz_pos) */; if (F.aneis || F.faixas) (temPisca ||= {}).tras = true // o pisca de tras e o miolo da lanterna pequena
  let ergue = 0; const novas = F.vidros && ((k, freio, re, dia) => acendeLentes(mats, caixa, k, freio, re, ergue, dia)); novas && novas(0, 0, 0)
  return { id, F, caixa, temPisca, clarao, fogo, fogoCor, luzPlaca, sobeFarol: !!caixa && !F.lampejo, ergue: v => { ergue = v }, provoca: (f, p, morno, ld, ligada) => provoca(mats, F.vidros, temPisca, f, p, !!F.lampejo, morno, ld, ligada), posto, corpo, rodas, chao, rolando: rodagem(rodas, mats, F), luzes: luzesDoCarro(carro, mats, F.brilhos, novas, F.lampejo, temPisca) }
}
