// Limpo: nada. CRT: so CSS por cima da tela (linhas, vinheta e os cantos do tubo, index.html #filmadora): nao custa nenhuma passada a mais.
// VHS: uma passada no fim. No 3D o jogo e desenhado pequeno (uns 432 pontos de altura, como fita) e esta passada estica para a tela:
// Faixa de tracking, tremor nas linhas, cor que escorre para o lado, chuvisco, pretos lavados e a tremedeira do pe da fita.
// Batida e pouso de salto (jogo.js manda a forca) dao o tranco: a imagem rasga e a faixa engrossa por uns 0,3 s.
import { THREE } from './estudio.js'
const { max, min, round } = Math
export const FITA = { linhas: 432, decai: 3.2, faixa: .07, tremor: .0018, cor: .0026 } // linhas = altura da imagem no Real; decai = quanto o tranco some por segundo; o resto, a forca de cada estrago
const VHS = `precision highp float;layout(location=0) out vec4 o;uniform sampler2D a;uniform vec2 tela;uniform float t,tranco,mexe,faixaV,tremor,cor;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 uv=gl_FragCoord.xy/tela;
 float pos=1.15-fract(t*(faixaV+tranco*.5))*1.3,faixa=smoothstep(.05+tranco*.10,0.,abs(uv.y-pos))*mexe; // a faixa de tracking desce devagar; no tranco corre e engrossa
 float r=h(vec2(floor(uv.y*240.),floor(t*30.)))-.5; // um sorteio por linha da fita, trocado 30 vezes por segundo
 float pe=(1.-smoothstep(.0,.028,uv.y))*mexe; // o pe da fita: as ultimas linhas sempre tremem (troca de cabeca do videocassete)
 uv.x+=(r*tremor+faixa*r*.026+tranco*r*.028+pe*r*.035)*mexe;
 float ab=cor+faixa*.006+tranco*.007;vec3 c=vec3(texture(a,uv+vec2(ab,0.)).r,texture(a,uv).g,texture(a,uv-vec2(ab,0.)).b); // a cor escorre: vermelho para um lado, azul para o outro
 float n=h(uv*tela+fract(t*7.)*91.7);c+=(faixa*.9+tranco*.35)*n*.22;c+=(n-.5)*.045; // chuvisco na faixa e no tranco; grao de fita em tudo
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.84);c=mix(vec3(.050,.045,.062),c,.92); // cor de fita, um pouco apagada, e o preto lavado
 o=vec4(c,1.);}`
export function filmadora(R, calmo) {
  const U = { a: { value: null }, tela: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, tranco: { value: 0 }, mexe: { value: 1 }, faixaV: { value: FITA.faixa }, tremor: { value: FITA.tremor }, cor: { value: FITA.cor } }
  const tela = new THREE.Scene(), olho = new THREE.Camera(), tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: VHS, depthTest: false, depthWrite: false, toneMapped: false })); tri.frustumCulled = false; tela.add(tri)
  const tam = new THREE.Vector2(); let alvo = null, fundo = null, tempo = 0, contador = 0, osd = null
  return {
    alvo(real) { R.getDrawingBufferSize(tam); const l = real ? min(tam.y, FITA.linhas) : tam.y, c = real ? max(2, round(tam.x * l / tam.y)) : tam.x
      if (alvo && alvo.width === c && alvo.height === l && fundo === real) return alvo; alvo?.dispose(); fundo = real
      alvo = new THREE.WebGLRenderTarget(c, l, { depthBuffer: real, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); alvo.texture.internalFormat = 'RGBA8'; alvo.isXRRenderTarget = true /* recebe a cor ja pronta, igual a da tela (como no pixel.js) */; U.a.value = alvo.texture; return alvo },
    tranco(f) { if (f > U.tranco.value) U.tranco.value = min(1, f) },
    desenha(dt) { const quieto = calmo?.matches; tempo += quieto ? 0 : dt; U.t.value = tempo % 1000; U.mexe.value = quieto ? 0 : 1; U.tranco.value = quieto ? 0 : max(0, U.tranco.value - dt * FITA.decai)
      R.getDrawingBufferSize(tam); U.tela.value.copy(tam); R.setRenderTarget(null); R.render(tela, olho)
      contador += dt; const s = contador | 0; if (s !== this.s) { this.s = s; (osd ||= document.getElementById('fita-tempo')) && (osd.textContent = `${s / 3600 | 0}:${String((s / 60 | 0) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`) } }, // o contador da fita, no canto
    zera() { contador = 0 },
    solta() { alvo?.dispose(); alvo = null; U.tranco.value = 0 } }
}
