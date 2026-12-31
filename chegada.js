// Antes: 1,3 s depois da linha o jogo parava o mundo para montar o poster, com o carro ainda a mais de 200 por hora. Era essa a travada.
// Agora: a linha fica 240 m antes do recuo (estrada.js: META). Cruzou, o lugar esta decidido e nada para: voce freia e encosta, e cada rival que termina encosta tambem, na frente dos carros parados (plateia.js).
// Aqui so ha conta: quem vai para qual lugar, a que velocidade, e quando a corrida de fato acabou para voce. Quem desenha e mostra o resultado e o jogo.js
import { lim, mix, suave } from './estrada.js'
const { abs, sqrt, hypot, max, min, sign } = Math
export const CHEGADA = {
  freia: 7.5,       // m/s2 da freada calma ate o lugar de parar (o pneu aguenta uns 25)
  entra: 23,        // m/s na boca do recuo (83 km/h): da tempo de sair da pista e se alinhar
  fundo: 22,        // o lugar do primeiro: metros antes do fim do recuo
  passo: 9.2,       // de um carro ao outro na fila
  q: 12.3,          // a que distancia do meio da pista a fila para (as vagas ficam em 18,4)
  torto: [[.1, .5], [-.7, -.3], [.45, -.6], [-.25, .75], [.6, .2], [-.5, .4]], // ninguem para igual: quanto cada lugar da fila foge da linha, e quanto ainda entra (ou sai) nos ultimos metros, o que deixa o carro torto
  vao: [0, .6, -.4, .5, -.6, .2], // e quanto foge do passo
  solta: .9,        // segundos de mao solta para ele encostar sozinho
  limpa: 1000,      // metros antes da linha em que o transito para de nascer
  desiste: 26,      // segundos depois da linha em que o resultado aparece de qualquer jeito
}
export function novaChegada({ prova, eu, mexeu, turma, e: pista, plateia }) {
  const K = CHEGADA, H = { acabou: false }; let t = 0, parado = 0, livre = 0, ordem = []
  const N = () => pista().N, volta = d => { const n = N(); d %= n; return d > n / 2 ? d - n : d < -n / 2 ? d + n : d }
  const ao = c => volta(c.p.i - pista().recuo.a) * pista().passo // metros desde o comeco do recuo
  const tam = () => (pista().recuo.b - pista().recuo.a) * pista().passo, lugar = n => tam() - K.fundo - K.passo * n + (K.vao[n] || 0)
  const dentro = c => { const s = ao(c); return s > -12 && s < tam() + 14 && c.p.q * pista().recuo.lado > 8.6 }
  const todos = () => [eu, ...turma().lista]

  H.zera = () => { H.acabou = false; t = parado = livre = 0; ordem = []; eu.vagaF = null; for (const b of turma()?.lista || []) { b.vagaF = null; if (b.quieto) b.quieto = false } }
  H.cruzou = () => { t = parado = livre = 0; H.acabou = false; eu.vagaF = null; for (const b of turma().lista.filter(b => b.chegou).sort((a, b) => a.chegou - b.chegou)) ordem.push(b); ordem.push(eu) }
  // em que lugar ele terminou (0 = ainda nao cruzou a linha)
  H.lugarDe = b => ordem.indexOf(b) + 1
  // na ultima reta a estrada se esvazia, longe da vista: ninguem do transito no caminho da freada
  H.limpa = (trafego, carros) => { if (!trafego?.ativo || !trafego.esvazia) return; let m = 1e9; for (const b of carros) m = min(m, turma().falta(b)); if (m < K.limpa) trafego.esvazia(carros) }

  // O LUGAR: o mais fundo que estiver vazio, sem ninguem parado no caminho. Se voce parou logo na entrada, os outros passam por fora e entram la na frente
  function escolhe(b) { const L = todos(), s0 = ao(b.c), v = max(0, b.c.v), some = []; let longe = null
    const tomado = s => L.some(o => o !== b && (o.vagaF != null && abs(o.vagaF - s) < 6 || dentro(o.c) && abs(ao(o.c) - s) < 7.5))
    for (const o of L) if (o !== b && o.vagaF == null && dentro(o.c)) some.push(ao(o.c)) // quem parou por conta propria
    for (let n = 0; n < 10; n++) { const s = lugar(n); if (s < 6) break; if (tomado(s) || s - s0 < v * v / 26 + 3) continue; const tapa = some.filter(m => m < s && m > s0 - 4); if (!tapa.length) return { s, n, fora: null }; const m = max(...tapa); if (s - m > 24) longe ||= { s, n, fora: m } }
    return longe }
  // devolve velocidade e faixa que o carro quer agora
  function rumo(b) { const R = pista().recuo, s = ao(b.c), v = max(0, b.c.v), q = b.c.p.q * R.lado
    if (b.vagaF == null || !b.firme && b.vagaF - s > 55) { const E = escolhe(b); if (E) { b.vagaF = E.s; b.poraF = E.fora; b.tortoF = K.torto[E.n % K.torto.length] } else if (b.vagaF == null) return { v: 0, q: q > 8.6 ? R.lado * lim(q, 9.6, 13) : sign(b.c.p.q || 1) * 7.3, f: 0 } /* nao cabe mais: encosta onde da, fora da pista */ } b.firme = b.vagaF - s <= 55
    if (b.poraF == null) for (const o of todos()) { if (o === b || o.vagaF == null || o.quieto || o.poraF != null || o.vagaF >= b.vagaF - 1 || ao(o.c) < s + 3 || o.vagaF - s < v * v / 26 + 3) continue; [b.vagaF, o.vagaF] = [o.vagaF, b.vagaF]; [b.tortoF, o.tortoF] = [o.tortoF, b.tortoF] } // quem esta na frente fica com o lugar mais fundo: se um passou o outro na freada, trocam
    const f = b.vagaF - s, i0 = b.poraF != null ? b.poraF + 3 : -16, i1 = min(b.poraF != null ? b.poraF + 21 : 22, b.vagaF - 8)
    if (f < -9) { b.vagaF = null; return { v: 0, q: q > 8.6 ? R.lado * lim(q, 9.6, 13) : sign(b.c.p.q || 1) * 7.3, f: 0 } }
    let teto = 99
    for (const o of todos()) { if (o === b) continue; const d = ao(o.c) - s; if (d < 4 && o.vagaF != null && o.vagaF < b.vagaF && abs(o.c.p.q - b.c.p.q) > 1.7) continue /* ao lado, e para antes de mim: nao esta na frente */; if (d > 0 && d < 90 && abs(o.c.p.q - b.c.p.q) < 2.3) teto = min(teto, max(0, o.c.v) * (d < 13 && v > 14 ? .93 : 1) + sqrt(2 * 4 * max(0, d - 6 - min(6, .25 * v)))) } // alguem mais devagar na frente
    if (v > 5 && s > -200) for (const o of todos()) { if (o === b || o.vagaF == null || o.vagaF <= b.vagaF) continue; const d = ao(o.c) - s; if (d > -8 && d < 6 && abs(o.c.p.q - b.c.p.q) < 3.6) teto = min(teto, max(4, o.c.v - 3.5)) } // lado a lado com quem vai parar mais na frente: ele passa primeiro, senao os dois disputam o mesmo pedaco de chao
    const vem = m => f < .5 ? 0 : min(teto, sqrt(2 * K.freia * max(0, f - m - .4)) + .3, sqrt(K.entra ** 2 + 2 * 9 * max(0, 4 - s - m))) /* a velocidade certa daqui a m metros */
    return { v: vem(0), vem, q: R.lado * mix(mix(min(4.4, max(q, 1.6)), 4.8, suave(-90, -25, s)), K.q + (b.tortoF?.[0] || 0), suave(i0, max(i1, i0 + 6), s)) + R.lado * (b.tortoF?.[1] || 0) * suave(b.vagaF - 9, b.vagaF + 3, s), f } }
  const guia = (b, W, dt) => { const T = turma(); b.erro = b.plano = b.tr = null; b.embalo = 0; b.foge = 1 /* mao firme no volante */; const m = T.maos.guia(b, W.vem || (() => W.v), W.q), passa = b.c.v - W.v; if (passa > 1.5) { m.gas = 0; m.freio = max(m.freio, min(1, passa / 9)) } /* o piloto do jogo freia no maximo a 9 m/s2: chegou atrasado, pisa mais */ if (W.v <= 0) { m.gas = 0; m.freio = b.c.v > 25 ? 1 : b.c.v > 1.2 ? max(m.freio, .5) : 0; if (b.c.v < 1.2) m.mao = 1 } return m } // parado, freio de mao: segurar o freio engataria a re

  // cada rival que cruzou a linha (parceiros.js chama daqui em diante, em vez da corrida)
  H.rival = (b, dt) => { if (b.quieto) return; const W = rumo(b); b.teto = 99; b.quer = W.v; if (b.nit) b.nit.quer = false
    turma().maos.aperta(b, guia(b, W, dt), dt); if (W.v <= 0) b.u.gas = 0
    b.preso = abs(b.c.v) < .7 && dentro(b.c) ? (b.preso || 0) + dt : 0 /* encostou em alguem e nao anda mais: fica ali mesmo */; if (abs(b.c.v) < .5 && (W.f < 2.5 || W.v <= 0) || b.preso > 1) { Object.assign(b.c, { v: 0, vy: 0, r: 0, ax: 0, ay: 0 }); b.c.om.fill(0); b.c.desliza.fill(0); Object.assign(b.u, { gas: 0, freio: 0, volante: 0, mao: 1 }); b.quieto = true } }
  // o seu carro: null = voce dirige. Com o piloto ligado, de mao solta ou com o resultado ja na tela, ele encosta sozinho
  H.meu = (dt, piloto) => { if (prova.solta === 1) livre = mexeu() ? 0 : livre + dt; if (prova.solta === 1 && !piloto && livre < K.solta) { eu.vagaF = null; return null }
    if (H.acabou && abs(eu.c.v) < 1.2) return { gas: 0, freio: 0, volante: 0, mao: 1 }
    if (dentro(eu.c) && eu.c.v < 1.2 && eu.vagaF == null) return { gas: 0, freio: 0, volante: 0, mao: 1 }
    return guia(eu, rumo(eu), dt) }
  // depois da linha: quem mais cruzou, e se voce ja encostou, passou direto ou desistiu
  H.anda = dt => { t += dt; for (const b of turma().lista) if (!b.chegou && turma().falta(b) === 0) b.chegou = prova.tempo + t; const c = eu.c, V = hypot(c.v, c.vy); parado = V < 1.2 ? parado + dt : 0
    if (!H.acabou && (dentro(c) && parado > .2 || parado > 1.6 || ao(c) > tam() + 45 || t > K.desiste)) H.acabou = true
    for (const b of turma().lista) if (b.chegou && !ordem.includes(b)) ordem.push(b) }
  return H
}
