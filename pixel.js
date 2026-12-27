// FILTRO DE PIXEL: desenha o jogo pequeno (uns 290 pontos de lado medio), troca cada cor pela mais parecida de uma paleta curta e contorna os carros. Vale por cima do 3D e do poster
import { THREE } from './estudio.js'
const { max, round, ceil, sqrt, cbrt, cos, PI } = Math

// a paleta: rampas curtas, do escuro para o claro. A sombra e colorida, nunca preta, para tudo se ler numa olhada
const PALETA = ['#14122a', '#26233f', '#3a3852', '#4f4e68', '#66667e', '#82849a', '#a2a5b8', '#c6cad8', '#e6e9ee', '#ffffff', // asfalto, sombra, prata
  '#1b2f74', '#1f4cb0', '#2f6bd8', '#4f9bf0', '#86c6f8', '#bfe4f8', '#e2f4f6', // ceu, mar e carro azul
  '#12403c', '#1f6a48', '#3a9450', '#6cbc48', '#a8dc58', '#dcf08c', // mato e mata
  '#3c2434', '#6c3c34', '#a4583c', '#d4804c', '#f0b070', '#f8dcac', '#fff4d4', // terra, tronco e luz do fim de tarde
  '#6e1430', '#b01c38', '#e23a34', '#f8683c', '#fc9c38', '#ffc820', '#ffe868', // carros, faixa amarela e placas
  '#46786c', '#74a48c', '#a8ccb0', '#5c7cac', '#8cb0d4', '#4c3a48', '#8c7078', '#c0a49c', // o que esta longe, e os cinzas quentes
  '#0f6a7c', '#28a0a4', '#7cd4c0'] // agua rasa e lanterna apagada
// a do PIXEL 3D: rampas mais longas, todas com os mesmos degraus de claro e escuro, para a cor da cena nao pular de familia (laranja que virava vermelho, azul da noite que virava roxo, rastro vermelho que virava cinza)
const PALETA3 = [
  '#15151e', '#1d1d26', '#25252e', '#2e2e36', '#37373d', '#404046', '#4a4a4e', '#545457', '#5f5d5b', '#73716f', '#878683', '#9a9b9e', '#b2b4b9', '#cbced3', '#e6e8ec', '#ffffff', // asfalto e prata
  '#0b0d21', '#131832', '#1c2746', '#26375a', '#354a70', '#455e86', '#5a769f', '#7491b9', '#92adcf', '#b3cae2', // ceu e pista a noite
  '#2757b6', '#3372cd', '#4d8edc', '#70a9e4', '#95c3eb', '#bdddf2', // ceu de dia e carro azul
  '#0d251b', '#193825', '#2d4b2b', '#456232', '#5e7937', '#7b9443', '#9bb054', '#c4cc76', // mato
  '#0b1918', '#142826', '#233b38', '#35514c', // copas no escuro
  '#191f2c', '#283040', '#3b4557', '#4f5c6f', '#67768a', // nuvem e pista entre o cinza e o azul
  '#45655c', '#5d8073', '#799b8b', '#9db9a9', // mata distante
  '#221815', '#362320', '#4f322b', '#6b4035', '#884f3d', '#a55f45', '#c17150', '#d68861', '#e2aa7e', '#ead0aa', '#f7eed5', // terra e tronco
  '#4b262b', '#6a353a', '#89474b', '#a75b5d', '#c27777', // reflexo da lanterna no molhado
  '#4e353a', '#69484e', '#825e63', '#9c7478', // o mesmo, sumindo
  '#444e81', '#5a639f', '#737ab8', '#8d93cc', '#a8addb', // carro branco na lua
  '#c3b8b0', '#ddd2c8', '#f2eae0', // branco quente
  '#ac7b43', '#ca924c', '#e5b05d', // faixa amarela no escuro
  '#2a1923', '#3f2835', '#543848', '#6e4d5c', // luz do freio na pista azulada
  '#2b2136', '#3d324b', '#534663', // o mesmo, sumindo
  '#54595d', '#676d70', '#7b8185', '#8f979a', '#a0a9ad', '#b6bfc5', '#ccd6dc', // mata e ceu na chuva
  '#7c89a8', '#94a0c4', '#afbad8', '#cdd4e7', // sombra do carro branco
  '#40101d', '#651725', '#8b1d26', '#ac2727', '#d02d27', '#ef3e31', '#f47062', // vermelhos
  '#5b260f', '#7c3412', '#9f4312', '#be530d', '#de680f', '#f48815', '#fbb120', '#fcd443', '#fdf19d', // laranja e amarelo
  '#0f505d', '#117780', '#3b9d9d', '#7ec7be', // agua
  '#3b1a3d', '#5f2c5b', '#824376'] // roxos
const MORNOS = ['#2b2723', '#3b352f', '#4e463d', '#645a4e', '#7e7262', '#9a8d7a'] // luz amarelada do farol no asfalto, so de noite: sem estes ela virava pintinha laranja; de dia eles deixavam a pista marrom
const CEU = ['#a4c6e6', '#c0d3e7', '#d2deea', '#dde4ec', '#171d22', '#20272d', '#2b3338', '#384147', '#544e4c', '#6c6562', '#857d78', '#7e3f68', '#b0628f', '#d38db2' /* ipe rosa. Azul de hortensia aqui nao: tingia as nuvens de lilas */] // os tres ultimos: brilho do sol no asfalto, que virava pinta rosa. Antes deles, quatro: asfalto molhado, que caia no verde das copas. Os outros: entre o azul do ceu e a nuvem, so de dia: sem estes a beirada da nuvem caia no lilas do carro branco e virava um anel
const TARDE = ['#3a3654', '#544a6c', '#6f5c80', '#8c6f8c', '#a98292', '#c4938f', '#dba488', '#eeb882', '#f8d29a', '#f29a5c', '#d97a50'] // ceu do fim de tarde, do roxo ao laranja
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
const lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const l = cbrt(.4122 * r + .5363 * g + .0515 * b), m = cbrt(.2119 * r + .6807 * g + .1074 * b), s = cbrt(.0883 * r + .2817 * g + .6300 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.9780 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s] }
function tabela(pal, vivo, wl, wc, n = 32) { // para cada cor possivel (32 x 32 x 32), a da paleta. Feita uma vez; o celular so consulta
  const cores = pal.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), L = cores.map(c => lab(...c.map(v => v / 255))), D = new Uint8Array(n * n * n * 4); let o = 0
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) { let [l, u, v] = lab(r / (n - 1), g / (n - 1), b / (n - 1)); l = l + .055 * (1 - cos(l * 2 * PI)) * (l < .5 ? .2 : .5); u *= vivo; v *= vivo // um fio mais claro e mais vivo que o 3D, como num console
    let q = 0, menor = 9; for (let k = 0; k < L.length; k++) { const d = (L[k][0] - l) ** 2 * wl + (L[k][1] - u) ** 2 * wc + (L[k][2] - v) ** 2 * wc; if (d < menor) { menor = d; q = k } } D.set(cores[q], o); D[o + 3] = 255; o += 4 }
  const t = new THREE.Data3DTexture(D, n, n, n); t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t }

const FILTRO = `precision highp sampler3D;layout(location=0) out vec4 o;uniform sampler2D a;uniform highp sampler2D z;uniform sampler3D t;uniform mat4 caixa[5];uniform int quantos;uniform vec2 plano;uniform float noit,grao,fino,contraste,vivo,forca;uniform vec3 fio,tinta,banho;uniform sampler2D halo;const float BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float inv(ivec2 p){float d=texelFetch(z,p,0).r;return mix(1./plano.x,1./plano.y,d);} // um sobre a distancia: numa superficie plana ela cresce por igual, entao so a beirada das coisas da degrau
bool carro(ivec2 p){vec4 v=vec4((vec2(p)+.5)/vec2(textureSize(a,0))*2.-1.,texelFetch(z,p,0).r*2.-1.,1.);for(int k=0;k<quantos;k++){vec4 q=caixa[k]*v;vec3 c=q.xyz/q.w;if(abs(c.x)<2.8&&abs(c.z)<1.16&&c.y>.08&&c.y<2.15)return true;}return false;} // este ponto esta dentro da caixa de algum carro?
void main(){ivec2 p=ivec2(gl_FragCoord.xy),M=textureSize(a,0)-1;vec3 c=texelFetch(a,p,0).rgb;float i0=inv(p),fora=0.,leve=0.,clara=max(c.r,max(c.g,c.b));
 for(int k=0;k<4;k++){ivec2 v=k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1),q=clamp(p+v,ivec2(0),M);float n=inv(q),e=(n+inv(clamp(p-v,ivec2(0),M))-2.*i0)/i0;if(e>.10&&n>.016){if(carro(q)&&!(e<.22&&carro(p))){vec3 cq=texelFetch(a,q,0).rgb,dq=abs(cq-c);if(!(min(min(cq.r,cq.g),cq.b)>.62&&max(dq.r,max(dq.g,dq.b))<.07))fora=max(fora,fino<.5?1.:mix(.22,1.,smoothstep(.024,.060,n))*(1.-noit*.85*smoothstep(.62,.90,clara)));} /* v81: longe (16 a 40 m) o traco afina, e de noite some onde o fundo e luz (facho, chama): la ele parecia adesivo *//* carro escondido na fumaca clara: os dois lados da beirada tem a mesma cor, entao nao ha o que contornar (o traco sobrava sozinho no branco) */else if(n>.03&&e>.5)leve=1.;}}
 float g=grao;if(fino>.5){vec3 s=c;float n=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec3 q=texelFetch(a,clamp(p+ivec2(x,y),ivec2(0),M),0).rgb,d=abs(q-c);float w=max(0.,1.-max(d.r,max(d.g,d.b))/.09);s+=q*w;n+=w;}c=s/n; // junta com os vizinhos parecidos: some o chuvisco da textura e a beirada fica
  if(i0>.016&&carro(p)){g*=.4;ivec2 q=clamp(p+ivec2(0,1),ivec2(0),M);if(i0>.03&&inv(q)<i0*.93&&!carro(q))c+=fio*(1.-c);}} // no carro, menos trama e um fio de luz na borda de cima: ele nao some no escuro
 if(forca>.001){vec3 h=texture(halo,(vec2(p)+.5)/vec2(M+1)).rgb*forca;c=1.-(1.-min(c,1.))*(1.-min(h,1.));} // o brilho entra antes da paleta: o halo tambem vira pixel
 if(fino>.5){c*=banho;float l=dot(c,vec3(.3,.59,.11)),so=1.-smoothstep(.0,.55,l);c=clamp(mix(vec3(l),c,vivo),0.,1.);c=mix(c,c*c*(3.-2.*c),contraste)+tinta*so;} // ACABAMENTO: contraste em S e sombra colorida, conforme o clima
 c+=(BAYER[(p.y&3)*4+(p.x&3)]/15.-.5)*g;c=mix(c,c*.62,leve*.6); // trama 4 x 4: degraus finos no lugar do xadrez
 c=texture(t,(clamp(c,0.,1.)*31.+.5)/32.).rgb;o=vec4(mix(c,mix(vec3(.078,.070,.165),vec3(.055,.05,.12),fino),fora),1.);}`

// BRILHO: so o que e muito claro (farol, lanterna, chama, faisca) vaza um pouco. Feito na metade do tamanho, antes da paleta, em tres passadas curtas
const CLARO = `precision highp float;layout(location=0) out vec4 o;uniform sampler2D a;uniform highp sampler2D z;uniform float corte,noite;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2,M=textureSize(a,0)-1;vec3 s=vec3(0.);for(int k=0;k<4;k++){ivec2 q=min(p+ivec2(k&1,k>>1),M);vec3 c=texelFetch(a,q,0).rgb;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),cor=(m-n)/max(m,.01),w=smoothstep(corte,mix(1.,.93,noite),m)*mix(smoothstep(.35,.75,cor),mix(.45,1.,smoothstep(.10,.5,cor)),noite);if(texelFetch(z,q,0).r>=1.)w*=noite;s+=c*w*(1.+.9*smoothstep(.35,.8,cor));}o=vec4(s*.25,1.);}` // de dia, so o que tem cor propria (lanterna, chama): faixa branca, ceu e lataria clara nao vazam
const BORRA = `precision highp float;layout(location=0) out vec4 o;uniform sampler2D a;uniform vec2 rumo;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(a,0));vec3 s=texture(a,u).rgb*.2270;s+=(texture(a,u+rumo*1.3846).rgb+texture(a,u-rumo*1.3846).rgb)*.3162+(texture(a,u+rumo*3.2308).rgb+texture(a,u-rumo*3.2308).rgb)*.0703;o=vec4(s,1.);}`
export function filtroPixel(R) {
  const U = { a: { value: null }, z: { value: null }, t: { value: null }, caixa: { value: Array.from({ length: 5 }, () => new THREE.Matrix4()) }, quantos: { value: 0 }, noit: { value: 0 }, plano: { value: new THREE.Vector2(1, 1) }, grao: { value: .032 }, fino: { value: 0 }, fio: { value: new THREE.Vector3() }, halo: { value: null }, forca: { value: 0 }, contraste: { value: 0 }, vivo: { value: 1 }, tinta: { value: [0, 0, 0] }, banho: { value: [1, 1, 1] } }, T = []
  const passo = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }), UC = { a: U.a, z: U.z, corte: { value: .8 }, noite: { value: 0 } }, UB = { a: { value: null }, rumo: { value: new THREE.Vector2() } }, claro = passo(CLARO, UC), borra = passo(BORRA, UB); let H1 = null, H2 = null
  const tela = new THREE.Scene(), olho = new THREE.Camera(), tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: FILTRO, depthTest: false, depthWrite: false, toneMapped: false })); tri.frustumCulled = false; tela.add(tri); const final = tri.material, roda = (m, onde) => { tri.material = m; R.setRenderTarget(onde); R.render(tela, olho) }
  let alvo = null; const V = new THREE.Matrix4()
  return {
    tamanho(w, h, cam) { const px = max(2, round(sqrt(w * h) / 290)), c = ceil(w / px), l = ceil(h / px), t = R.domElement; R.setPixelRatio(1); R.setSize(c, l, false); t.style.cssText = `width:${c * px}px;height:${l * px}px;image-rendering:pixelated`; cam.aspect = c / l
      if (alvo?.width === c && alvo.height === l) return; alvo?.dispose(); alvo = new THREE.WebGLRenderTarget(c, l, { samples: 4, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); alvo.texture.internalFormat = 'RGBA8'; alvo.isXRRenderTarget = true // a folha recebe a cor ja pronta, igual a da tela
      alvo.depthTexture = new THREE.DepthTexture(c, l, THREE.UnsignedIntType); U.a.value = alvo.texture; U.z.value = alvo.depthTexture; H1?.dispose(); H2?.dispose(); [H1, H2] = [0, 1].map(() => new THREE.WebGLRenderTarget(ceil(c / 2), ceil(l / 2), { depthBuffer: false, generateMipmaps: false })); U.halo.value = H1.texture },
    // v = esta sobre o 3D (paleta longa e imagem limpa); no colorido fica como sempre foi. noite 0..1: a cor do fio de luz
    modo(v, noite, look, tarde = 0) { if (look) { U.contraste.value = look.contraste; U.vivo.value = look.vivo; U.tinta.value = look.tinta; U.banho.value = look.banho; [U.forca.value, UC.corte.value] = look.brilho; UC.noite.value = noite } U.noit.value = noite; const q = v ? noite > .5 ? 2 : tarde > .12 ? 3 : 1 : 0; T[q] ||= v ? tabela(q === 3 ? [...PALETA3, ...CEU.slice(0, -3) /* sem o rosa do ipe: ele tomava o ceu da tarde */, ...TARDE] : q > 1 ? [...PALETA3, ...MORNOS] : [...PALETA3, ...CEU], q === 2 ? 1.2 : 1.35, 1.1, 2.8) /* de noite menos vivo: o luar ja pinta tudo de azul */ : tabela(PALETA, 1.22, 1.1, 2.6); U.t.value = T[q]; U.fino.value = +v; U.grao.value = v ? .016 : .024; U.fio.value.set(1 - .38 * noite, .97 - .23 * noite, .9 + .1 * noite).multiplyScalar(.22) },
    // carros: o grupo de cada um. A conta leva um ponto da tela para dentro do carro: ali o contorno e forte
    desenha(cena, cam, carros) { R.setRenderTarget(alvo); R.render(cena, cam); V.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); U.plano.value.set(cam.near, cam.far); let k = 0; for (const g of carros) if (g.visible && k < 5) U.caixa.value[k++].copy(g.matrixWorld).invert().multiply(V); U.quantos.value = k
      if (U.forca.value > .001) { roda(claro, H1); const w = H1.width, h = H1.height; UB.a.value = H1.texture; UB.rumo.value.set(1 / w, 0); roda(borra, H2); UB.a.value = H2.texture; UB.rumo.value.set(0, 1 / h); roda(borra, H1) }
      roda(final, null) },
    // a troca de tabela no meio da corrida nao pode travar a imagem: todas sao feitas antes da largada
    prepara(v) { if (v) { this.modo(v, 1); this.modo(v, 0, null, 1) } this.modo(v, 0) },
    solta() { alvo?.dispose(); H1?.dispose(); H2?.dispose(); alvo = H1 = H2 = null; R.domElement.style.cssText = '' } } }
