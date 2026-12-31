// FUMACA DE PNEU: ONDE ELA NASCE e A CAIXA DE CADA CARRO. So numeros: sem Three.js, sem tela.
// A regra: a fumaca nasce SEMPRE fora da lataria e sempre andando para longe dela.
const { cos, sin, hypot, max, min, PI } = Math

export const TETO = 1.35
export const LADO = .22    // da roda ate a lateral da lataria (pneu + paralama)
export const FORA = .08    // quanto a fumaca nasce afastada da lateral
export const ATRAS = .12   // quanto ela nasce afastada do para-choque
export const RECUA = .6    // ela sempre se afasta do carro pelo menos isso, em m/s
export const CAIXAS = 6    // quantos carros o desenho conhece de uma vez
export const PISO = .20    // embaixo do assoalho nao e lataria: a fumaca pode passar ali, rente ao chao, e a propria carroceria tampa o resto

// a caixa de um carro: comprimento tirado do modelo (medidas.js), largura = ate a roda + LADO, do chao ate o teto
export function caixa(o, x, y, z, h, M, meia) {
  o.x = x; o.z = z; o.c = cos(h); o.s = sin(h)
  o.tras = M ? -M.x[0] : 2.2; o.frente = M ? M.x[1] : 2.2; o.meia = (M ? M.meia : meia) + LADO; o.teto = y + TETO
  return o
}

// distancia do ponto ate a caixa, em metros. Negativa = dentro. E a mesma conta do GLSL (folga, em efeitos.js)
export function distancia(px, py, pz, o) {
  const ox = px - o.x, oz = pz - o.z, lx = ox * o.c + oz * o.s, lz = -ox * o.s + oz * o.c
  const ex = max(lx - o.frente, -o.tras - lx), ey = max(py - o.teto, o.teto - TETO + PISO - py), ez = Math.abs(lz) - o.meia
  return hypot(max(ex, 0), max(ey, 0), max(ez, 0)) + min(max(ex, max(ey, ez)), 0)
}

// Onde nasce a fumaca da roda w (0 e 1 = tras, 2 e 3 = frente, como em jogo.js) e com que velocidade.
// k = o carro (x, z, h, v, vy, queima); f = frente e l = direita (com a inclinacao da pista); y = altura da pista no carro
// eixo e meia = da ficha (K.F); M = MEDIDAS do carro; r recebe { x, y, z, vx, vy, vz }; sorte() de 0 a 1
// Devolve false quando essa roda nao solta fumaca: so solta a roda que vai atras (de re, a da frente)
// O desenho (efeitos.js e arte.js) apaga, ponto por ponto, o que cairia dentro da lataria, entao ela nao precisa mais nascer longe do carro.
export function nasce(r, k, w, f, l, y, eixo, meia, M, sorte, P) {
  const e = k.v < -1 ? 1 : -1 // qual ponta vai atras: -1 = traseira, 1 = frente (de re)
  if ((w > 1) !== (e > 0)) return false
  const lado = w % 2 ? -1 : 1, rm = M ? M.meia : meia, raio = M ? M.raio : .31, pneu = M ? M.pneu[1] * raio : .13
  const fh = hypot(f.x, f.z) || 1, lh = hypot(l.x, l.z) || 1, ch = cos(k.h), sh = sin(k.h)
  const parado = k.queima && Math.abs(k.v) < 3
  const q = k.queima ? parado ? 3.6 : 2.2 : 0 // um quarto da velocidade do carro, mais um empurrao para tras na queima
  const em = P ? P.embalo : .25; let vx = f.x * (k.v * em - q) + (sorte() - .5) * 1.2, vz = f.z * (k.v * em - q) + (sorte() - .5) * 1.2
  const cx = ch * k.v - sh * k.vy, cz = sh * k.v + ch * k.vy // a velocidade do carro no chao
  const rl = ((vx - cx) * f.x + (vz - cz) * f.z) / fh * e // quanto ela se afasta para tras do carro (positivo = se afasta)
  if (rl < RECUA) { const ad = (RECUA - rl) * e / fh; vx += f.x * ad; vz += f.z * ad }
  const sai = (P ? P.espalha * (.5 + sorte()) : .7 + sorte() * 1.3) * lado / lh; vx += l.x * sai; vz += l.z * sai // espalha para o lado de fora, rasteira
  let lx = e * (eixo + raio * .75), ly = lado * (rm + pneu * .3), y0 = .07, vy = P ? P.sobe * (.6 + sorte() * .8) : .12 + sorte() * .22 // logo atras da borracha, na metade de fora do pneu
  if (P && sorte() < P.abraca) { const g = PI * sorte() ** 1.35 * P.arco, rr = raio + .03, u = min(6, max(0, (k.desliza?.[w] || 0)) * P.puxa); lx = e * (eixo + rr * sin(g)); y0 = raio - rr * cos(g); ly = lado * (rm + (sorte() - .5) * pneu * 1.1); vx -= f.x * u * cos(g) * -e; vz -= f.z * u * cos(g) * -e } // ABRACAR A RODA (laboratorio): parte nasce colada na borracha, num arco a partir do chao
  r.chao = y + f.y * lx + l.y * ly; r.x = k.x + f.x * lx + l.x * ly; r.y = r.chao + y0; r.z = k.z + f.z * lx + l.z * ly
  r.vx = vx; r.vy = vy; r.vz = vz // sobe devagar: primeiro ela se espalha no chao
  return true
}
