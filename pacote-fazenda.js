import { THREE } from './estudio.js'
export const FAZENDA_MAPA = { value: null }
// as plantas balancam no vento e deitam onde o carro passou: rastro = ultimos lugares do carro na plantacao (x, z, forca). alto = quanto do chao a ponta esta; peca sem 'alto' fica parada
export const RASTRO = { rastro: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) }, pisado: { value: 0 }, lampada: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -1e4, 0, 1)) } /* x, y, z e alcance dos lampioes: de noite eles iluminam o que esta em volta (a arvore, a porteira, a frente do celeiro, o trigo) */ }
export const BRASA = 'vec3(1.,.60,.26)'
export const FAZENDA_VERT = `attribute vec3 cor;attribute float alto;uniform vec3 rastro[12];uniform float pisado,tempo,escuro;uniform vec4 lampada[4];varying vec3 w,n,tom;varying vec2 u;varying float brasa;void main(){tom=cor;u=uv;vec4 p=instanceMatrix*vec4(position,1.);
if(alto>0.){float k=0.;vec2 d=vec2(0.);if(pisado>.5)for(int i=0;i<12;i++){vec2 v=p.xz-rastro[i].xy;float f=(1.-smoothstep(1.1,2.6,length(v)))*rastro[i].z;if(f>k){k=f;d=v;}}
p.xz+=vec2(.8,.6)*sin(tempo*1.7+p.x*.31+p.z*.23)*.05*alto*(1.-k)+d/(length(d)+.01)*alto*.35*k;p.y-=alto*.84*k;}
w=p.xyz;n=mat3(instanceMatrix)*normal;brasa=0.;if(escuro>.02)for(int i=0;i<4;i++){vec3 d=lampada[i].xyz-w;float r=length(d),q=max(0.,1.-r/lampada[i].w);brasa+=(.45+.55*max(0.,dot(normalize(n),d/max(r,.1))))*q*q*escuro;}gl_Position=projectionMatrix*viewMatrix*p;}`
let pronto = null; export let PF = null
export const carregaFazenda = () => pronto ||= Promise.all([fetch('fazenda/pecas.json').then(r => r.json()), new THREE.TextureLoader().loadAsync('fazenda/atlas.webp')]).then(([K, t]) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; FAZENDA_MAPA.value = t
  for (const k in K) { const o = K[k]; if (Array.isArray(o)) continue; { const le = (T, t) => new T(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer); o.P = Float32Array.from(le(Int16Array, o.P), v => v * o.e); o.N = Float32Array.from(le(Int8Array, o.N), v => v / 127); o.U = Float32Array.from(le(Uint16Array, o.U), v => v / 65535); o.I = le(Uint16Array, o.I) } o.C = new Float32Array(o.P.length).fill(1) } return PF = K }).catch(er => { console.warn('fazenda', er); pronto = null; return null })
