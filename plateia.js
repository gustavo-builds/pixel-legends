// Ficam fora do tracado de corrida. Quem sai da linha e bate neles raspa e perde velocidade; eles nao saem do lugar.
import { altoDaPista, naPista } from './estrada.js'
import { novoCarro, usaCarro, CARRO } from './direcao.js'
const { cos, sin, atan2, abs, hypot, sign, floor, max, min } = Math
// [metros depois da linha, distancia do meio, quanto o bico vira para a pista]. Do lado por onde passa o tracado eles ficam rentes a mureta; do outro, em espinha
const ESPINHA = [[1, 8.25, .6], [7, 8.25, .6], [-5, 8.25, .6], [13, 8.25, .6], [19, 8.25, .6]], RENTE = [[4, 9.25, .09], [-2, 9.25, .09], [10, 9.25, .09], [16, 9.25, .09]]
export const VAGAS = 9
// Por isso cada um foi largado a mao, sem ligar para a pintura do chao: [metros desde o comeco do recuo, distancia do meio da pista, para onde aponta em graus (0 = o sentido da corrida, 90 = de bico para a pista, negativo = de re, bico para o vale), volante].
const LARGADOS = [
  [57.5, 18.8, 97, .1],     // tres amigos numa roda torta: este de bico para a pista...
  [63.2, 17.1, 153, -.35],  // ...este virado para quem chega...
  [82.0, 17.4, 40, -.42],   // parou de qualquer jeito, com a frente para fora
  [41.5, 17.3, 24, .4],     // atravessado, de traseira para quem chega
  [74.0, 20.3, -116, .2],   // de re, porta-malas para a pista
  [65.4, 22.3, -7, 0],      // ...e este encostado na mureta, atras dos dois
  [33.6, 20.4, -72, 0],     // de re e la no fundo
  [90.5, 20.9, 168, .3],    // na contramao do estacionamento
  [49.0, 21.4, 121, -.2],   // passou da vaga e deixou assim
]
export function novaPlateia(e, ids, veste) {
  const lado = -(sign(e.linha?.[0] || 0) || 1), era = CARRO.id, L = ids.slice(0, VAGAS).map((id, j) => { const rente = j % 2, [m, q0, vira] = (rente ? RENTE : ESPINHA)[j >> 1], s = e.recuo ? e.recuo.lado : rente ? -lado : lado, W = e.recuo && LARGADOS[j], q = W ? s * W[1] : s * q0, x = W ? e.recuo.a + W[0] / e.passo : m / e.passo, i = ((floor(x) % e.N) + e.N) % e.N, o = (x - floor(x)) * e.passo
    usaCarro(id); const c = novoCarro(e, i, q), tx = e.tx[i], tz = e.tz[i]; c.x = e.x[i] - tz * q + tx * o; c.z = e.z[i] + tx * q + tz * o; c.p = naPista(e, c.x, c.z, i); c.v = c.vy = c.r = 0; c.h = atan2(-tz * cos(vira) - s * tx * sin(vira), -tx * cos(vira) + s * tz * sin(vira)); c.d = s * -.25; if (W) { c.h = atan2(tz, tx) - s * W[2] * Math.PI / 180; c.d = s * W[3] }
    return { id, c, u: { gas: 0, freio: 0, volante: 0, mao: 0 }, claro: 1, naFila: true, ...veste(id) } }); usaCarro(era)
  // cada carro sao tres bolas em fila; quem encosta e empurrado para fora e perde so a velocidade que ia contra eles
  const BOLAS = [-1.35, 0, 1.35], R = 1.75
  return { lista: L, bate(carros, bateu) { for (const b of L) for (const c of carros) { const X = c.x - b.c.x, Z = c.z - b.c.z; if (X * X + Z * Z > 25 || c.voa && c.alto > 1.2) continue; let fundo = 0, nx = 0, nz = 0
    for (const p of BOLAS) for (const q of BOLAS) { const x = X + cos(c.h) * p - cos(b.c.h) * q, z = Z + sin(c.h) * p - sin(b.c.h) * q, d = hypot(x, z); if (R - d > fundo) { fundo = R - d; nx = x / max(d, .01); nz = z / max(d, .01) } }
    if (!fundo) continue; c.x += nx * min(fundo, .25); c.z += nz * min(fundo, .25); const u = cos(c.h), w = sin(c.h), vn = (u * c.v - w * c.vy) * nx + (w * c.v + u * c.vy) * nz; if (vn > -.3) continue
    c.v -= vn * 1.1 * (u * nx + w * nz); c.vy -= vn * 1.1 * (-w * nx + u * nz); if (vn < -1.5) bateu?.(min(1, -vn / 12), b) } } }
}
