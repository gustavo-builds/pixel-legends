// Tudo na conta (s, d) da pista: i = onde ao longo da estrada, Q = metros para a direita de quem anda naquele sentido. Nada e criado durante a corrida: sao sempre as mesmas pecas mudando de lugar
import { naChegada } from './estrada.js'
import { naPrincipal } from './trafego.js'
const { abs, min, max, random, floor, PI } = Math
export const OBSTACULOS = {
  liga: false,
  quantos: 3, // ao mesmo tempo, na volta de 5 km
  separa: 560, // metros entre um e outro
  longe: 640, // nasce pelo menos a estes metros de quem corre: ninguem ve aparecer
  passou: 130, // quantos metros atras do ultimo ele pode mudar de lugar
  contra: .4, // de cada dez, quantos ficam do lado de quem vem de frente
  tipos: { bau: 5, onibus: 2, van: 2, picape: 1 }, // o que quebra, e com que frequencia
  Q: 6.1, // o meio do veiculo: metade na faixa de fora, metade no acostamento
  atravessa: .34, // de cada tres, um fica atravessado e fecha a mao inteira (o funil): passa um de cada vez, com meio carro na contramao, ou pelo acostamento
  QT: 3.6, ANGULO: .8,
  conesT: [[13, 1.3], [18, 2.6], [23, 3.9], [28, 5.2], [33, 6.4]],
  cones: [[9, 7.3], [14, 6.6], [19, 5.9], [24, 6.7], [29, 7.6]],
}
export function novosObstaculos(e, trafego, obras) {
  if (!OBSTACULOS.liga) return null
  const O = OBSTACULOS, N = e.N, P = e.passo, le = i => ((i % N) + N) % N, volta = d => { d %= N; return d > N / 2 ? d - N : d < -N / 2 ? d + N : d }, dist = (a, b) => abs(volta(a - b)) * P
  // os lugares que servem: reta ou curva bem aberta, com vista de longe, fora de obra, ilha, salto, tunel, atalho, estrada do mirante e largada
  const lugares = []; for (let i = 0; i < N; i += 4) { let ok = !naChegada(e, i, 120, 60) && dist(i, e.alto) > 200 && dist(i, 0) > 60 && (e.saltos || []).every(s => dist(i, s) > 120) && !(e.tunel && i > e.tunel.a - 60 && i < e.tunel.b + 60) && (e.obras || []).every(z => dist(i, z.i + 16) > 165) && (e.ilhas || []).every(z => dist(i, z + 12) > 165) && !(e.atalho && i > e.atalho.a - 50 && i < e.atalho.b + 50); for (let j = -70; j <= 24 && ok; j += 3) if (abs(e.k[le(i + j)]) > 1 / 190 || e.estreito?.[le(i + j)] > 0 || j > -20 && j < 20 && e.ponte?.[le(i + j)]) ok = false; if (ok) lugares.push(i) }
  const soma = Object.values(O.tipos).reduce((a, b) => a + b, 0), qual = () => { let r = random() * soma; for (const k in O.tipos) if ((r -= O.tipos[k]) <= 0) return k; return 'bau' }
  const L = []; for (let k = 0; k < O.quantos; k++) L.push({ k, i: -1, sent: 1, t: null })
  const poe = (o, carros) => { for (let n = 0; n < 40; n++) { const i = lugares[floor(random() * lugares.length)]; let ok = true
      for (const x of L) if (x !== o && x.t && dist(x.i, i) < O.separa) ok = false
      for (const b of carros) { const m = volta(i - naPrincipal(b.c)) * P; if (m > -90 && m < O.longe) ok = false } // na frente de alguem, so longe da vista
      if (!ok) continue
      for (let j = trafego.lista.length - 1; j >= 0; j--) { const t = trafego.lista[j]; if (!t.quebrado && dist(t.i, i) < 80) trafego.tira(t) } // estava alguem do transito bem ali: sai de cena (ninguem ve, e longe)
      o.i = i; o.sent = random() < O.contra ? -1 : 1; o.total = random() < O.atravessa && !L.some(x => x !== o && x.t && x.total); const tipo = o.total ? 'bau' : qual(); o.t = trafego.quebra(o, o.total ? { tipo, q: o.sent * O.QT, torto: (random() < .5 ? -1 : 1) * (O.ANGULO + random() * .15) } : { tipo, q: o.sent * (O.Q + random() * .3), torto: (random() - .5) * .16 }); obras?.leva?.(o.k, (o.total ? O.conesT : O.cones).map(([m, Q]) => [i - o.sent * m / P, o.sent * Q])); return true }
    return false }
  return { lista: L, lugares,
    // no comeco da corrida: limpa e espalha
    comeca(carros) { for (const o of L) { o.t = null; o.i = -1; obras?.leva?.(o.k, null) } if (lugares.length) for (const o of L) poe(o, carros) },
    acaba() { for (const o of L) { o.t = null; obras?.leva?.(o.k, null) } },
    anda(carros) { for (const o of L) { if (!o.t) { poe(o, carros); continue } let livre = true; for (const b of carros) { const m = volta(o.t.i - naPrincipal(b.c)) * P; if (m > -O.passou && m < O.longe + 400) { livre = false; break } } if (livre && o.viu) { trafego.tira(o.t); o.t = null; o.viu = false } else if (!livre) o.viu = true } } }
}
