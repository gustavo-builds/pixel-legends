// PONTOS DO DRIFT. A mesma regra para voce e para os parceiros. So numeros, para dar para testar sem abrir o jogo.
// De lado, os pontos ficam EM JOGO. Endireitou por um segundo, eles sao guardados. Bateu ou rodou, perde tudo o que estava em jogo, volta para x1 e a parede ainda leva 10% do guardado.
// O multiplicador sobe enquanto voce segue de lado e cai se ficar reto tempo demais: guardar cedo e seguro, emendar as curvas vale mais.
const { abs, max, min, hypot, floor } = Math
export const REGRA = { SOBE: 2000, TETO: 8, GUARDA: 1, ESFRIA: 2.4, CAI: .8, MULTA: .10 }
// EM DUPLA: de lado junto com outro carro, para o mesmo lado. Ate 12 m vale o dobro; a menos de 6 m, quase encostado, o triplo
export const dupla = (d, a, b) => a.deriva && b.deriva && b.angulo > .14 && a.lado === b.lado ? abs(d) < 6 ? 3 : abs(d) < 12 ? 2 : 1 : 1
export const novoPlacar = () => ({ pontos: 0, risco: 0, mult: 1, enche: 0, reto: 0, toques: 0, rodou: 0, encosta: false, raspa: 0, angulo: 0, era: false, tAviso: 0, aviso: '', quanto: 0 })
export const total = P => P.pontos + P.risco
const avisa = (P, aviso, quanto, t) => { P.aviso = aviso; P.quanto = quanto; P.tAviso = t }
export const guardaTudo = P => { if (P.risco >= 1) avisa(P, 'guardou', P.risco, 1.3); P.pontos += P.risco; P.risco = 0 }
const perde = (P, aviso, multa) => { const m = P.pontos * multa; avisa(P, aviso, P.risco + m, 1.6); P.pontos -= m; P.risco = 0; P.mult = 1; P.enche = 0 }
export function soma(P, c, dt, vezes = 1) {
  const V = hypot(c.v, c.vy), graus = c.deriva ? c.angulo * 57.3 : 0; P.tAviso = max(0, P.tAviso - dt)
  P.raspa = c.raspa > .5 ? P.raspa + dt : 0; if ((c.batida > .12 || P.raspa > .22) && !P.encosta) { P.encosta = true; P.toques++; perde(P, 'bateu', REGRA.MULTA) } else if (c.batida < .05 && c.raspa < .2) P.encosta = false // so o guard-rail pune: encostar num parceiro nao tira nada
  if (P.era && !c.deriva && (V < 5 || abs(c.vy) > 1.5 * abs(c.v))) { P.rodou++; if (!P.encosta) perde(P, 'rodou', 0) } P.era = !!c.deriva // ficou de lado demais ou parou no meio
  const vai = graus > 8 && V > 6 && !P.encosta && c.raspa < .5
  if (vai) { P.angulo = max(P.angulo, graus); P.reto = 0; const g = graus * V * dt * .62 * vezes; P.risco += g * P.mult; P.enche += g / REGRA.SOBE; if (P.enche >= 1) { if (P.mult < REGRA.TETO) { P.mult++; P.enche -= 1 } else P.enche = 1 } }
  else { const antes = P.reto; P.reto += dt; if (P.reto > REGRA.GUARDA && P.risco > 0) guardaTudo(P); if (P.reto > REGRA.ESFRIA && P.mult > 1 && floor((P.reto - REGRA.ESFRIA) / REGRA.CAI) > floor((antes - REGRA.ESFRIA) / REGRA.CAI)) { P.mult--; P.enche = 0 } }
  return vai
}
