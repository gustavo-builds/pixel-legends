// sombra dentro da nuvem (grade de densidade), a puxada do vacuo atras do para-choque e a fita colada no pneu com textura de filamentos.
// mais para os lados que para cima (teto da altura). A fita nao sobe.
import { THREE } from './estudio.js'
import { AR, FIM, SOL3, CLIMA } from './mundo.js'
import { LATARIA, NA_CAIXA, LATARIA_U } from './efeitos.js'
const { abs, max, min, cos, sin, hypot, exp, floor, PI } = Math
const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => min(b, max(a, v))

export const JSON_AJUSTE_DO_JOGO = { desenho: 'fiapos', fitaTex: 'filamentos', claro: '#b0b0b0', sombra: '#a8a8a8', calor: 1, ventoVel: 0, taxa: 140, forca: .18, vida: 12, tamNasce: .31, abraca: .3, arco: .1, puxa: .2, tamFim: 1.2, cresce: 4, altura: .55, estica: .6, varia: .4, embalo: .35, espalha: 1.2, sobe: 0, flutua: 0, freio: 2.2, turbo: .3, paira: 0, alastra: 0, esteira: .6, borda: .7, desfia: .2, miolo: 0, volume: .8, esfera: .4, sombraPropria: .2, contraluz: .5, gira: .2, fita: .45, fitaLarg0: .26, fitaLarg1: 1.2, fitaCresce: 1, fitaVida: 1.2, fitaSobe: .35, entra: 1, some: 1.1, livra: 1 }
// RENTE AO CHAO: o que muda do JSON. teto = metade da altura maxima da bola (o topo fica em ~1,6x isso); a fita nao sobe; o redemoinho so mexe para os lados
export const RENTE = { fitaSobe: 0, teto: .5, turboSobe: 0 }
// devagar (abaixo de 72 km/h) nada muda; acima de 170 km/h a bola vira rastro: vive 40%, fica 35% do tamanho, mais baixa e mais rala
export const REGRAS = { ventoVel: 1 }
export const TEXTURA = { desenho: 'macia', bolas: 'devagar' /* parado ou quase (queima, rodada no lugar) a fita nao tem para onde esticar: ali sai a bola macia, e as duas trocam de lugar entre 4 e 9 m/s, nunca juntas cheias */, fita: 1, fitaTex: 'macia', fitaVida: 6, fitaLarg0: .3, fitaLarg1: 2.4, fitaCresce: .45 }
export const TUNEL = { ...JSON_AJUSTE_DO_JOGO, ...RENTE, ...REGRAS, ...TEXTURA, soParado: 1, fitaTeto: .75, fluxo: 0 }
// O que muda do tunel: o veu escoa (um ruido macio corre pela fita, como fumaca viva, sem virar bolinha), a borda se desfia com a idade,
// o fim dura 7 s e abre ate 2,6 m, base mais escura e topo claro (volume). Parado continua a bola macia. Tudo isso vem dos controles do laboratorio.
export const MELHOR = { ...TUNEL, claro: '#d6dbe0', sombra: '#9ea6af', fita: .9, fitaVida: 7, fitaLarg0: .3, fitaLarg1: 2.6, fitaCresce: .4, fitaTeto: .8, fluxo: .6, taxa: 70, forca: .16, vida: 6, tamFim: 1.6, cresce: 1.5, paira: .3 }
export const JSON_29 = { desenho: "couve", fitaTex: "bolas", claro: "#f2f7ff", sombra: "#a3b0bf", calor: 1, ventoVel: 1, taxa: 107, forca: 0.26, vida: 8, tamNasce: 0.1, abraca: 0.7, arco: 0.6, puxa: 0.35, tamFim: 6, cresce: 4, altura: 1.4, rente: 0, teto: 0, estica: 0.15, varia: 0.45, embalo: 0.3, espalha: 1.2, sobe: 0.2, flutua: 0, freio: 2.4, turbo: 0.4, paira: 0.85, alastra: 0.6, esteira: 0.3, borda: 0.42, desfia: 0.12, miolo: 0.6, volume: 1, esfera: 0.7, sombraPropria: 0.55, contraluz: 0.6, gira: 0.3, fita: 0.72, fitaLarg0: 0.26, fitaLarg1: 0.8, fitaCresce: 2.5, fitaVida: 0.65, fitaSobe: 0.1, fitaTeto: 3, fluxo: 0, enrola: 0, dobras: 0, contorno: 0, soParado: 0, entra: 0, some: 4, livra: 0 }
// leve sai so um vapor quase transparente, e fumaca de verdade so em perda forte de tracao (drift, queima, travada).
// - GATILHO: zona morta no escorregar da traseira (zona, em m/s) e curva pow(intensidade, 2.5) ate 'forte' (o calculo fica em jogo.js, rastros())
// - BOLAS: vida curta (0,5 a 0,8 s), rente ao asfalto, sem a luz de esfera (algodao): gradiente vertical da cor do asfalto ao claro, borda quebrada por ruido, alfa de cada bola no maximo 'pico'
// - FITA: a prioridade, fina, baixa e translucida (alfa max ~0,12), nasce colada no pneu e se desfaz nas bordas e na cauda (erosao)
export const CORRIDA = { ...JSON_29, corrida: 1, zona: 4, forte: 18, curva: 2.5,
  desenho: 'macia', fitaTex: 'macia', claro: '#eef1f4', sombra: '#b3b9bf' /* a base puxa para a cor do asfalto, mas um tom acima: na cor exata do asfalto ela some */,
  taxa: 200 /* muitas bolas fracas: o volume vem da sobreposicao */, forca: .1, pico: .12, vida: .65, varia: .2, tamNasce: .25, tamFim: 1.3, cresce: .5, altura: .55, rente: 1, teto: .3, estica: .6,
  embalo: .35, espalha: 1.2, sobe: 0, flutua: 0, freio: 2.2, turbo: .3, paira: 0, alastra: 0, esteira: .4, abraca: .3, arco: .2, puxa: .2,
  borda: .5, desfia: 0, miolo: 0, volume: 0, esfera: 0, sombraPropria: 0, contraluz: 0, gira: .4,
  fita: .12, fitaLarg0: .22, fitaLarg1: .7, fitaCresce: 1.5, fitaVida: .8, fitaSobe: 0, fitaTeto: .3, fluxo: .35, erosao: .8,
  soParado: 0, entra: 8, some: 1.3, livra: .3, pixelForca: 1 /* o alfa ja e baixo: no Pixel nao precisa cortar mais */ }
export const ORIGINAL = { ...CORRIDA, original: 1 } // A PRIMEIRA FUMACA (24/12): quem desenha e efeitos.js nuvens(); a do laboratorio fica desligada
export const AJUSTE = ORIGINAL
// no laboratorio cabiam 1600 bolas vivas. O jogo reparte o mesmo tanto; com menos lugar (celular) solta menos bolas, cada uma mais forte, para a nuvem ficar do mesmo jeito
export const LAB = 1600

// ---- desenho das bolas (o mesmo do laboratorio) ----
function desenhaBolas(tipo) { const M = 64, N = M * 2, d = new Uint8Array(N * N * 4); let s = 9; const r_ = () => (s = s * 16807 % 2147483647) / 2147483647
  const h = (x, y, k) => { const v = sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - floor(v) }, rd = (x, y, k) => { const a = floor(x), b = floor(y), u = suave(0, 1, x - a), v = suave(0, 1, y - b); return mix(mix(h(a, b, k), h(a + 1, b, k), u), mix(h(a, b + 1, k), h(a + 1, b + 1, k), u), v) }, fb = (x, y, k) => rd(x, y, k) * .5 + rd(x * 2.1, y * 2.1, k + 3) * .2
  for (let c = 0; c < 4; c++) { const ox = c % 2 * M + 32, oy = floor(c / 2) * M + 32, B = [[0, 0, 19 + r_() * 3]]; for (let i = 1; i < 7; i++) { const a = i * 1.05 + r_() * .9, m = 8 + r_() * 7, b = 10 + r_() * 7; B.push([cos(a) * m, sin(a) * m * .85, min(b, 30 - m)]) }
    if (tipo === 'couve') { B.length = 0; B.push([0, -2, 15 + r_() * 2]); for (let i = 0; i < 15; i++) { const a = r_() * 6.283, m = 7 + r_() * 13, b = 6 + r_() * 6; B.push([cos(a) * m, sin(a) * m * .8 + 2, min(b, 30 - m)]) } }
    for (let y = -32; y < 32; y++) for (let x = -32; x < 32; x++) { let A = 0, L = 0, W = 0; const q0 = hypot(x, y) / 31
      if (tipo === 'gomos' || tipo === 'couve') { for (const [bx, by, b] of B) { const q = hypot(x - bx, y - by) / b; if (q >= 1) continue; const v = 1 - suave(.45, 1, q); A = 1 - (1 - A) * (1 - v * .8); L += v * (.5 + (tipo === 'couve' ? .7 : .5) * (y - by) / b - (tipo === 'couve' ? .35 : .25) * q); W += v } L = W ? L / W : .5; if (tipo === 'couve') A = lim(A * (.85 + .3 * fb(x * .09, y * .09, c)), 0, 1) }
      else if (tipo === 'macia') { A = max(0, 1 - q0) ** 1.3 * (.8 + .4 * fb(x * .06, y * .06, c)); L = .5 + y / 90 }
      else { const wx = fb(x * .05 + 9, y * .05, c + 20) * 26, wy = fb(x * .05, y * .05 + 5, c + 40) * 26, n = fb((x + wx) * .075, (y + wy) * .075, c), n2 = fb((x + wx) * .075, (y + wy + 5) * .075, c); A = lim((n * 1.9 - .42) * (1 - suave(.25, 1, q0)) * 1.25, 0, 1); L = lim(.5 + (n - n2) * 2.6 + y / 90, 0, 1) }
      const g = (r_() - .5) * .06, i = ((oy + y) * N + ox + x) * 4; d[i] = 255 * lim(L + g, 0, 1); d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * lim(A * (1 + g), 0, 1) } }
  const T = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; return T }
// textura da fita: filamentos esticados pelo vento (semente fixa; as ondas fecham voltas inteiras, entao a fita repete sem costura)
const smooth01 = t => { t = min(1, max(0, (t - .55) / .45)); return t * t * (3 - 2 * t) }
function texFita(tipo) { let s = 7; const r_ = () => (s = s * 16807 % 2147483647) / 2147483647, W = tipo === 'filamentos' || tipo === 'macia' ? 128 : 32, H = W * 2, d = new Uint8Array(W * H * 4), P2 = PI * 2, col = new Float32Array(W)
  if (tipo === 'filamentos') for (let i = 0; i < 45; i++) { const x = (r_() + r_() + r_()) / 3 * W, w = 4 + r_() * 14, a = .04 + r_() * .09; for (let c = 0; c < W; c++) col[c] += a * max(0, 1 - abs(c - x) / w) }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let A; const i = (y * W + x) * 4, nx = x / (W - 1) * 2 - 1
    if (tipo === 'macia') { const t = abs(nx), ond = sin(P2 * y / H + nx * 1.7) * .5 + sin(P2 * 3 * y / H - nx * 2.3) * .25; A = exp(-t * t * 3.2) * (1 - smooth01(t)) * (.78 + .14 * ond) * .62 } // MACIA: sem fios nem bolhas, so um veu liso que some nas bordas
    else if (tipo === 'filamentos') { const t = abs(nx), borda = t < .6 ? 1 - .3 * t / .6 : .7 * (1 - (t - .6) / .4), w1 = sin(P2 * 2 * y / H + x * .12), w2 = cos(P2 * 4 * y / H - x * .08); A = min(1, col[x] * 1.6) * max(0, borda) * lim(.55 + (w1 + w2) * .25, .15, 1) }
    else { const centro = max(0, 1 - nx * nx), risco = sin(x * 1.4 + sin(P2 * 3 * y / H) * 2) * .5 + .5; A = lim(centro ** 1.5 * (.45 + risco * .4 + r_() * .35), 0, 1) }
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * A }
  const T = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); T.wrapT = THREE.RepeatWrapping; T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; return T }

const quadro = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g }
const cor = h => new THREE.Color(h) // converte o #hex (sRGB do laboratorio) para o espaco do jogo: o FIM devolve para a tela igual ao laboratorio

function esteira(p, c, P, dt) { if (!(P.esteira > 0) || !c) return; const fx = cos(c.h), fz = sin(c.h), ox = p.x - c.x, oz = p.z - c.z, lf = ox * fx + oz * fz + c.tras, ll = -ox * fz + oz * fx, v = hypot(c.vx, c.vz)
  if (lf > .4 || lf < -4) return; const k = P.esteira * suave(-4, -.6, lf) * (1 - suave(-.2, .4, lf)) * min(1, v / 15) * (1 - suave(c.larg, c.larg + 1.5, abs(ll)))
  p.vx -= -fz * ll * 2.2 * k * dt; p.vz -= fx * ll * 2.2 * k * dt; p.vx += (c.vx - p.vx) * .9 * k * dt; p.vz += (c.vz - p.vz) * .9 * k * dt }

// CORRIDA: o desenho da bola (sem textura). Nada de esfera iluminada: gradiente vertical da cor do asfalto ao claro; o ruido entorta as coordenadas
// antes do fade redondo, entao a borda nunca e um circulo; o alfa de cada bola para em fF.w (pico); some macio nos 25 cm perto do chao
const RUIDO = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}`
const FRAG_CORRIDA = `${AR}${NA_CAIXA}uniform vec3 fClaro,fEscuro;uniform vec4 fE,fF,fG;varying vec2 q,tuv;varying vec3 w,wp,sv;varying vec4 bA,bB;varying float a,fr,sb,ch,rb,gr;${RUIDO}
void main(){if(dot(q,q)>1.||a<.004)discard;float c=cos(gr),s=sin(gr);vec2 rq=mat2(c,s,-s,c)*q,sd=vec2(sb*61.7,sb*23.3);
vec2 dq=vec2(vn(rq*1.7+sd),vn(rq*1.7+sd+9.1))-.5;dq+=(vec2(vn(rq*4.1+sd+3.),vn(rq*4.1+sd+5.7))-.5)*.5;vec2 qn=q+dq*(.55+.35*fr) /* silhueta quebrada */;float r=length(qn);
float k=min(a,fF.w)*(1.-smoothstep(fF.x*.4,1.,r))*(.75+.5*vn(rq*3.+sd+fr*2.));k*=smoothstep(0.,.25,wp.y-ch)*smoothstep(0.,.14+.10*min(rb,2.),naCaixa(wp,bA,bB));if(k<.002)discard;
float l=smoothstep(-1.,1.,q.y+dq.y*.6);vec3 col=mix(fEscuro,fClaro,l);col=mix(col,vec3(.56,.59,.62)*(.8+.3*l),chuva*.7);vec3 kk=noAr(col,w);gl_FragColor=vec4(max(kk,col*vec3(.40,.47,.53)*.42*noite),k);${FIM}}`

// ---- as bolas ----
// base = (chao embaixo da bola, sombra propria, vx, vz): so o 3D usa.
export function fumacaPneu(n, P = AJUSTE) {
  const g = quadro(), A = new Float32Array(n * 4), J = new Float32Array(n * 4), Bz = new Float32Array(n * 4), Ra = new Float32Array(n), aR = new THREE.InstancedBufferAttribute(Ra, 1), aA = new THREE.InstancedBufferAttribute(A, 4), aJ = new THREE.InstancedBufferAttribute(J, 4), aB = new THREE.InstancedBufferAttribute(Bz, 4)
  for (const a of [aA, aJ, aB, aR]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('mais', aR); g.setAttribute('onde', aA); g.setAttribute('jeito', aJ); g.setAttribute('base', aB); g.instanceCount = n
  const V = Array.from({ length: n }, () => ({ vida: 0 })), donos = [], comp = { v: 1 }; let k = 0
  const UF = { fTex: { value: desenhaBolas(P.desenho) }, fClaro: { value: cor(P.claro) }, fEscuro: { value: cor(P.sombra) }, fE: { value: new THREE.Vector4(P.altura, P.estica, P.livra, P.teto) }, fF: { value: new THREE.Vector4(P.borda, P.desfia, P.volume, P.pico || 0) }, fG: { value: new THREE.Vector4(P.esfera, P.contraluz, P.sombraPropria, P.miolo) }, sol: { value: SOL3 } }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...UNI(), ...LATARIA_U, ...UF }, vertexShader: `${LATARIA}attribute vec4 onde,jeito,base;attribute float mais;uniform vec4 fE;uniform vec3 sol;varying vec2 q,tuv;varying vec3 w,wp,sv;varying vec4 bA,bB;varying float a,fr,sb,ch,rb,gr;
void main(){q=position.xy;fr=jeito.w;gr=jeito.z;sb=base.y;ch=base.x;sv=normalize((viewMatrix*vec4(sol,0.)).xyz);
float s=max(.12,min(onde.w,folga(onde.xyz)*1.3+.35)) /* perto da lataria a bola encolhe (igual ao jogo de antes) */;rb=s;float hv=s*fE.x*mix(1.,.45,mais);if(fE.w>0.)hv=min(hv,fE.w) /* RENTE AO CHAO: a altura tem teto, ela cresce para os lados */;
vec3 cb=vec3(onde.x,base.x+hv*.62,onde.z) /* a base no asfalto embaixo dela, a vida toda */;w=cb;vec4 v=viewMatrix*vec4(cb,1.),meio=v;vec2 o=position.xy*vec2(s,hv);
vec2 vv=(viewMatrix*vec4(base.z,0.,base.w,0.)).xy;float l=length(vv);if(l>.05){vec2 d=vv/l;o+=d*dot(o,d)*fE.y*min(l*.22,1.6);} /* esticada pelo movimento */v.xy+=o;
wp=cb+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*o.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*o.y;maisPerto(cb,bA,bB);
float c=cos(jeito.z),n=sin(jeito.z),cel=floor(jeito.y*8.+.5);tuv=(mat2(c,n,-n,c)*q*.5+.5)*.5*.98+.005+vec2(mod(cel,2.),floor(cel*.5))*.5;
float zb=-meio.z;a=jeito.x*smoothstep(.5,2.6,zb)*(1.-smoothstep(.45,1.1,s/max(zb,.1)))*mix(1.,janela(meio,s),fE.z) /* NAO TAPAR O CARRO (livra) */;
gl_Position=a<.004?vec4(0.,0.,-2.,1.):projectionMatrix*v;}`,
    fragmentShader: P.corrida ? FRAG_CORRIDA : `${AR}${NA_CAIXA}uniform sampler2D fTex;uniform vec3 fClaro,fEscuro;uniform vec4 fE,fF,fG;varying vec2 q,tuv;varying vec3 w,wp,sv;varying vec4 bA,bB;varying float a,fr,sb,ch,rb,gr;
void main(){float r=length(q);if(r>1.||a<.004)discard;vec4 t=texture2D(fTex,tuv);float come=.03+fF.y*fr;
float k=a*smoothstep(come-.02,come+fF.x,t.a)*(1.-smoothstep(.8,1.,r))*smoothstep(0.,.14+.10*min(rb,2.),naCaixa(wp,bA,bB)+(t.a-1.)*.22)*smoothstep(-.02,.14,wp.y-ch) /* some macio no asfalto e na lataria */;
if(fG.w>0.)k=mix(k,1.-pow(1.-min(k,.995),1.+fG.w*3.5),smoothstep(.15,.7,t.a));
float l=smoothstep(-.55,.55,q.y*.8+(t.r-.5)*1.5+(t.a-.6)*.35);
if(fG.x>0.){vec3 nn=normalize(vec3(q.x*.9+(t.r-.5)*.8,q.y*.9*fE.x+(t.r-.5)*.9,sqrt(max(.05,1.-r*r))));float d=(dot(nn,sv)+.55)/1.55;l=mix(l,clamp(d*1.05+(t.r-.5)*.35,0.,1.),fG.x);} /* volume: cada bola acesa como uma esfera */
l=min(mix(.72,l,fF.z),1.);vec3 c=mix(fEscuro,fClaro,l);c*=mix(vec3(1.),vec3(.88,.90,.92),fr*.6);c=mix(c,fEscuro*.82,fG.z*sb*(.55+.45*(1.-l))) /* sombra dentro da nuvem */;
if(fG.y>0.){float ct=-sv.z,hg=(1.-.36)/pow(1.+.36-1.2*ct,1.5)*.35;float fino=1.-smoothstep(.2,.85,t.a)*(1.-smoothstep(.55,1.,r));c+=vec3(1.,.86,.62)*fG.y*hg*fino*(1.-sb*.6)*(1.-noite);} /* borda acesa contra o sol */
c=mix(c,vec3(.56,.59,.62)*(.8+.3*l),chuva*.7);vec3 kk=noAr(c,w);gl_FragColor=vec4(max(kk,c*vec3(.40,.47,.53)*.42*noite),k);${FIM}}` }))
  m.userData.m3 = m.material; m.frustumCulled = false; m.renderOrder = 5
  // grade de densidade (sombra propria), igual ao laboratorio
  const CEL = 1.2, G = new Map(), ch_ = (i, j, l) => ((i + 2048) * 4096 + (j + 64)) * 4096 + (l + 2048)
  const veu = p => { const v = 1 - p.vida, e = P.entra / 100; let a = P.forca * (1 - .3 * p.rap) * (v < e ? v / max(.001, e) : ((1 - v) / max(.001, 1 - e)) ** P.some); const c = comp.v * (p.comp || 1); a *= (p.ab ?? 1) * (p.fi ?? 1) /* CORRIDA: escorregada leve, bola mais transparente */; return c === 1 ? a : 1 - (1 - min(a, .995)) ** c } /* comp: menos bolas, cada uma mais forte, a nuvem igual. ab: aberta por quem passa por dentro */
  function grade() { G.clear(); const S = SOL3
    for (const p of V) { if (p.vida <= 0) continue; const kk = ch_(floor(p.x / CEL), floor(p.chao / CEL), floor(p.z / CEL)); G.set(kk, (G.get(kk) || 0) + veu(p) * min(4, p.tam * p.tam)) }
    const d = (i, j, l) => G.get(ch_(i, j, l)) || 0
    for (const p of V) { if (p.vida <= 0) continue; const i = floor(p.x / CEL), j = floor(p.chao / CEL), l = floor(p.z / CEL); let c = 0
      for (let s = 1; s <= 3; s++) c += d(Math.round(i + S.x * s * .8), j + s, Math.round(l + S.z * s * .8)) + .5 * d(i, j + s, l)
      c += .35 * d(i, j, l); p.somb += (1 - exp(-c * .55) - p.somb) * .25 } }
  let quadros = 0, nasc = 0, cortes = 0, somaCorte = 0
  return { m, P, comp, get nasceram() { return nasc }, corte() { const r = { cortes, idade: cortes ? somaCorte / cortes : 0 }; cortes = somaCorte = 0; return r },
    carro(dono, x, z, h, vx, vz, tras, larg) { const c = donos[dono] ||= {}; c.x = x; c.z = z; c.h = h; c.vx = vx; c.vz = vz; c.tras = tras; c.larg = larg; return c },
    // nasce uma bola. chao = altura do asfalto onde ela nasce; gx, gz = quanto o asfalto sobe por metro (ela segue o chao)
    solta(x, y, z, vx, vy, vz, dono = 0, gx = 0, gz = 0, chao = y - .07, cp = 1, fi = 1) { nasc++; const p = V[k]; if (p.vida > 0) { cortes++; somaCorte += p.idade } k = (k + 1) % n; const s = 1 + (Math.random() - .5) * 2 * P.varia
      Object.assign(p, { x, y, z, vx, vy, vz, dono, gx, gz, c0: chao, chao, x0: x, z0: z, vida: 1, fv: max(.2, 1 + (Math.random() - .5) * 2 * P.varia), ft: max(.2, s), idade: 0, gira: Math.random() * 6.283, rod: (Math.random() - .5) * 2, cel: floor(Math.random() * 4), s: Math.random() * 6.283, somb: 0, comp: cp, ab: 1, alt: 0, fi }); const c = donos[dono]; p.rap = c ? P.ventoVel * suave(20, 48, hypot(c.vx, c.vz)) : 0 /* VENTO DA VELOCIDADE */; p.tam = P.tamNasce * p.ft },
    anda(dt) { let viva = false; const f = exp(-dt * P.freio), px = m.material === m.userData.m3 ? 1 : P.pixelForca ?? .28 /* no Pixel a bola e menor e clara: com a forca do 3D a queima vira um bloco branco */; if (P.sombraPropria > 0 && ++quadros % 2 === 0) grade()
      for (let i = 0; i < n; i++) { const p = V[i]; if (p.vida <= 0) { if (J[i * 4]) { J[i * 4] = 0; viva = true } continue } viva = true
        p.vida -= dt / (P.vida * p.fv * (1 - .6 * p.rap)); if (p.vida <= 0) { p.vida = 0; J[i * 4] = 0; continue } p.idade += dt; if (p.ab < 1) p.ab = min(1, p.ab + dt * .5)
        esteira(p, donos[p.dono], P, dt); p.vx *= f; p.vz *= f; const T = P.turbo * suave(0, .6, p.idade)
        p.x += (p.vx + T * sin(p.z * .9 + p.idade * 1.7 + p.s)) * dt; p.z += (p.vz + T * cos(p.x * .8 - p.idade * 1.4 + p.s)) * dt
        p.tam = p.ft * (P.tamNasce + max(0, P.tamFim * (1 - .65 * p.rap) - P.tamNasce) * (1 - exp(-3 * p.idade / max(.05, P.cresce))))
        p.chao = p.c0 + p.gx * (p.x - p.x0) + p.gz * (p.z - p.z0) /* RENTE AO CHAO: o asfalto embaixo dela, onde ela estiver */; if (!(P.rente > .5)) { p.vy = p.vy * f + P.flutua * (1 - p.rap) * dt; p.alt = max(0, p.alt + (p.vy + T * .45 * sin(p.idade * 2.3 + p.s * 2)) * dt) } /* rente 0 (escolha no laboratorio): ela pode subir, como la */ p.y = p.chao + p.alt + p.tam * .76 /* o centro que o Pixel e o Colorido esperam */; p.gira += p.rod * P.gira * dt
        const fr = 1 - p.vida; A[i * 4] = p.x; A[i * 4 + 1] = p.y; A[i * 4 + 2] = p.z; A[i * 4 + 3] = p.tam; J[i * 4] = veu(p) * px; J[i * 4 + 1] = p.cel * .125; J[i * 4 + 2] = p.gira; J[i * 4 + 3] = fr
        Ra[i] = p.rap; Bz[i * 4] = p.chao + p.alt; Bz[i * 4 + 1] = P.corrida ? p.s / 6.283 /* CORRIDA: sem sombra propria, o lugar leva a semente do ruido da borda */ : p.somb; Bz[i * 4 + 2] = p.vx; Bz[i * 4 + 3] = p.vz }
      m.visible = viva; if (viva) aA.needsUpdate = aJ.needsUpdate = aB.needsUpdate = aR.needsUpdate = true },
    vivas() { let c = 0; for (const p of V) if (p.vida > 0) c++; return c },
    // a fumaca de um carro nao esconde o outro (a mesma regra da fumaca antiga, em efeitos.js)
    abre(dt, carros, olho, vistos, minha, perto = 11, nova = 2) { for (const p of V) { if (p.vida <= 0 || p.vida > nova) continue; for (let j = 0; j < carros.length; j++) { const c = carros[j], meu = p.dono === j, dx = p.x - c.x, dz = p.z - c.z; if (!meu && dx * dx + dz * dz < perto) { p.ab = max(.3, p.ab - dt * 3); break }  if (j >= vistos || (meu && ((!j && !minha) || p.vida > .74))) continue
      const ax = c.x - olho.x, az = c.z - olho.z, L = hypot(ax, az), ox = p.x - olho.x, oz = p.z - olho.z, t = (ox * ax + oz * az) / (L * L); if (L < 34 && t > 0 && t < 1 && abs(ox * az - oz * ax) / L < 2.4 * t + min(p.tam, .7) * .75 && !(p.dono === 0 && p.vida > .5)) { p.ab = max(.3, p.ab - dt * 3); break } } } },
    zera() { for (const p of V) p.vida = 0; J.fill(0); aJ.needsUpdate = true } }
}
const UNI = () => ({ sol: { value: SOL3 }, ...CLIMA })

// Uma faixa continua por roda de tras: sai do contato do pneu, alarga e some com a idade. De tras ela deita no asfalto; de lado fica em pe. Com a textura de filamentos.
export function fitasPneu(rodas, P = AJUSTE) {
  const PT = 160, M = rodas * PT * 2, g = new THREE.BufferGeometry(), at = k => { const b = new THREE.BufferAttribute(new Float32Array(M * k), k); b.setUsage(THREE.DynamicDrawUsage); return b }, pos = at(3), tan = at(3), dd = at(4), ch = at(1), ia = at(1), idx = new THREE.BufferAttribute(new Uint32Array(M * 3), 1)
  idx.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('tang', tan); g.setAttribute('dd', dd); g.setAttribute('chao', ch); g.setAttribute('ida', ia); g.setIndex(idx)
  const R = Array.from({ length: rodas }, () => ({ pts: [], corta: true, car: null })), POOL = []
  const UF = { fTex: { value: texFita(P.fitaTex === 'retro' || P.fitaTex === 'macia' ? P.fitaTex : P.fitaTex === 'bolas' ? 'macia' /* no jogo a fita nao usa o desenho da bola: a macia e a mais parecida */ : 'filamentos') }, fClaro: { value: cor(P.claro) }, fEscuro: { value: cor(P.sombra) } , fH: { value: new THREE.Vector4(P.fitaTeto ?? .75, P.fluxo || 0, 0, P.erosao || 0) } }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...UNI(), ...LATARIA_U, ...UF }, vertexShader: `${LATARIA}attribute vec3 tang;attribute vec4 dd;attribute float chao,ida;uniform vec4 fH;varying vec2 fu;varying float al,hy,id;varying vec3 w;varying vec4 bA,bB;
void main(){vec3 c=position;vec3 vd=normalize(c-cameraPosition);vec3 t=normalize(tang+vec3(1e-4,0.,0.));vec3 sd=normalize(vec3(-t.z,0.,t.x));vec3 o=cross(t,vd);float lo=length(o);o=lo>.05?o/lo:sd;o=normalize(o+sd*.35);if(o.y<0.)o=-o;
float ww=dd.x;vec3 oo=o*ww;oo.y=min(oo.y,fH.x);/* RENTE: de lado ela vira um muro baixo, nunca uma parede de 2 m */c.y+=oo.y*.5;vec3 p=c+oo*dd.y*.5;id=ida;fu=vec2(dd.z,dd.y);vec4 vp=viewMatrix*vec4(p,1.);maisPerto(p,bA,bB);al=dd.w*janela(vp,.4) /* NAO TAPAR O CARRO DA CAMERA */;hy=p.y-chao;w=p;gl_Position=projectionMatrix*vp;}`,
    fragmentShader: `${AR}${NA_CAIXA}uniform sampler2D fTex;uniform vec3 fClaro,fEscuro;uniform vec4 fH;varying vec2 fu;varying float al,hy,id;varying vec3 w;varying vec4 bA,bB;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
void main(){float n=.5;if(fH.y>0.){vec2 qq=vec2(fu.x*.55-fH.z*.7,fu.y*1.6+fH.z*.15);n=vn(qq)*.62+vn(qq*2.3+7.)*.38;}/* FLUXO: o veu escoa, como fumaca viva */float ly=fu.y+(n-.5)*fH.y*(.25+.5*id);vec4 t=texture2D(fTex,vec2(clamp(ly,-1.,1.)*.5+.5,fu.x/3.));t.a*=mix(1.,.45+1.1*n,fH.y*(.35+.65*id));if(fH.w>0.){float e2=vn(vec2(fu.x*1.3-fH.z*.6,fu.y*2.7+3.))*.65+vn(vec2(fu.x*3.7,fu.y*5.3)+11.)*.35;t.a*=smoothstep(0.,.35,1.-abs(fu.y)*.85-e2*fH.w*(.3+.7*id));}/* CORRIDA: erosao nas bordas e na cauda */float a=al*t.a*1.6*smoothstep(-.02,.12,hy)*smoothstep(0.,.3,naCaixa(w,bA,bB)) /* some na lataria */;if(a<.004)discard;float l=.5+.35*smoothstep(0.,1.2,hy);vec3 c=mix(fEscuro,fClaro,clamp(l,0.,1.));c=mix(c,vec3(.56,.59,.62),chuva*.7);vec3 k=noAr(c,w);gl_FragColor=vec4(max(k,c*vec3(.40,.47,.53)*.42*noite),a);${FIM}}` }))
  m.frustumCulled = false; m.renderOrder = 4
  const larg = q => (P.fitaLarg0 + (P.fitaLarg1 - P.fitaLarg0) * (1 - exp(-P.fitaCresce * q.idade))) * (1 - .55 * q.rap) /* acima de 170 km/h: fio fino */
  return { m,
    // a roda r esta deixando fita: x, y, z = contato do pneu no chao; e = forca (calor x escorregada); lx, lz = para fora do carro; c = pose do carro (esteira)
    risca(r, x, y, z, e, lx, lz, vx, vz, c) { const F = R[r]; if (!F) return; F.car = c; const L = F.pts, ul = L[L.length - 1]
      if (e > .03) { if (F.corta || !ul || hypot(x - ul.x, z - ul.z) > .35 || ul.idade > .05) { const q = POOL.pop() || {}; F.ua = (F.ua || 0) + (ul && !F.corta ? hypot(x - ul.x, z - ul.z) : 0); Object.assign(q, { u: F.ua % 3000 /* comprimento guardado no ponto: a textura e o ruido nao escorregam quando a cauda some */, x, y, z, chao: y, vx: vx * P.embalo + lx * .4, vz: vz * P.embalo + lz * .4, idade: 0, e, novo: F.corta, rap: P.ventoVel * suave(20, 48, hypot(vx, vz)) }); L.push(q) } F.corta = false } else F.corta = true },
    solta(r) { if (R[r]) R[r].corta = true },
    anda(dt) { const f = exp(-dt * P.freio); let v = 0, k = 0; const I = idx.array; UF.fH.value.z += dt
      for (const F of R) { const L = F.pts; let tira = 0
        for (const q of L) { q.idade += dt; if (q.idade > P.fitaVida * (1 - .4 * q.rap) * (.55 + .45 * min(1, q.e))) { tira++; continue } q.vx *= f; q.vz *= f; esteira(q, F.car, P, dt); q.x += q.vx * dt; q.z += q.vz * dt; q.y = q.chao + P.fitaSobe * q.idade * q.idade * .5 /* RENTE: fitaSobe 0 */ }
        if (L.length - tira > PT) tira = L.length - PT; if (tira) { for (let i = 0; i < tira; i++) POOL.push(L[i]); L.copyWithin(0, tira); L.length -= tira; if (L[0]) L[0].novo = true }
        let u = 0; for (let i = 0; i < L.length; i++) { const q = L[i], a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], vi = P.fitaVida * (1 - .4 * q.rap) * (.55 + .45 * min(1, q.e)), fr = q.idade / vi, al = P.fita * min(1, q.e * 1.4) * (1 - fr) ** 1.3 /* some devagar: o fim do rastro dura */ * suave(0, .06, q.idade) * (q.novo ? 0 : 1)
          u = q.u; for (const lado of [-1, 1]) { pos.setXYZ(v, q.x, q.y, q.z); tan.setXYZ(v, b.x - a.x, b.y - a.y, b.z - a.z); dd.setXYZW(v, larg(q), lado, u, al); ch.setX(v, q.chao); ia.setX(v, min(1, fr)); v++ }
          if (i && !q.novo) { const o = v - 4; I[k++] = o; I[k++] = o + 1; I[k++] = o + 2; I[k++] = o + 1; I[k++] = o + 3; I[k++] = o + 2 } } }
      g.setDrawRange(0, k); m.visible = k > 0; if (k) pos.needsUpdate = tan.needsUpdate = dd.needsUpdate = ch.needsUpdate = ia.needsUpdate = idx.needsUpdate = true },
    zera() { for (const F of R) { for (const q of F.pts) POOL.push(q); F.pts.length = 0; F.corta = true } m.visible = false } }
}
