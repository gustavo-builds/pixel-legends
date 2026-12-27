// A NOITE: o cenario ja vem pintado de dia. De noite cada cor passa por aqui: sobra so o luar (azul e fraco) e volta a aparecer onde a luz de algum carro bate.
// Todos os desenhos (pista, mato, placas, carros, nos quatro visuais) chamam a mesma conta, entao tudo acende junto
const { PI, cos, hypot, max, min, sin } = Math
export const QUANTOS = 3 // carros que iluminam ao mesmo tempo: os mais perto da camera
const lista = () => ({ value: new Float32Array(QUANTOS * 4) })
export const NOITE = { noite: { value: 0 }, lua: { value: 1 }, fp: lista(), ff: lista(), fn: lista(), fe: lista(), fo: lista(), ft: { value: new Float32Array(4) }, raioM: { value: new Float32Array(4) }, raioL: { value: 0 } /* luz do raio que corta o ceu */, raioN: { value: new Float32Array(4) } /* clarao nas nuvens: rumo (x, z), forca, sorteio */, nt: { value: 0 }, luaP: { value: [-.98, .15, -.14] }, luaB: { value: 1 }, nv: { value: new Float32Array(8) }, nc: { value: new Float32Array(4) } } // lua: quanto do luar aparece (na garagem, mais)
// fp = de onde sai a luz (x, y, z) e a forca do farol | ff = para onde vai e a meia distancia entre os dois farois | fn = o que e "para cima" para o carro e a forca da lanterna | fe = neblina, comprimento do carro, quanto a luz e amarela
export const NOITE_GLSL = `uniform vec4 ft,raioN,raioM;uniform float raioL;uniform float noite,lua;uniform float nt,luaB;uniform vec3 luaP;uniform vec4 nv[2];uniform vec2 nc[2];uniform vec4 fp[${QUANTOS}],ff[${QUANTOS}],fn[${QUANTOS}],fe[${QUANTOS}],fo[${QUANTOS}];float lata_=0.,mato_=0.,refle_=0.;vec3 lataN=vec3(0.,1.,0.);float claraoEm(vec3 v){vec2 d=normalize(v.xz+1e-4);return raioN.z*(.55+.45*dot(d,raioN.xy))+raioM.z*(.55+.45*dot(d,raioM.xy));}
const vec3 LUAD=vec3(-0.9794,0.1478,-0.1376); // onde a lua aparece: baixa, no rumo da praia. Nas voltas ela entra e sai de vista, por tras das serras. A luz continua vindo de onde vinha
// O LUAR ILUMINA: quem tem forma (copa, chao) diz antes de noAr quanto a lua bate nela, e anoitece() soma. contra = voce olha na direcao da lua: ai o que brilha e o contorno, como em foto contra a luz
vec3 luar_=vec3(0.);const vec3 LUAF=normalize(vec3(LUAD.x,.55,LUAD.z));
// luaB: 1 = noite de lua, 0 = noite escura (sem lua: some o disco, o halo e tudo que ela acende; o ceu e o chao baixam e quem manda e o farol)
float contraLua(vec3 v){return max(dot(v,LUAD),0.)*luaB;}
float luaNaCopa(vec3 m,vec3 p,float topo){vec3 v=normalize(p-cameraPosition);float c=contraLua(v),b=1.-abs(dot(m,v));return (max(dot(m,LUAF)*.8+.2,0.)*.75+b*b*(.25+1.5*c*c*c))*topo;}
float luaNaLata(vec3 m,vec3 V){float b=1.-abs(dot(m,V)),c=contraLua(-V);return luaB*(smoothstep(.50,.88,b)*max(m.y*.8+.2,0.)*(.40+.75*c*c*c)+.16*max(dot(m,LUAF),0.));} // teto, tampa e para-lamas ganham o fio prateado
float mancha(float v){float t=max(0.,1.-v);return t*t;} // no lugar de exp: parecido e bem mais barato no celular
// a chama do escape acende o chao, a mureta e o mato em volta (ft: onde, forca). + = estouro laranja, uns 5 m; - = nitro azul, so embaixo da traseira. Uma so por quadro, a mais forte perto da camera: por carro, custava caro mesmo apagada
vec3 luzDaChama(vec3 p){vec3 h=p-ft.xyz;float m=max(0.,1.-dot(h,h)*(ft.w>0.?.036:.075));return (ft.w>0.?vec3(1.15,.38,.05):vec3(.20,.56,1.))*(abs(ft.w)*m*m*m);}
vec3 luzDosCarros(vec3 p){vec3 s=vec3(0.);
 for(int i=0;i<${QUANTOS};i++){if(fe[i].y<=0.)continue;vec3 d=p-fp[i].xyz;float q=dot(d,d);if(q>10000.)continue;vec3 f=ff[i].xyz,u=fn[i].xyz;float x=dot(d,f),y=dot(d,u);
  if(x>.02){float k=x+.35,e=y/k;if(e>.55+.75*max(mato_,refle_)||e<-1.6)continue;float z=dot(d,cross(f,u)),a=(z-ff[i].w)/k,b=(z+ff[i].w)/k;
   // FAROL BAIXO (sempre): largo, curto e cortado em cima; a beira direita sobe um pouco, como no farol de verdade. FAROL ALTO (fe.w, so na piscada): estreito, longo, e SOMA por cima do baixo
   // na lataria (lata_) o facho pega de frente: para-choque, placa e tampa acendem, o lado e o teto nao. livre = a sombra que o carro da frente faz na pista (fo: distancia, lado, meia largura, forca)
   float bate=lata_>.5?smoothstep(.05,.75,dot(lataN,-f)):mato_>.5?.12+.88*smoothstep(-.05,.85,dot(lataN,-d)*inversesqrt(q)):1.,livre=1.;if(fo[i].w>0.&&x>fo[i].x){float r=fo[i].x/x,zs=abs(z*r-fo[i].y);livre=1.-fo[i].w*smoothstep(.4,1.8,x-fo[i].x)*(1.-smoothstep(fo[i].z-.22,fo[i].z+.18,zs))*(1.-smoothstep(.35,.75,y*r));}
   // mato_: nas arvores o corte nao vale inteiro. O clarao que espalha para os lados e para cima acende o tronco e a copa de baixo, do lado que olha para o carro, e some com a altura
   float ed=e-.028*smoothstep(.05,.35,z/k)-.075*lata_,corte=1.-smoothstep(-.052,-.010,ed)+.035*(1.-smoothstep(.02,.35,e)),cai=1.-q*.0001;
   float baixo=((mancha(a*a*3.4)+mancha(b*b*3.4))*.56+mancha((a*a+b*b)*.34)*.15)*corte*2.2/(1.+x*x*.0050)+mato_*mancha(z*z/(k*k)*.42)*(1.-smoothstep(.0,.85,e))*.50/(1.+x*x*.0011),longo=fe[i].w>0.?fe[i].w*(mancha(a*a*9.)+mancha(b*b*9.))*(1.-smoothstep(.09,.24,e))*2.7/(1.+x*x*.0009):0.;
   vec3 ouro=mix(vec3(1.),vec3(1.,.80,.40),step(1.,fe[i].z)); // fe.z acima de 1: o alto e amarelo (barra de rali)
   s+=mix(vec3(.92,.96,1.),vec3(1.,.86,.62),fract(fe[i].z))*(fp[i].w*baixo+longo*ouro*mix(vec3(1.,.52,.20),vec3(1.),smoothstep(.0,.75,fe[i].w)))/* farol alto esfriando: laranja */*mix(smoothstep(-1.5,-.22,e),1.,lata_)*cai*bate*livre;
   // refle_: placa e olho de gato sao REFLETIVOS: devolvem a luz para quem mandou. So brilha forte se o olho (camera) esta perto da linha do farol; a luz do rival, vista de lado, quase nao aparece
   if(refle_>0.){vec3 g=normalize(p-cameraPosition);s+=vec3(1.,.97,.90)*refle_*(fp[i].w*2.6+ouro*fe[i].w*3.)*mancha(z*z/(k*k)*.40)*(1.-smoothstep(.12,1.1,e))*smoothstep(1.5,9.,x)*smoothstep(.90,.992,dot(d,g)*inversesqrt(q))/(1.+x*x*.00022)*cai*livre;}
   if(x<24.)s+=vec3(1.,.76,.32)*fe[i].x*mancha(z*z/(k*k)*.2)*(1.-smoothstep(-.02,.05,e))*smoothstep(-.75,-.35,e)*.85*exp(-x*.13)*(1.-x/24.);}
  else{float t=-x-fe[i].y;if(t>-1.6&&t<9.&&y<1.8){float chao=t>-.05?1.:smoothstep(-1.6,-.2,t)*(1.-smoothstep(-.5,-.3,y)); // embaixo do para-choque so o chao recebe: a mancha comeca macia
   float z=dot(d,cross(f,u));s+=vec3(1.,.10,.05)*mix(.48,1.,luaB)*chao*mix(.30,1.,smoothstep(-.3,1.5,t))/* nasce fraca no para-choque e cresce: sem corte reto */*fn[i].w*exp(-max(t,0.)*.42)*(1.-max(t,0.)/9.)*mancha(z*z/(2.6+max(t,0.)*1.6))*(1.-smoothstep(.2,1.4,y));}}}
 return s;}
// NEBLINA PONTUAL: um rolo de vapor parado na pista, com fiapos que se mexem devagar. O raio atravessa o rolo em 4 passos somando o que encontra: da para entrar e sair. Devolve (quanto tapa, quanto o farol acende)
float fiapo(vec3 p){return dot(sin(p),cos(p.zxy));}
vec2 nevoa(vec3 p){vec2 r=vec2(0.);for(int i=0;i<2;i++){if(nc[i].x<=0.)continue;float R=nv[i].w;vec3 e=vec3(1.,2.1,1.)/R,V=p-cameraPosition,o=(cameraPosition-nv[i].xyz)*e;float D=length(V);vec3 v=V/D*e;float A=dot(v,v),b=dot(v,o)/A,c=(dot(o,o)-1.)/A,h=b*b-c;if(h<=0.)continue;h=sqrt(h);float t1=max(-b-h,0.),t2=min(-b+h,D);if(t2<=t1)continue;
  float s=0.,d=(t2-t1)/4.;for(int k=0;k<4;k++){vec3 q=o+v*(t1+d*(float(k)+.5)),w=q*R*vec3(.42,.30,.42)+vec3(nt*.22,-nt*.30,float(i)*4.);float m=max(0.,1.-dot(q,q));s+=m*smoothstep(-.35,1.25,fiapo(w)+.55*fiapo(w*2.3+1.7)+m*.7);}
  float a=(1.-exp(-s*d*.34))*nc[i].x*mix(.10,1.,smoothstep(8.,26.,D)); /* perto da camera fica ralo: o carro de quem joga nunca some no branco */r.y=mix(r.y,nc[i].y,step(r.x,a));r.x+=a*(1.-r.x);}return r;}
`
// carros = [{ x, y, z, f, n, F, farol, freio }] do mais importante para o menos
export function iluminam(carros, cam) { let q_ = 0; NOITE.ft.value[3] = 0; for (const b of carros) if (b?.fogo) { const q = Math.abs(b.fogo) / (4 + hypot(b.fx - cam.x, b.fz - cam.z)); if (q > q_) { q_ = q; NOITE.ft.value.set([b.fx, b.fy, b.fz, b.fogo]) } } for (let i = 0; i < QUANTOS; i++) { const b = carros[i], o = i * 4; if (!b) { NOITE.fe.value[o + 1] = 0; continue }
    const { F, f, n } = b, nx = F.ponta[1] - .02, alto = F.luzes[1]; NOITE.fp.value.set([b.x + f.x * nx + n.x * alto, b.y + f.y * nx + n.y * alto, b.z + f.z * nx + n.z * alto, b.farol], o)
    NOITE.ff.value.set([f.x, f.y, f.z, F.luzes[2]], o); NOITE.fn.value.set([n.x, n.y, n.z, .17 * min(1, b.farol) + .46 * b.freio], o); NOITE.fe.value.set([F.neblina ? .9 : 0, F.ponta[1] - F.ponta[0], (F.neblina ? .85 : F.xenon ? .04 : .35) + (F.rali ? 2 : 0), (b.alto || 0) * (F.rali || 1)], o); let xs = 99, zs = 0; const lx = b.x + f.x * nx, lz = b.z + f.z * nx; for (const c of carros) if (c && c !== b) { const p0 = c.F.ponta[0], X = c.x + c.f.x * p0 - lx, Z = c.z + c.f.z * p0 - lz, x = X * f.x + Z * f.z, q = Z * f.x - X * f.z; if (x > .3 && x < xs && x < 45 && Math.abs(q) < 1.2 + x * .6) { xs = x; zs = q } } NOITE.fo.value.set([xs, zs, .86, xs < 45 ? .9 * min(1, (45 - xs) / 12) : 0], o) } }
// lugares = [[x, y, z, raio]] da pista. Valem os dois mais perto da camera; aparecem e somem de longe, sem pulo. eu = quem ilumina (farol)
export function neblina(lugares, cam, eu, chuva = 0) { // so existe de NOITE, e a chuva lava: some conforme ela chega
  const L = (lugares || []).map(n => [hypot(n[0] - cam.x, n[2] - cam.z), n]).sort((a, b) => a[0] - b[0]).slice(0, 2)
  NOITE.nt.value = performance.now() / 1000 % 3600; for (let i = 0; i < 2; i++) { const [d, n] = L[i] || [999]; const f = max(0, min(1, (240 - d) / 60)); NOITE.nc.value[i * 2] = f * .66 * NOITE.noite.value * (1 - chuva); if (!n) continue; NOITE.nv.value.set(n, i * 4)
    const x = n[0] - eu.x, z = n[2] - eu.z, l = hypot(x, z) || 1, frente = (x * eu.f.x + z * eu.f.z) / l; NOITE.nc.value[i * 2 + 1] = eu.farol * (l < n[3] ? .55 : max(0, frente) ** 6) / (1 + (l / 34) ** 2) } }
// NUVENS COM VOLUME (so no ceu da noite): gomos de couve-flor num teto que vai ate o horizonte. A luz sai da diferenca entre a grossura aqui e um passo na direcao da lua: esse lado clareia, a barriga escurece. Devolve (grossura, luz)
export const NUVENS = `
float gomos(vec2 q,float cheio){float s=0.,a=.5;for(int i=0;i<4;i++){if(cheio>.5&&i==3)break;float n=rd(q);s+=a*(i==0?n:cheio>.5?abs(n*2.-1.)*.8+.12:1.-abs(n*2.-1.));q=mat2(1.6,1.2,-1.2,1.6)*q+7.3;a*=.5;}return s;}
vec2 nuvensDaNoite(vec3 v,float cheio){float y=max(v.y,0.),e=1./(y+.26);vec2 q=v.xz*e*mix(1.9,1.35,cheio)+vec2(tempo*.006,tempo*.002),l=luaP.xz*(1./(luaP.y+.26))-v.xz*e;l/=max(length(l),.6);
 float d=gomos(q,cheio)+.10*cheio,d2=gomos(q+l*mix(.16,.22,cheio),cheio)+.10*cheio,g=smoothstep(.47,.66,d)*smoothstep(.015,.09,y)*(1.-smoothstep(.55,.95,y)*.6);return vec2(g,clamp(.45+(d-d2)*3.2-(d-.55)*1.1,0.,1.));}
vec3 umClarao(vec3 v,vec4 R){float y=max(v.y,0.),al=dot(normalize(v.xz+1e-4),R.xy),e=(1.-al)*1.9+pow((y-.20)*2.1,2.);if(e>2.1)return vec3(0.);float g=gomos(v.xz/(y+.26)*1.5+R.w,0.),fina=smoothstep(.34,.70,g);return R.z*smoothstep(-.01,.08,y)*mix(.42,1.,noite)*(exp(-e*2.4)*mix(.12,1.,fina)*vec3(.26,.32,.48)+exp(-e*11.)*(.25+.75*fina)*vec3(.50,.55,.66));}
vec3 nuvemAcesa(vec3 v){vec3 s=vec3(0.);if(raioN.z>=.004)s+=umClarao(v,raioN);if(raioM.z>=.004)s+=umClarao(v,raioM);return s;} // dois lugares do ceu podem acender juntos. O miolo da nuvem acende; onde ela e grossa, fica escuro
`
// onde a lua APARECE (luaP): em pe, o celular mostra muito ceu e ela sobe; deitado, ela tem de caber em cima da estrada. A luz (LUAD) fica baixa nos dois, senao some o contorno das copas e o brilho no mar. tem = noite de lua ou noite escura
export function lua(cam, tem) { const e = (11.5 + 6.5 * max(0, min(1, (1.35 - cam.aspect) / .6))) * PI / 180, a = 190 * PI / 180; NOITE.luaP.value = [cos(a) * cos(e), sin(e), sin(a) * cos(e)]; NOITE.luaB.value += ((tem ? 1 : 0) - NOITE.luaB.value) * .12 }
