// Leve para o celular: nada de desenhar o jogo duas vezes. Depois do quadro pronto, copia a tela numa textura (uma copia so) e passa um borrao em raio, do centro para fora,
// so nas bordas: o meio da tela (o carro e a estrada logo a frente) fica nitido. Liga a partir de uns 130 por hora, cresce ate uns 280 e o nitro reforca.
import { THREE } from './estudio.js'
const { max, min, exp } = Math, suave = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const BORRAO = { de: 130, ate: 280, nitro: .45, teto: .85, longe: .075, miolo: [.24, .66], centro: [.5, .56], passos: 5 } // km/h em que comeca e em que fica inteiro; quanto o nitro soma; o maximo; tamanho do risco (parte da tela); onde comeca e onde fica cheio (do centro); de onde sai o raio; amostras por ponto
export function fazBorrao(R) {
  let tex = null, k = 0; const tam = new THREE.Vector2()
  const U = { t: { value: null }, c: { value: new THREE.Vector2(...BORRAO.centro) }, k: { value: 0 }, asp: { value: 1 }, longe: { value: BORRAO.longe }, miolo: { value: new THREE.Vector2(...BORRAO.miolo) } }
  const mat = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 uv_;void main(){uv_=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec2 c,miolo;uniform float k,asp,longe;varying vec2 uv_;
void main(){vec2 d=uv_-c;float r=length(d*vec2(asp,1.)),m=smoothstep(miolo.x,miolo.y,r)*k;if(m<.015)discard;vec3 s=vec3(0.);
for(int i=0;i<${BORRAO.passos};i++){float f=float(i)/${BORRAO.passos - 1}.;s+=texture2D(t,uv_-d*f*m*longe).rgb;}gl_FragColor=vec4(s/${BORRAO.passos}.,1.);}` })
  const tela = new THREE.Scene(), olho = new THREE.Camera(); tela.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), mat)); tela.children[0].frustumCulled = false
  return {
    get forca() { return k },
    // kmh = velocidade de quem a camera segue; nitro 0 a 1; pode = 3D ou Colorido, dirigindo, sem reduzir movimento
    desenha(kmh, nitro, pode, dt) {
      const quer = pode ? min(BORRAO.teto, suave(BORRAO.de, BORRAO.ate, kmh) + BORRAO.nitro * nitro * suave(60, 140, kmh)) : 0; k += (quer - k) * (1 - exp(-dt * (quer > k ? 3 : 6))); if (k < .02) return
      R.getDrawingBufferSize(tam); if (!tex || tex.image.width !== tam.x || tex.image.height !== tam.y) { tex?.dispose(); tex = new THREE.FramebufferTexture(tam.x, tam.y); tex.minFilter = tex.magFilter = THREE.LinearFilter; U.t.value = tex }
      R.setRenderTarget(null); R.copyFramebufferToTexture(tex); U.k.value = k; U.asp.value = tam.x / tam.y
      const limpa = R.autoClear; R.autoClear = false; R.render(tela, olho); R.autoClear = limpa
    },
    solta() { tex?.dispose(); tex = null; k = 0 }
  }
}
