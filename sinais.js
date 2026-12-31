// SINAIS: a luz tambem provoca. Colado na traseira numa reta, disputando de verdade, o rival segura o farol alto e da umas piscadelas. Quem ASSUME A PONTA (rival ou voce) numa RETA e EM ALTA anda ate dez segundos de pisca-alerta ligado: passar em curva ou devagar nao e motivo de festa, e freou para uma curva lenta, desliga
const { max, min, exp, hypot, random, abs } = Math
const PEDE = { frio: .45, show: .5, tudo: 1, brecha: .7 } // chance de cada humor provocar quando a disputa aparece
const COLADO = [3.5, 14], INSISTE = 1.1, RAPIDO = 24, ALERTA = 10, ALTA = [42, 33], SOBE = .32 // metros ate o da frente; segundos colado antes de provocar; m/s de que velocidade em diante; segundos do pisca-alerta; m/s para ligar (150 por hora) e para desligar; segundos para o farol escamoteavel subir (e para guardar)
let calma = 6, lider = null, corre = 0, nariz = null, limpa = false; export const semLider = () => { lider = null; nariz = null; limpa = false; corre = 0; calma = 6 }
export const novoSinal = () => ({ f: 0, calor: 0, morno: 0, g: 0, p: 0, tp: 0, cola: 0, seta: 0, ld: 0 , espera: random() * 6, toca: null, t: 0, vezes: [0, 0] })
const r = (a, b) => a + (b - a) * random()
// segura aceso, pisca, segura de novo: segundos aceso, apagado, aceso... Cada vez sai de um jeito
const piscadela = () => { const L = [r(.55, 1)]; for (let n = 2 + (random() < .4); n--;) L.push(r(.12, .15), r(.09, .14)); L.push(r(.12, .16), r(.6, 1.1)); if (random() < .5) L.push(r(.13, .16), r(.10, .16), .13, r(.3, .5)); return L } // os apagados sao um pouco mais longos para dar tempo do filamento escurecer entre um toque e outro
// FILAMENTO da halogena: quao depressa esquenta e esfria (por segundo). Acende em uns 4 centesimos; apagado, ainda se ve por uns 3 decimos, indo do branco para o laranja
export const FILAMENTO = [50, 7.6]
// LAMPEJO DE MAO (o seu): umas piscadas seguidas, quase sempre 3, meio tortas, como o dedo batendo na alavanca. Cada toque sai de um jeito
const deMao = () => { const n = random() < .75 ? 3 : random() < .6 ? 2 : 4, L = []; for (let i = 0; i < n; i++) { if (i) L.push(r(.11, .2)); L.push(i ? r(.07, .14) : r(.1, .17)) } return L } // os apagados sao mais longos que os acesos: o filamento precisa de um instante para escurecer, senao vira uma luz so
// lampeja(b): dois toques curtos (os rivais: o 'valeu', o 'nao topo'). lampeja(b, true): o seu lampejo de mao. Devolve falso se o farol ainda esta no meio de uma piscada
export const lampeja = (b, mao) => { const S = b.sinal ||= novoSinal(); if (S.toca) return false; S.toca = mao ? deMao() : [.13, .12, .24]; S.t = b.K?.sobeFarol ? -SOBE - .03 : 0; S.vezes[0]++; return true }
export const provoca_ = b => { const S = b.sinal; S.toca = piscadela(); S.t = b.K?.sobeFarol ? -SOBE - .03 : 0; S.vezes[0]++ }
// frente(a, b) = quantos metros a esta na frente de b; reta(b) = tem pista reta pela frente; disputa = corrida, existe primeiro lugar
export function sinais(dt, lista, eu, frente, { reta = () => true, disputa = true, vivo = false /* passeio vivo: quem decide piscar e o passeio.js */ } = {}) {
  const todos = [eu, ...lista]; calma = max(0, calma - dt); corre += dt; for (const o of todos) if (o.K) o.K.clarao.value.w = 0
  if (disputa) { const n = todos.find(x => !x.chegou && todos.every(o => o === x || frente(x, o) > 0)); if (n && n !== nariz) { nariz = n; limpa = n.c.v > ALTA[0] && reta(n) } /* como estava a pista na hora em que passou */ const a = todos.find(x => !x.chegou && todos.every(o => o === x || frente(x, o) > 5)); if (a && a !== lider) { if (lider && corre > 6) { a.sinal ||= novoSinal(); if (a === nariz && limpa && a.c.v > ALTA[0] && reta(a)) { a.sinal.tp = ALERTA; a.sinal.vezes[1]++ } if (lider.sinal) lider.sinal.tp = 0 } lider = a } } // na largada, quem ja sai na frente nao comemora
  for (const b of todos) { const S = b.sinal ||= novoSinal(); let alvo = null, perto = 99; S.espera = max(0, S.espera - dt); S.tp = b.c.v < ALTA[1] ? 0 : max(0, S.tp - dt)
    for (const o of todos) if (o !== b) { const d = frente(o, b); if (d > COLADO[0] && d < perto && abs(o.c.p.q - b.c.p.q) < 3 && !o.c.via?.espelho === !b.c.via?.espelho) { perto = d; alvo = o } }
    if (b !== eu) {
      const cola = alvo && perto < COLADO[1] && b.c.v > RAPIDO && !b.erro && !b.c.voa; S.cola = cola && !vivo && reta(b) ? S.cola + dt : 0
      if (S.cola > INSISTE && !S.toca && !S.espera && !calma && S.tp < 1) { if (random() < (PEDE[b.humor] ?? .5)) { provoca_(b); S.espera = r(25, 45); calma = r(12, 20) } else S.espera = r(6, 12) }
      if (S.toca && !vivo && !(alvo && perto < COLADO[1] + 6)) S.toca = null } // passou ou ficou para tras: acabou a conversa
    let brilho = 0; if (S.toca) { S.t += dt; let t = S.t, k = 0; if (t >= 0) { while (k < S.toca.length && t >= S.toca[k]) t -= S.toca[k++]; if (k >= S.toca.length) S.toca = null; else brilho = k % 2 ? 0 : 1 } }
    S.calor += (brilho - S.calor) * (1 - exp(-dt * (brilho > S.calor ? FILAMENTO[0] : FILAMENTO[1]))); if (!brilho && S.calor < .09) S.calor = 0; S.f = S.calor * S.calor; S.morno = S.f ? min(1, (1 - S.calor) * 1.25) : 0 // a luz cai antes do calor: o fim do apagar e fraco e laranja
    S.g = min(1, max(0, S.g + (S.toca || S.f > .02 ? dt : -dt) / SOBE)/* a tampa so desce depois que o filamento apagou */); { const todas = S.alerta || S.tp > 0, L = todas ? 0 : S.seta || 0; if (todas || L) { if (L !== S.ld && L) S.fa = 0; S.ld = L } else if (S.p < .01) S.ld = 0 } const liga_ = S.alerta || S.seta && !(S.tp > 0); S.fa = liga_ ? (S.fa || 0) + dt : 0; const a = liga_ ? S.fa : ALERTA - S.tp; S.p += (((liga_ || S.tp > 0) && a % .68 < .36 ? 1 : 0) - S.p) * (1 - exp(-dt * 28))
    if (S.f && alvo?.K) { const x = b.c.x - alvo.c.x, z = b.c.z - alvo.c.z, l = hypot(x, z) || 1; alvo.K.clarao.value.set(x / l, .08, z / l, .8 * S.f * min(1, 1.25 - perto / 20)) } } // o clarao bate na traseira de quem esta na frente: e assim que voce percebe, sem retrovisor
}
