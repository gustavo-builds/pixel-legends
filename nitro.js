// NITRO, igual para todos na rodovia (na serra so voce tem): voce e os rivais tem o mesmo tanque, a mesma forca e a mesma regra. Aqui e so conta, sem 3D.
// Aceso, o motor ganha 35% e o ar segura 18% menos (direcao.js). O tanque de 100 dura uns 3,5 s e enche sozinho, devagar (com voce no volante, no dobro da velocidade); quem arrisca enche mais depressa.
export const NITRO = { largada: 100, minimo: 5, bote: 10, gasta: 28, parado: 3.5, dirigindo: 7, delado: 14, vacuo: 10, alta: 4, raspao: 8, salto: 15, atras: 6 } // tudo em % do tanque: por segundo, menos o raspao e o salto, que valem de uma vez
// CALOR: 3 s seguidos de nitro fervem a garrafa; ela fecha sozinha e so abre de novo depois de esfriar (1,4 s). Em jatos curtos nunca acontece. Vale para voce e para os rivais
export const CALOR = { ferve: 3, esfria: 2.2, abre: .35, morno: .5, quente: .78 }
export const novoNitro = () => ({ calor: 0, ferveu: false, carga: NITRO.largada, usa: false, quer: false, pousos: null, perto: {}, ganhou: 0 })
const { max, min, abs, exp, hypot } = Math
// b = o carro, outros = todos os carros, adiante(a, b) = quantos metros a esta na frente de b
export function gasta(b, outros, adiante, dt, longe = 0) { // longe = 0 perto da ponta, 1 bem atras: quem corre atras enche mais depressa, e isso vale para voce tambem
  const n = b.nit ||= novoNitro(), c = b.c, V = hypot(c.v, c.vy), pode = n.quer && b.u.gas > .5 && c.v > 2 && !c.re && !b.chegou; n.usa = pode && !n.ferveu && (n.usa ? n.carga > 0 : n.carga >= (n.bote ? NITRO.bote : NITRO.minimo))
  c.nitro = (c.nitro || 0) + ((n.usa ? 1 : 0) - (c.nitro || 0)) * (1 - exp(-dt * (n.usa ? 9 : 6))); if (c.nitro < .004) c.nitro = 0
  n.calor = min(1, max(0, (n.calor || 0) + dt * (n.usa ? 1 / CALOR.ferve : -1 / CALOR.esfria))); if (n.calor >= 1) { n.ferveu = true; n.usa = false } else if (n.calor < CALOR.abre) n.ferveu = false
  const antes = n.carga; if (n.usa) n.carga = max(0, n.carga - NITRO.gasta * dt); else if (V > 3) n.carga += dt * ((b.livre ? NITRO.dirigindo : NITRO.parado) + (c.deriva ? NITRO.delado : 0) + ((b.vacuo || 0) > .3 ? NITRO.vacuo * b.vacuo : 0) + (V > 62 ? NITRO.alta : 0) + NITRO.atras * longe)
  if (n.pousos !== null && c.pousos > n.pousos && c.voou > .4) n.carga += NITRO.salto; n.pousos = c.pousos || 0 // salto de verdade
  for (const o of outros) { if (o === b) continue; const d = adiante(o.c, c), v = c.v - o.c.v, lado = abs(o.c.p.q - c.p.q), P = n.perto[o.id] ||= { d: 99, t: 0 }; P.t -= dt; if (P.d > 0 && d <= 0 && d > -6 && v > 3 && lado < 2.9 && P.t <= 0 && (c.toque || 0) < .08) { n.carga += NITRO.raspao; P.t = 3 } P.d = d } // tirou fino ao passar
  n.carga = min(100, n.carga); n.ganhou = n.carga - antes > 5 ? 1 : max(0, n.ganhou - dt * 1.4) }
// O RIVAL DECIDE. cabe = a pista que vem aguenta mais velocidade. Usa em quatro horas: saida de curva, bote de ultrapassagem, defesa da ponta e reta final; e nao deixa o tanque cheio parado
export function pensaNitro(b, { cabe, segue, lance, lider, colado, folga, longe, caca, revide, falta, sorte, chance }, dt) {
  const n = b.nit ||= novoNitro(), t = b.humor === 'tudo' ? 25 : 35; n.espera = max(0, (n.espera || 0) - dt); n.dura = max(0, (n.dura || 0) - dt)
  if (lance && !lance.ja && segue && n.carga >= NITRO.bote) { lance.ja = true; n.bote = true; n.dura = max(n.dura, 1.9); n.espera = 2.5 } /* saiu para passar: nitro na hora */ if (!lance) n.bote = false
  if (n.dura > 0) { n.quer = segue; if (!segue) n.dura = 0; return } if (!cabe) { n.quer = false; return } n.quer = false; if (n.espera > 0) return
  const fim = falta < 800, hora = fim && n.carga > 22 ? 3.5 : n.carga < (revide ? 14 : caca ? 24 : t) ? 0 : caca ? 2 : lance ? 1.9 : lider && colado ? 1.4 : folga > 30 ? 0 : b.c.v < 50 && n.carga > 45 ? 1.4 : longe > 15 && n.carga > 60 ? 2 : n.carga > (b.humor === 'frio' ? 97 : 85) ? 2 : 0 // quem lidera sozinho nao gasta: guarda para quando chegarem
  if (!hora) return; if (revide) { n.dura = 3; n.espera = 1; n.quer = true; return } /* acabou de ser passado: um jato so, sem pensar */ if (sorte() > chance) { n.espera = 5; return } n.dura = hora; n.espera = hora + 2; n.quer = true }
