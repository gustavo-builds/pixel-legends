// hoje = o filtro de sempre, sem mudar uma linha (pixel0.js). As outras usam a mesma cena 3D, a mesma paleta e o mesmo contorno de carro.
import { THREE } from './estudio.js'
import { filtroPixel as deHoje, tabela, PALETA3, MORNOS, CEU, TARDE } from './pixel0.js'
const { max, min, round, ceil, sqrt } = Math
// pts = pontos de lado medio (raiz de largura x altura) em que o 3D e desenhado; sobe = quantos pontos do 3D viram um ponto da tela
// Cada estilo lembra uma epoca. vista = ate onde a mata e desenhada (1 = 520 m, como no jogo): o bloco esconde o que passa disso
export const OPCOES = {
  hoje: { nome: 'Pixel clássico', era: 'cor forte e contorno' },
  ponto: { nome: '8 bits', era: 'poucas cores e pontinhos', pts: 400, ms: 0, vista: .55 },
  forte: { nome: '16 bits', era: 'bloco grande, cor viva', pts: 290, junta: 2, ms: 0, vista: .6 },
  trinta: { nome: '32 bits', era: 'cor granulada, sem contorno', pts: 350, ms: 0, vista: .6 },
  tubo: { nome: 'Fliperama', era: 'linhas de tela de tubo', pts: 480, tubo: 1, ms: 0, vista: .7 },
  traco: { nome: 'Desenho animado', era: 'contorno em volta de tudo', pts: 480, ms: 0, vista: .6 },
  limpo: { nome: '128 bits', era: 'imagem macia, sem bloco', macio: 1, pts: 580, ms: 0, vista: .75 },
  longe: { nome: 'Pixel moderno', era: 'carro em bloco, paisagem fina', pts: 580, ms: 0, vista: .7 },
}
// a paleta do pontilhado: 47 cores tiradas da paleta de hoje, para o jogo continuar com a mesma cor
const CURTA = ['#15151e', '#2e2e36', '#4a4a4e', '#5f5d5b', '#878683', '#b2b4b9', '#e6e8ec', '#ffffff', '#2757b6', '#4d8edc', '#70a9e4', '#95c3eb', '#c0d3e7', '#dde4ec', '#0d251b', '#2d4b2b', '#5e7937', '#9bb054', '#c4cc76', '#45655c', '#799b8b', '#9db9a9', '#221815', '#4f322b', '#884f3d', '#c17150', '#e2aa7e', '#f7eed5', '#283040', '#4f5c6f', '#40101d', '#8b1d26', '#d02d27', '#f47062', '#9f4312', '#f48815', '#fcd443', '#117780', '#7ec7be', '#e3d2a0', '#cdb987', '#a08d5c', '#54614a', '#7b8762', '#a9b28f'], CURTAS = { 1: ['#b0628f', '#d38db2', '#8d93cc'], 2: ['#0b0d21', '#1c2746', '#354a70', '#5a769f', '#92adcf'], 3: TARDE }
const AREIA = ['#f0e2b4', '#e3d2a0', '#cdb987', '#b9a570', '#a08d5c', '#857548', '#d3c7a6', '#b7ab8c', '#998e74', '#7a715c', '#9a9150', '#3e4b3a', '#54614a', '#6f7c60', '#8d9a7e', '#a9b49a', '#66724e', '#7b8762', '#929d78', '#a9b28f', '#70775f', '#868c74', '#9ea38b']
const V0 = 'void main(){gl_Position=vec4(position,1.);}'
const COMUM = `precision highp float;precision highp int;precision highp sampler3D;layout(location=0) out vec4 o;uniform sampler2D a,halo;uniform highp sampler2D z;uniform sampler3D t;uniform mat4 caixa[7];uniform vec4 ret[7],todos;uniform int quantos;uniform vec2 plano,sai;uniform float noit,cor,contraste,vivo,forca,grao;uniform vec3 fio,tinta,banho;
const float B4[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
ivec2 M(){return textureSize(a,0)-1;}ivec2 pr(ivec2 p){return clamp(p,ivec2(0),M());}
float bay(ivec2 p){return B4[(p.y&3)*4+(p.x&3)]/15.-.5;}
float bay8(ivec2 p){return (B4[(p.y&3)*4+(p.x&3)]+B4[((p.y>>2)&1)*8+((p.x>>2)&1)*2+0]*.25)/16.-.48;}
float inv(ivec2 p){return mix(1./plano.x,1./plano.y,texelFetch(z,pr(p),0).r);}
bool perto_(ivec2 p,int e){vec2 q=vec2(p);float f=float(e);return q.x>=todos.x-f&&q.y>=todos.y-f&&q.x<=todos.z+f&&q.y<=todos.w+f;}
int qual(ivec2 p){p=pr(p);if(!perto_(p,0))return -1;vec2 w=vec2(p);vec4 v=vec4((vec2(p)+.5)/vec2(textureSize(a,0))*2.-1.,texelFetch(z,p,0).r*2.-1.,1.);for(int k=0;k<quantos;k++){if(w.x<ret[k].x||w.y<ret[k].y||w.x>ret[k].z||w.y>ret[k].w)continue;vec4 q=caixa[k]*v;vec3 c=q.xyz/q.w;if(abs(c.x)<2.8&&abs(c.z)<1.16&&c.y>.08&&c.y<2.15)return k;}return -1;}
bool carro(ivec2 p){return qual(p)>=0;}
// contorno dos carros, a mesma conta de hoje; e = passo em pontos (traco de mais de um ponto quando a tela e fina)
float contorno(ivec2 p,vec3 c,int e_){if(!perto_(p,e_+1))return 0.;float i0=inv(p),fora=0.,clara=max(c.r,max(c.g,c.b));for(int k=0;k<4;k++){ivec2 v=(k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1))*e_,q=pr(p+v);float n=inv(q),e=(n+inv(p-v)-2.*i0)/i0;if(e>.10&&n>.016&&carro(q)&&!(e<.22&&carro(p))){vec3 cq=texelFetch(a,q,0).rgb,dq=abs(cq-c);if(!(min(min(cq.r,cq.g),cq.b)>.62&&max(dq.r,max(dq.g,dq.b))<.07))fora=max(fora,mix(.22,1.,smoothstep(.024,.060,n))*(1.-noit*.85*smoothstep(.62,.90,clara)));}}return fora;}
vec3 alisa(ivec2 p,vec3 c,float lim){vec3 mi=vec3(9.),ma=vec3(-9.);bool sol_=texelFetch(z,p,0).r>=1.;if(!sol_){for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec3 q=texelFetch(a,pr(p+ivec2(x,y)),0).rgb;mi=min(mi,q);ma=max(ma,q);}c=clamp(c,mi,ma);}vec3 s=c;float n=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec3 q=texelFetch(a,pr(p+ivec2(x,y)),0).rgb,d=abs(q-c);float w=max(0.,1.-max(d.r,max(d.g,d.b))/lim);s+=q*w;n+=w;}return s/n;}
vec3 brilha(vec3 c,vec2 u){if(forca>.001){vec3 h=texture(halo,u).rgb*forca;c=1.-(1.-min(c,1.))*(1.-min(h,1.));}return c;}
vec3 acaba(vec3 c){c*=banho;float l=dot(c,vec3(.3,.59,.11)),so=1.-smoothstep(.0,.55,l);c=clamp(mix(vec3(l),c,vivo),0.,1.);return mix(c,c*c*(3.-2.*c),contraste)+tinta*so;}
vec3 paleta(vec3 c){c=clamp(c,0.,1.);vec3 q=texture(t,(c*31.+.5)/32.).rgb;float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));return mix(q,mix(vec3(dot(q,vec3(.3,.59,.11))),q,.15),1.-smoothstep(.035,.095,s));} // cor quase cinza continua cinza: sem isto a sombra ganhava aneis vermelhos e a nuvem de chuva ficava lilas
vec3 paletaMacia(vec3 c){return mix(c,paleta(c),.5);}
const vec3 TINTA=vec3(.055,.05,.12);
vec3 fioDeLuz(ivec2 p,vec3 c,int e_){if(!perto_(p,1))return c;float i0=inv(p);if(i0>.03&&carro(p)){ivec2 q=pr(p+ivec2(0,e_));if(inv(q)<i0*.93&&!carro(q))c+=fio*(1.-c);}return c;}
`
const F = {
  // 32 bits: nenhuma paleta nem contorno. A cor cai em poucos degraus por canal, com a trama de 4x4 pontos aparecendo no ceu, na sombra e na lataria
  trinta: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=alisa(p,texelFetch(a,p,0).rgb,.03);c=acaba(brilha(c,(vec2(p)+.5)/vec2(M()+1)));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.9)*vec3(1.,.985,.95);const float N=17.;c=floor(c*N+.5+bay(p)*.96)/N;o=vec4(c,1.);}`,
  // 2. o bloco e do tamanho de hoje, mas cada um nasce de 9 pontos e pesa mais o que e diferente da media: o detalhe pequeno ganha do fundo
  forte: `void main(){ivec2 P=ivec2(gl_FragCoord.xy);vec3 m=vec3(0.),b=vec3(0.);const int J=2;ivec2 p=P*J;for(int y=0;y<J;y++)for(int x=0;x<J;x++)b+=texelFetch(a,pr(p+ivec2(x,y)),0).rgb;b/=4.;vec3 g=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)g+=texelFetch(a,pr(p+ivec2(x,y)*J),0).rgb;g=mix(b,g/9.,.5);
 vec3 s=vec3(0.);float n=0.;for(int y=0;y<J;y++)for(int x=0;x<J;x++){vec3 c=texelFetch(a,pr(p+ivec2(x,y)),0).rgb,d=c-g;float w=.015+pow(length(d)+max(0.,dot(d,vec3(.3,.59,.11)))*.4,1.6);s+=c*w;n+=w;}vec3 c=s/n;c=mix(b,c,.9);
 ivec2 q=p;float f=contorno(q,c,J);bool k=inv(q)>.016&&carro(q);if(k)c=mix(c,b,.6);c=fioDeLuz(q,c,J);c=acaba(brilha(c,(vec2(q)+.5)/vec2(M()+1)));{float s_=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+cor*smoothstep(.12,.3,s_));}c=paleta(c);o=vec4(mix(c,TINTA,f),1.);}`,
  // 3. perto o bloco e grande, quase o de hoje; de 20 m em diante cai pela metade. O detalhe some e longe: la o pixel afina. Custa o mesmo que o fino
  longe: `void main(){ivec2 p=ivec2(gl_FragCoord.xy),b=(p>>1)<<1;float d=max(max(inv(b),inv(b+1)),max(inv(b+ivec2(1,0)),inv(b+ivec2(0,1))));bool perto=d>1./20.;ivec2 q=perto?b:p;int n=perto?2:1;vec3 c=perto?(texelFetch(a,pr(b),0).rgb+texelFetch(a,pr(b+1),0).rgb+texelFetch(a,pr(b+ivec2(1,0)),0).rgb+texelFetch(a,pr(b+ivec2(0,1)),0).rgb)*.25:alisa(p,texelFetch(a,p,0).rgb,.05);float f=contorno(q,c,n);c=fioDeLuz(q,c,n);c=acaba(brilha(c,(vec2(q)+.5)/vec2(M()+1)));c=paleta(c+bay(p/n)*grao*(perto?1.:.8));o=vec4(mix(c,TINTA,f),1.);}`,
  // 4. poucas cores e pontinhos trancados fazendo as cores do meio, em tela fina
  ponto: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(a,p,0).rgb;float f=contorno(p,c,1);c=alisa(p,c,.04);bool k=inv(p)>.016&&carro(p);c=fioDeLuz(p,c,1);c=acaba(brilha(c,(vec2(p)+.5)/vec2(M()+1)));c=paleta(c+bay(p)*(k?.05:.125));o=vec4(mix(c,TINTA,f),1.);}`,
  // 5. pixel art desenhada: luz em degraus, linha escura de um ponto em volta de tudo que se destaca, fio claro nas quinas
  traco: `float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float salto(ivec2 p){float i0=inv(p),m=0.;for(int k=0;k<4;k++){ivec2 v=k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1);float n=inv(p+v);float e=(n+inv(p-v)-2.*i0)/i0;if(n>.012)m=max(m,e*smoothstep(.012,.024,n));}return m;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(a,p,0).rgb;float f=contorno(p,c,1);c=alisa(p,c,.05);bool k=inv(p)>.016&&carro(p);c=fioDeLuz(p,c,1);c=acaba(brilha(c,(vec2(p)+.5)/vec2(M()+1)));
 float s=salto(p),i0=inv(p);int viz=0;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)if((x!=0||y!=0)&&salto(p+ivec2(x,y))>.25)viz++;float linha=k?0.:smoothstep(.30,.60,s)*(viz>5?0.:viz>4?.4:1.);
 float quina=0.;if(!k&&i0>.006){float u=inv(p+ivec2(0,1));if((i0-u)/i0>.18&&inv(p-ivec2(0,1))>i0*.93)quina=1.;}
 bool ceu=texelFetch(z,p,0).r>=1.;float l=lum(c),N=15.,q=(floor(l*N+bay(p)*.25)+.5)/N;c*=mix(1.,clamp(q/max(l,.02),.7,1.35),ceu?0.:.8);c+=quina*.10*(1.-c)*(1.-noit*.5);c=mix(c,c*vec3(.36,.36,.48),linha*.9);c=paleta(c);o=vec4(mix(c,TINTA,f),1.);}`,
  // 8. a cor e o contorno do pixel numa imagem limpa; o pixel fica no painel e nas letras
  limpo: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(a,p,0).rgb;float f=contorno(p,c,1);{vec3 N=texelFetch(a,pr(p+ivec2(0,1)),0).rgb,S_=texelFetch(a,pr(p-ivec2(0,1)),0).rgb,E=texelFetch(a,pr(p+ivec2(1,0)),0).rgb,W_=texelFetch(a,pr(p-ivec2(1,0)),0).rgb,q=(N+S_+E+W_)*.25;const vec3 Y=vec3(.3,.59,.11);float lc=dot(c,Y),ln=dot(N,Y),ls=dot(S_,Y),le=dot(E,Y),lw=dot(W_,Y),mi=min(lc,min(min(ln,ls),min(le,lw))),ma=max(lc,max(max(ln,ls),max(le,lw)));c=mix(c,q,.55*smoothstep(.05,.22,ma-mi));} /* borda macia, como num video de TV */c=acaba(brilha(c,(vec2(p)+.5)/vec2(M()+1)));o=vec4(mix(c,TINTA,f*.55),1.);}`,
}
// 7. tela de fliperama: cada linha do jogo e um feixe de luz, mais gordo onde e claro, com um fio de mascara colorida
const TUBO1 = `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(a,p,0).rgb;float f=contorno(p,c,1);o=vec4(mix(acaba(brilha(c,(vec2(p)+.5)/vec2(M()+1))),TINTA,f*.9),1.);}`
const TUBO2 = `precision highp float;layout(location=0) out vec4 o;uniform sampler2D a;uniform vec2 sai;void main(){vec2 S=vec2(textureSize(a,0)),u=gl_FragCoord.xy/sai;float y=u.y*S.y,l=floor(y),d=y-l-.5;vec3 c=texture(a,vec2(u.x,(l+.5)/S.y)).rgb;float cl=dot(c,vec3(.3,.59,.11)),k=1.-(1.-.55*cl)*.34*smoothstep(.0,.5,abs(d))*2.*step(.0,-d);c*=k*1.2;int m=int(gl_FragCoord.x)%3;c*=m==0?vec3(1.06,.96,.96):m==1?vec3(.96,1.06,.96):vec3(.96,.96,1.06);vec2 v=u*2.-1.;o=vec4(c*(1.-.05*dot(v,v)),1.);}` // so uma leitura por ponto: a conta pesada ja foi feita na tela pequena
const CLARO = `precision highp float;layout(location=0) out vec4 o;uniform sampler2D a;uniform highp sampler2D z;uniform float corte,noite;uniform vec2 esc;void main(){ivec2 M=textureSize(a,0)-1;vec3 s=vec3(0.);for(int k=0;k<4;k++){ivec2 q=min(ivec2((gl_FragCoord.xy-.5+vec2(k&1,k>>1)*.5+.25)*esc),M);vec3 c=texelFetch(a,q,0).rgb;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)),cor=(m-n)/max(m,.01),w=smoothstep(corte,mix(1.,.93,noite),m)*mix(smoothstep(.35,.75,cor),mix(.45,1.,smoothstep(.10,.5,cor)),noite);if(texelFetch(z,q,0).r>=1.)w*=noite;s+=c*w*(1.+.9*smoothstep(.35,.8,cor));}o=vec4(s*.25,1.);}`
const BORRA = `precision highp float;layout(location=0) out vec4 o;uniform sampler2D a;uniform vec2 rumo;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(a,0));vec3 s=texture(a,u).rgb*.2270;s+=(texture(a,u+rumo*1.3846).rgb+texture(a,u-rumo*1.3846).rgb)*.3162+(texture(a,u+rumo*3.2308).rgb+texture(a,u-rumo*3.2308).rgb)*.0703;o=vec4(s,1.);}`
let escolha = null; try { escolha = localStorage.getItem('serra-pixel-opcao') } catch { } if (!OPCOES[escolha]) escolha = 'hoje'
let vivoAgora = null; export const opcaoPixel = () => escolha; export function trocaPixel(k) { if (!OPCOES[k]) return; escolha = k; vivoAgora?.folgado(); try { localStorage.setItem('serra-pixel-opcao', k) } catch { } vivoAgora?.refaz(); globalThis.dispatchEvent?.(new Event('estilo-pixel')) }
globalThis.__pixel = { OPCOES, opcao: opcaoPixel, troca: trocaPixel }
export function filtroPixel(R) {
  const velho = deHoje(R), T = {}, mats = {}, u4 = n => ({ value: Array.from({ length: n }, () => new THREE.Matrix4()) }), v0 = v => ({ value: v })
  const U = { a: v0(null), z: v0(null), t: v0(null), halo: v0(null), caixa: u4(7), ret: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) }, todos: v0(new THREE.Vector4(1, 1, 0, 0)), quantos: v0(0), plano: v0(new THREE.Vector2(1, 1)), sai: v0(new THREE.Vector2(1, 1)), noit: v0(0), cor: v0(0), contraste: v0(0), vivo: v0(1), forca: v0(0), grao: v0(.016), fio: v0(new THREE.Vector3()), tinta: v0([0, 0, 0]), banho: v0([1, 1, 1]) }
  const passo = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: V0, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false })
  const UC = { a: U.a, z: U.z, corte: v0(.8), noite: v0(0), esc: v0(new THREE.Vector2(1, 1)) }, UB = { a: v0(null), rumo: v0(new THREE.Vector2()) }, claro = passo(CLARO, UC), borra = passo(BORRA, UB)
  const tela = new THREE.Scene(), olho = new THREE.Camera(), tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), claro); tri.frustumCulled = false; tela.add(tri); const roda = (m, onde) => { tri.material = m; R.setRenderTarget(onde); R.render(tela, olho) }, V = new THREE.Matrix4()
  const U2 = { a: v0(null), sai: U.sai }, tubo2 = passo(TUBO2, U2), P4 = new THREE.Vector4(), VPc = new THREE.Matrix4(), VPv = new THREE.Matrix4(); let G1 = null, alvo = null, H1 = null, H2 = null, W = 0, H = 0, C = null, estado = [true, 0, null, 0]
  const novo = () => escolha !== 'hoje'
  const solta = () => { alvo?.dispose(); H1?.dispose(); H2?.dispose(); G1?.dispose(); alvo = H1 = H2 = G1 = null }
  // o retangulo da tela onde cada carro esta (so ali se procura contorno)
  const cerca = (g, k) => { const q = U.ret.value[k], w = alvo.width, h = alvo.height; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; VPc.multiplyMatrices(VPv, g.matrixWorld); for (let i = 0; i < 8; i++) { P4.set(i & 1 ? 2.8 : -2.8, i & 2 ? 2.15 : .08, i & 4 ? 1.16 : -1.16, 1).applyMatrix4(VPc); if (P4.w < .05) { q.set(0, 0, w, h); return } const x = (P4.x / P4.w * .5 + .5) * w, y = (P4.y / P4.w * .5 + .5) * h; x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y) } q.set(x0 - 2, y0 - 2, x1 + 2, y1 + 2) }
  const junta = n => { const T = U.todos.value.set(1e9, 1e9, -1e9, -1e9); for (let k = 0; k < n; k++) { const q = U.ret.value[k]; T.set(min(T.x, q.x), min(T.y, q.y), max(T.z, q.z), max(T.w, q.w)) } }
  // a mata alem da vista do estilo nao e desenhada (mundo.js decide de novo a cada quadro, entao nada precisa ser desfeito)
  let mata = null; const aparaMata = (cena, cam) => { const v = OPCOES[escolha].vista || 1; if (v >= 1) return; if (!mata || !mata.parent) { mata = null; cena.traverse(o => { if (!mata && o.visible && o.userData.escolhe && o.children[0]?.userData.tipo) mata = o }) } if (mata) for (const m of mata.children) if (m.visible && m.userData.r > 0 && m.userData.c.distanceTo(cam.position) - m.userData.r > 520 * v) m.visible = false }
  // aparelho sofrendo (menos de uns 48 quadros por segundo durante 1,5 s): o desenho encolhe um degrau, no maximo dois. Nao volta sozinho, para a imagem nao ficar mudando
  let folga = 0, medio = 16, antes = 0, desde = 0; const respira = () => { if (globalThis.__manual) return; const n = performance.now(), d = n - antes; antes = n; if (d > 200) { desde = n; return } medio += (d - medio) * .06; if (medio < 21) desde = n; else if (folga < 2 && n - desde > 1500) { folga++; medio = 16; desde = n + 1500; F_.refaz() } }
  const F_ = {
    get folga() { return folga }, folgado() { folga = 0; medio = 16; desde = performance.now() + 1500 }, refaz() { if (!C) return; F_.tamanho(W, H, C); C.updateProjectionMatrix() },
    tamanho(w, h, cam) { W = w; H = h; C = cam; vivoAgora = F_; const t = R.domElement; if (!novo()) { solta(); return velho.tamanho(w, h, cam) } velho.solta()
      const O = OPCOES[escolha], dpr = min(devicePixelRatio || 1, 3), px0 = sqrt(w * h) * dpr / (O.pts * [1, .82, .68][folga]), px = max(1, O.macio ? px0 : (dpr >= 2 ? ceil : round)(px0 - .02)) // um bloco = px pontos de verdade da tela, sempre inteiro; no 128 bits, que nao tem bloco, a imagem estica macia
      let c = ceil(w * dpr / px), l = ceil(h * dpr / px), sc = c, sl = l, P = px; const J = O.junta || 1
      if (O.tubo) { const f = max(2, 2 * round(h * dpr / 288 / 2)); P = f / 2; l = ceil(h * dpr / f); c = ceil(w * dpr / f * 1.5); sc = ceil(w * dpr / P); sl = l * 2 } // cada linha do tubo = uma fila clara e uma escura
      R.setPixelRatio(1); R.setSize(sc, sl, false); t.style.cssText = `width:${sc * P / dpr}px;height:${sl * P / dpr}px;image-rendering:${O.macio || P === 1 ? 'auto' : 'pixelated'}`; cam.aspect = sc / sl; U.sai.value.set(sc, sl)
      c *= J; l *= J
      solta(); if (O.tubo) { G1 = new THREE.WebGLRenderTarget(c, l, { depthBuffer: false, generateMipmaps: false }); U2.a.value = G1.texture }
      alvo = new THREE.WebGLRenderTarget(c, l, { samples: O.ms, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); alvo.texture.internalFormat = 'RGBA8'; alvo.isXRRenderTarget = true
      alvo.depthTexture = new THREE.DepthTexture(c, l, THREE.UnsignedIntType); U.a.value = alvo.texture; U.z.value = alvo.depthTexture
      const hw = ceil(c * 145 / sqrt(c * l)), hh = ceil(l * 145 / sqrt(c * l)); [H1, H2] = [0, 1].map(() => new THREE.WebGLRenderTarget(hw, hh, { depthBuffer: false, generateMipmaps: false })); U.halo.value = H1.texture; UC.esc.value.set(c / hw, l / hh) },
    modo(v, noite, look, tarde = 0) { estado = [v, noite, look, tarde]; if (!novo()) return velho.modo(v, noite, look, tarde)
      if (look) { U.contraste.value = look.contraste; U.vivo.value = look.vivo; U.tinta.value = look.tinta; U.banho.value = look.banho;[U.forca.value, UC.corte.value] = look.brilho; UC.noite.value = noite } U.noit.value = noite; U.cor.value = .28 * (1 - noite) * (tarde > .12 ? .15 : 1) // a cor viva do 16 bits e so de dia: de noite e no fim de tarde ela estourava o azul e o salmao
      const q = noite > .5 ? 2 : tarde > .12 ? 3 : 1, k = (escolha === 'ponto' ? 'p' : '') + q; T[k] ||= escolha === 'ponto' ? tabela([...CURTA, ...CURTAS[q]], q === 2 ? 1.2 : 1.35, 1.1, 2.8) : tabela(q === 3 ? [...PALETA3, ...CEU.slice(0, -3), ...TARDE, ...AREIA] : q > 1 ? [...PALETA3, ...MORNOS] : [...PALETA3, ...CEU, ...AREIA], q === 2 ? 1.2 : 1.35, 1.1, 2.8); U.t.value = T[k]
      U.fio.value.set(1 - .38 * noite, .97 - .23 * noite, .9 + .1 * noite).multiplyScalar(.22) },
    desenha(cena, cam, carros, destino = null) { if (!novo()) return velho.desenha(cena, cam, carros, destino); respira(); aparaMata(cena, cam); R.setRenderTarget(alvo); R.render(cena, cam); V.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); VPv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.plano.value.set(cam.near, cam.far); let k = 0; for (const g of carros) if (g.visible && k < 7) { U.caixa.value[k].copy(g.matrixWorld).invert().multiply(V); cerca(g, k++) } U.quantos.value = k; junta(k)
      if (U.forca.value > .001) { roda(claro, H1); const w = H1.width, h = H1.height; UB.a.value = H1.texture; UB.rumo.value.set(1 / w, 0); roda(borra, H2); UB.a.value = H2.texture; UB.rumo.value.set(0, 1 / h); roda(borra, H1) }
      const M = mats[escolha] ||= passo(COMUM + (escolha === 'tubo' ? TUBO1 : F[escolha]), U); if (escolha === 'tubo') { roda(M, G1); roda(tubo2, destino) } else roda(M, destino) },
    prepara(v) { velho.prepara(v); if (novo() && v) { this.modo(v, 1); this.modo(v, 0, null, 1); this.modo(v, 0) } },
    solta() { velho.solta(); solta(); vivoAgora = null; R.domElement.style.cssText = '' } }
  return F_
}
