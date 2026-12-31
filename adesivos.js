// A forma do carro nao muda. O adesivo nao e peca nova nem textura por carro: a tinta da malha unica (juntos.js) projeta a arte na lataria, como um projetor de slide de lado, de cima ou de tras. Funciona nos 16, porque nao depende de como o modelo foi recortado.
// Quem nao customiza nada usa a tinta de sempre, sem uma conta a mais. So o SEU carro ganha a tinta com adesivo (os rivais nunca), e a folha das artes e uma so, de 1536 x 1024.
import { THREE } from './estudio.js'
import { ZONAS_DO, TAMBEM } from './zonas.js'
import { papelDaPlaca, tintaDaPlaca, poePlaca } from './lentes.js'
const { PI, sin, cos, min, max, abs } = Math

// ---------- o que da para escolher ----------
export const ACABAMENTOS = { '': 'Original', fosco: 'Fosco', metalico: 'Metálico', perolado: 'Perolado' }
const TINTA = { fosco: { roughness: .62, metalness: .04, clearcoat: 0 }, metalico: { roughness: .30, metalness: .92, clearcoat: .45 }, perolado: { roughness: .30, metalness: .50, clearcoat: .8 } }
export const FAIXAS = { '': 'Sem faixa', dupla: 'Dupla', central: 'Central', lado: 'De um lado', baixa: 'Rente ao chão', corte: 'Corte', xadrez: 'Xadrez' }
const TIPO_FAIXA = ['', 'dupla', 'central', 'lado', 'baixa', 'corte', 'xadrez']
export const ZONAS = {
  P: { nome: 'Portas', forma: 2, lados: [{ u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, { u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], esq: 1 }] },
  L: { nome: 'Lateral', forma: 3, lados: [{ u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, { u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], esq: 1 }] },
  C: { nome: 'Capô', forma: 1, lados: [{ u: [0, 0, -1], v: [-1, 0, 0], n: [0, 1, 0] }] }, // o capo se le de frente para o carro
  T: { nome: 'Teto', forma: 1, lados: [{ u: [0, 0, 1], v: [1, 0, 0], n: [0, 1, 0] }] },   // o teto, de quem vem atras: e o que a camera da corrida mostra
  R: { nome: 'Traseira', forma: 4, lados: [{ u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0] }] } }
const ORDEM = Object.keys(ZONAS), CELA = 512, BEIRA = 16, UTIL = CELA - BEIRA * 2, NE = 7

// ---------- as artes prontas: nomes inventados, nenhuma marca de verdade. Desenhadas num quadro de altura 100 e largura 100 x ar, com o meio no zero ----------
const claro = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255 }, contra = h => claro(h) > .45 ? '#15171c' : '#f6f2e8'
const LETRA = 'italic 800 {}px Jost, "Arial Black", Arial, sans-serif', RETA = '600 {}px Jost, Arial, sans-serif'
function escreve(g, t, x, y, alto, largo, cor, { f = LETRA, borda, grosso = 0 } = {}) { let a = alto; g.font = f.replace('{}', a); const w = g.measureText(t).width; if (w > largo) { a *= max(.55, largo / w); g.font = f.replace('{}', a) } g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const m = g.measureText(t), dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; if (borda) { g.strokeStyle = borda; g.lineWidth = grosso; g.strokeText(t, x, y + dy, largo) } g.fillStyle = cor; g.fillText(t, x, y + dy, largo) }
const forma = (g, cor, f) => { g.fillStyle = cor; g.beginPath(); f(g); g.fill() }, poli = (g, cor, L) => forma(g, cor, () => { L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() }), placa_ = (g, cor, w, h, r) => forma(g, cor, () => g.roundRect(-w / 2, -h / 2, w, h, r))
const estrela = (g, cor, x, y, R, r = R * .42) => poli(g, cor, Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r : R, t = -PI / 2 + i * PI / 5; return [x + q * cos(t), y + q * sin(t)] }))
const raio = (g, cor, x, y, s) => poli(g, cor, [[18, -50], [-26, 8], [-3, 8], [-16, 50], [28, -12], [5, -12]].map(([a, b]) => [x + a * s, y + b * s]))
export const ARTES = {
  bola: { nome: 'Na bola', ar: 1, numero: true, cores: ['#f6f2e8'], faz(g, a, b, n) { forma(g, b, () => g.arc(0, 0, 49, 0, 7)); forma(g, a, () => g.arc(0, 0, 45, 0, 7)); escreve(g, n, 0, 1, n.length > 2 ? 46 : 62, 76, b) } },
  solto: { nome: 'Número', ar: 1.5, numero: true, cores: ['#f6f2e8'], faz(g, a, b, n) { escreve(g, n, -2, 0, 104, 132, a, { borda: b, grosso: 13 }) } },
  mandacaru: { nome: 'Mandacaru', ar: 3, cores: ['#1f7a45'], faz(g, a, b) { placa_(g, a, 296, 92, 14); g.strokeStyle = b; g.lineWidth = 3; g.beginPath(); g.roundRect(-141, -39, 282, 78, 9); g.stroke(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 13; g.beginPath(); g.moveTo(-104, 28); g.lineTo(-104, -24); g.moveTo(-104, 14); g.lineTo(-124, 14); g.lineTo(-124, -8); g.moveTo(-104, 4); g.lineTo(-84, 4); g.lineTo(-84, -16); g.stroke(); escreve(g, 'MANDACARU', 31, -9, 38, 190, b); escreve(g, 'OFICINA DE CORRIDA', 31, 21, 17, 186, b, { f: RETA }) } },
  carcara: { nome: 'Carcará', ar: 3, cores: ['#e2560c'], faz(g, a, b) { for (let i = 0; i < 4; i++) poli(g, a, [[-146 + i * 9, -40 + i * 20], [-40 + i * 7, -40 + i * 20], [-52 + i * 7, -25 + i * 20], [-124 + i * 9, -25 + i * 20]]); forma(g, a, () => { g.moveTo(-50, -42); g.quadraticCurveTo(-6, -50, 6, -14); g.lineTo(-10, -20); g.quadraticCurveTo(-18, 20, -30, 38); g.closePath() }); forma(g, b, () => g.arc(-27, -27, 4.5, 0, 7)); escreve(g, 'CARCARÁ', 76, -4, 44, 138, a, { borda: b, grosso: 8 }); escreve(g, 'MOTOR CLUBE', 72, 32, 17, 130, a, { f: RETA, borda: b, grosso: 5 }) } },
  caju: { nome: 'Caju Turbo', ar: 1.2, cores: ['#f0b400'], faz(g, a, b) { forma(g, b, () => g.ellipse(0, 0, 58, 48, 0, 0, 7)); forma(g, a, () => g.ellipse(0, 0, 54, 44, 0, 0, 7)); forma(g, '#c8301c', () => { g.moveTo(-2, -36); g.bezierCurveTo(24, -38, 25, -10, 14, 2); g.bezierCurveTo(8, 9, -10, 9, -15, 1); g.bezierCurveTo(-25, -12, -24, -34, -2, -36) }); g.strokeStyle = '#5b3a20'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(8, 5, 8, .1, 2.6); g.stroke(); poli(g, '#1f7a45', [[0, -34], [20, -42], [10, -31]]); escreve(g, 'CAJU TURBO', 0, 27, 21, 82, b) } },
  trovao: { nome: 'Trovão', ar: 1, cores: ['#1d4fa8'], faz(g, a, b) { const L = [[0, -49], [43, -34], [39, 14], [0, 49], [-39, 14], [-43, -34]]; poli(g, b, L); poli(g, a, L.map(([x, y]) => [x * .9, y * .9])); raio(g, '#ffc820', 0, -16, .50); escreve(g, 'TROVÃO', 0, 16, 12.5, 56, contra(a)) } },
  noite: { nome: 'Noite Alta', ar: 1, cores: ['#191a1d'], faz(g, a, b) { forma(g, b, () => g.arc(0, 0, 49, 0, 7)); forma(g, a, () => g.arc(0, 0, 46, 0, 7)); g.fillStyle = b; g.beginPath(); g.arc(-6, -14, 20, .62, 5.35); g.arc(3.2, -18.6, 15.6, 5.62, .36, true); g.fill(); estrela(g, b, 21, -24, 7); estrela(g, b, 26, -4, 4); escreve(g, 'NOITE ALTA', 0, 18, 15, 76, b); escreve(g, 'CLUBE DE ESTRADA', 0, 32, 8, 54, b, { f: RETA }) } },
  pixel: { nome: 'Pixel Legends', ar: 3, cores: ['#f6f2e8'], faz(g, a, b) { for (let i = 0; i < 5; i++) for (let j = 0; j < 3 - (i > 2) - (i > 3); j++) { g.fillStyle = (i + j) % 2 ? a : '#e23a34'; g.fillRect(-146 + i * 13, -20 + j * 13, 13, 13) } escreve(g, 'PIXEL', 32, -19, 46, 190, a, { borda: b, grosso: 9 }); escreve(g, 'LEGENDS', 28, 22, 42, 196, a, { borda: b, grosso: 9 }) } },
  raio: { nome: 'Raio', ar: 1, cores: ['#ffc820'], faz(g, a, b) { raio(g, b, 0, 0, .98); raio(g, a, 0, 0, .82) } },
  estrela: { nome: 'Estrela', ar: 1, cores: ['#f6f2e8'], faz(g, a) { estrela(g, a, 0, 4, 48) } },
  chamas: { nome: 'Chamas', ar: 3, espelha: true /* corre para tras dos dois lados do carro */, cores: ['#f15a16'], faz(g, a) { for (const [k, c] of [[1, a], [.62, '#ffc820']]) forma(g, c, () => { const y = v => v * k, x = v => 146 - (146 - v) * (k < 1 ? .72 : 1); g.moveTo(x(126), y(46)); g.bezierCurveTo(x(152), y(38), x(152), y(-38), x(126), y(-46)); g.bezierCurveTo(x(80), y(-50), x(40), y(-44), x(-60), y(-46)); g.bezierCurveTo(x(-10), y(-36), x(10), y(-26), x(-8), y(-20)); g.bezierCurveTo(x(-50), y(-16), x(-90), y(-18), x(-146), y(-12)); g.bezierCurveTo(x(-90), y(-2), x(-50), y(0), x(-20), y(4)); g.bezierCurveTo(x(-40), y(16), x(-70), y(18), x(-110), y(20)); g.bezierCurveTo(x(-50), y(32), x(-10), y(30), x(20), y(26)); g.bezierCurveTo(x(10), y(38), x(-10), y(42), x(-40), y(46)); g.closePath() }) } },
  bandeira: { nome: 'Quadriculada', ar: 2, cores: ['#f6f2e8'], faz(g, a, b) { g.transform(1, 0, -.25, 1, 0, 0); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(-87 + i * 19.4, -49 + j * 19.6, 19.8, 20) } } },
}
// ---------- o ajuste guardado ----------
export const zonaNova = () => ({ arte: '', cor: '', tam: 100, x: 0, y: 0, gira: 0 })
export const extrasNovos = () => ({ acab: '', corPerola: '', placa: '', numero: '', faixa: '', corFaixa: '', largFaixa: 100, posFaixa: 0, ad: Object.fromEntries(ORDEM.map(z => [z, zonaNova()])) })
// PLACA: letras maiusculas sem acento, numeros, espaco e traco, ate 8. O que nao serve sai; vazio = a placa de fabrica. NUMERO: so algarismos, ate 3; vazio = 7
export const limpaPlaca = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 -]/g, '').replace(/^[ -]+/, '').replace(/([ -])[ -]+/g, '$1').slice(0, 8)
export const limpaNumero = t => String(t ?? '').replace(/\D/g, '').slice(0, 3)

// ---------- a imagem de quem joga: fica so neste aparelho ----------
export async function importaArte(arquivo) { // PNG, SVG, WebP ou JPG. A proporcao e a transparencia ficam como vieram; so diminui. SVG entra como figura parada, sem script
  if (arquivo.size > 12e6) throw Error('grande'); const u = URL.createObjectURL(arquivo), i = new Image(); try { i.src = u; await i.decode(); let w = i.naturalWidth || 1024, h = i.naturalHeight || 512; const k = UTIL / max(w, h); w = max(1, Math.round(w * k)); h = max(1, Math.round(h * k)); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h)
    const D = g.getImageData(0, 0, w, h).data; let vaza = false, tem = false; for (let j = 3; j < D.length; j += 4) { if (D[j] < 128) vaza = true; else tem = true } if (!tem) throw Error('vazia'); let dado = c.toDataURL('image/webp', .92); if (!dado.startsWith('data:image/webp')) dado = c.toDataURL('image/png'); return { dado, ar: w / h, vaza } } finally { URL.revokeObjectURL(u) } }
const abertas = new Map(), abre = async dado => { let i = abertas.get(dado); if (!i) { i = new Image(); i.src = dado; await i.decode(); abertas.set(dado, i) } return i }
let letra; const comLetra = () => letra ||= Promise.race([Promise.all([document.fonts.load('italic 800 84px Jost'), document.fonts.load('600 84px Jost')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { })
function desenha(g, A, cor, numero, alto) { const a = cor || A.cores[0]; g.save(); g.scale(alto / 100, alto / 100); A.faz(g, a, contra(a), numero || '7'); g.restore() }
const figuras = {}
export function figuraArte(id, numero = '7') { const k = id + (ARTES[id].numero ? numero : ''); if (figuras[k]) return figuras[k]; const c = document.createElement('canvas'), A = ARTES[id]; c.width = 132; c.height = 88; const g = c.getContext('2d'); g.translate(66, 44); desenha(g, A, '', numero, min(124 / A.ar, 80)); return figuras[k] = c.toDataURL() }
comLetra().then(() => { for (const k in figuras) delete figuras[k] })

// ---------- a tinta: o pedaco de codigo que entra na malha unica (juntos.js) quando o carro tem extra ----------
const V4 = n => Array.from({ length: n }, () => new THREE.Vector4())
export const uniformesExtras = () => ({ xT: { value: null }, xU: { value: V4(NE) }, xV: { value: V4(NE) }, xN: { value: V4(NE) }, xC: { value: V4(NE) }, xQ: { value: 0 }, xF: { value: new THREE.Vector4() }, xFc: { value: new THREE.Color() }, xP: { value: new THREE.Vector4() }, xG: { value: 0 }, xOnde: { value: new Float32Array(30) }, xCaixa: { value: new THREE.Matrix4() } })
export function colaNaTinta(s, U) { Object.assign(s.uniforms, U)
  s.vertexShader = s.vertexShader.replace('attribute vec2 _q;', 'attribute vec3 _q;uniform float xOnde[30];uniform mat4 xCaixa;varying vec3 xp,xn;varying float xo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nxp=position;xn=objectNormal;xo=xOnde[int(_q.x+.5)];if(_q.z>.5){xp=(xCaixa*vec4(position,1.)).xyz;xn=mat3(xCaixa)*objectNormal;}')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 xp,xn;varying float xo;uniform sampler2D xT;uniform vec4 xU[${NE}],xV[${NE}],xN[${NE}],xC[${NE}],xF,xP;uniform vec3 xFc;uniform int xQ;uniform float xG;float xCeu,xVerniz; // o vinil brilha igual em cima de qualquer tinta
float xb(float d,float w){w=w*.75+1e-5;return 1.-smoothstep(-w,w,d);} // borda lisa: d negativo = dentro; w = quanto muda de um ponto da tela para o outro
float xh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 xl(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}`)
    .replaceAll('envMapIntensity*vqM.w', 'envMapIntensity*xCeu').replace('material.clearcoat = vqM.z;', 'material.clearcoat = xVerniz;')
    .replace('#include <emissivemap_fragment>', `xCeu=vqM.w;xVerniz=vqM.z;vec3 xdx=dFdx(xp),xdy=dFdy(xp),xw=abs(xdx)+abs(xdy);if(xo>.5){vec3 xm=normalize(xn);float vinil=0.;
 if(xP.w>.0){float nv=abs(dot(normal,normalize(vViewPosition)));diffuseColor.rgb=mix(diffuseColor.rgb,xP.rgb,xP.w*pow(1.-nv,1.9));} // PEROLA: a cor vira a do reflexo onde a lataria foge do olho
 if(xG>.0){vec3 q=xp*420.;float f=1.-smoothstep(.35,1.1,length(xw)*420.);if(f>.0)diffuseColor.rgb*=1.+(xh(floor(q))-.42)*xG*f;} // graos do metalico: so de perto, senao vira chuvisco
 {float k=xF.z,t=xF.x,z=xp.z-xF.y,y=xp.y-xF.y,la=abs(xm.z),ci=1.-smoothstep(.62,.80,la),de=smoothstep(.30,.42,la),a=0.;
  if(t>.5&&t<1.5)a=xb(abs(abs(z)-.135*k)-.085*k,xw.z)*ci;
  else if(t>1.5&&t<2.5)a=max(xb(abs(z)-.17*k,xw.z),xb(abs(abs(z)-.215*k)-.012*k,xw.z))*ci;
  else if(t>2.5&&t<3.5)a=max(xb(abs(z-.36)-.10*k,xw.z),xb(abs(z-.36+.135*k)-.012*k,xw.z))*ci;
  else if(t>3.5&&t<4.5)a=max(xb(abs(y-.42)-.040*k,xw.y),xb(abs(y-.42-.062*k)-.007*k,xw.y))*de;
  else if(t>4.5&&t<5.5){float d=xp.x-xF.y*2.+.52+(xp.y-.6)*.55,w=xw.x+.55*xw.y;a=max(max(xb(abs(d)-.10*k,w),xb(abs(d+.17*k)-.035*k,w)),xb(abs(d+.245*k)-.014*k,w))*de;}
  else if(t>5.5){float c=.055*k,l=floor((y-.42)/c),i=floor(xp.x/c+.5);a=xb(abs(y-.42)-c,xw.y)*de;float wx=xw.x/c;a*=mix(mod(i+l,2.),.5,smoothstep(.4,1.2,wx));}
  if(xo<1.5||xo<2.5&&t<3.5){diffuseColor.rgb=mix(diffuseColor.rgb,xFc,a);vinil=max(vinil,a);}}
 for(int k=0;k<${NE};k++){if(k>=xQ)break;vec2 q=vec2(dot(xp,xU[k].xyz)+xU[k].w,dot(xp,xV[k].xyz)+xV[k].w),gx=vec2(dot(xdx,xU[k].xyz),dot(xdx,xV[k].xyz)),gy=vec2(dot(xdy,xU[k].xyz),dot(xdy,xV[k].xyz));float f=dot(xm,xN[k].xyz),fu=dot(xp,xN[k].xyz);
  if(f>.22&&fu<xN[k].w&&abs(q.x)<.5&&abs(q.y)<.5){vec4 c=textureGrad(xT,xC[k].xy+(q+.5)*xC[k].zw,gx*xC[k].zw,gy*xC[k].zw);float a=c.a*smoothstep(.22,.32,f);if(xo>2.5){if(a>.5)discard;}else if(a>.003){diffuseColor.rgb=mix(diffuseColor.rgb,xl(min(c.rgb/c.a,vec3(1.))),a);vinil=max(vinil,a);}}}
 roughnessFactor=mix(roughnessFactor,.36,vinil);metalnessFactor*=1.-vinil;xCeu=mix(xCeu,1.,vinil);xVerniz=mix(xVerniz,.8,vinil);}
#include <emissivemap_fragment>`) }

// ---------- veste ----------
const MAIS_CLARA = new THREE.Color(), HSL = {}
// tira sempre o acabamento de antes primeiro: assim o brilho de fabrica volta exato
export function poeAcabamento(m, k) { const d = m.userData, F = d.fabrica; if (F) { Object.assign(m, F); d.fabrica = null } d.acab = k; const T = TINTA[k]; if (!T) return; d.fabrica = { roughness: m.roughness, metalness: m.metalness, clearcoat: m.clearcoat ?? 0 }; m.roughness = T.roughness; m.metalness = T.metalness; m.clearcoat = T.clearcoat }
export const reflexoDe = cor => { MAIS_CLARA.set(cor).getHSL(HSL); return '#' + MAIS_CLARA.setHSL((HSL.h + (HSL.s < .12 ? .62 - HSL.h /* prata, preto e branco: azul */ : HSL.h < .2 || HSL.h > .9 ? -.10 /* vermelho vai para o vinho, amarelo para o laranja */ : .13) + 1) % 1, max(.45, HSL.s * .9), min(.72, max(.42, HSL.l + .16))).getHexString() }
// P = { K, mats }; a = o ajuste completo; fotos = as artes guardadas. Troca so numeros e, quando a arte muda, o quadradinho dela na folha. Pode ser chamado a cada passo da regua
export function vesteExtras({ K, mats }, a, fotos = {}) { const u = mats.unica, T = u.userData.unica, X = T.extras, id = K.F && K.id, Z = ZONAS_DO[id]
  for (const n of ['r_pintura', 'r_pintura_faixa']) { const m = mats[n]; if ((m.userData.acab || '') !== a.acab) poeAcabamento(m, a.acab) }
  X.xG.value = a.acab === 'metalico' ? 1.1 : a.acab === 'perolado' ? .35 : 0; if (a.acab === 'perolado') { const c = MAIS_CLARA.set(a.corPerola || reflexoDe('#' + mats.r_pintura.color.getHexString())); X.xP.value.set(c.r, c.g, c.b, .85) } else X.xP.value.w = 0
  X.xF.value.set(max(0, TIPO_FAIXA.indexOf(a.faixa)), a.posFaixa / 100, a.largFaixa / 100, 0); X.xFc.value.set(a.corFaixa || contra('#' + mats.r_pintura.color.getHexString()))
  if (K.caixa) { const g = K.caixa, r = g.rotation.z; g.rotation.z = -g.userData.desce; g.updateMatrix(); X.xCaixa.value.copy(g.matrix); g.rotation.z = r; g.updateMatrix() }
  let n = 0; const tarefas = []; ORDEM.forEach((z, i) => { const q = a.ad[z], foto = q.arte.startsWith('arte:') && fotos[q.arte.slice(5)], A = foto || ARTES[q.arte]; if (!A || !Z?.[z]) return
    const numero = limpaNumero(a.numero) || '7', chave = foto ? q.arte : JSON.stringify([q.arte, q.cor, A.numero && numero]), F = T.folha ||= folha(X); if (F.chaves[i] !== chave) { F.chaves[i] = chave; tarefas.push(pintaCela(F, i, chave, foto, A, q.cor, numero)) }
    const [zx, zy, w, h] = Z[z], ar = A.ar, alto = min(w / ar, h) * q.tam / 100, S = max(alto, alto * ar) * CELA / UTIL
    for (const L0 of ZONAS[z].lados) { const L = L0.esq && A.espelha ? { ...L0, u: L0.u.map(v => -v) } : L0, vira = L0.esq && !A.espelha, t = q.gira * PI / 180 * (vira ? -1 : 1), ox = q.x / 100 * w, oy = q.y / 100 * h, c = z === 'R' ? [0, zy, 0] : z === 'P' || z === 'L' ? [zx, zy, 0] : [zx, 0, 0], dir = vira ? L.u.map(v => -v) : L.u, C = c.map((v, k) => v + dir[k] * ox + L.v[k] * oy), U = L.u.map((v, k) => (v * cos(t) + L.v[k] * sin(t)) / S), V = L.v.map((v, k) => (v * cos(t) - L.u[k] * sin(t)) / S), menos = B => -(B[0] * C[0] + B[1] * C[1] + B[2] * C[2])
      X.xU.value[n].set(...U, menos(U)); X.xV.value[n].set(...V, menos(V)); X.xN.value[n].set(...L.n, z === 'P' || z === 'L' ? Z.largo + .012 /* o espelho retrovisor fica de fora */ : 9); X.xC.value[n].set((i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 2, 1 / 3, 1 / 2); n++ } })
  X.xQ.value = n; const liga = !!(n || a.faixa || a.acab === 'metalico' || a.acab === 'perolado'); if (liga) ondeCola(K, mats); if (!!u.userData.extra !== liga) { u.userData.extra = liga; u.needsUpdate = true }
  vestePlaca(K, mats, limpaPlaca(a.placa).trim()); return Promise.all(tarefas) }
const LETREIRO = { ae86: 'preto' } // o letreiro da porta do AE86: onde o adesivo cobre, ele descola
// depois de juntar o carro de novo a tabela de materiais pode mudar de ordem: marca quais recebem tinta por cima
export function ondeCola(K, mats) { const J = K.junto, O = mats.unica.userData.unica.extras.xOnde.value; if (!J) return; const mais = TAMBEM[K.id] || [], letreiro = LETREIRO[K.id]; O.fill(0); J.slots.forEach(({ m, nome }, i) => { O[i] = m === mats.r_pintura || m === mats.r_pintura_faixa ? 1 : nome === letreiro ? 3 : mais.includes(nome) ? 2 : 0 }) }
function folha(X) { const c = document.createElement('canvas'); c.width = CELA * 3; c.height = CELA * 2; const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; X.xT.value = t; return { c, g: c.getContext('2d'), t, chaves: [] } }
async function pintaCela(F, i, chave, foto, A, cor, numero) { const im = foto ? await abre(foto.dado) : await comLetra(); if (F.chaves[i] !== chave) return; const { g } = F; g.save(); g.translate((i % 3 + .5) * CELA, (Math.floor(i / 3) + .5) * CELA); g.clearRect(-CELA / 2, -CELA / 2, CELA, CELA); const alto = min(UTIL, UTIL / A.ar); g.beginPath(); g.rect(-CELA / 2 + 2, -CELA / 2 + 2, CELA - 4, CELA - 4); g.clip(); if (foto) g.drawImage(im, -alto * A.ar / 2, -alto / 2, alto * A.ar, alto); else desenha(g, A, cor, numero, alto); g.restore(); F.t.needsUpdate = true }

// ---------- a placa ----------
// cinco carros vieram sem placa. Nestes ela so aparece se quem joga escrever uma: o carro de quem nao mexe em nada continua igual
export const PLACA_LIVRE = {
  rx7: { em: [-2.034, .675, 0], L: .30, A: .15, tipo: 'rx7' }, ae86: { em: [-2.058, .665, 0], L: .30, A: .15, tipo: 'ae86' }, // no vao que o modelo ja tem para ela
}
// antes de juntar o carro: a chapa entra ou some
export function chapaLivre(K, mats, txt) { const L = PLACA_LIVRE[K.id]; if (!L || !mats.foto_placa) return; const lat = K.corpo.getObjectByName('lataria'); let o = lat.getObjectByName('placa'); if (!o && txt) { poePlaca(lat, mats, L); o = lat.getObjectByName('placa') } if (o) o.visible = !!txt }
export function vestePlaca(K, mats, txt) { const m = mats.foto_placa; if (!m || (m.userData.txt || '') === txt) return; m.userData.txt = txt
  const tipo = (K.F.placa || PLACA_LIVRE[K.id]).tipo, velha = m.userData.nossa; if (txt) { const { base, luz } = papelDaPlaca(tipo, txt); m.map = base; m.emissiveMap = luz; m.userData.nossa = [base, luz] } else { const { base, luz } = papelDaPlaca(tipo); m.map = base; m.emissiveMap = luz; m.userData.nossa = null } velha?.forEach(t => t.dispose()) }
