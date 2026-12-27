// O que todo carro usa: a luz assada no modelo, o carregamento do arquivo e as luzes.
import * as THREE from './lib/three.module.min.js' // a biblioteca 3D mora aqui dentro: se a rede barrar um site de fora, o jogo abre do mesmo jeito
import { GLTFLoader } from './lib/GLTFLoader.js'
import { NOITE, NOITE_GLSL } from './noite.js'
export { THREE }

// Liga a luz assada (atributo _ao) em qualquer material: escurece a luz difusa e os reflexos onde o ponto e tampado
const SEM = { value: new THREE.Vector4() }, SEMCOR = { value: new THREE.Vector3() } // clarao: farol de quem esta colado atras batendo na lataria (direcao de onde vem, forca)
export function comSombra(m) {
  m.onBeforeCompile = s => { s.uniforms.clarao = m.userData.clarao || SEM; s.uniforms.fogo = m.userData.fogo || SEM; s.uniforms.luzPlaca = m.userData.luzPlaca || SEM /* as duas lampadinhas da placa: clareiam o para-choque em volta e somem em meio metro */; s.uniforms.fogoCor = m.userData.fogoCor || SEMCOR /* fogo: a chama do escape (onde esta, forca) clareia a lataria em volta */; Object.assign(s.uniforms, NOITE)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _ao;varying float vAo;varying vec3 vMd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=_ao;vMd=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;varying vec3 vMd;uniform vec4 clarao,fogo,luzPlaca,fioLuz;uniform float ceuF;uniform vec3 fogoCor;\n' + NOITE_GLSL).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(fogo.w>.01){vec3 dF=fogo.xyz-vMd;float lF=length(dF);totalEmissiveRadiance+=(diffuseColor.rgb*.75+.08)*fogoCor*fogo.w*(.25+.75*max(dot(inverseTransformDirection(normal,viewMatrix),dF/max(lF,.01)),0.))/(1.+16.*lF*lF);}if(luzPlaca.w>.01){vec3 dP=luzPlaca.xyz-vMd;float qP=dot(dP,dP);if(qP<1.5)totalEmissiveRadiance+=(diffuseColor.rgb*.85+.02)*vec3(1.,.82,.56)*luzPlaca.w*max(dot(inverseTransformDirection(normal,viewMatrix),dP*inversesqrt(qP)),0.)*mix(.25,1.,smoothstep(-.10,.04,dP.y))/(1.+16.*qP);}if(clarao.w>0.)totalEmissiveRadiance+=(diffuseColor.rgb*.8+.12)*vec3(1.,.90,.70)*clarao.w*smoothstep(.1,.8,dot(inverseTransformDirection(normal,viewMatrix),clarao.xyz));\nlata_=1.;lataN=inverseTransformDirection(normal,viewMatrix);if(fioLuz.w>.004){float nB=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=fioLuz.rgb*fioLuz.w*(smoothstep(.58,.97,nB)*(.30+.70*smoothstep(-.35,.75,lataN.y))*(.35+.65*sqrt(diffuseColor.rgb))+(.09+.06*lataN.y)*(diffuseColor.rgb+.02))*clamp(vAo*1.3,0.,1.);} /* FIO DE LUZ: so a quina que vira de lado para quem olha, mais forte em cima. E um restinho de luz na lataria inteira: a porta, vista de lado, tambem nao some. O carro nunca vira um bloco preto */if(noite>.004)totalEmissiveRadiance=mix(totalEmissiveRadiance,totalEmissiveRadiance+(diffuseColor.rgb*.75+.015)*luzDosCarros(vMd)+(diffuseColor.rgb*.6+.10)*vec3(.17,.21,.31)*luaNaLata(inverseTransformDirection(normal,viewMatrix),normalize(cameraPosition-vMd))*clamp(vAo,0.,1.)*lua,noite);').replace('#include <opaque_fragment>', '{vec2 k=nevoa(vMd);outgoingLight=mix(outgoingLight,mix(vec3(.74,.78,.80)*mix(vec3(1.),vec3(.62,.46,.52),tarde),vec3(.026,.036,.062)*mix(.45,1.,luaB)+vec3(.17,.165,.145)*k.y,noite),k.x);}\n#include <opaque_fragment>').replace('#include <aomap_fragment>', `{
      float ao=clamp(vAo,0.,1.),nv=saturate(dot(geometryNormal,geometryViewDir));vec3 ceuT=ceuF*mix(vec3(1.),vec3(.74,.50,.50),tarde);reflectedLight.indirectDiffuse*=ao*ceuT;
      reflectedLight.indirectSpecular*=ceuT*saturate(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao);
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=ceuT*saturate(pow(nv+ao,exp2(-16.*material.clearcoatRoughness-1.))-1.+ao);
      #endif
    }`) }
  return m
}
// Poe a luz (textura do ceu) na cena e em cada material, para a forca do reflexo de cada um valer
export function acende(cena, mats, luz) { cena.environment = luz; for (const m of Object.values(mats)) { if (!m.envMap) m.needsUpdate = true; m.envMap = luz } }
export async function carregaCarro(url, mats, aoCarregar = () => {}) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ': ' + r.status)
  const partes = [], leitor = r.body.getReader(); let tem = 0; for (;;) { const { done, value } = await leitor.read(); if (done) break; partes.push(value); tem += value.length; aoCarregar(tem) }
  const g = await new GLTFLoader().parseAsync(await new Blob(partes).arrayBuffer(), ''), carro = g.scene
  carro.traverse(o => { if (!o.isMesh) return; const n = o.material.name; if (n.endsWith('_farol') || n === 'luz_frente') o.userData.caixa = true; o.material = mats[n.replace('_farol', '')] || mats.preto })
  return { carro, rodas: ['roda_tras_direita', 'roda_tras_esquerda', 'roda_frente_direita', 'roda_frente_esquerda'].map(n => carro.getObjectByName(n)) }
}
// Farois e lanternas: k vai de 0 (apagado) a 1 (aceso)
let pisca_ = null; const mapaPisca = () => { if (pisca_) return pisca_; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [p, k] of [[0, '255,255,255,1'], [.10, '255,255,255,.85'], [.28, '255,255,255,.30'], [.58, '255,255,255,.07'], [1, '255,255,255,0']] /* brilho macio, sem miolo chapado: com ele virava uma bola */) g.addColorStop(p, `rgba(${k})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return pisca_ = new THREE.CanvasTexture(c) }
export function luzesDoCarro(carro, mats, brilhos, novas, lampada, temPisca) { // novas: carro com lentes de vidro (lentes.js) manda nas proprias luzes
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, a] of [[0, 1], [.10, .55], [.28, .17], [.6, .035], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  const mapa = new THREE.CanvasTexture(c), halos = [], [frente0, led0, tras0] = [mats.luz_frente, mats.r_led, mats.luz_tras].map(m => m.emissiveIntensity)
  for (const [px, py, pz, cor, tam, brasa] of brilhos) for (const s of [1, -1]) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, color: cor, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); h.position.set(px, py, pz * s); h.scale.setScalar(tam); h.visible = false; h.userData.sinal = true /* aparece nos quatro visuais */; carro.parent.add(h); halos.push({ h, dir: new THREE.Vector3(Math.sign(px), .05, s * .30).normalize(), frente: px > 0, brasa }) }
  // pisca-alerta: quem acende e a LENTE (lentes.js, provoca). Aqui nada se desenha por cima dela. Na ponta que nao tem lente de pisca (a traseira do R34; F1 LM, GT40 e Kenmeri inteiros) a propria lanterna fica ambar, com um ponto do tamanho dela
  const piscas = []; let lampejo = 0, alerta = 0, morno = 0, seta = 0; const FRIA = new THREE.Color(mats.luz_rali ? '#ffcf5a' : '#fffbe6'), BRASA = new THREE.Color('#ff7a1c'); const ponto = (farol, x, y, z, s, tam, lente) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapaPisca(), color: farol ? '#fffbe6' : '#ff9a12', depthWrite: false, opacity: 0 })); h.userData.sinal = true; h.position.set(x, y, z * s); h.scale.setScalar(tam); h.visible = false; carro.parent.add(h); piscas.push({ h, s, farol, tam, fraco: lente ? 0 : 1, dir: new THREE.Vector3(Math.sign(x), .05, s * (farol ? .2 : .55)).normalize() }) }
  for (const [px, py, pz, , , brasa] of brilhos) if (!brasa) for (const s of [1, -1]) { const lente = temPisca && (px > 0 ? temPisca.frente : temPisca.tras); ponto(false, px + Math.sign(px) * .06, py, pz + (lente ? .08 : 0), s, .46, lente); if (px > 0) lampada ? ponto(true, lampada[0] + .05, lampada[1], lampada[2], s, .6) : ponto(true, px + .08, py, pz, s, .8) }
  const v = new THREE.Vector3(); let forca = 0, noite = 0, freia = 0, comHalo = 0, tinha = false
  // o ponto do farol: menor e fixo no farol baixo, de noite (carro com lente de vidro ja mostra a lampada); cheio no lampejo do alto. A piscada soma, nunca apaga. Sem luz nenhuma, nada disto e desenhado
  const pontos = cam => { const baixo = novas ? 0 : forca * comHalo * .8, ha = lampejo > 0 || alerta > .02 || baixo > .02; if (!ha && !tinha) return; tinha = ha
    for (const { h, s, dir, farol, tam, fraco } of piscas) { const w = farol ? Math.max(lampejo, baixo) : seta * s < 0 ? 0 : alerta, a = w && w * Math.min(1, Math.max(0, h.parent.worldToLocal(v.copy(cam.position)).sub(h.position).normalize().dot(dir)) * 2.2); h.visible = a * fraco > .02; h.material.opacity = a * fraco; if (farol) { h.scale.setScalar(tam * (lampejo > 0 ? .62 + .63 * Math.min(1, lampejo * 1.6) : .62)); h.material.color.copy(FRIA).lerp(BRASA, lampejo > baixo ? morno : 0) } } }
  return {
    // sem sinal nenhum, nada disto e desenhado
    sinal(f, p, cam, m = 0, ld = 0) { lampejo = f; alerta = p; morno = m; seta = ld; pontos(cam) },
    poe(k, n, freio = 0, re = 0) { noite = n; if (novas) { forca = novas(k, freio, re, n); freia = freio; return } forca = k; mats.luz_frente.emissiveIntensity = frente0 + k * 1.3; mats.r_led.emissiveIntensity = led0 + k * 1.8; mats.luz_tras.emissiveIntensity = tras0 + k * .9 + freio * 2 },
    olha(cam, k = 1) { if (!k && !comHalo) return; comHalo = k; for (const { h, dir, frente, brasa } of halos) { const d = v.copy(cam.position).sub(h.position).normalize().dot(dir), a = (forca * (brasa || (frente ? .55 : .5)) + (frente ? 0 : freia * .22)) * k * (.22 + .78 * noite) * Math.max(0, d) ** 1.5; h.visible = a > .01; h.material.opacity = a } pontos(cam) },
  }
}
