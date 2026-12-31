// O DESENHO DO JOGO: o visual colorido e fosco (2). O 3 e o 3D comum, com os materiais do mundo.js. O pixel e um filtro por cima dos dois (pixel.js).
// Nao e filtro por cima do 3D: cada material ganha uma tinta propria, com poucos tons, e as arvores viram figuras.
import { THREE } from './estudio.js'
import { CLIMA, SOL3, TACHA_V, ESPELHO, LAMPADAS, GLSL_ESTREITA, PEDRAS } from './mundo.js'
import { MOLDE, figuras, cartao } from './arvores.js'
import { VOO, VOO_VERT, JORRO, jatoVert, TRILHA_VERT, TRILHA_CONTA, TRILHA_MIST, VEU, VEU_VERT, VEU_CONTA, LATARIA, LATARIA_U, FUMO_TEX, NA_CAIXA } from './efeitos.js'
import { NOITE_GLSL, NUVENS } from './noite.js'
import { FOCO, ANJO } from './lentes.js'
import { N, escolheCarro } from './juntos.js'
import { filtroPixel } from './pixel.js'
import { filmadora } from './filmadora.js'
import { FOLHA_VERT } from './folhas.js'
import { OBRA_VERT } from './obras.js'
import { CIVIL_VERT, CIVIL_COR, MAPA } from './civis.js'
import { FAZENDA_MAPA, FAZENDA_VERT, RASTRO, BRASA } from './pacote-fazenda.js'
import { PEDRA_VERT, PEDRA_MAPA, BARRO_MAPA } from './pacote-sertao.js'
import { RASTEIRA } from './estrada.js'
const cor = h => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255).toFixed(4)).join()})` }

// ---------- As tintas: sombra, meio-tom, luz ----------
const TINTAS = { // o visual colorido: dia claro, cores cheias, tudo fosco. O volume vem so da luz macia e da oclusao, sem reflexo
  ceuA: '#2e8be0', ceuB: '#74c1f4', ceuC: '#d3eefb', nuvem: '#ffffff', disco: '#ee4338', astro: '#fff3c4', arF: '#b5daf0', arQ: '#d4e9f2', longe: ['#a3cbe2', '#78afc4', '#559b91'],
  mato: ['#2f8450', '#5cb350', '#9ad657'], terra: ['#8c5a48', '#c4825a', '#e9b583'], pedra: ['#68748a', '#98a2b0', '#cfd3d6'], asfalto: ['#596176', '#7d8494', '#989eaa'], linha: '#ffffff', amarela: '#ffc22e', cal: ['#8d97a8', '#bcc4ce', '#eceff1'],
  ferro: ['#7b899c', '#b5c0cc', '#f0f4f7'], mata: ['#1b664d', '#36964f', '#86c750'], araucaria: ['#1b6350', '#2f8f5b', '#74c25a'], moita: ['#2c8450', '#55b251', '#a5d850'], tronco: ['#6d4a40', '#b07c58'], fumo: ['#ccd6e4', '#ffffff'], tinta: '#222c3e', vidro: ['#1f2a3c', '#33445c', '#4c627e'], poca: '#a9d6f0', chuva: '#e3f0f8', nubA: '#6f8ba4', nubB: '#b3c4d1',
  // as tintas da rodovia
  sequoia: ['#185c48', '#2f8854', '#78b852'], palmeira: ['#1f8055', '#43b058', '#a3da55'], samambaia: ['#23804a', '#4bb04f', '#9cd852'], casca: ['#4d3c36', '#7a6052', '#a68970'], areia: ['#d9b98a', '#f5dda6', '#fff2cc'], raso: '#46cbd0', pinheiro: ['#164a45', '#226a50', '#4f9a58'], ipe: ['#c98a1c', '#f7bd2a', '#ffe36a'], iperosa: ['#a8487c', '#dd77a4', '#f7b3c8'], capim: ['#8f9a48', '#c4c060', '#ecdf8e'], hortensia: ['#2c7a50', '#4aa455', '#8cc858'], flor: ['#4a62c4', '#7d92ea', '#c0c8fa'], folha0: '#f08a3c', folha1: '#ffd04a' }
const F3 = (k, v) => v.map((c, i) => `#define ${k}${i} ${cor(c)}`).join('\n')
const defs = Object.entries(TINTAS).map(([k, v]) => Array.isArray(v) ? F3(k, v) : `#define ${k} ${cor(v)}`).join('\n')

const COMUM = `${defs.replaceAll('chuva ', 'corChuva ')}
uniform vec3 sol;uniform float dpr,chuva,molhado,tempo,farol,luzFreio,pulso,larg,rod,zebra,corre,seco,limpo,escuro;uniform vec4 rochedo;uniform vec4 carro;
${NOITE_GLSL}layout(location=0) out vec4 o0;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rd(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
// dg: recorte seco (pintura da pista, bordas). ms: a borda entre dois tons, quase seca
float dg(float t,float v){float w=fwidth(v)*.75+1e-5;return smoothstep(t-w,t+w,v);}
float ms(float t,float v){return smoothstep(t-.025,t+.025,v);}
vec3 tres(vec3 s,vec3 m,vec3 l,float v){return mix(mix(s,m,ms(.30,v)),l,ms(.70,v));}
const vec3 LUAR=vec3(.095,.195,.335);
vec3 enluara(vec3 c){float g=dot(c,vec3(.3,.59,.11));return mix(c,mix(vec3(g),c,.62)*LUAR*1.62*lua*mix(.40,1.,luaB)+vec3(.012,.014,.04)*mix(.6,1.,luaB),noite);}
vec3 anoitece(vec3 c,vec3 p){if(noite<.004)return c;vec3 L=luzDosCarros(p);float g=dot(c,vec3(.3,.59,.11));L=pow(min(L*(.55+.7*g),vec3(1.7)),vec3(.72));vec3 r_=min(max(enluara(c)+luar_*1.55*luaB,c*min(L,vec3(1.12)))+c*LUAR*.5*min(L,vec3(1.)),vec3(1.));if(ft.w!=0.&&lata_<.5){vec3 h=luzDaChama(p);float z=max(h.r,h.b);if(z>.01)r_=mix(r_,c*mix(vec3(1.),h/z,.72)*1.06,min(z*.9,.80));} /* o fogo do escape TROCA a cor do chao: somado ao azul da noite, o laranja virava rosa */return mix(c,r_,noite);} // o claro (faixa, placa) devolve mais luz: e o que brilha de noite
vec3 corAr(vec3 v){return mix(mix(mix(arF,arQ,smoothstep(.1,.9,dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(sol.x,0.,sol.z)))*.5+.5)),nubB,chuva)*mix(vec3(1.),vec3(.95,.62,.60),tarde),mix(vec3(.055,.135,.27)*mix(.36,1.,luaB)+vec3(.075,.16,.19)*pow(contraLua(v),7.),vec3(.10,.115,.20),chuva),noite)+claraoEm(v)*vec3(.050,.062,.090)+raioL*vec3(.13,.16,.22);}
vec3 comNevoa(vec3 c,vec3 p){vec2 k=nevoa(p);return mix(c,mix(vec3(.95,.97,.98),vec3(.17,.21,.36)*mix(.45,1.,luaB)+vec3(.50,.46,.36)*k.y,noite),k.x);}
vec3 noAr(vec3 c,vec3 p){c*=mix(vec3(1.),vec3(.82,.60,.68),tarde);vec3 v=p-cameraPosition;float d=length(v);float f=1.-exp(-pow(d*(1.-.85*limpo)*.0021*(1.+2.2*chuva),1.25)),n=(1.-.75*rod)*(1.-limpo)*exp(-max(p.y+16.,0.)/17.)*(1.-exp(-d*.006));f=1.-(1.-f)*(1.-n*.85);f+=(1.-f)*noite*(1.-chuva)*.42*pow(contraLua(v/d),5.)*smoothstep(12.,170.,d);return comNevoa(mix(anoitece(c,p)+c*((raioN.z+raioM.z)*vec3(.13,.16,.23)*mix(.5,1.,noite)+raioL*vec3(.62,.70,.86)*mix(.30,1.,noite)),corAr(v/d),min(f,1.)),p);}
void sai(vec3 c){c+=(h1(floor(gl_FragCoord.xy*.8))-.5)*.006;o0=vec4(c,1.);}
vec3 nublado(vec3 c){float l=dot(c,vec3(.3,.59,.11));return mix(c,mix(vec3(l),c,.42)*vec3(.70,.84,.90),chuva);}
float longeDe(vec3 p){return length(p-cameraPosition);}
`
const VMUNDO = extra => `${extra[0]}varying vec3 w,n;void main(){w=position;n=normal;${extra[1]}gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`

const CEU = `varying vec3 d;${NUVENS}void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=dot(v,sol);
 float faixa=y+(rd(v.xz*2.3)-.5)*.02;vec3 c;
 float k=smoothstep(.0,.60,faixa);
 c=k<.5?mix(ceuC,ceuB,k*2.):mix(ceuB,ceuA,k*2.-1.);c=mix(c,mix(nubB,nubA,k),chuva);
 float a=acos(clamp(s,-1.,1.));
 c=mix(c,astro,(1.-chuva)*(exp(-a*a*14.)*.55+1.-smoothstep(.10,.115,a)));
 float nv=rd(vec2(v.x*3.2+4.,y*17.))*.55+rd(vec2(v.z*3.2+9.,y*17.+7.))*.45+(rd(v.xz*14.+y*30.)-.5)*.10;nv*=smoothstep(.03,.10,y)*(1.-smoothstep(.34,.62,y));
 c=mix(c,mix(mix(ceuC,nuvem,ms(.68,nv)),mix(nubB,vec3(.8),.2),chuva),ms(.58,nv)*.95);
 if(tarde>.004){c=mix(c,mix(mix(vec3(.96,.55,.34),vec3(.62,.36,.48),smoothstep(0.,.30,faixa)),vec3(.24,.22,.44),smoothstep(.22,.65,faixa))*mix(1.,.72,chuva)+(c-.6)*.35,tarde);c=mix(c,vec3(.95,.90,.84),tarde*(1.-chuva)*(1.-smoothstep(.044,.047,acos(clamp(dot(v,luaP),-1.,1.)))));}
 if(noite>.004){vec3 k=mix(vec3(.060,.155,.315),vec3(.020,.055,.145),smoothstep(.0,.5,faixa))*mix(.36,1.,luaB);k=mix(k,k*.75+.02,chuva);vec2 e=v.xz/(1.+y)*62.,ce=floor(e);k=mix(k,vec3(.80,.88,1.),(1.-chuva)*.62*(1.-.95*luaB*smoothstep(.72,.97,max(dot(v,luaP),0.)))*step(mix(.925,.965,luaB),h1(ce+3.))*(1.-smoothstep(.10,.16+.08*h1(ce),length(fract(e)-.5)))*smoothstep(.05,.2,y)*(.45+.55*h1(ce+8.)));
  vec2 nn=nuvensDaNoite(v,1.);nn.x*=1.-.75*chuva;{float cl=max(dot(v,luaP),0.),c4=cl*cl*cl*cl*luaB;vec3 nu=mix(vec3(.040,.100,.210),vec3(.115,.245,.42),smoothstep(.22,.42,nn.y));nu=mix(nu,mix(vec3(.18,.35,.54),vec3(.42,.61,.76),c4),smoothstep(.56,.74,nn.y)*.85);nu=nu*mix(.32,1.,luaB)+c4*vec3(.05,.06,.08);k=mix(k,nu,smoothstep(.10,.55,nn.x)*.92);}float al=acos(clamp(dot(v,luaP),-1.,1.));vec2 ql=vec2(dot(v,normalize(vec3(-luaP.z,0.,luaP.x))),v.y-luaP.y);k+=luaB*(1.-chuva)*(exp(-al*al*9.)*vec3(.095,.185,.25)+exp(-al*al*1.9)*vec3(.022,.064,.10)+vec3(.025,.05,.065)*(1.-smoothstep(.078,.082,al)));k=mix(k,vec3(.93,.985,1.)*(1.-vec3(.34,.19,.08)*ms(.52,rd(ql*60.+3.))-vec3(.10,.06,.03)*ms(.6,rd(ql*95.))),luaB*(1.-chuva)*(1.-smoothstep(.044,.047,al))*(1.-.45*smoothstep(.35,.95,nn.x)));c=mix(c,k,noite);}c+=nuvemAcesa(v)*.85;
 sai(comNevoa(c,cameraPosition+v*300.));}`
const LONGE = `uniform float ordem;varying float cume;varying vec3 w;varying float a;void main(){vec3 v=normalize(w-cameraPosition);vec3 c=ordem<.5?longe0:ordem<1.5?longe1:longe2;
 float base=1.-smoothstep(-90.,ordem<.5?150.:ordem<1.5?90.:50.,a+(rd(v.xz*18.)-.5)*30.);
 c=mix(c,corAr(v),ms(.55,base)*.6);
 c=mix(c,mix(nubB,nubA,.15+.2*ordem),chuva*.85);c=mix(c,mix(corAr(v),vec3(.025,.070,.155)*mix(.36,1.,luaB),.35+.25*ordem),noite);c+=luaB*noite*(1.-chuva)*vec3(.045,.105,.165)*smoothstep(.93,1.,cume)*(.15+.85*pow(contraLua(v),6.));sai(comNevoa(c,w));}`
const CHAO = `varying vec3 w,n;varying float l;void main(){vec3 m=normalize(n);float g=rd(w.xz*.11),f=rd(w.xz*.55),e=rd(w.xz*2.3+w.y),ing=1.-m.y,D=longeDe(w),perto=1.-smoothstep(30.,110.,D);
 float v=max(dot(m,sol),0.)*l*1.5+(g-.5)*.34+(f-.5)*.16+(e-.5)*.18*perto;v=mix(v,.42+(g-.5)*.5,chuva);
 vec3 c=tres(mato0,mato1,mato2,v);c=mix(c,tres(terra0,terra1,terra2,v+.08),dg(.31,ing+(g-.5)*.22+(e-.5)*.06*perto));c=mix(c,tres(pedra0,pedra1,pedra2,v),dg(.50,ing+(f-.5)*.12));if(rochedo.w>.5){float dr=length(w.xz-rochedo.xy),kr=1.-smoothstep(rochedo.z*.55,rochedo.z,dr+(g-.5)*40.);c=mix(c,tres(pedra0,pedra1,pedra2,v*.75-.06),kr*dg(.10,ing+(f-.5)*.1));} // a encosta de rocha do farol
 float capim=dg(.80,h1(floor(w.xz*3.1)))*dg(.55,rd(w.xz*.33+20.))*(1.-smoothstep(18.,42.,D));c=mix(c,mix(mato0,mato2,step(.5,f)),capim*step(ing,.28)*.12);
 c=mix(c,tres(areia0,areia1,areia2,v+.12),rod*dg(.5,1.-smoothstep(7.2,9.6,w.y+(g-.5)*2.6)));{float on=w.y-3.-.24*sin(tempo*.9+g*9.);c=mix(c,nuvem,rod*step(0.,on)*(1.-smoothstep(.22,.30,on)));} // praia, com a espuma que vai e vem
 if(noite>.004)luar_=mix(c,vec3(dot(c,vec3(.33))),.4)*vec3(.25,.48,.70)*(1.-.92*chuva)*max(l,0.)*(.15+.32*pow(contraLua(normalize(w-cameraPosition)),3.)); sai(noAr(nublado(c),w));}`
// q = (distancia do meio, metros desde a chegada, agua). b = (guard-rail da esquerda, da direita, curvatura, ponte)
// Na rodovia tudo isso fica 'larg' vezes mais largo, e b.w guarda 10 + a faixa do tracado de corrida (a borracha escura que mostra por onde ir). l negativo = dentro do tunel
// cones e barreiras: a cor da peca com tres tons de luz
const CIVIL_ = CIVIL_COR.replaceAll('texture2D', 'texture') // carros comuns (civis.js): a mesma luz das pecas de obra, com a cor vindo da pintura do carro
const OBRA = `varying vec3 w,n,tom;void main(){vec3 m=normalize(n);float v=max(dot(m,sol),0.)*.75+m.y*.18+.22;v=mix(v,.45+m.y*.15,chuva);vec3 c=tom*mix(vec3(.84,.80,.88),vec3(1.),dg(.34,v))*mix(1.,1.06,dg(.72,v));o0=vec4(noAr(nublado(c),w),1.);if(tom.r>=3.)o0=vec4(mix(noAr(nublado(vec3(.18,.24,.3)*v),w),tom-3.,escuro),1.);else if(tom.r>=1.001)o0=vec4(tom-1.,1.); /* cor acima de 1 = luz propria; acima de 3 = janela, acesa so de noite */}`
const PISTA = `varying vec3 w,n,q_;varying vec4 b_;varying float l;uniform vec4 marcos,recuo,mirante,boca;vec3 q;vec4 b;${ESPELHO}${LAMPADAS}
 float mo_;float fx(float c,float m){float a=fwidth(q.x)*.8;return 1.-smoothstep(m-a,m+a,abs(q.x-c));}
 void main(){${GLSL_ESTREITA}q=vec3(q_.x/(larg*es_),q_.yz);b=vec4(b_.xy/(larg*es_),b_.z,b_.w*(1.-rod));float tun=clamp(-l,0.,1.);mo_=molhado*(1.-.9*smoothstep(0.,.5,tun));vec3 m=normalize(n);float a=abs(q.x),W=q.x>0.?b.y:b.x,g=rd(w.xz*.7),f=rd(w.xz*2.6),D=longeDe(w),perto=1.-smoothstep(16.,60.,D);
 float v=max(dot(m,sol),0.)*max(l,0.)*1.5+(g-.5)*.08;v=mix(v,.46+(g-.5)*.3,chuva);float bate=ms(.35,v),dentro=mix(.78,1.,bate);
 // asfalto: sombra das arvores recortada, trilho dos pneus um tom abaixo no meio de cada faixa
 float tri=mix(1.-smoothstep(.20,.46,abs(abs(abs(a-3.3)-1.65)-.78)),1.-smoothstep(.5,2.6,abs(q_.x-b_.w+10.)),rod);vec3 asf=mix(asfalto0,asfalto2,bate);asf=mix(asf,mix(asf,mix(asfalto0*.86,asfalto1,bate),.42),tri*dg(.42,tri+(f-.5)*.5)*step(a,6.));
 float rem=dg(.76,rd(vec2(q.y*.045,q.x*.32)+7.));asf=mix(asf,asf*.90,rem);
 if(corre>.01){float rs=rd(vec2(q_.x*4.6,q.y*.075)),pt=corre*(1.-smoothstep(14.,70.,D));asf*=1.-.10*pt*ms(.62,rs)+.05*pt*(1.-ms(.32,rs));} // depressa, o asfalto vira risco
 // o que cruza a pista e o que da velocidade: remendos de asfalto, emendas de piche e olhos de gato passando por baixo do carro
 {float R_=mix(52.,38.,rod),cr=floor(q.y/R_),y1=q.y-cr*R_-2.-6.*h1(vec2(cr,5.)),co=7.+15.*h1(vec2(cr,9.)),fr=fwidth(q.y),x1=(floor(h1(vec2(cr,2.))*4.)-1.5)*3.3,re=step(.38,h1(vec2(cr,4.)))*smoothstep(0.,fr,y1)*(1.-smoothstep(co,co+fr,y1))*fx(x1,1.52)*step(a,6.);asf*=1.-.10*re*(1.-b.w);
  float E_=mix(31.,21.,rod),ce=floor(q.y/E_),y2=q.y-ce*E_-4.-10.*h1(vec2(ce,3.))+(rd(vec2(q_.x*1.1,ce))-.5)*.5,lg=.07+.16*corre;asf*=1.-mix(.13,.20,rod)*(1.-smoothstep(lg,lg+fr,abs(y2)))*(1.-smoothstep(45.,120.,D))*step(a,6.4)*(1.-b.w);}
 // na ponte o piso e de concreto, com uma emenda a cada 8 m
 float em=abs(fract(q.y/8.)-.5)*8.,fe0=fwidth(q.y);asf=mix(asf,mix(asf,mix(cal0,cal1,bate),.34),b.w);asf=mix(asf,asfalto0*.8,b.w*(1.-smoothstep(.05,.05+fe0,4.-em))*.8);
 // acostamento e area de escape: onde o guard-rail se afasta, listras na diagonal
 vec4 rq=q.y>5500.?mirante:recuo;float ax_=abs(q_.x),rc=step(rq.x-32.,q.y)*step(q.y,rq.y+32.)*step(0.,q_.x*rq.z)*step(8.4,ax_),bl=max(step(boca.x,q.y)*step(q.y,boca.y),step(boca.z,q.y)*step(q.y,boca.w))*step(0.,-q_.x*recuo.z),bc=bl*step(8.4,ax_); /* rc = vaga do recuo ou do mirante; bl, bc = a boca da estrada do mirante */
 float ac=dg(6.6,a),esc=smoothstep(8.4,9.4,W)*dg(7.15,a);asf=mix(asf,mix(asf,mix(mix(cal0,cal1,bate),mix(asfalto1,cal0,bate*.7+(g-.5)*.5),rod),mix(.30,.72,rod)),ac*(1.-b.w)*(1.-bc));
 float t0=(q.y+a*1.25)/4.6,ft=fwidth(t0),li=1.-smoothstep(.12-ft,.12+ft,abs(fract(t0)-.5));asf=mix(asf,linha*dentro,(1.-max(rc,bc))*li*esc*(1.-dg(W-.35,a))*(1.-smoothstep(.22,.5,ft))*.62);
 // pintura: dupla amarela no meio, tracejado entre as faixas, linha cheia na beira
 float fy=fwidth(q.y)/9.,tr=smoothstep(.0,fy+.001,fract(q.y/9.))*(1.-smoothstep(.40-fy,.40+fy,fract(q.y/9.)));
 float tA=mix(max(fx(.17,.07),fx(-.17,.07)),fx(0.,.10)*mix(tr,.4,smoothstep(.12,.4,fy)),rod),tB=max(max(fx(3.3,.075),fx(-3.3,.075))*(1.-rod)*mix(tr,.4,smoothstep(.12,.4,fy)),max(max(fx(6.1,.09),fx(-6.1,.09))*(1.-bl*step(.45,fract(q.y/4.))),bc*step(12.,W*larg)*(1.-smoothstep(.09,.09+fwidth(ax_),abs(ax_-W*larg+2.64)))));asf=mix(asf,amarela*dentro,tA);asf=mix(asf,linha*dentro,tB);refle_=.10*max(tA,tB)*(1.-.75*molhado);
 if(rod>.5){float y3=abs(fract(q.y/9.+.2)-.5)*9.,ol=(1.-smoothstep(.09+.3*corre,.09+.3*corre+fy*9.,4.5-y3))*(1.-smoothstep(60.,150.,D));asf=mix(asf,mix(linha,vec3(1.),.4)*dentro,ol*(1.-bl)*max(fx(5.84,.06),fx(-5.84,.06)));asf=mix(asf,mix(amarela,vec3(1.),.35)*dentro,ol*max(fx(.20,.05),fx(-.20,.05)));}
 // o recuo: linha da beira tracejada e vagas inclinadas
 if(rc>0.){float yv=(q.y+ax_*.57735)/3.7,fv=fwidth(yv),fx_=fwidth(ax_),va=step(rq.x+9.,q.y+ax_*.57735-8.)*step(q.y+ax_*.57735-8.,rq.y-2.),l1=(1.-smoothstep(.019,.019+fv,abs(fract(yv)-.5)))*step(15.5,ax_)*step(ax_,21.5)*va*(1.-smoothstep(.2,.6,fv)),l2=(1.-smoothstep(.09,.09+fx_,abs(ax_-8.95)))*step(.42,fract(q.y/3.)),l3=(1.-smoothstep(.11,.11+fx_,abs(ax_-21.3)))*step(.2,fract(yv+.5))*step(fract(yv+.5),.8)*va;asf=mix(asf,linha*dentro,max(max(l1,l2),l3)*.85);}
 // zebra vermelha e creme por dentro das curvas
 float ze=zebra*step(mix(.0100,.0030,rod),sign(q.x)*b.z)*dg(6.32,a)*(1.-dg(7.05,a))*(1.-bl),fz=fwidth(q.y)/3.2,zc=fract(q.y/3.2);asf=mix(asf,mix(disco*.92,linha,mix(step(.5,zc),.5,smoothstep(.25,.6,fz)))*dentro,ze*(1.-seco));asf=mix(asf,vec3(.62,.46,.30)*dentro,ze*seco*.55*smoothstep(.3,.75,rd(q.xy*vec2(1.3,.35))));
 // chegada (xadrez) e largada
 float ch=recuo.w>0.?q.y-recuo.w:min(q.y,marcos.x-q.y),li_=max(1.-rod,step(.5,recuo.w));vec2 qx=floor(vec2(q.x,q.y+8.)/.8);asf=mix(asf,mix(tinta,linha,mod(qx.x+qx.y,2.))*dentro,step(abs(ch),1.6)*step(a,6.)*li_);asf=mix(asf,linha*dentro,step(abs(q.y-marcos.y),.28)*step(a,6.)*(1.-rod)); /* na rodovia nao ha linha pintada: quem marca a chegada sao os carros parados (plateia.js) */
 // agua: chapa clara do ceu, com o contorno das pocas
 vec3 pc=mix(poca,mix(nubB,vec3(1.),.12),chuva);if(mo_>.01){vec3 vm=normalize(w-cameraPosition),r2=vec3(vm.x,abs(vm.y),vm.z);float cp=copas(q.xy+vec2(0.,(f-.5)*.8),r2)*(1.-.7*b.w),lim_=mo_*(1.-dg(6.9,a));asf*=1.-.34*mo_;asf=mix(asf,pc*mix(1.,.52,cp),lim_*min(.70,.06+.94*pow(1.-r2.y,6.)));} // pelicula por igual: quanto mais longe, mais espelho; as arvores entram em colunas
 vec2 cel=floor(w.xz*3.4);float t=fract(tempo*1.6+h1(cel)*9.),an=1.-smoothstep(.035,.065,abs(length(fract(w.xz*3.4)-.5)-t*.42));asf=mix(asf,pc,an*(1.-t)*step(.25,h1(cel+floor(tempo*1.6+h1(cel)*9.)))*chuva*.8*(1.-smoothstep(9.,24.,D)));
 // luz do carro no mo_
 vec2 r=w.xz-carro.xy;float fr=dot(r,carro.zw),la=abs(dot(r,vec2(-carro.w,carro.z))),tz=-fr-2.05,fe=fr-2.1;float lt=smoothstep(.0,1.4,tz)*1.25*exp(-tz*.62)*(1.-smoothstep(.34,.46+.05*tz,abs(la-.56)))*(.35+.65*luzFreio)*max(farol*.8,luzFreio),lf=step(0.,fe)*exp(-fe*.075)*(1.-smoothstep(.45,.7+.12*fe,abs(la-.55)));
 asf=mix(asf,vec3(.93,.22,.13),dg(.22,lt)*.75*max(mo_,.0)*mix(.55,1.,noite));asf=mix(asf,vec3(1.,.95,.80),dg(.30,lf)*farol*(1.-noite)*.42);
 // para fora: uma beirada de concreto embaixo do guard-rail e o barranco
 vec3 barro=tres(terra0,terra1,terra2,v),mt=tres(mato0,mato1,mato2,v+(f-.5)*.3),cl=tres(cal0,cal1,cal2,mix(v,min(v,.5),b.w));float ing=1.-m.y;
 {float ax=abs(q_.x),te=step(marcos.z,q.y)*step(q.y,abs(marcos.w))*step(0.,q_.x*marcos.w);if(te>0.){float Wm=W*larg,ilha=smoothstep(19.,23.,Wm)*(1.-dg(12.9,ax+(f-.5)*1.2)),su=1.-smoothstep(.25,.5,abs(abs(ax-19.)-.8));asf=mix(asf,mix(barro*(1.-.16*su),mt,ilha),dg(10.3,ax+(g-.5)*1.4));}} // o atalho de terra, com um canteiro de mato entre ele e o asfalto
 vec3 fora=mix(cl,mix(mt,barro,dg(.31,ing+(g-.5)*.5)),dg(W+.42,a+(f-.5)*.12)*(1.-step(.5,b.w)));
 fora=mix(fora,tres(areia0,areia1,areia2,v+.12),rod*dg(.5,1.-smoothstep(7.2,9.6,w.y+(g-.5)*2.)));
 if(corre>.01){float r2=rd(vec2(q_.x*2.6+40.,q.y*.07)),p2=corre*(1.-smoothstep(16.,80.,D));fora*=1.-.20*p2*dg(.60,r2)+.10*p2*(1.-dg(.32,r2));}float na=dg(W-.12,a);vec3 c=mix(asf,fora,na);
 if(noite>.004)luar_=mix(c,vec3(dot(c,vec3(.33))),.4)*vec3(.25,.48,.70)*(1.-.92*chuva)*max(l,0.)*(.07+.20*pow(contraLua(normalize(w-cameraPosition)),3.));luar_+=noite*(1.-.92*chuva)*vec3(.048,.115,.185)*max(l,0.)*step(a,6.8)*smoothstep(.10,.95,pow(max(dot(reflect(normalize(w-cameraPosition),m),LUAD),0.),16.)+(rd(vec2(q_.x*1.4,q.y*.05))-.5)*.14); vec3 fim_=noAr(nublado(c),w);if(tun>.001){float p_=lampada(q.y);vec3 t_=c*(vec3(1.,.90,.70)*(.52+.52*p_)+noite*luzDosCarros(w)*.25);t_=mix(t_,vec3(1.,.88,.62),dg(.40,p_*exp(-pow((abs(q_.x)-4.)/1.2,2.))+(f-.5)*.3)*.16*step(a,6.));fim_=mix(fim_,t_,smoothstep(0.,.55,tun));}sai(fim_);}`
const MURETA = `varying vec3 w,n,q;varying float l;void main(){vec3 m=normalize(n);${PEDRAS}float v=max(dot(m,sol),0.)*l*1.4+.16*l+(tom-.5)*.42;v=mix(v,.40+(tom-.5)*.3,chuva);vec3 c=mix(tres(cal0,cal1,cal2,v),asfalto1,.22);c=mix(c,asfalto0,junta*.55);sai(noAr(nublado(c),w));}` // a mureta de pedra da serra estreita
const CIMENTO = `varying vec3 w,n;varying float l;void main(){vec3 m=normalize(n);float g=rd(w.xz*.9+w.y*.7);float v=max(dot(m,sol),0.)*l*1.5+.14*l+(g-.5)*.12;v=mix(v,.40,chuva);sai(noAr(nublado(tres(cal0,cal1,cal2,v)),w));}`
// o tunel por dentro: q = (metros da volta do arco, metros da pista, altura), l = luz do dia que entra pela boca
const TUNEL = `varying vec3 w,n,q;varying float l;${LAMPADAS}void main(){float m=q.y,y=q.z,p=lampada(m),g=rd(vec2(m*.35,y*1.7)),f=rd(vec2(m*2.3,q.x*2.1)),fm=fwidth(m),mu=1.-step(.957,y),te=step(3.902,y),pa=(1.-mu)*(1.-te);vec3 c=mix(mix(cal1,cal2,.6),asfalto0*.86,te);c=mix(c,mix(cal0,cal1,dg(.5,g)),mu);
 c*=1.-.24*pa*(1.-smoothstep(.02,.02+fm,abs(fract(m/3.)-.5)*3.));c*=1.-.16*pa*dg(.60,rd(vec2(m*1.3,y*.22)));c*=1.-.14*pa*dg(.5,1.-smoothstep(.95,2.1,y+(f-.5)*.8));c=mix(c,vec3(.13,.42,.36),pa*step(1.85,y)*step(y,2.15));c*=1.-.25*te*(1.-smoothstep(.05,.05+fm,abs(fract(m/9.)-.02)*9.));
 vec3 z=c*vec3(1.,.90,.70)*(.50+.50*p);z=mix(z,c*mix(vec3(1.-.12*chuva),LUAR*1.6*mix(.4,1.,luaB),noite),l*.75);z+=noite*c*luzDosCarros(w)*.22;
 float dl=abs((fract(m/9.)-.5)*9.),qa=abs(abs(q.x)-4.);z+=te*vec3(1.,.74,.40)*.30*exp(-qa*1.4-dl*.5);z=mix(z,vec3(1.,.96,.80),te*step(dl,1.3)*step(qa,.24));
 float cx=abs(fract(m/54.)-.5)*54.;z=mix(z,mix(vec3(.10,.66,.36),linha,step(cx,.5)*step(abs(y-2.95),.09)),pa*step(cx,.75)*step(abs(y-2.95),.26));sai(z);}`
const VERDE = `varying vec2 u;varying vec3 w;uniform sampler2D t;void main(){float k=gl_FrontFacing?texture2D(t,u).r:0.;vec3 c=gl_FrontFacing?mix(vec3(.05,.40,.27),linha,dg(.5,k)):mix(ferro1,ferro0,.35);refle_=gl_FrontFacing?1.:0.;sai(noAr(nublado(c),w));}`
const FAIXA = `varying vec2 u;varying vec3 w;uniform sampler2D t;void main(){float k=gl_FrontFacing?texture2D(t,u).r:0.;vec3 c=mix(disco*.86,linha,dg(.5,k));refle_=gl_FrontFacing?1.:0.;sai(noAr(nublado(c),w));}`
// lago: o ceu espelhado em degraus, com o brilho do sol e ondinhas
const AGUA = `varying vec3 w,n;void main(){vec3 v=normalize(w-cameraPosition),r=reflect(v,vec3(0.,1.,0.));float on=rd(vec2(w.x*.35+tempo*.15,w.z*1.7))*.6+rd(vec2(w.x*.9-tempo*.2,w.z*3.1))*.4,k=smoothstep(.0,.60,r.y+(on-.5)*.10);
 vec3 c=k<.5?mix(ceuC,ceuB,k*2.):mix(ceuB,ceuA,k*2.-1.);c=mix(c,mix(nubB,nubA,k),chuva)*.88;c=mix(c,ceuA*.92,dg(.60,mix(on,.45,rod*smoothstep(120.,700.,length(w-cameraPosition))))*.45);c=mix(c,mix(raso,ceuA*.94,smoothstep(70.,900.,length(w-cameraPosition))),rod*.78*(1.-.6*chuva));c=mix(c,nuvem,rod*step(.80,on)*(1.-smoothstep(40.,260.,length(w-cameraPosition))));float br=smoothstep(.988,1.,dot(normalize(r.xz),normalize(mix(sol,LUAD,noite).xz)))*(1.-smoothstep(.04,.26,r.y-mix(sol,LUAD,noite).y))*(1.-smoothstep(.2,.6,mix(sol,LUAD,noite).y-r.y));c=mix(c,astro,dg(.40,br+(on-.5)*1.1)*step(.02,br)*(1.-chuva)*(1.-noite*(1.-luaB)));c=nublado(c);float pr=smoothstep(.962,1.,dot(normalize(r.xz),normalize(LUAD.xz)))*(1.-smoothstep(.10,.42,r.y));sai(mix(noAr(c,w),enluara(c),rod*.6)+luaB*noite*(1.-chuva)*vec3(.44,.50,.60)*pr*dg(.50,pr*.55+(on-.42)*1.5));}`
// tronco caido (dado = volta, metros, 0 casca | 1 por dentro | 2 cipo), pedra e cachoeira
const CASCA = `varying vec3 w,n,q;varying float l;void main(){vec3 m=normalize(n);float fi=rd(vec2(q.x*24.,q.y*.35))*.6+rd(vec2(q.x*70.,q.y*1.2))*.4,den=step(.5,q.z)*step(q.z,1.5),v=mix(max(dot(m,sol),0.)*l*1.3+.10,.05+.45*l,den)+(fi-.5)*.75;v=mix(v,.35+(fi-.5)*.6,chuva*.7);vec3 c=tres(casca0,casca1,casca2,v)*mix(1.,mix(.40,1.,l),den);
 c=mix(c,tres(mato0,mato1,mato2,v+.12),dg(.58,m.y+(rd(w.xz*.4)-.5)*.6)*(1.-den));if(q.z>1.5)c=mix(mato0,mato1,dg(.5,fi));sai(noAr(nublado(c),w));}`
const TRILHA = `varying vec3 w,n,q;varying float l;void main(){vec3 m=normalize(n);float a=rd(w.xz*1.7),f=rd(w.xz*.35),borda=abs(q.x),v=max(dot(m,sol),0.)*l*1.3+.28+(a-.5)*.4+(f-.5)*.2;v=mix(v,.36+(a-.5)*.4,chuva);vec3 c=tres(terra0,terra1,terra2,v);c=mix(c,tres(pedra0,pedra1,pedra2,v),step(.82,a)*.8);c=mix(c,tres(mato0,mato1,mato2,v),dg(.78,borda+(f-.5)*.3));sai(noAr(nublado(c),w));}`
const ROCHA = `varying vec3 w,n,q;varying float l;void main(){vec3 m=normalize(n);float a=rd(vec2(dot(w.xz,vec2(.7))*.22,w.y*.8)),f=rd(vec2(dot(w.xz,vec2(.7,-.7))*1.3,w.y*1.9)),v=max(dot(m,sol),0.)*l*1.35+.27+(a-.5)*.5+(f-.5)*.28;v=mix(v,.4+(a-.5)*.5,chuva);vec3 c=tres(pedra0,pedra1,pedra2,v);c=mix(c,tres(mato0,mato1,mato2,v),dg(.62,m.y+(f-.5)*.5)*(1.-step(.5,q.z)));if(q.z>.5)c=tres(pedra0,pedra1,pedra2,v*.7-.08);sai(noAr(nublado(c),w));}`
const RAIO = `varying vec3 w,n,q;varying float l;void main(){float k=1.-abs(q.x*2.-1.);k=dg(.16,k)*.55+dg(.45,k)*.45;o0=vec4(mix(ceuC,linha,.5),(1.-chuva)*(1.-.8*noite)*k*mix(.17,.05,q.y)*smoothstep(5.,13.,longeDe(w)));}`
const QUEDA = `varying vec3 w,n,q;varying float l;void main(){if(abs(q.x-.5)>.40+.12*rd(vec2(q.y*.5-tempo*2.,q.x*3.)))discard;float f=rd(vec2(q.x*11.,q.y*.42-tempo*4.6))*.6+rd(vec2(q.x*27.,q.y*.9-tempo*7.))*.4;vec3 c=mix(ceuB,nuvem,dg(.42,f+.14*step(17.,q.y)));c=mix(c,vec3(1.,.985,.93),dg(.60,f));sai(noAr(nublado(c),w));}`
const FERRO = `varying vec3 w,n;varying float l;void main(){vec3 v=normalize(w-cameraPosition),m=normalize(n);if(dot(m,v)>0.)m=-m;float t=m.y*.32+.36+max(dot(m,sol),0.)*l*.45;t=mix(t,min(t,.6),chuva);vec3 c=tres(ferro0,ferro1,ferro2,t);float D=longeDe(w);if(noite>.004)luar_=vec3(.22,.30,.48)*ms(.45,m.y+.25*max(dot(m,LUAF),0.))*(.35+.65*pow(contraLua(v),3.))*max(l,.15)*(1.-.92*chuva);refle_=.30;sai(noAr(nublado(c),w));}`
const PLACA = `varying vec2 u;varying vec3 w;uniform sampler2D t;void main(){float k=texture2D(t,u).r;vec3 c=gl_FrontFacing?mix(tinta,amarela,dg(.5,k)):mix(ferro1,ferro0,.35);refle_=gl_FrontFacing?1.:0.;sai(noAr(nublado(c),w));}`
const ARVORE = k => `uniform sampler2D t;varying vec2 u;varying vec3 w,ld,fr;varying vec2 to;
 void main(){vec4 a=texture2D(t,u);if(a.a<.5)discard;vec2 k=a.rg*2.-1.;vec3 m=normalize(ld*k.x+vec3(0.,1.,0.)*k.y+fr*sqrt(max(.05,1.-dot(k,k))));float D=longeDe(w),perto=1.-smoothstep(45.,140.,D);
 float folha=rd(u*vec2(150.,60.)*${RASTEIRA.test(k) ? '.8' : k === 'sequoia' ? '2.4' : '1.3'})-.5;float v=(dot(m,sol)*.62+.46)*mix(.35,1.,to.y)+folha*.26*perto+(to.x-.5)*.10;v=mix(v,.38+k.y*.22+folha*.2*perto,chuva);
 vec3 c=tres(${k}0,${k}1,${k}2,v);${k === 'hortensia' ? 'if(a.b>.6)c=tres(flor0,flor1,flor2,v);' : ''}if(a.b<.12)c=${k === 'sequoia' ? 'tres(casca0,casca1,casca2,dot(m,sol)*.62*to.y+.30+(rd(vec2(u.x*170.,u.y*9.))-.5)*.62)' : 'mix(tronco0,tronco1,dg(.5,dot(m,sol)*.6+.5*to.y))'};
 if(noite>.004){float b=luaNaCopa(m,w,mix(.25,1.,to.y))*(1.-.92*chuva)+folha*.35*perto;luar_=mix(c,vec3(dot(c,vec3(.33))),.55)*vec3(.36,.54,.98)*(.11*ms(.22,b)+.19*ms(.52,b)+.28*ms(.95,b));}
 mato_=1.;lataN=m;sai(noAr(nublado(c),w));}`
const VARVORE = k => { const { l, a } = MOLDE[k]; return `attribute vec2 tom;varying vec2 u,to;varying vec3 w,ld,fr;
 void main(){vec3 c=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float s=length(instanceMatrix[0].xyz);vec3 p=cameraPosition-c;fr=normalize(vec3(p.x,0.,p.z)+1e-4);ld=vec3(fr.z,0.,-fr.x);float cima=clamp(p.y/length(p),0.,1.);
 vec3 up=normalize(vec3(0.,1.,0.)-fr*cima*.75);w=c+ld*position.x*s*${l.toFixed(2)}+up*position.y*s*${a.toFixed(2)};to=tom;float q=floor(fract(tom.x*37.7)*4.),vira=step(.5,fract(tom.x*91.3))*2.-1.;ld*=vira;u=vec2((q+.5+position.x*vira)/4.,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}` }
// fumaca do colorido e do pixel: um rastro claro, macio e baixo, rente ao pneu. Sem borda (com borda virava bolha) e some antes de chegar perto da camera, para nunca tapar o carro
const VFUMO = `attribute vec4 onde;attribute vec3 jeito;varying vec2 q;varying vec3 j,w;varying float k;void main(){q=position.xy;j=jeito;w=onde.xyz;k=smoothstep(.02,.34,jeito.x)*smoothstep(2.2,4.6,length(onde.xyz-cameraPosition));float s=min(.20+onde.w*.55,.95);vec4 v=viewMatrix*vec4(onde.xyz+vec3(0.,s*.22,0.),1.);v.xy+=position.xy*vec2(s*1.15,s*.72);gl_Position=k>.01?projectionMatrix*v:vec4(2.,2.,2.,1.);}`
const FUMO = `varying vec2 q;varying vec3 j,w;varying float k;void main(){float r=length(q);if(r>1.)discard;float n=rd(q*2.1+j.z*9.)-.5,a=k*.78*(1.-smoothstep(.20,1.,r+n*.35));vec3 c=mix(mix(fumo0,fumo1,.75),mix(poca,vec3(1.),.45),step(.5,j.y));o0=vec4(nublado(c),a*mix(1.,.7,j.y));}`
const SOMBRA = `varying vec2 u;uniform sampler2D t;uniform vec2 solPlano;uniform float sombra;void main(){vec2 k_=abs(u*2.-1.);k_*=k_;float b=1.-smoothstep(.46,.96,sqrt(k_.x*k_.x+k_.y*k_.y));float a=1.-pow(texture2D(t,u).r,1.6),s=0.;for(int i=1;i<5;i++)s+=1.-smoothstep(.10,.45,texture2D(t,u+solPlano*float(i)*.25).r);
 float k=max(a*.96,s*.25*.62*sombra)*b;float e=smoothstep(.34,.42,k)*.62;
 o0=vec4(mix(asfalto0*.45,tinta,.55)*mix(1.,.16,noite),e);}`
const CARRO = `
#ifdef FOTO
uniform sampler2D foto;varying vec2 uf;
#endif
uniform vec3 tint;uniform float acesa,claro,opaco;uniform vec4 clarao,fogo,luzPlaca;uniform vec3 fogoCor;varying vec3 w,n,ob;varying float ao;
#ifdef LENTE
varying vec4 lz;varying float ld;uniform vec3 pf,sl;uniform float anjo;
#if LENTE==19 || LENTE==20
varying vec2 av;
#define CX(p,a,b,r) (1.-smoothstep(-.003,.0015,length(max(abs((p)-((a)+(b))*.5)-(((b)-(a))*.5-(r)),0.))+min(max((abs((p)-((a)+(b))*.5)-(((b)-(a))*.5-(r))).x,(abs((p)-((a)+(b))*.5)-(((b)-(a))*.5-(r))).y),0.)-(r)))
#endif
${FOCO}
#endif
 void main(){float brilha=0.;vec3 V=normalize(cameraPosition-w),m=normalize(n);if(dot(m,V)<-.12)m=-m;
 // desenho vetorial: cada peca tem UMA cor cheia e um segundo tom da mesma cor (o amarelo vira mostarda) nos vaos e no que olha para baixo. Nada depende da camera, por isso nada reflete
 float vao=min(smoothstep(.34,.44,ao),smoothstep(-.34,-.24,m.y)),lado=ms(-.12,dot(m,sol)+m.y*.35)*mix(1.,.0,chuva);vec3 b,c;
#if TIPO==0
 b=max(tint,vec3(.14,.15,.18));b=clamp(mix(vec3(dot(b,vec3(.3,.59,.11))),b,1.18)*1.10,0.,1.);
 vec3 b2=mix(b,b*b,.5)*.93;vao=min(smoothstep(.12,.34,ao),smoothstep(-.34,-.24,m.y));c=mix(mix(b,b2,.42),b,lado);c=mix(b2,c,vao);
#else
#if TIPO==1
 b=max(tint*.9,vec3(.125,.13,.155));
#elif TIPO==2
 b=vec3(.216,.310,.369);
#elif TIPO==3 && defined(LENTE)
 {float lw=ld>0.?sl.x:ld<0.?sl.y:1.,a=clamp(acesa*mix(sl.z,1.,lw),0.,1.),nuc=(1.-smoothstep(.50,.62,length(lz.xy/lz.zw)*.8))*smoothstep(.35,.7,a);
#if LENTE==3
 a=clamp((pf.y+pf.x*step(0.,lz.x))*.45,0.,1.);nuc=0.;
#endif
#if LENTE==19 || LENTE==20
 vec2 vAv=av;float verm=CX(vAv,vec2(.014,.030),vec2(.084,.148),.022),amb=CX(vAv,vec2(.094,.022),vec2(.176,.156),.034),neb=CX(vAv,vec2(.012,.030),vec2(.068,.148),.018);
#endif
#if LENTE==19
 a=clamp((pf.y*1.3+pf.x*.4)*.45*verm,0.,1.);nuc=0.;
#elif LENTE==20
 a=clamp(pf.x*.55*neb,0.,1.);nuc=0.;
#endif
#if LENTE==17
 {float z=pf.z*lw;a=clamp(pf.x*.26+mix(pf.y,(z-1.)*1.4,step(.5,z))*.6,0.,1.);nuc=0.;}
#elif LENTE==18
 a=clamp(pf.x*.45+pf.y*.6,0.,1.);nuc=0.;
#endif
 brilha=a;
#if LENTE==4
 {vec2 u=lz.xy/lz.zw;float r=length(u),af=fwidth(r)*.7+.004,centro=1.-smoothstep(.46-af,.46+af,r);bool grande=lz.z>.080;
 if(lz.z>lz.w*2.5){a=clamp(pf.y*.8,0.,1.);b=mix(vec3(.55,.05,.08),vec3(1.,.27,.20),a);}
 else{float q=pf.x*(grande?.85:1.)+(grande?pf.y*.8:0.),k=grande?pf.y*.9:(pf.z*lw),quente=exp(-pow((r-.70)/.12,2.));
  vec3 anel=mix(vec3(.50,.05,.09),vec3(1.,.20,.13),smoothstep(.12,.75,q));anel=mix(anel,vec3(1.,.62,.36),quente*smoothstep(.35,1.,q)*.75);
  vec3 miolo=grande?mix(vec3(.74,.13,.11),vec3(1.,.46,.32),smoothstep(.1,.9,k)):mix(vec3(.80,.36,.12),vec3(1.,.74,.20),smoothstep(.1,.9,k));
  b=mix(anel,miolo,centro);a=mix(clamp(q,0.,1.),clamp(k,0.,1.),centro);
  float aro=max(smoothstep(.91-af,.91+af,r),smoothstep(.43-af,.43+af,r)*(1.-smoothstep(.52-af,.52+af,r)));b=mix(b,vec3(.12,.05,.08),aro);a*=1.-aro;}
 brilha=a;}
#elif LENTE==6
 {vec2 u=lz.xy/lz.zw;float af=fwidth(u.y)*.7+.004,ci=smoothstep(.44-af,.44+af,u.y),ba=1.-smoothstep(-.28-af,-.28+af,u.y),me=(1.-ci)*(1.-ba),g=ba*(1.-smoothstep(-.46,-.42,u.x)),q=clamp(ba*(1.-g)*(pf.x*.7+pf.y*.8)+ci*pf.y*.9,0.,1.),k=me*smoothstep(.1,.9,(pf.z*lw));
 b=mix(mix(vec3(.62,.07,.11),vec3(1.,.27,.20),q),mix(vec3(.88,.43,.13),vec3(1.,.77,.24),k),me)*(1.-.22*g);b=mix(b,vec3(.34,.06,.09),max(1.-smoothstep(.02,.05+af,abs(u.y-.44)),1.-smoothstep(.02,.05+af,abs(u.y+.28))));a=max(q,k);brilha=a;}
#elif LENTE==8 || LENTE==9 || LENTE==11
 {vec2 u=lz.xy/lz.zw;float r=length(u),af=fwidth(r)*.7+.004,q=clamp(pf.x*.62+pf.y*.8,0.,1.),nu=(1.-smoothstep(.34,.46,r))*smoothstep(.55,.95,q);
#if LENTE==9
 q*=1.-.45*smoothstep(.70-af,.70+af,r);
#endif
 b=mix(mix(vec3(.62,.05,.10),vec3(1.,.27,.20),smoothstep(.05,.8,q)),vec3(1.,.66,.52),nu);
#if LENTE==11
 {float me=1.-smoothstep(.41-af,.41+af,r);b=mix(mix(vec3(.62,.05,.10),vec3(1.,.27,.20),smoothstep(.05,.8,q)),vec3(1.,.66,.30),smoothstep(.36,.46,r)*(1.-smoothstep(.62,.72,r))*smoothstep(.55,.95,q));b=mix(b,b*mix(.70,.86,q),me);}
#endif
 float aro=smoothstep(.91-af,.91+af,r);b=mix(b,vec3(.12,.05,.08),aro);a=q*(1.-aro);brilha=a;}
#elif LENTE==12
 {vec2 u=lz.xy/lz.zw;float r=length(u),af=fwidth(r)*.7+.004,aro=smoothstep(.91-af,.91+af,r);b=mix(vec3(.88,.43,.13),vec3(1.,.77,.24),smoothstep(.05,.7,a));b=mix(b,vec3(.24,.10,.07),aro);brilha=a*(1.-aro);}
#elif LENTE==13
 {vec2 u=lz.xy/lz.zw;float fo=step(0.,u.x),q=mix(pf.y,pf.x,fo),bo=step(.90,max(abs(u.x),abs(u.y))),nu=(1.-smoothstep(.26,.36,length((u-vec2(fo*.92-.46,0.))*vec2(lz.z/lz.w,1.))))*smoothstep(.35,.7,q);q=max(q,.35*max(pf.x,pf.y));
 b=mix(mix(vec3(.52,.60,.68),vec3(.62,.70,.77),step(0.,u.y)),vec3(1.,.95,.78),smoothstep(.1,.7,q));b=mix(b,vec3(1.,1.,.96),nu);b=mix(b,vec3(.16,.15,.18),bo);a=q*(1.-bo);brilha=a;}
#elif LENTE==14
 b=mix(vec3(.10,.13,.17),vec3(.42,.52,.60),step(.02,sin(lz.x*22.+lz.y*30.))*.35);
#elif LENTE==7
 {vec2 u=lz.xy/lz.zw;float r=lz.z>lz.w*1.6?pow(dot(u*u,u*u),.25):length(u),af=fwidth(r)*.7+.004;vec3 forte=min(tint/max(tint.r,max(tint.g,tint.b))+.07,vec3(1.));if(tint.r>tint.b*1.02&&tint.r<tint.b*1.3)forte=vec3(1.,.27,.20); // a barra transparente do freio acende vermelha
 b=mix(tint*.86,forte,smoothstep(.05,.7,a));b=mix(b,mix(forte,vec3(1.,.95,.85),.45),nuc);float aro=smoothstep(.91-af,.91+af,r);b=mix(b,b*.22,aro);brilha=a*(1.-aro);}
#elif LENTE==10
 {vec2 u=lz.xy/lz.zw;float r=length(u),af=fwidth(r)*.7+.004,aro=smoothstep(.84-af,.84+af,r);b=mix(mix(vec3(.13,.16,.22),vec3(.52,.60,.68),step(.25,u.y)*step(r,.72)),tint.r>tint.b*1.08?mix(vec3(1.,.74,.14),vec3(1.,.94,.66),nuc):mix(vec3(1.,.95,.78),vec3(1.,1.,.96),nuc),smoothstep(.1,.7,a));b=mix(b,vec3(.66,.72,.78),aro);brilha=a*(1.-aro);}
#elif LENTE==1 || LENTE==5
 b=mix(vec3(.52,.60,.68),vec3(1.,.95,.78),smoothstep(.1,.7,a));b=mix(b,b*1.16,step(0.,lz.y)*(1.-a));b=mix(b,vec3(1.,1.,.96),nuc);if(tint.r>tint.b*1.4)b=mix(vec3(.62,.58,.42),mix(vec3(1.,.76,.16),vec3(1.,.92,.55),nuc),smoothstep(.1,.7,a));
#else
 vec3 forte=min(tint/max(tint.r,max(tint.g,tint.b))+.07,vec3(1.));b=mix(tint*.74,mix(tint,forte,.35),smoothstep(0.,.22,a));b=mix(b,forte,smoothstep(.25,.8,a));b=mix(b,mix(forte,vec3(1.,.95,.85),.5),nuc);
#endif
#if LENTE==18
 {float k=smoothstep(.1,.9,pf.z*lw);b=mix(b,vec3(1.,.66,.14),k);a=max(a,k);brilha=a;}
#endif
#if LENTE==3
 b*=mix(.35,1.,step(.004,abs(lz.x)));
#endif
#if LENTE==19
 {float k=smoothstep(.1,.9,pf.z*lw);b=mix(b,mix(vec3(.80,.44,.12),vec3(1.,.66,.14),k),amb*.85);a=max(a,k*amb);brilha=a;}
#endif
#if LENTE!=14
 {float me_=min(lz.z,lz.w),px=max(fwidth(lz.x),fwidth(lz.y)),k=smoothstep(.12,.80,brilha);vec2 go=sin(lz.xy*6.2832/.012)*(1.-smoothstep(.25,.9,px/.012));float fo=mix(focoDaLente(lz.xy+go*.15*min(me_,.03),lz.zw),.45,smoothstep(.22,.75,px/me_)); /* bloco optico: ponto quente, beira mais funda, gomos do vidro */
 b=mix(b,b*mix(vec3(.62),b,.5),(1.-fo)*k*.75);b=mix(b,mix(b,vec3(1.,.97,.90),.85),smoothstep(.42,.98,fo)*k);b*=1.+.055*(go.x+go.y);}
#endif
#ifdef ANJO
 {float r_=length(lz.xy/lz.zw),m_=smoothstep(.10,.45,max(fwidth(lz.x),fwidth(lz.y))/min(lz.z,lz.w)),a_=clamp(anjo*1.25,0.,1.)*mix(${ANJO},.45*(1.-smoothstep(.9,1.05,r_)),m_);b=mix(b,vec3(1.,.94,.76),a_);brilha=max(brilha,a_);} // os aneis acesos do M3
#endif
 }
#elif TIPO==3
 {bool verm=tint.r>tint.g*2.;b=mix(verm?vec3(.72,.05,.08):tint*.95,verm?vec3(1.,.22,.16):vec3(1.,.98,.90),clamp(acesa*1.3,0.,1.));brilha=acesa;}
#elif TIPO==4
 b=mix(max(tint,vec3(.20)),vec3(.78,.81,.85),.35);
#elif TIPO==5
 b=vec3(.10,.105,.125);
#endif
#ifdef FOTO
 {vec4 t=texture2D(foto,uf);if(t.a<.5)discard;b=pow(max(t.rgb,vec3(.004)),vec3(.4545));} // imagem de quem joga
#endif
 
#ifdef PLACA
 {vec2 q=vec2(uf.x,(uf.y-.2)/.8);float fo=q.y<0.?step(.5,uf.x):exp(-dot((q-vec2(.26,1.05))*vec2(3.2,1.7),(q-vec2(.26,1.05))*vec2(3.2,1.7)))+exp(-dot((q-vec2(.74,1.05))*vec2(3.2,1.7),(q-vec2(.74,1.05))*vec2(3.2,1.7)));brilha=clamp(acesa*(.10+fo)*2.2,0.,1.);b=mix(b,b*vec3(1.,.90,.70)+vec3(.05,.03,0.),brilha);}
#endif
 c=b;if(TIPO==1||TIPO==4)c=mix(b*.74,b,vao);
#endif
if(clarao.w>0.)c=mix(c,vec3(1.,.99,.93),.55*clarao.w*step(.62,dot(normalize(n),clarao.xyz)));
#ifdef VIDRADO
 o0=vec4(anoitece(c,w),opaco);
#else
 vec3 k=mix(c,nublado(c),.5);lata_=1.;lataN=m;if(noite>.004)luar_=(k*.6+.22)*vec3(.40,.56,.92)*ms(.30,luaNaLata(m,V))*.62*vao*lua*(1.-.92*chuva);vec3 z=mix(noAr(k,w),k,noite*smoothstep(.04,.35,brilha));if(fogo.w>.01){vec3 dF=fogo.xyz-w;float lF=length(dF);z+=(k*.55+.07)*fogoCor*fogo.w*(.25+.75*max(dot(m,dF/max(lF,.01)),0.))/(1.+16.*lF*lF);}if(luzPlaca.w>.01){vec3 dP=luzPlaca.xyz-w;float qP=dot(dP,dP);if(qP<1.5)z+=(k*.80+.05)*vec3(1.,.86,.62)*luzPlaca.w*max(dot(m,dP*inversesqrt(qP)),0.)*mix(.25,1.,smoothstep(-.10,.04,dP.y))/(1.+16.*qP);}sai(z);
#endif
 }`
const TRANSP = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }
// peca do carro -> como pintar: 0 pintura, 1 fosco, 2 vidro, 3 luz, 4 metal, 5 pneu
const PECA = n => /pneu/.test(n) ? 5 : /vidro|fume|espelho/.test(n) ? 2 : /^luz_|led|miolo|lente/.test(n) ? 3 : /pintura/.test(n) ? 0 : /roda|cromado|metal|prata|disco|filete|aro/.test(n) ? 4 : 1

// o carro numa malha so (juntos.js): o mesmo desenho, com o tipo da peca vindo do ponto. O fim (luar, chama, lampadas) e o mesmo texto de CARRO
const TABELA = `uniform vec4 uCor[${N}],uMat[${N}],uLuz[${N}],uSin[${N}];uniform float uTipo[${N}];uniform vec2 uLado;`
const VUNICA = `attribute vec2 _ao;attribute vec2 _q;varying float ao,vA,vTp;varying vec3 w,n,vT,vL;${TABELA}
void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;ao=_ao.x*_ao.y;int k=int(_q.x+.5);float lw=_q.y>1.5?uLado.y:_q.y>.5?uLado.x:1.;vec3 c=uCor[k].rgb;vT=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41667))-.055,step(.0031308,c));vA=uMat[k].w;vTp=uTipo[k];vL=uLuz[k].rgb*mix(uLuz[k].w,1.,lw)+uSin[k].rgb*lw;gl_Position=projectionMatrix*viewMatrix*p;}`
const CARRO_UNICO = `varying float ao,vA,vTp;varying vec3 w,n,vT,vL;uniform vec4 clarao,fogo,luzPlaca;uniform vec3 fogoCor;
void main(){float brilha=0.,acesa=vA;vec3 V=normalize(cameraPosition-w),m=normalize(n),tint=vT;if(dot(m,V)<-.12)m=-m;int tp=int(vTp+.5);
 float vao=min(smoothstep(.34,.44,ao),smoothstep(-.34,-.24,m.y)),lado=ms(-.12,dot(m,sol)+m.y*.35)*mix(1.,.0,chuva);vec3 b,c;
 if(tp==0){b=max(tint,vec3(.14,.15,.18));b=clamp(mix(vec3(dot(b,vec3(.3,.59,.11))),b,1.18)*1.10,0.,1.);vec3 b2=mix(b,b*b,.5)*.93;vao=min(smoothstep(.12,.34,ao),smoothstep(-.34,-.24,m.y));c=mix(mix(b,b2,.42),b,lado);c=mix(b2,c,vao);}
 else{if(tp==1)b=max(tint*.9,vec3(.125,.13,.155));else if(tp==2)b=vec3(.216,.310,.369);else if(tp==4)b=mix(max(tint,vec3(.20)),vec3(.78,.81,.85),.35);else if(tp==5)b=vec3(.10,.105,.125);
  else if(tp==3){bool verm=tint.r>tint.g*2.;b=mix(verm?vec3(.72,.05,.08):tint*.95,verm?vec3(1.,.22,.16):vec3(1.,.98,.90),clamp(acesa*1.3,0.,1.));brilha=acesa;}
  else{bool verm=tint.r>tint.g*2.;float f=max(vL.r,max(vL.g,vL.b));vec3 a=vL.g<.12*f?vec3(1.,.22,.16):vL.b<.25*f?vec3(1.,.66,.14):vec3(1.,.98,.90);brilha=clamp(f*.9,0.,1.);b=mix(verm?vec3(.72,.05,.08):tint*.95,a,brilha);}
  c=b;if(tp==1||tp==4)c=mix(b*.74,b,vao);}
` + CARRO.slice(CARRO.indexOf('if(clarao.w>0.)'))
const VCARRO = (n, lente) => (lente ? 'attribute vec4 _lz;attribute float _ld;varying vec4 lz;varying float ld;' + (lente === 19 || lente === 20 ? 'attribute vec2 _av;varying vec2 av;' : '') : '') + (/foto/.test(n) ? 'varying vec2 uf;' : '') + 'attribute float _ao;varying float ao;varying vec3 w,n,ob;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;ob=position;ao=_ao;gl_Position=projectionMatrix*viewMatrix*p;}'.replace('ao=_ao', (/borrao/.test(n) ? 'ao=1.' : 'ao=_ao') + (/foto/.test(n) ? ';uf=uv' : '') + (lente ? ';lz=_lz;ld=_ld' + (lente === 19 || lente === 20 ? ';av=_av' : '') : ''))
export function tintaSolta(nome, orig) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { sol: { value: SOL3 }, ...CLIMA, pulso: { value: 0 }, dpr: { value: 1 }, tint: { value: orig.color.clone().convertLinearToSRGB() }, acesa: { value: orig.emissiveIntensity * .45 }, opaco: { value: orig.opacity }, claro: { value: 1 }, ...(orig.userData.pf && { pf: orig.userData.pf }), ...(orig.userData.sl && { sl: orig.userData.sl }), ...(orig.userData.anjo && { anjo: orig.userData.anjo }) }, vertexShader: VCARRO(nome, orig.userData.lente), fragmentShader: COMUM + CARRO, defines: { ...(orig.userData.lente ? { TIPO: 3, LENTE: orig.userData.lente, ...(orig.userData.anjo && { ANJO: 1 }) } : { TIPO: PECA(nome) }), ...(orig.transparent && { VIDRADO: 1 }) }, side: THREE.DoubleSide, ...(orig.transparent && TRANSP) }) }

// ---------- Liga tudo ----------
export function pintor(J) {
  const { R, cena, cam } = J, U = { sol: { value: SOL3 }, ...CLIMA, pulso: { value: 0 }, dpr: { value: 1 } }, vivos = [], carros = []
  const M = (v, f, extra = {}, uni = {}, d = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...uni }, vertexShader: v, fragmentShader: COMUM + f, defines: d, ...extra })
  const VL = VMUNDO(['attribute float luz;varying float l;', 'l=luz;']), lado = { side: THREE.DoubleSide }
  let fumo_ = null; const fumoReal = J.nuvem.m.material, pneuReal = J.pneu?.m.material, fumo = () => fumo_ ||= M(VFUMO, FUMO, TRANSP, { ...LATARIA_U, ...FUMO_TEX })
  function faz() { // todas as tintas do poster
    const fig = figuras(), T = {}; T.ceu = M(J.abobada.material.vertexShader, CEU, { side: THREE.BackSide, depthWrite: false })
    T.longe = [0, 1, 2].map(o => M('attribute float alt;varying float a,cume;varying vec3 w;void main(){a=position.y;cume=alt;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;gl_Position.z=gl_Position.w*.99998;}', LONGE, { ...lado }, { ordem: { value: o } }))
    T.chao = M(VL, CHAO); T.pista = M(VMUNDO(['attribute vec3 dado;attribute vec4 beira;attribute float luz;varying float l;varying vec3 q_;varying vec4 b_;', 'l=luz;q_=dado;b_=beira;']), PISTA, lado, { marcos: J.marcos }); { const VD = VMUNDO(['attribute vec3 dado;attribute float luz;varying float l;varying vec3 q;', 'l=luz;q=dado;']); T.casca = M(VD, CASCA, lado); T.tunel = M(VD, TUNEL, lado); T.rocha = M(VD, ROCHA, lado); T.trilha = M(VD, TRILHA, lado); T.queda = M(VD, QUEDA, lado); T.raio = M(VD, RAIO, { ...TRANSP, ...lado }) } T.ferro = M(VL, FERRO, lado); T.tacha = M(TACHA_V, `varying vec3 w;varying float l;void main(){vec3 c=mix(amarela,linha,l);refle_=gl_FrontFacing?1.6:0.;sai(noAr(nublado(c),w));}`, lado); T.obra = M(OBRA_VERT, OBRA); T.civil = M(CIVIL_VERT, CIVIL_ + OBRA.replace('vec3 c=tom*', 'vec3 tom_=pintura(tom);vec3 c=tom_*').replace('if(tom.r>=1.001)o0=vec4(tom-1.,1.);', 'if(max(brilho_.r,brilho_.b)>.02)o0=vec4(mix(o0.rgb,brilho_/max(brilho_.r,.01),min(1.,brilho_.r)),1.);'), {}, { mapa: MAPA }); T.pedra = M(PEDRA_VERT, 'varying vec2 u;uniform sampler2D mapa;' + OBRA.replace('vec3 c=tom*', 'vec3 c=tom*texture(mapa,u).rgb*'), {}, { mapa: PEDRA_MAPA }); T.fazenda = M(FAZENDA_VERT, 'varying vec2 u;varying float brasa;uniform sampler2D mapa;' + OBRA.replace('vec3 c=tom*', 'vec4 tx_=texture(mapa,u);if(tx_.a<.5)discard;vec3 c=tom*tx_.rgb*').replace('o0=vec4(noAr(nublado(c),w),1.);', `o0=vec4(noAr(nublado(c),w)+tom*tx_.rgb*${BRASA}*dg(.12,brasa)*min(1.,brasa*1.6),1.);`), lado, { mapa: FAZENDA_MAPA, ...RASTRO }); T.barro = M(OBRA_VERT, 'uniform sampler2D mapa;' + OBRA.replace('vec3 c=tom*', 'vec3 c=tom*texture(mapa,w.xz/1.5).rgb*'), {}, { mapa: BARRO_MAPA }) /* o paredao, o arco e o barro do Sertao (pacote-sertao.js) */; T.cimento = M(VL, CIMENTO, lado); T.mureta = M(VMUNDO(['attribute vec3 dado;attribute float luz;varying float l;varying vec3 q;', 'l=luz;q=dado;']), MURETA, lado); T.agua = M(VMUNDO(['', '']), AGUA, lado)
    const chapa = (f, t) => M('varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', f, lado, { t: { value: t } }), feitas = new Map(); T.placa = (t, f) => { if (!feitas.has(t)) feitas.set(t, chapa(f, t)); return feitas.get(t) }
    T.arvore = Object.fromEntries(Object.keys(MOLDE).map(k => [k, M(VARVORE(k), ARVORE(k), lado, { t: { value: fig[k] } })]))
    T.fumo = fumo(); T.gotas = M(J.gotas.material.vertexShader.replace('uniform float desce,chuva;', 'uniform float desce,chuva;').replace('(.0030+L*.00085)', `(.0060+L*.0021)`), `varying vec2 q;varying float a;void main(){o0=vec4(corChuva*(1.-.55*noite),step(.03,a)*.60*(1.-step(.92,abs(q.y))));}`, { ...TRANSP, ...lado }, { camVel: J.gotas.material.uniforms.camVel, desce: J.gotas.material.uniforms.desce })
    T.voo = M(VOO_VERT, `varying vec2 q;varying float a;void main(){o0=vec4(linha,a*.46*(1.-smoothstep(.55,1.,abs(q.x)))*(1.-q.y*q.y));}`, { ...TRANSP, ...lado }, { ...VOO, camVel: J.gotas.material.uniforms.camVel })
    const LUZ_V = COMUM.replace('layout(location=0) out vec4 o0;', '').split('\n').filter(l => !/fwidth|gl_FragCoord|o0=/.test(l)).join('\n') // as mesmas funcoes de luz, para usar no vertice
    T.jato = M(jatoVert(LUZ_V, 'vec3 c_=nublado(mix(vec3(1.),mix(poca,vec3(1.),.35),smoothstep(.05,.6,t)));vec3 z_=anoitece(c_,p);cor=mix(z_,max(z_,vec3(.21,.33,.47)*mix(.62,1.,luaB)),noite);'), `varying vec2 q;varying vec3 j,cor;varying float rente;void main(){float r=length(q);if(r>1.)discard;float n=rd(vec2(q.x*1.5,q.y*3.6)+j.z*9.)-.5,a=smoothstep(.0,mix(.05,.22,smoothstep(.04,.40,j.y)),rente)*min(j.x*1.05,.62)*mix(.80,.62,noite)*(1.-smoothstep(.42,.86,r+n*.55));o0=vec4(cor,a);}`, TRANSP, JORRO)
    T.veu = M(VEU_VERT, `uniform float veu;varying vec2 p;void main(){${VEU_CONTA}o0=vec4(mix(nublado(mix(poca,vec3(1.),.6)),vec3(.17,.23,.34)*mix(.8,1.,luaB)+vec3(.16,.15,.11)*smoothstep(.8,0.,r),noite),a);}`, { ...TRANSP, depthTest: false }, VEU)
    T.trilha = M(TRILHA_VERT, `varying vec3 f,w;void main(){${TRILHA_CONTA}o0=vec4(apaga*vec3(.985,.995,1.01),1.);}`, { ...TRANSP, ...lado, ...TRILHA_MIST, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    T.folhas = M(FOLHA_VERT, `varying vec2 q;varying float tom,l,pe_;void main(){if(abs(q.x)>1.-q.y*q.y)discard;vec3 c=pe_>.5?mix(vec3(1.,.82,.20),vec3(.96,.55,.72),step(.55,tom)):mix(folha0,folha1,step(.5,tom))*l;c=mix(c*.74,c,step(0.,q.x));o0=vec4(enluara(nublado(c)),1.);}`, { ...lado })
    T.marcas = M(J.marcas.m.material.vertexShader, `varying float f;varying vec3 w;void main(){float d=longeDe(w);float k=dg(.16,f)*.62;o0=vec4(mix(asfalto0*.5,tinta,.6),k*(1.-smoothstep(70.,140.,d)));}`, { ...TRANSP, ...lado, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    T.carro = new Map(); return T
  }
  const sombraDoCarro = cu => M('varying vec2 u;void main(){u=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', SOMBRA, { ...TRANSP, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { t: cu.t, solPlano: cu.sol, sombra: cu.sombra })
  const nomes = new Map(), daPeca = new Map()
  function tintaDoCarro(T, orig, claro) { if (T.carro.has(orig)) return T.carro.get(orig)
    if (orig.userData.unica) { const { unica: q, clarao, fogo, fogoCor, luzPlaca } = orig.userData, m = M(VUNICA, CARRO_UNICO, { ...lado }, { uCor: q.cor, uMat: q.mat, uLuz: q.luz, uSin: q.sinal, uTipo: q.tipo, uLado: q.lado, clarao, fogo, fogoCor, luzPlaca }); T.carro.set(orig, m); return m }
    const n = nomes.get(orig) || 'preto', lente = orig.userData.lente, tipo = lente ? 3 : PECA(n); if (!daPeca.has(orig)) { daPeca.set(orig, { tint: { value: new THREE.Color() }, acesa: { value: 0 }, opaco: { value: 1 }, claro, ...(orig.userData.clarao && { clarao: orig.userData.clarao, fogo: orig.userData.fogo, fogoCor: orig.userData.fogoCor, luzPlaca: orig.userData.luzPlaca }), ...(orig.userData.pf && { pf: orig.userData.pf }), ...(orig.userData.sl && { sl: orig.userData.sl }), ...(orig.userData.anjo && { anjo: orig.userData.anjo }), ...(orig.map && { foto: { value: orig.map } }) }); vivos.push([orig, daPeca.get(orig)]) } const u = daPeca.get(orig)
    const m = M(VCARRO(n, lente), CARRO, { ...lado, ...(orig.transparent ? TRANSP : {}) }, u, { TIPO: tipo, ...(lente && { LENTE: lente }), ...(orig.userData.anjo && { ANJO: 1 }), ...(orig.map ? { FOTO: 1 } : {}), ...(/placa/.test(n) ? { PLACA: 1 } : {}), ...(orig.transparent ? { VIDRADO: 1 } : {}) }); T.carro.set(orig, m); return m }
  // a lista do que tem na cena, com o material de antes para poder voltar
  let L = []; const ve = (o, qual, real) => L.push({ o, m: o.material, g: o.geometry, qual, real }); let reais = null, atual = null // real: no visual 3D, a tinta das pecas que nascem sem cor
  ve(J.abobada, T => T.ceu); J.longe.children.forEach((o, i) => ve(o, T => T.longe[i])); ve(J.nuvem.m, T => T.fumo); if (J.pneu) ve(J.pneu.m, T => T.fumo); ve(J.gotas, T => T.gotas); ve(J.voo, T => T.voo); ve(J.folhas.m, T => T.folhas); ve(J.marcas.m, T => T.marcas); ve(J.jato.m, T => T.jato); ve(J.trilha.m, T => T.trilha); ve(J.veu.m, T => T.veu); const fixas = L, doMundo = new Map()
  // cada pista e um mundo com as suas pecas; trocar de pista e trocar essa parte da lista
  function mundo(w, ja) { if (!doMundo.has(w)) { L = []; w.solo.children.forEach(o => ve(o, T => T.chao)); w.asfalto.children.forEach(o => ve(o, T => T[o.userData.tinta || 'pista'], T => T[o.userData.tinta || 'pista']))
      w.cerca.children.forEach(o => { const { tinta, t } = o.userData; ve(o, T => t ? T.placa(t, tinta === 'faixa' ? FAIXA : tinta === 'verde' ? VERDE : PLACA) : T[tinta], T => t ? T[tinta](t) : T[tinta]) }); w.verde.children.forEach(o => o.userData.novas  || ve(o, T => T.arvore[o.userData.tipo])); w.obras?.grupo.children.forEach(o => { const t = o.userData.tinta === 'civil' ? 'civil' : 'obra'; ve(o, T => T[t], T => T[t]) }); doMundo.set(w, L) } atual = w; L = [...fixas, ...doMundo.get(w)]; if (ja) A.troca(e) }
  // CARROS: cada um entra com as proprias cores e luzes (mats) e a propria sombra; a original do jogo fica escondida e a desenhada aparece no lugar
  function veste(C) { const T = e < 3 ? feito : null; for (const [o, m] of C.pecas) o.material = T ? tintaDoCarro(T, m, C.cu.sombra) : m; for (const s of [...C.enfeites, C.chao]) s.layers.set(T ? 5 : 0); C.chao2.layers.set(T ? 0 : 5); if (T) C.chao2.material = sombraDoCarro(C.cu) }
  function registra(K, mats) { for (const [n, m] of Object.entries(mats)) nomes.set(m, n); const C = { posto: K.posto, pecas: [], enfeites: [], chao: K.chao, chao2: new THREE.Mesh(K.chao.geometry, K.chao.material), cu: K.chao.material.uniforms, escolhe: (cam, e) => escolheCarro(K, mats, cam, e) }; K.posto.traverse(o => { if (o.isSprite) { if (!o.userData.sinal) C.enfeites.push(o) } else if (o.isMesh && o !== K.chao) C.pecas.push([o, o.material]) })
    C.chao2.position.copy(K.chao.position); C.chao2.renderOrder = 1; K.chao.parent.add(C.chao2); K.chao2 = C.chao2; carros.push(C); veste(C) }
  let e = 3, feito = null, W = 1, H = 1, pr = 1, relogio = 0, passo = 0, filtro = null, bits = false, fita = null, camModo = 'limpo' /* o filtro de camera (filmadora.js): limpo, crt (so CSS) ou vhs */ // bits: o filtro de pixel, por cima de qualquer um dos dois visuais
  // a oficina trocou pecas de um carro que ja estava na cena
  function renova(K) { const C = carros.find(c => c.posto === K.posto); if (!C) return; C.pecas = C.pecas.filter(([o]) => !o.userData.oficina && !o.userData.junto); const tem = new Set(C.pecas.map(p => p[0])); K.posto.traverse(o => { if (o.isMesh && (o.userData.oficina || o.userData.junto)) C.pecas.push([o, o.userData.tinta]); else if (o.isMesh && o.userData.m0?.color && !tem.has(o) /* sombra, chama e rastro da luz tem desenho proprio, sem cor de lataria: ficam de fora */) C.pecas.push([o, o.userData.m0]) /* peca original que so agora voltou para a cena */ }); veste(C) }
  const recortes = [], recortesFim = [] // quem nao e carro e tambem ganha contorno forte no pixel (boneco.js)
  const A = { registra, renova, mundo, recorta(g, fim) { (fim ? recortesFim : recortes).push(g) },
    gente(o, faz_) { let t = null; const p = { o, m: o.material, g: o.geometry, qual: () => t ||= faz_(M) }; fixas.push(p); L.push(p); if (e < 3 && feito) o.material = p.qual() }, esquece(w) { for (const p of doMundo.get(w) || []) p.cartao?.dispose(); doMundo.delete(w) }, get estilo() { return e },
    camera(k) { camModo = k; if (k === 'vhs') fita ||= filmadora(R, J.calmo); else fita?.solta() }, tranco(f) { if (camModo === 'vhs') fita?.tranco(f) },
    pixel(v) { if (v === bits) return; bits = v; if (v) filtro ||= filtroPixel(R); else filtro?.solta(); A.tamanho(W, H, pr) }, get pixel_() { return bits }, prepara() { if (bits) filtro.prepara(e === 3) },
    tamanho(w, h, p) { W = w; H = h; pr = p; if (bits) return filtro.tamanho(w, h, cam); R.setPixelRatio(p); R.setSize(w, h, false); cam.aspect = w / h },
    troca(novo) { e = novo; const T = e < 3 ? feito ||= faz() : null; if (!T) reais ||= J.reais(); for (const p of L) { p.o.material = T ? p.qual(T) : p.real ? p.real(reais) : p.m; if (p.o.isInstancedMesh && !/^(obra|civil|pedra|barro|fazenda)$/.test(p.o.userData.tinta)) p.o.geometry = T ? p.cartao ||= cartao({ geometry: p.g }) : p.g } for (const C of carros) veste(C); A.tamanho(W, H, pr) },
    desenha(dt, poster) { cam.updateMatrixWorld(); atual?.obras?.escolhe?.(cam); atual?.vivos?.escolhe(cam); atual?.trafego?.escolhe(cam); for (const C of carros) if (C.posto.visible) C.escolhe?.(cam, e); const vhs = camModo === 'vhs' && fita && !poster ; relogio += dt; if (relogio > .14 && !J.calmo.matches) { relogio = 0; passo = (passo + 1) % 7; U.pulso.value = passo }
      if (e < 3) for (const [m, u] of vivos) { u.tint.value.copy(m.color).convertLinearToSRGB(); u.acesa.value = m.emissiveIntensity * .45; u.opaco.value = m.opacity; if (u.foto) u.foto.value = m.map }
      J.nuvem.m.material = e === 3 && !bits ? fumoReal : fumo() // no colorido e no pixel, a fumaca pequena: a grande tapava os carros
      if (J.pneu) J.pneu.m.material = e === 3 && !bits ? pneuReal : fumo()
      if (bits) filtro.modo(e === 3, CLIMA.noite.value, J.clima?.look, CLIMA.tarde.value), filtro.desenha(cena, cam, [...recortes, ...carros.map(C => C.posto), ...recortesFim], vhs ? fita.alvo(false) : null); else { if (vhs) R.setRenderTarget(fita.alvo(true)); R.render(cena, cam) } if (vhs) fita.desenha(dt) } }
  return A
}
