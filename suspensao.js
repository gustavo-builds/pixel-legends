// SUSPENSAO QUE SE VE. A fisica continua a mesma: aqui so a carroceria inclina, mergulha, sobe e treme em cima das rodas, que ficam no chao.
// A mola de cada tipo de carro (M) vem da garagem.js: la esta o que cada numero faz.
const { PI, tanh, sin, abs, min, max, exp, ceil } = Math, lim = (x, a, b) => max(a, min(b, x)), suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const SENTA = { mergulha: .32, senta: .85 } // em partes do curso do carro
export const novaMola = () => ({ rola: 0, rv: 0, arfa: 0, av: 0, y: 0, yv: 0, rampa: null, az: 0, zebra: 0, lado: 1, f1: 0, f2: 0, tr: 0, ty: 0, ar: 0, roda: 2, sobe: 0, solta: 0, pula: false, cai: 0, alta: false, tocou: -1, macia: 0, p: 0, b: 0, F: novaPonta(), T: novaPonta() })
// uma ponta do carro (F = a da frente, T = a de tras): x = quantos metros a carroceria esta acima (+) ou abaixo (-) do lugar dela; bate = a pancada deste quadro; ha = ha quantos segundos bateu; raspa = o para-choque encostou no asfalto
const novaPonta = () => ({ x: 0, v: 0, desce: false, bate: 0, forca: 0, ha: 9, raspa: 0, quer: 0, fica: 0, rabo: 0 }), zera = P => Object.assign(P, novaPonta())
// para onde a mola quer ir: 1 g da perto de 3/4 do curso, e dali em diante ela endurece
const ALVO = (g, curso, escala) => curso * tanh(g / escala)
// k = o carro (ax, ay em m/s2), p = onde ele esta, zebra = 0, 1 ou -1 (que lado esta em cima dela), ja = poe no lugar sem balancar (foto do poster)
export function balanca(S, M, k, p, zebra, dt, ja = false, treme = true) {
  const w = 2 * PI * M.hz, c = 2 * M.segura * w, v = abs(k.v)
  if (ja) { S.rola = -ALVO(k.rola, M.rola, 10); S.arfa = ALVO(k.merg, M.arfa, 8); S.rv = S.av = S.yv = S.y = S.az = S.tr = S.ty = S.zebra = 0; S.rampa = p.rampa; S.ar = S.sobe = S.solta = S.macia = S.p = S.b = 0; zera(S.F); zera(S.T); S.tocou = -1; S.pousos = k.pousos || 0; S.toques = k.toques || 0; return S } if (!(dt > 0)) return S
  S.jeito = k.pulo?.mola || null // o pulo escolhido no menu
  S.tocou = -1; { const { F, T } = S, um = k.antes < 0 ? T : F, dois = um === T ? F : T; F.bate = T.bate = F.raspa = T.raspa = 0; F.ha += dt; T.ha += dt // o pouso: primeiro um eixo, depois o outro. Cada ponta bate uma vez so
    if (S.pousos !== undefined) { if (k.toques > S.toques) { S.macia = 1; bate(um, M, (um === S.F ? 1.05 : .68) * k.pouso, S.jeito?.fundo); if (um === T) senta(S, M, k.pouso) } if (k.pousos > S.pousos) { S.macia = 1; bate(dois, M, .95 * k.pouso, S.jeito?.fundo); if (dois === T) senta(S, M, k.pouso)  } } S.pousos = k.pousos || 0; S.toques = k.toques || 0 } S.macia = max(0, S.macia - dt * .7); S.ar = k.voa ? S.ar + (1 - S.ar) * (1 - exp(-dt * 11)) : 0; S.solta = (M.estica || .07) * S.ar; S.cai += ((S.pula ? M.estica || .07 : 0) - S.cai) * (1 - exp(-dt * (S.pula ? 26 : 30))) // pula = a traseira quicou (jogo.js, QUIQUE): so as rodas de tras pendem
  if (S.engates !== undefined && k.engates > S.engates) { S.puxa = lim(k.ax / 6, .35, 1.15); S.av -= SENTA.mergulha * S.puxa * w * M.arfa } else if (S.puxa && !(k.troca > 0)) { if (!k.deriva && !k.voa) S.av += SENTA.senta * S.puxa * w * M.arfa; S.puxa = 0 } S.engates = k.engates || 0
  const pe = k.tirou > 0 ? min(1, k.tirou / .12) : k.deriva && k.cresce < 1 ? 1 - k.cresce : 0 /* tirou o pe na curva rapida: o peso corre para a frente, o bico mergulha e a traseira sai; volta junto com o angulo */, r = -ALVO(k.ay, M.rola, 10), a = ALVO(k.ax + (k.queima ? 3 : 0) - 5 * pe, M.arfa, 8), n = ceil(dt / .008), h = dt / n
  const cru = S.rampa === null || k.voa ? 0 : lim(k.v * (p.rampa - S.rampa) / dt, -8, 8) * (1 - suave(.05, .5, S.macia)); /* logo depois do pouso quem manda e a mola do pouso */ S.rampa = p.rampa; S.az += (cru - S.az) * (1 - exp(-dt * 12)) // lombada alivia, baixada afunda
  for (let i = 0; i < n; i++) { S.rv += h * (w * w * (r - S.rola) - c * S.rv); S.rola += h * S.rv; S.av += h * (w * w * (a - S.arfa) - c * S.av); S.arfa += h * S.av; S.yv += h * (-S.az - w * w * S.y - c * S.yv); S.y += h * S.yv }
  ponta(S.F, M, k.voa && k.proa !== 1, dt, 11, S.jeito?.frente || VOLTA.frente); ponta(S.T, M, (k.voa && k.proa !== -1) || S.pula, dt, S.pula ? 24 : 11, S.jeito?.outra); S.p = (S.F.x + S.T.x) / 2; S.b = (S.F.x - S.T.x) / (2 * M.meio)
  S.rola = lim(S.rola, -M.rola * 1.1, M.rola * 1.1); S.arfa = lim(S.arfa, -M.arfa * 1.1, M.arfa * 1.1); S.y = lim(S.y, -.05, .04)
  // carro mole que deita muito tira do chao a roda de dentro da frente. So se ve: o pneu da fisica continua onde estava
  if (M.tira) { const lado = S.rola < 0 ? 2 : 3, quer = lado === S.roda || S.sobe < .004 ? suave(M.tira[0], M.tira[1], abs(S.rola)) * M.tira[2] * suave(9, 16, v) * (k.voa || (M.soZebra && !zebra) ? 0 : 1) : 0; if (S.sobe < .004) S.roda = lado; S.sobe += (quer - S.sobe) * (1 - exp(-dt * (quer > S.sobe ? 9 : 15))); if (S.sobe > .028) S.alta = true; else if (S.alta && S.sobe < .008) { S.alta = false; if (!k.voa) { S.tocou = S.roda; S.rv += (S.roda === 2 ? 1 : -1) * .30 * M.rola * w } } }
  S.f1 += dt * 2 * PI * min(11, v / 1.6); S.f2 += dt * 2 * PI * min(6.7, v / 2.7); S.zebra += ((zebra && v > 3 ? 1 : 0) - S.zebra) * (1 - exp(-dt * 14)); if (zebra) S.lado = zebra
  const chao = treme && k.queima ? .0015 : 0, z = treme ? .003 * S.zebra : 0
  S.ty = chao * sin(S.f2 + (k.queima ? 40 * S.az : 0)) + z * .5 * sin(S.f1); S.tr = -S.lado * z * .6 * sin(S.f1); return S
}
// A PANCADA. Peso e isto: desce depressa, bate no fundo da mola e demora a voltar. Por isso a mola tem duas vidas: uma dura para descer e outra lenta para subir. Carro pesado afunda mais e volta mais devagar. Cada ponta tem a sua: a frente ja esta voltando quando a traseira chega ao fundo. So para cima e para baixo: nada aqui empurra para os lados
const mergulho = (hz, segura) => { let p = 0, v = -1, m = 0; const W = 2 * PI * hz; for (let i = 0; i < 400; i++) { v -= .001 * (W * W * p + 2 * segura * W * v); p += .001 * v; m = min(m, p) } return -m }, FUNDO = {} // quantos metros afunda para cada m/s de pancada
function empurra(P, M, forca, mais = 1) { const [fundo, hz, segura] = M.cai, k = FUNDO[hz + '/' + segura] ||= mergulho(hz, segura), f = suave(.05, .8, forca) * .6 + .4 * forca; P.v = min(P.v, 0) - (f * fundo * mais * (M.pancada || 1) * (.85 + .30 * M.peso) + .6 * max(0, P.x)) / k; P.desce = true }
// quer = ate onde ela desce; fica = por quantos segundos o peso segura ela la embaixo, raspando. Pulo pequeno (pancada menor que .3) nao raspa
export const RABO = { de: [.30, .55], teto: .215, sobra: .012, fica: [.02, .05] }
export const VOLTA = { outra: [1.5, .5], frente: [2.3, .42] } // a carroceria voltando do pouso: quantas vezes mais depressa que a mola do carro; amortecedor (1 = volta sem passar do ponto; .5 = passa um sexto do que afundou); frente = as duas contas da ponta da frente, que devolve mais depressa
function senta(S, M, forca) { if (!M.folga) return; const { F, T } = S, [, , xt, yt] = M.folga, E = M.meio, x = -xt, cheio = suave(RABO.de[0], RABO.de[1], forca) * (S.jeito?.rabo ?? 1), falta = (yt + .025 + RABO.sobra + (E - x) / (2 * E) * F.x) * 2 * E / (E + x); if (!cheio) return
  T.quer = -min(RABO.teto, falta) * cheio; T.fica = RABO.fica[0] + (RABO.fica[1] - RABO.fica[0]) * cheio * (.6 + .4 * M.peso); T.rabo = 1 }
function bate(P, M, forca, mais) { P.bate = P.forca = forca; P.ha = 0; empurra(P, M, forca, mais) }
function ponta(P, M, solta, dt, pressa = 11, volta = VOLTA.outra) { const vp = volta[0], vs = volta[1]
  if (solta) { P.v = 0; P.desce = false; P.x += (.4 * (M.estica || .07) - P.x) * (1 - exp(-dt * pressa)); return } // no ar a mola estica e a carroceria sobe um pouco em cima das rodas
  if (P.quer) { const v0 = -max(2.2, -P.quer / .055); P.x = max(P.quer, P.x + v0 * dt); P.v = v0; P.desce = true; if (P.x <= P.quer) { P.quer = 0; P.v = 0; P.desce = false } return } /* despenca ate o chao em meio decimo de segundo */ if (P.fica > 0) { P.fica -= dt; P.v = 0; P.desce = false; return } /* e fica: o peso segura embaixo */
  if (!P.x && !P.v) return; const [, hd, sd, hs, ss] = M.cai, n = ceil(dt / .0014), h = dt / n, lento = (1.06 - .12 * M.peso) / (1 + .5 * ((M.pancada || 1) - 1))
  for (let i = 0; i < n; i++) { const W = 2 * PI * (P.desce ? hd : hs * lento * vp), C = 2 * (P.desce ? sd : vs) * W ; P.v -= h * (W * W * P.x + C * P.v); P.x += h * P.v; if (P.desce && P.v >= 0) P.desce = false }
  if (P.ha > .3 && abs(P.x) < 2e-4 && abs(P.v) < 2e-3) P.x = P.v = 0 }
export function naoEntra(S, M, alto, nariz) { if (!(S.macia > 0) || !M.folga) return; const [xf, yf, xt, yt] = M.folga, E = M.meio, y = alto + S.y - abs(S.rola) * .22, a = nariz + S.arfa
  for (const [P, O, x, y0] of [[S.F, S.T, xf, yf], [S.T, S.F, -xt, yt]]) { const s = P === S.F ? 1 : -1, falta = -.025 - (y + y0 + (P.x + O.x) / 2 + x * (s * a + (P.x - O.x) / (2 * E))); if (P.rabo && falta > -.022 && P.ha < .8) P.raspa = max(P.raspa, .35 + .65 * suave(.45, .05, P.ha)); if (falta > 0) { if (P.quer) { P.quer = 0 } P.raspa = max(P.raspa, min(1, -P.v / 3)); P.x += falta * 2 * E / (E + x); P.v = max(P.v, 0); P.desce = false } }
  S.p = (S.F.x + S.T.x) / 2; S.b = (S.F.x - S.T.x) / (2 * E) }
// poe a carroceria no lugar: ela tambem abaixa um pouco quando deita
export function assenta(corpo, S) { corpo.rotation.set(S.rola + S.tr, 0, S.arfa + S.b); corpo.position.y = S.y + S.p + S.ty - abs(S.rola) * .22 }
// as rodas: no ar as quatro descem ate onde a mola deixa, sem nunca entrar no asfalto; na curva forte a de dentro da frente sobe. chao = altura de cada eixo ate a pista: [tras, frente]. Ordem: tras direita, tras esquerda, frente direita, frente esquerda
export function rodasNoLugar(rodas, S, tras = 0, frente = 0) { for (let w = 0; w < 4; w++) { const no = rodas[w], y0 = no.userData.y0 ??= no.position.y; no.position.y = y0 - min(w < 2 ? max(S.solta, S.cai) : S.solta, max(0, w > 1 ? frente : tras)) + (w === S.roda ? S.sobe : 0) } }
