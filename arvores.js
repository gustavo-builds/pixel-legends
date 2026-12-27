// ARVORES DESENHADAS: cada uma e uma figura recortada que sempre olha para a camera, como nos fliperamas.
// A figura guarda o relevo (para o sol bater do lado certo), o que e tronco e o recorte. Quem escolhe a cor e o estilo.
import { THREE } from './estudio.js'
import { dado } from './estrada.js'
const { sqrt, sin, cos, atan2, PI, max, min, hypot, floor, ceil } = Math, VAR = 4
export const MOLDE = { mata: { l: 7.2, a: 7.6, w: 128, h: 136 }, moita: { l: 4.2, a: 2.7, w: 112, h: 72 }, araucaria: { l: 11.2, a: 17, w: 144, h: 216 }, sequoia: { l: 14, a: 46, w: 128, h: 420 }, palmeira: { l: 10, a: 12.6, w: 280, h: 352 }, samambaia: { l: 4, a: 2.1, w: 120, h: 63 } }

function figura(tipo, r) { // tufos: x, y, z (quanto vem para a frente), raios. fios: tronco e galhos, em bolinhas
  const T = [], F = [], fio = (x0, y0, x1, y1, e0, e1, sobe = 0) => { const n = ceil(hypot(x1 - x0, y1 - y0) / .07); for (let i = 0; i <= n; i++) { const t = i / n; F.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sobe * t * t, e0 + (e1 - e0) * t]) } }
  if (tipo === 'mata') { fio(0, 0, (r() - .5) * .5, 3.6, .24, .15); fio(0, 2.2, -1.1, 3.8, .12, .07); fio(0, 2.5, 1.2, 4, .12, .07); const n = 8 + floor(r() * 3); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + r() * .6, d = 1.0 + r() * .75, t = 1.02 + r() * .42; T.push([cos(a) * d * 1.18, 4.75 + sin(a) * d * .92, (r() - .5) * 1.4, t, t * .86]) } T.push([0, 4.9, .9, 1.7, 1.45], [(r() - .5) * 1.4, 5.7, .7, 1.2, 1.0]) }
  if (tipo === 'moita') { const n = 5 + floor(r() * 2); for (let i = 0; i < n; i++) { const t = .55 + r() * .35; T.push([(i / (n - 1) - .5) * 2.5, .50 + r() * .55, (r() - .5) * .8, t, t * .85]) } T.push([(r() - .5) * .8, 1.15, .5, .85, .72]) }
  if (tipo === 'araucaria') { fio(0, 0, (r() - .5) * .3, 13.9, .30, .15) // o candelabro: galhos que saem retos e viram para cima, com um tufo na ponta
    for (const [y, L, n] of [[10.7 + r() * .4, 4.3, 4], [12.2, 3.7, 4], [13.4, 2.4, 3]]) for (let i = 0; i < n; i++) { const lado = i % 2 ? -1 : 1, k = (i >> 1) ? .52 + r() * .16 : .92 + r() * .10, x = lado * L * k, z = (i >> 1) ? 1.1 : (r() - .5) * .6, yb = y + (r() - .5) * .35; fio(0, yb, x, yb + .15, .11, .06, .95); const t = 1.02 + r() * .28; T.push([x, yb + 1.45, z, t, t * .52], [x * .72, yb + 1.0, z - .3, t * .72, t * .36]) }
    T.push([0, 15.0, .6, 1.35, .72], [.9, 14.8, .2, .9, .46], [-.9, 14.75, .2, .9, .46]) }
  if (tipo === 'sequoia') { const x = (r() - .5) * .8; fio(0, 0, 0, 5, 2.75, 1.95); fio(0, 5, x, 43, 1.95, .35) // tronco colossal e avermelhado, copa estreita que so comeca la em cima
    for (let y = 17 + r() * 4; y < 45; y += 1.5) { const k = (y - 17) / 28, L = 4.6 * (1 - k * .82) * (.75 + r() * .4), lado = r() < .5 ? -1 : 1; for (const s of [lado, -lado * .8]) { const c = L * s * (.5 + r() * .4), t = 1.5 - .7 * k + r() * .5; T.push([x * k + c, y + (r() - .5) * 1.2, (r() - .5) * 1.6, t * 1.35, t * .72]) } if (r() < .55) T.push([x * k, y, 1.4, 1.5 - .5 * k, 1]) } T.push([x, 44.4, .5, .8, 1.3]) }
  const pena = (x0, y0, ang, L, cai, e0) => { for (let k = 1; k <= 22; k++) { const t = k / 22, x = x0 + cos(ang) * L * t, y = y0 + sin(ang) * L * t - cai * t * t, z = (1 - t) * .3 + (r() - .5) * .3, c = e0 * (1.5 - t * .95) * (.8 + r() * .5); T.push([x, y, z, e0 * .5, e0 * .42]); T.push([x + cos(ang) * c * .35, y - c * .75, z - .1, e0 * .34, c]) } } // uma folha comprida que se curva com o peso
  if (tipo === 'palmeira') { const x = (r() - .5) * 2.2; fio(0, 0, x * .55, 5, .30, .20); fio(x * .55, 5, x, 9.3, .20, .17); const n = 9; for (let i = 0; i < n; i++) pena(x, 9.4, -.12 + (PI + .24) * (i + r() * .5) / n, 3.2 + r() * .7, 2.1 + r() * 1.3, .34); T.push([x, 9.3, .8, .5, .42]) }
  if (tipo === 'samambaia') for (let i = 0; i < 9; i++) pena(0, .1, .18 + (PI - .36) * (i + r() * .5) / 9, 1.5 + r() * .5, .75, .17)
  return { T: T.map(t => [...t, r() * 6.28, r() * 6.28, .3 + r() * .7]), F }
}
function pinta(tipo) {
  const { l, a, w, h } = MOLDE[tipo], W = w * VAR, D = new Uint8Array(W * h * 4), r = dado({ mata: 5, moita: 8, araucaria: 13, sequoia: 21, palmeira: 34, samambaia: 55 }[tipo])
  for (let v = 0; v < VAR; v++) { const { T, F } = figura(tipo, r), poe = (i, j, nx, ny, b) => { if (i < 3 || i > w - 4 || j < 0 || j > h - 3) return; const k = (j * W + v * w + i) * 4; D[k] = nx * 127 + 128; D[k + 1] = ny * 127 + 128; D[k + 2] = b * 255; D[k + 3] = 255 }
    for (const [x, y, e] of F) { const ci = (x / l + .5) * w, cj = y / a * h, ri = max(.7, e / l * w); for (let j = floor(cj - ri); j <= cj + ri; j++) for (let i = floor(ci - ri); i <= ci + ri; i++) { const dx = (i + .5 - ci) / ri, dy = (j + .5 - cj) / ri; if (dx * dx + dy * dy <= 1) poe(i, j, dx, 0, 0) } }
    const zb = new Float32Array(w * h).fill(-99); let cy = 0; for (const t of T) cy += t[1] / T.length
    for (const [x, y, z, rx, ry, f1, f2, id] of T) for (let j = max(0, floor((y - ry * 1.3) / a * h)); j < min(h, (y + ry * 1.3) / a * h); j++) for (let i = max(0, floor(((x - rx * 1.3) / l + .5) * w)); i < min(w, ((x + rx * 1.3) / l + .5) * w); i++) {
      const px = ((i + .5) / w - .5) * l, py = (j + .5) / h * a, dx = (px - x) / rx, dy = (py - y) / ry, d = hypot(dx, dy), an = atan2(dy, dx), borda = 1 + .085 * sin(an * 7 + f1) + .06 * sin(an * 12 + f2); if (d > borda) continue
      const s = sqrt(max(0, 1 - (d / borda) ** 2)), zz = z + s * rx; if (zz <= zb[j * w + i]) continue; zb[j * w + i] = zz; const nx = dx * .62 + px / l * 1.0, ny = dy * .62 + (py - cy) / a * 1.5 + .12, m = max(1, hypot(nx, ny)); poe(i, j, nx / m, ny / m, id) } }
  const t = new THREE.DataTexture(D, W, h, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}
let prontas; export const figuras = () => prontas ||= Object.fromEntries(Object.keys(MOLDE).map(k => [k, pinta(k)]))
export function cartao(im) { // a mesma arvore do jogo, no mesmo lugar, agora com dois triangulos
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('tom', im.geometry.getAttribute('tom')); return g }
