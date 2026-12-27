// FOLHAS SECAS. Ficam caidas na beira da pista, em montinhos, e so levantam quando um carro passa por cima: o seu, na sua frente ou atras. Na chuva ficam coladas no chao.
// Antes elas voavam o tempo todo em volta da camera, ate no ceu, e pareciam confete.
import { THREE } from './estudio.js'
import { naPista, altoDaPista, ruido, suave, mix } from './estrada.js'
import { FIM, CLIMA, SOL3 } from './mundo.js'
const { floor, abs, max, min, sin, cos, exp, hypot } = Math, sorte = Math.random, dado = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v) }
export const FOLHA_VERT = `attribute vec4 onde,jeito;varying vec2 q;varying float tom,l;
  void main(){q=position.xy;float s=abs(jeito.w);tom=fract(s*7.13);l=1.;float a=jeito.x,b=jeito.y,c=jeito.z;vec3 p=vec3(q.x*.46,0.,q.y)*onde.w;p.y+=(q.x*q.x-.35)*.16*onde.w;
   p=vec3(p.x*cos(c)-p.y*sin(c),p.x*sin(c)+p.y*cos(c),p.z);p=vec3(p.x,p.y*cos(b)-p.z*sin(b),p.y*sin(b)+p.z*cos(b));p=vec3(p.x*cos(a)-p.z*sin(a),p.y,p.x*sin(a)+p.z*cos(a));l=.80+.20*cos(b)*cos(c);
   gl_Position=onde.w>0.?projectionMatrix*viewMatrix*vec4(onde.xyz+p,1.):vec4(2.,2.,2.,1.);}`
export function folhas(n = 260) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  const P = new Float32Array(n * 4), G = new Float32Array(n * 4), aP = new THREE.InstancedBufferAttribute(P, 4), aG = new THREE.InstancedBufferAttribute(G, 4); aP.setUsage(THREE.DynamicDrawUsage); aG.setUsage(THREE.DynamicDrawUsage); g.setAttribute('onde', aP); g.setAttribute('jeito', aG); g.instanceCount = n
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { sol: { value: SOL3 }, ...CLIMA }, vertexShader: FOLHA_VERT, fragmentShader: `uniform float chuva,noite;varying vec2 q;varying float tom,l;void main(){if(abs(q.x)>1.-q.y*q.y)discard;vec3 c=mix(vec3(.30,.13,.03),vec3(.34,.24,.05),step(.5,tom))*(q.x>0.?1.25:.9)*l*(1.-.45*chuva)*(1.-.9*noite);gl_FragColor=vec4(c,1.);${FIM}}` })); m.name = 'folhas'; m.frustumCulled = false
  const F = Array.from({ length: n }, (_, k) => ({ k, vida: 0 })), livres = [...F].reverse(), cheias = new Set(); let onde = -1, de = null, mudou = false
  // quantas folhas cabem neste ponto da estrada: 0 na praia, no penhasco e no tunel
  const mata = (e, i) => { if (!e.voltas) return .8; if (e.escuro?.[i] > .3) return 0; const s = e.metro(i); return s < 1500 || s > 3900 ? 1 : s < 2440 ? .7 : 0 }
  const some = f => { f.vida = 0; P[f.k * 4 + 3] = 0; livres.push(f); mudou = true }
  const escreve = f => { const o = f.k * 4; P[o] = f.x; P[o + 1] = f.y; P[o + 2] = f.z; P[o + 3] = f.tam; G[o] = f.a; G[o + 1] = f.b; G[o + 2] = f.c; G[o + 3] = f.s; mudou = true }
  const enche = (e, i) => { const quantas = mata(e, i) * 8 * suave(.60, .86, ruido(i * .055 + 3, 7)); const A = e.asfalto || 6.6
    for (let j = 0; j < quantas; j++) { const f = livres.pop(); if (!f) return; const r = c => dado(i + j * .37, c), lado = r(1) < .5 ? -1 : 1, W = lado > 0 ? e.dir[i] : e.esq[i], q = lado * min(W - .25, A + .9 - 6 * r(2) ** 1.7), ao = (r(3) - .5) * e.passo, p = { y: e.y[i] + e.rampa[i] * ao, inc: e.inc[i], esq: e.esq[i], dir: e.dir[i] }
      Object.assign(f, { vida: 1, cel: i, x: e.x[i] - e.tz[i] * q + e.tx[i] * ao, z: e.z[i] + e.tx[i] * q + e.tz[i] * ao, y: altoDaPista(p, q) + .035, i, voa: 0, tam: .085 + .075 * r(4), a: r(5) * 6.28, b: (r(6) - .5) * .5, c: (r(7) - .5) * .5, s: r(8) + .01 }); escreve(f) } }
  return { m, F,
    // carros = os que estao correndo; i = onde esta quem a camera segue
    anda(dt, e, i, carros, visivel) { m.visible = visivel; if (!visivel) return; const N = e.N, c0 = floor(i) % N; if (de !== e) { de = e; onde = -1; for (const f of F) if (f.vida) some(f); cheias.clear() }
      if (c0 !== onde) { onde = c0; const dentro = c => { let d = c - c0; if (d > N / 2) d -= N; else if (d < -N / 2) d += N; return d >= -16 && d <= 52 }; for (const c of cheias) if (!dentro(c)) cheias.delete(c); for (const f of F) if (f.vida && !dentro(f.cel)) some(f); for (let d = -16; d <= 52; d++) { const c = (c0 + d + N) % N; if (!cheias.has(c)) { cheias.add(c); enche(e, c) } } }
      const seco = CLIMA.molhado.value < .35, k1 = exp(-dt * 1.5)
      for (const f of F) { if (!f.vida) continue
        if (seco) for (const c of carros) { const V = hypot(c.v, c.vy); if (V < 7) continue; const dx = f.x - c.x, dz = f.z - c.z; if (dx * dx + dz * dz > 9) continue; const fx = cos(c.h), fz = sin(c.h), ao = dx * fx + dz * fz, la = -dx * fz + dz * fx; if (abs(la) > 1.35 || abs(ao) > 2.6 || (f.voa && f.t < .5)) continue
          const u = V / 25, sx = fx * c.v - fz * c.vy, sz = fz * c.v + fx * c.vy, p = .22 + .34 * sorte(), abre = (la < 0 ? -1 : 1) * (.6 + 2.2 * sorte()) * min(u, 1.8); Object.assign(f, { voa: 1, t: 0, vx: sx * p - fz * abre, vz: sz * p + fx * abre, vy: (.9 + 2.3 * sorte()) * min(u, 1.7), g1: (sorte() - .5) * 13, g2: (sorte() - .5) * 15, g3: (sorte() - .5) * 9 }); break }
        if (!f.voa) continue; f.t += dt; f.vx *= k1; f.vz *= k1; f.vy += (-1.5 - f.vy) * (1 - exp(-dt * 1.7)); f.x += (f.vx + sin(f.t * 7 + f.s * 9) * .5) * dt; f.z += (f.vz + cos(f.t * 6 + f.s * 7) * .5) * dt; f.y += f.vy * dt; f.a += f.g3 * dt; f.b += f.g1 * dt; f.c += f.g2 * dt
        const p = naPista(e, f.x, f.z, f.i), chao = altoDaPista(p, p.q) + .035; f.i = p.i; if (f.y <= chao) { if (p.q > p.dir + .3 || p.q < -p.esq - .3) { some(f); continue } f.voa = 0; f.y = chao; f.b = (sorte() - .5) * .5; f.c = (sorte() - .5) * .5 } escreve(f) }
      if (mudou) { aP.needsUpdate = aG.needsUpdate = true; mudou = false } },
    zera() { for (const f of F) if (f.vida) some(f); cheias.clear(); onde = -1 } }
}
