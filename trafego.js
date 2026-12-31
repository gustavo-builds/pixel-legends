// e quem bate leva a mesma pancada de carro contra carro (parceiros.js: encosta). No Passeio eles fazem parte da estrada; a turma tambem desvia.
// A conta e so numero: sem tela e sem som. Quem desenha e o escolhe(), chamado pela arte antes de cada quadro.
import { THREE } from './estudio.js'
import { malhaCivil, pinturas } from './civis.js'
import { naPista, altoDaPista, aperto } from './estrada.js'
import { encosta } from './parceiros.js'
import { empurraDeLado } from './fisica-nova.js'
import { CLIMA } from './mundo.js'
const { abs, min, max, sin, cos, atan2, hypot, exp, floor, round, sqrt, random, PI } = Math

// faixas (metros do meio da pista, positivo = direita) e quem anda em cada uma. lenta = a de fora, rapida = a de dentro
// A PISTA EM (s, d): cada carro e so um numero ao longo da estrada (t.i, em passos de 2 m) e outro para o lado (t.q, em metros, + = direita de quem corre). Mao, contramao, brecha e obstaculo viram subtracao: nada de raio nem de busca em 3D.
export const FAIXAS = [2.7, 5.4] // centro da faixa de dentro e da de fora (o meio do asfalto de cada lado e 4,2). A lataria de um carro na faixa de fora fica a mais de 1 m da linha branca
// lado e gira = quanto da pancada vira escorregada para o lado e rodada; segura = freada do pneu arrastando (m/s2); deita = quanto a lataria inclina
const TIPOS = {
  sedan: { v: [22, 28], fora: .5, comp: 4.5, larg: 2.0, massa: 900, lado: .20, gira: .072, segura: 8.5, deita: .008, sorte: 25, eixos: [1.33, -1.23, .72], raio: .32 },
  hatch: { v: [21, 27], fora: .5, comp: 4.0, larg: 1.89, massa: 800, lado: .21, gira: .078, segura: 8.5, deita: .008, sorte: 22, eixos: [1.23, -1.33, .69], raio: .33 },
  taxi: { v: [23, 29], fora: .4, comp: 4.6, larg: 1.75, massa: 950, lado: .20, gira: .070, segura: 8.5, deita: .009, sorte: 10, eixos: [1.41, -1.15, .65], raio: .32 },
  picape: { v: [20, 26], fora: .6, comp: 4.8, larg: 2.01, massa: 1250, lado: .18, gira: .064, segura: 8, deita: .010, sorte: 14, eixos: [1.56, -1.30, .72], raio: .35 },
  van: { v: [20, 25], fora: .7, comp: 4.8, larg: 2.59, massa: 1700, lado: .17, gira: .060, segura: 7.8, deita: .012, sorte: 13, eixos: [1.70, -1.50, .92], raio: .40 },
  bau: { v: [17, 21], fora: 1, comp: 5.5, larg: 2.53, massa: 2900, lado: .13, gira: .034, segura: 7, deita: .013, sorte: 9, eixos: [1.82, -1.31, .87], raio: .45 },
  onibus: { v: [16, 20], fora: 1, comp: 10.5, larg: 2.92, massa: 6500, lado: .07, gira: .012, segura: 6, deita: .006, sorte: 7, eixos: [2.77, -2.52, 1.01], raio: .51 },
}
// quem esta no ramal do mirante ou na estrada da fazenda conta os pontos DELA: aqui vira o ponto da Rodovia ao lado. Sem isto o transito sumia enquanto voce estava no ramal, e a volta dava numa estrada vazia
export const naPrincipal = c => c.via?.paraE ? c.via.paraE(c.p.i) : c.p.i
const TODOS_TIPOS = Object.keys(TIPOS), SOMA = TODOS_TIPOS.reduce((a, k) => a + TIPOS[k].sorte, 0)
export const TRAFEGO = { corrida: 5, contra: 4, // Corrida: quantos na sua mao e quantos vindo de frente, ao mesmo tempo
  SUSTO: { s: 2.6, perto: 2.7, foge: 7.7, lado: 3.4 }, // quem vem de frente: com quantos segundos se assusta, a quantos metros de lado, para onde foge e com que pressa (m/s)
  BALANCA: .16, MANIA: .35, // metros: a oscilacao de quem segura o volante, e o quanto cada motorista anda fora do centro da faixa
  DEITA: .0065, MERGULHA: .006, // a lataria inclina na curva e no freio (radianos por m/s2)
   passeio: 8, assistir: 7,
  ULTRA: { gente: .5, dupla: .4 /* de cada dez que nascem na Corrida, quantos vem em dupla: um lento e um apressado colado atras */, cena: [105, 300], cenaContra: [520, 860] /* metros a sua frente em que a manobra comeca, para voce chegar no meio dela */, perto: 34, seta: .7, Q: -1.95, forca: 1.28, maximo: 36, folga: 1.6, volta: 7, lado: 2.7 }, // ultrapassar pela contramao: quantos motoristas sao apressados; a que distancia do lento ele pensa nisso; segundos de seta antes de sair; ate onde invade (metros para la do meio); quanto acelera e o maximo (m/s); segundos de sobra que exige; metros na frente do lento para voltar; m/s de lado
  FUNIL: { ve: 150, para: 15, sobra: 1.6, vao: .6, calma: 13 }, // mao inteira fechada: a quantos metros percebe; onde para e espera; segundos de sobra para se enfiar na brecha; metros da lataria do obstaculo; velocidade com que passa (m/s)
  LENTA: .5, ALCANCE: 430, FRENTE: [480, 760], CONTRA: [640, 930] /* onde nasce quem vem de frente */, TRAS: -240, SOME: [-300, 960], PASSOU: -90  } // quantos por vez; ate onde se desenha; onde nascem e onde somem (metros a partir de quem a camera segue)

// ---------- A ESTRADA ----------
// modelos = o que veio de carregaCivis(); sem eles so a conta existe (testes sem tela)
export function novoTrafego(e, modelos) {
  if (!e.voltas) return null // so na Rodovia (nos dois sentidos). Serra e Campo seguem fechados
  const N = e.N, MAX = 16, pecas = [], mesh = {}
  const solAli = c => { const F = e.faixa; if (!F) return 1; const i = Math.floor(c.p.i) % N, q = Math.max(0, Math.min(3.999, (c.p.q + 10) / 5)), j = Math.floor(q); return F[i * 5 + j] + (F[i * 5 + j + 1] - F[i * 5 + j]) * (q - j) } // o sol que chega ali (a mesma conta da sombra dos rivais, jogo.js)
  if (modelos) for (const id of TODOS_TIPOS) { const o = malhaCivil(modelos, id, MAX); mesh[id] = o; pecas.push(o) }
  const le = i => ((i % N) + N) % N, val = (v, i) => { const a = floor(i), o = i - a; return v[le(a)] * (1 - o) + v[le(a + 1)] * o }
  const volta = d => { d %= N; return d > N / 2 ? d - N : d < -N / 2 ? d + N : d }
  let VEZ = 0 // cada carro que nasce ganha um numero: e por ele que o fino (nitro.js) sabe quem e quem
  const lista = [], livres = [] // lista = quem esta na estrada agora
  let VAGAS = 0
  const novo = () => ({ trafego: true, vaga: VAGAS++ /* lugar fixo no pool */, vez: 0, id: 'r34' /* so a massa de referencia para a pancada (parceiros.js: encosta) */, eu: false, massa: 900, tipo: 'sedan', cor: null, meio: 2.25, extra: 0 /* metade do comprimento; quanto a metade da largura passa da de um carro de corrida (parceiros.js) */, caixa: [2.25, 1] /* a caixa da pancada: meio comprimento, meia largura */, giro: 0, vira: 0, freia: 0, i: 0, q: 2.2, sent: 1, faixa: 0, mania: 0, onda: 0, vq: 0, nariz: 0, susto: 0, quebrado: false, apressado: false, man: 0 /* 0 dirigindo, 1 dando seta, 2 na contramao, 3 voltando, 4 desistiu */, mt: 0, dele: null, dvez: 0, espera: 0, farol: 0, seta: 0 /* 1 esquerda, 2 direita, 3 pisca-alerta */, liga: 0, qAlvo: 2.2, v: 20, quer: 20, solto: 0, parado: false, tempo: 0, foi: 0, rola: 0, rolav: 0, torto: 0, c: { x: 0, z: 0, h: 0, v: 0, vy: 0, r: 0, via: null, toque: 0, p: { i: 0, q: 0, tx: 1, tz: 0, y: 0 } } })
  const sorteia = () => { let r = random() * SOMA; for (const k of TODOS_TIPOS) if ((r -= TIPOS[k].sorte) <= 0) return k; return 'sedan' }
  // ONDE A PISTA APERTA: obra do lado direito fecha a faixa lenta; a ilha do meio empurra a faixa rapida um pouco para fora
  const MO = 32 / e.passo, MI = 24 / e.passo // o meio da obra (64 m) e da ilha (49 m)
  // A SERRA ESTREITA (estrada.js) so tem uma faixa de cada lado: para o transito e como uma obra na faixa de fora, com a mesma placa e a mesma pressa de entrar na fila
  const estreitaAli = (i, s, de, ate) => { if (!e.estreito) return false; for (let m = de; m <= ate; m += 20) if (aperto(e, i + s * m / e.passo) > .3) return true; return false }
  const obraNoLado = (i, s) => { if (estreitaAli(i, s, -40, 180)) return true; const L = e.obras; if (L) for (let k = 0; k < L.length; k++) if (L[k].lado * s > 0) { const m = s * volta(L[k].i + MO - i) * e.passo; if (m > -40 && m < 180) return true }
    for (let k = 0; k < T.fechadas.length; k++) { const b = T.fechadas[k]; if (b.sent !== s) continue; const m = s * volta(b.t.i - i) * e.passo; if (m > -14 && m < 175) return true } return false } // veiculo quebrado (obstaculos.js) fecha a faixa de fora igualzinho a uma obra
  // quantos metros faltam ate o que fecha a faixa de fora
  const falta_ = t => { let r = 999; if (e.estreito) for (let m = 0; m <= 180; m += 12) if (aperto(e, t.i + t.sent * m / e.passo) > .3) { r = m; break } const L = e.obras || []; for (let k = 0; k < L.length; k++) if (L[k].lado * t.sent > 0) { const m = t.sent * volta(L[k].i + MO - t.i) * e.passo - 32; if (m > -20) r = min(r, m) } for (let k = 0; k < T.fechadas.length; k++) { const b = T.fechadas[k]; if (b.sent !== t.sent) continue; const m = t.sent * volta(b.t.i - t.i) * e.passo - b.t.meio; if (m > -8) r = min(r, m) } return r }
  const ilhaPerto = (i, s) => { const L = e.ilhas; if (L) for (let k = 0; k < L.length; k++) { const m = s * volta(L[k] + MI - i) * e.passo; if (m > -34 && m < 150) return true } return false }

  // CURVA FECHADA (raio menor que 190 m) e os 80 m antes dela, em cada sentido: ali ninguem do transito anda na faixa de dentro nem troca de faixa. Fica um corredor no meio da pista, justo onde quem corre nao tem pneu sobrando para desviar
  const CURVA = [new Uint8Array(N), new Uint8Array(N)]; for (let i = 0; i < N; i++) if (abs(e.k[i]) > 1 / 190) for (let m = 0; m <= 80; m += e.passo) { CURVA[0][le(i - round(m / e.passo))] = 1; CURVA[1][le(i + round(m / e.passo))] = 1 }
  const poeNoLugar = t => { const i = t.i, tx = val(e.tx, i), tz = val(e.tz, i), l = hypot(tx, tz) || 1, x = val(e.x, i) - tz / l * t.q, z = val(e.z, i) + tx / l * t.q, c = t.c
    c.x = x; c.z = z; c.h = atan2(tz, tx) + t.torto + (t.sent < 0 ? PI : 0); c.v = t.v; c.vy = 0; c.r = t.sent * t.v * val(e.k, i); naPista(e, x, z, i, c.p) }
  const veste = (t, tipo, cor) => { const T = TIPOS[t.tipo = tipo], cores = pinturas(tipo); t.cor = cores[(cor ?? floor(random() * cores.length)) % cores.length]; t.meio = t.caixa[0] = T.comp / 2; t.caixa[1] = T.larg / 2; t.extra = T.larg / 2 - .96; t.massa = T.massa; t.vez = ++VEZ; t.giro = random() * 6; t.onda = random() * 60; t.mania = (random() * 2 - 1) * TRAFEGO.MANIA; t.vira = t.freia = t.solto = t.tempo = t.foi = t.rola = t.rolav = t.torto = t.vq = t.nariz = t.susto = t.farol = t.seta = t.liga = 0; t.parado = t.quebrado = false; t.man = t.mt = t.espera = 0; t.dele = null; t.apressado = T.fora < 1 && random() < TRAFEGO.ULTRA.gente; return T }
  const nasce = (ref, onde, sent = 1, carros = null) => { const t = livres.pop() || novo(), T = veste(t, sorteia()); t.sent = sent; t.faixa = random() < (T_.corrida ? max(T.fora - .1, TRAFEGO.LENTA) : T.fora) || T.fora === 1 ? 1 : 0; t.quer = t.v = T.v[0] + random() * (T.v[1] - T.v[0]) + (t.apressado ? 4 : 0); t.i = le(ref + onde / e.passo)
    if (t.faixa === 1 && obraNoLado(t.i, sent)) t.faixa = 0
    t.q = t.qAlvo = sent * FAIXAS[t.faixa] + t.mania; let cabe = true
    for (const o of lista) if (abs(volta(o.i - t.i)) * e.passo < (o.sent === sent ? 24 : 8) + 1.4 * (o.meio + t.meio) && o.sent === sent) { cabe = false; break } // ja tem alguem ali. Dois do mesmo lado nunca nascem emparelhados: sempre sobra por onde passar
    if (cabe && carros) for (const o of carros) { const m = volta(t.i - naPrincipal(o.c)) * e.passo; if (m > -60 && m < (sent < 0 ? 330 : 200)) { cabe = false; break } } // nem na cara de um rival que vai longe na frente
    if (!cabe) { livres.push(t); return null }
    poeNoLugar(t); lista.push(t); return t }
  // A DUPLA: um lento na faixa de dentro e um apressado logo atras. E ela que da as ultrapassagens pela contramao
  const nasceDupla = (ref, onde, sent, carros) => { const a = nasce(ref, onde, sent, carros); if (!a) return; if (random() > TRAFEGO.ULTRA.dupla || obraNoLado(a.i, sent)) return; const T = TIPOS[a.tipo]; if (T.fora === 1) return; const b = livres.pop() || novo(); let tipo; do tipo = sorteia(); while (TIPOS[tipo].fora === 1); veste(b, tipo); b.sent = sent; b.i = le(a.i - sent * (30 + a.meio + b.meio) / e.passo)
    for (const o of lista) if (o !== a && o.sent === sent && abs(volta(o.i - b.i)) * e.passo < 18 + 1.4 * (o.meio + b.meio)) { livres.push(b); return }
    a.apressado = false; a.faixa = b.faixa = 0; a.q = a.qAlvo = sent * FAIXAS[0] + a.mania; b.q = b.qAlvo = sent * FAIXAS[0] + b.mania; a.quer = a.v = 17 + random() * 2; b.apressado = true; b.quer = 27 + random() * 3; b.v = a.v; b.mt = 2; poeNoLugar(a); poeNoLugar(b); lista.push(b) }
  const sai = t => { lista.splice(lista.indexOf(t), 1); livres.push(t) }

  const FR = [1e9, 0, null]
  const daFrente = (t, carros) => { let d = 1e9, v = 0, quem = null; for (let k = 0; k < lista.length; k++) { const o = lista[k]; if (o === t || o.sent !== t.sent && !(o.solto > 0) && !o.parado || abs(o.q - t.q) > 1.15 + t.extra + .96 + o.extra) continue; const m = t.sent * volta(o.i - t.i) * e.passo, s = m - o.meio - t.meio + 4.5; if (m > 0 && s < d) { d = s; quem = o; v = o.parado ? 0 : o.v * o.sent * t.sent } }
    if (t.sent > 0) for (let k = 0; k < carros.length; k++) { const c = carros[k].c; if (c.via || abs(c.p.q - t.q) > 2.1) continue; const m = volta(c.p.i - t.i) * e.passo, s = m - t.meio + 2.25; if (m > 0 && s < d) { d = s; quem = null; v = max(0, c.v) } }
    FR[0] = d; FR[1] = v; FR[2] = quem; return FR }
  const faixaLivre = (t, f, carros) => { const q = t.sent * FAIXAS[f]
    for (let k = 0; k < lista.length; k++) { const o = lista[k]; if (o === t || min(abs(o.q - q), abs(o.qAlvo - q)) > 2.2 + t.extra + o.extra) continue; /* onde ele esta, ou para onde ja vai */ const m = t.sent * volta(o.i - t.i) * e.passo, f_ = o.v * o.sent * t.sent - t.v; if (m > -10 - 1.8 * t.meio - max(0, f_) * 1.6 && m < 20 + 1.8 * t.meio + max(0, -f_) * 2) return false }
    for (let k = 0; k < carros.length; k++) { const c = carros[k].c; if (c.via || abs(c.p.q - q) > 2.2 + t.extra) continue; const m = t.sent * volta(c.p.i - t.i) * e.passo, f_ = t.sent * c.v - t.v; if (m > -10 - 1.8 * t.meio - max(0, f_) * 1.6 && m < 20 + 1.8 * t.meio + max(0, -f_) * 4) return false }
    return true }

  // QUEM VEM DE FRENTE: em quantos segundos o proximo do outro sentido chega ate aqui, contando so quem passa por onde este carro quer andar (de Q1 a Q2). Para quem anda na contramao da corrida, os carros de corrida tambem vem de frente. TTC = metros entre os dois / soma das velocidades
  const vemDeFrente = (t, carros, Q1, Q2, meuV) => { let pior = 99; const a = min(t.sent * Q1, t.sent * Q2), b = max(t.sent * Q1, t.sent * Q2)
    for (let k = 0; k < lista.length; k++) { const o = lista[k]; if (o === t || o.sent === t.sent || o.quebrado) continue; const w = o.extra + .96; if (o.q + w < a && o.qAlvo + w < a || o.q - w > b && o.qAlvo - w > b) continue; const m = t.sent * volta(o.i - t.i) * e.passo - o.meio - t.meio; if (m > -2) pior = min(pior, max(0, m) / max(4, o.v + meuV)) }
    for (let k = 0; k < carros.length; k++) { const c = carros[k].c; if (c.via) continue; const m = t.sent * volta(c.p.i - t.i) * e.passo; if (t.sent < 0) { if (m > -4) pior = min(pior, max(0, m - 5) / max(4, c.v + meuV)) } else if (m < 0 && m > -260 && c.v > meuV + 4 && t.man < 2) { const s = -m / (c.v - meuV); if (s < 2.6) pior = 0 } } // na mesma mao, nao se joga na frente de quem ja vem chegando
    return pior }
  const ultrapassa = (t, dt, d, vo, livreAli, carros) => { const U = TRAFEGO.ULTRA, forte = min(U.maximo, t.quer * U.forca); t.mt += dt
    if (t.man === 0) { if (estreitaAli(t.i, t.sent, 0, 200)) return -1; if (!t.apressado || t.faixa !== 0 || !livreAli || d > U.perto || vo > t.quer - 3.5 || t.mt < 2 || t.susto > 0) return -1; const longe = volta(t.i - T.ref) * e.passo, W = t.sent > 0 ? U.cena : U.cenaContra; if (longe < W[0] || longe > W[1]) return -1; for (let k = 0; k < lista.length; k++) { const x = lista[k]; if (x !== t && x.man && abs(volta(x.i - t.i)) * e.passo < 520) return -1 } /* uma manobra por vez em cada pedaco da estrada */ const o = FR[2]; if (!o || o.parado || o.sent !== t.sent || o.solto > 0 || o.man) return -1
      const dura = U.seta + 1.2 + (d + o.meio + t.meio + U.volta + 4) / max(4, forte - vo); if (dura > 7.5 || vemDeFrente(t, carros, U.Q - 1, 1, (t.v + forte) / 2) < dura + U.folga) return -1; t.man = 1; t.mt = 0; t.dele = o; t.dvez = o.vez; t.seta = 1 }
    const o = t.dele, sumiu = !o || o.vez !== t.dvez || o.solto > 0 || !lista.includes(o), m = sumiu ? 99 : t.sent * volta(o.i - t.i) * e.passo, junto = sumiu ? 0 : o.meio + t.meio // m = quanto o lento ainda esta na frente
    if (t.man === 1) { t.seta = 1; if (sumiu || !livreAli) { t.man = 0; t.seta = 0; t.mt = 0; return -1 } if (t.mt > U.seta) { if (vemDeFrente(t, carros, U.Q - 1, 1, forte) < 1.2 + (m + junto + U.volta) / max(4, forte - o.v) + U.folga * .6) { t.man = 0; t.seta = 0; t.mt = 0; return -1 } t.man = 2; t.mt = 0 } return min(t.quer, vo + 1) }
    if (t.man === 2) { t.seta = 1; if (sumiu || m < -junto - U.volta) { let outro = null; for (let k = 0; k < lista.length; k++) { const x = lista[k]; if (x === t || x.sent !== t.sent || x.parado || min(abs(x.q - t.sent * FAIXAS[0]), abs(x.qAlvo - t.sent * FAIXAS[0])) > 1.7 + x.extra + t.extra) continue; const g = t.sent * volta(x.i - t.i) * e.passo; if (g > -x.meio - t.meio - 5 && g < x.meio + t.meio + 9) { outro = x; break } } if (outro) { t.dele = outro; t.dvez = outro.vez; return forte } /* a vaga na frente do lento esta ocupada: passa por esse tambem */ t.man = 3; t.mt = 0 } else { const falta = (m + junto + U.volta) / max(3, (t.v < forte ? (t.v + 2 * forte) / 3 : t.v) - o.v) + .8, chega = vemDeFrente(t, carros, U.Q - 1, 0, t.v); if (chega < falta) { if (m > -1.5 && chega > .2 || !livreAli && m > junto) { t.man = 4; t.mt = 0 } else return U.maximo * 1.12 } return forte } } // apareceu alguem: se ainda nao emparelhou, desiste; se ja esta passando, pe no fundo
    if (t.man === 4) { t.seta = 2; if (sumiu || m > junto + 3.5) { t.man = 3; t.mt = 0 } else return max(4, o.v - 9) }
    t.seta = 2; if (t.mt > 1 && abs(t.q - t.sent * FAIXAS[0]) < .7) { t.man = 0; t.seta = 0; t.mt = 0; t.dele = null } return !sumiu && m > 0 ? max(4, min(t.quer, o.v - 1)) : t.quer }
  // O FUNIL: um veiculo atravessado fecha a mao inteira (obstaculos.js). So da para passar com meio carro na contramao, e quem vem de la tem a vez. Ele chega freando, olha a brecha pelo tempo, espera se precisar e so entao se enfia
  const FN = [0, 0], funilDeLa = t => { for (let k = 0; k < T.fechadas.length; k++) { const b = T.fechadas[k]; if (!b.total || b.sent === t.sent) continue; const m = t.sent * volta(b.t.i - t.i) * e.passo; if (m > -12 && m < 230) return true } return false } // a contramao esta fechada logo ali: nao e hora de ultrapassar por ela
  const funil = (t, carros) => { const F = TRAFEGO.FUNIL; for (let k = 0; k < T.fechadas.length; k++) { const b = T.fechadas[k]; if (!b.total || b.sent !== t.sent) continue; const o = b.t, m = t.sent * volta(o.i - t.i) * e.passo; if (m > F.ve || m < -4 - o.meio - t.meio) continue
      const s = abs(sin(o.torto)), Q = o.sent * o.q - s * o.meio - abs(cos(o.torto)) * o.caixa[1] - F.vao - t.extra - .96 /* onde o meio deste carro tem de passar */, ate = m - o.meio * .8 - t.meio, dentro = ate < 3
      if (dentro) { t.espera = 0; FN[0] = Q; FN[1] = F.calma; return FN }
      const passo = (ate + 2 * o.meio + 2 * t.meio) / max(5, (t.v + F.calma) / 2), chega = ate < 75 ? vemDeFrente(t, carros, Q - t.extra - 1.1, Q + 1, max(4, t.v * .5)) : 99, livre = chega > passo + F.sobra
      if (livre && ate < 60) { t.espera = 0; FN[0] = Q; const torce = abs(t.sent * Q - t.q); FN[1] = torce > .4 && ate < 24 ? max(2.5, ate / (torce / 1.9 + .5)) : max(F.calma, sqrt(F.calma ** 2 + 2 * 2.5 * max(0, ate - 6))); return FN }
      t.espera += ate < 25 ? 1 : 0; FN[0] = NaN; FN[1] = sqrt(2 * 3.2 * max(0, ate - F.para)); return FN } return null }

  // DERRAPANDO: levou a pancada e o pneu perdeu o chao. A velocidade segue para onde ia e o carro gira por cima dela; de lado o pneu arrasta e freia muito, de frente freia pouco. Se o bico volta para a frente ele se recupera; se passou do ponto, para atravessado
  function derrapa(t, dt) { const c = t.c, K = TIPOS[t.tipo]; t.tempo += dt; let ux = cos(c.h), uz = sin(c.h), vx = ux * c.v - uz * c.vy, vz = uz * c.v + ux * c.vy, S = hypot(vx, vz)
    const seno = S > .5 ? -c.vy / S : 0, reto = S > .5 ? c.v / S : 1, freia = min(S, (3 + (K.segura - 3) * max(abs(seno), reto < 0 ? .75 : 0)) * dt) // seno > 0: o bico aponta para a direita de onde ele vai
    if (S > .01) { vx -= vx / S * freia; vz -= vz / S * freia } S -= freia
    const p0 = c.p; const meia = t.sent < 0 ? PI : 0; let d0 = c.h - atan2(p0.tz, p0.tx) - meia; while (d0 > PI) d0 -= 2 * PI; while (d0 < -PI) d0 += 2 * PI
    { const gruda = reto > 0 ? 1 - min(1, max(0, (abs(d0) - .12) / .3)) : 0; if (gruda > 0) { const vl = -uz * vx + ux * vz, m = -Math.sign(vl) * min(abs(vl), K.segura * gruda * dt); vx -= uz * m; vz += ux * m } } // de frente para a estrada o pneu segura de lado: a escorregada acaba em poucos metros
    if (reto > .35) c.r -= (t.tempo < .5 ? 1.6 : 4) * seno * min(1, S / 14) * dt; c.r -= Math.sign(c.r) * min(abs(c.r), (.6 + 1.3 * abs(seno)) * dt) // indo de frente o pneu endireita sozinho; de lado, so gasta o giro
    if (t.tempo > .7 && abs(d0) < .8 && reto > .6) { const Q = t.sent * p0.q, f = Q < 4.1 ? FAIXAS[0] : FAIXAS[1], quer = max(-.16, min(.16, (f - Q) * .05)); c.r += ((quer - d0) * 9 - c.r * 5) * dt; } // a pessoa la dentro segura o volante e tenta voltar para a mao dela
    c.x += vx * dt; c.z += vz * dt; c.h += c.r * dt; naPista(e, c.x, c.z, c.p.i, c.p); const p = c.p, d1 = c.h - atan2(p.tz, p.tx), cabe = abs(sin(d1)) * K.comp / 2 + abs(cos(d1)) * K.larg / 2 + .1, sobraD = p.q - (p.dir - cabe), sobraE = -p.q - (p.esq - cabe), sobra = max(sobraD, sobraE)
    if (sobra > 0) { const l = sobraD > sobraE ? 1 : -1, nx = -p.tz * l, nz = p.tx * l, vn = vx * nx + vz * nz; c.x -= nx * sobra; c.z -= nz * sobra; p.q -= l * sobra; if (vn > 0) { vx -= nx * vn * 1.06; vz -= nz * vn * 1.06; const k = 1 - min(.25, vn * .03); vx *= k; vz *= k; c.r = c.r * .5 - l * min(1.2, vn * .12); if (vn > 2) T.mureta = max(T.mureta, min(1, vn / 9)), T.quem = t } } // a mureta segura: ele raspa, perde velocidade e volta um pouco
    ux = cos(c.h); uz = sin(c.h); c.v = ux * vx + uz * vz; c.vy = -uz * vx + ux * vz
    let d = c.h - atan2(p.tz, p.tx) - meia; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; t.torto = d; t.i = p.i; t.q = p.q; t.v = max(0, c.v); const andando = hypot(c.v, c.vy)
    if (andando < .9 || t.tempo > 7) { c.v = c.vy = c.r = 0; t.solto = 0; if (t.quebrado || abs(d) > .5 || abs(t.q) > 7.6) { t.parado = true; t.v = 0 } else { t.faixa = t.sent * t.q < 4.1 ? 0 : 1; t.vq = 0 } }
    else if (!t.quebrado && t.tempo > .7 && abs(d) < .16 && abs(c.r) < .35 && abs(c.vy) < 1.2 && c.v > 3) { t.solto = 0; c.vy = c.r = 0; t.faixa = t.sent * t.q < 4.1 ? 0 : 1; t.vq = 0 } } // recuperou: volta a dirigir
  const joga = (t, dv, s) => { const K = TIPOS[t.tipo], c = t.c, f = min(dv, 42), ux = cos(c.h), uz = sin(c.h), l = s * min(9, f * K.lado), nx = -c.p.tz, nz = c.p.tx, lx = ux * nx + uz * nz, ly = -uz * nx + ux * nz, ja = (c.v * lx + c.vy * ly) * s, teto = K.lado * 45 /* ninguem sai mais depressa que isto para o lado: o onibus mal se mexe */, falta = ja > teto ? (teto - ja) * s : ja < -teto ? (-teto - ja) * s : max(0, abs(l) - max(0, ja)) * s
    c.v += lx * falta; c.vy += ly * falta; s *= t.sent ; const g = s * f * K.gira; c.r = abs(c.r) > abs(g) && c.r * g > 0 ? c.r : c.r * .3 + g; t.rolav += -s * f * K.deita * 6; t.solto = 1; t.tempo = 0; t.parado = false }
  const ANTES = { v: 0, vy: 0, r: 0 }, PAR = [null, null] // sempre a mesma lista: nada novo por quadro
  const toca = (o, t, dt, bateu) => { const a = o.c, b = t.c; if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > (4 + t.meio + (o.trafego ? o.meio : 0)) ** 2 || a.voa && a.alto > 1.4) return
    const cv = cos(b.h) * b.v - sin(b.h) * b.vy, cz = sin(b.h) * b.v + cos(b.h) * b.vy, av = cos(a.h) * a.v - sin(a.h) * a.vy, az = sin(a.h) * a.v + cos(a.h) * a.vy; ANTES.r = b.r; ANTES.vy = a.vy; ANTES.v = a.v; PAR[0] = o; PAR[1] = t; if (!(encosta(e, PAR, dt) > 0)) return
    if (!o.trafego) a.vy = max(ANTES.vy - 3.5, min(ANTES.vy + 3.5, a.vy)) // quem bate perde velocidade, mas nao e arremessado para a mureta
    if (!o.trafego && ANTES.v > 12 && a.v < ANTES.v * .16) { a.v = ANTES.v * .16; const foge = (a.p.q > b.p.q ? 1 : -1) * 3.5 * (cos(a.h) * a.p.tx + sin(a.h) * a.p.tz > 0 ? 1 : -1); if (a.nova) empurraDeLado(a, foge); else a.vy += foge } // de frente com onibus ou bau: quase para, mas nao volta para tras; escorrega para o lado livre e segue
    const dv = hypot(cos(b.h) * b.v - sin(b.h) * b.vy - cv, sin(b.h) * b.v + cos(b.h) * b.vy - cz); naPista(e, b.x, b.z, b.p.i, b.p); if (dv < .8) { if (!(t.solto > 0)) b.r = ANTES.r; if (dv > .05 && !(t.solto > 0) && !t.parado) { t.q = b.p.q } return } // encostadinha: so empurra
    const lado = b.p.q - a.p.q, s = abs(lado) > .3 ? Math.sign(lado) : Math.sign(b.p.q) || 1; b.r = ANTES.r; joga(t, dv, s)
    if (o.trafego) { const dw = hypot(cos(a.h) * a.v - sin(a.h) * a.vy - av, sin(a.h) * a.v + cos(a.h) * a.vy - az); if (dw > .8) joga(o, dw, -s) } else t.foi = dv > 3 ? o : t.foi
    bateu?.(min(1, dv / 26), o, t) }
  // A LATARIA NA MOLA: na curva ela cai para fora, no freio o bico mergulha; a pancada da um tranco e ela balanca ate parar
  const mola = (t, lat, acel, dt) => { const alto = t.tipo === 'onibus' || t.tipo === 'bau' ? 1.35 : 1, alvo = max(-.075, min(.075, -lat * TRAFEGO.DEITA * alto)); t.rolav += (60 * (alvo - t.rola) - 7 * t.rolav) * dt; t.rola += t.rolav * dt; t.nariz += (max(-.045, min(.02, acel * TRAFEGO.MERGULHA)) - t.nariz) * (1 - exp(-dt * 7)) }
  const T_ = { corrida: false }, T = { lista, pecas, ativo: false, quantos: 0, mureta: 0, quem: null, fechadas: [],
    // um veiculo quebrado entra parado, com o pisca-alerta ligado, e fica ate o gerente (obstaculos.js) tirar
    quebra(o, { tipo, q, torto }) { const t = livres.pop() || novo(); veste(t, tipo); t.quebrado = t.parado = true; t.sent = o.sent; t.v = t.quer = 0; t.q = t.qAlvo = q; t.torto = torto; t.faixa = 1; t.i = le(o.i); poeNoLugar(t); lista.push(t); o.t = t; if (!T.fechadas.includes(o)) T.fechadas.push(o); return t },
    tira(t) { const k = lista.indexOf(t); if (k < 0) return; lista.splice(k, 1); livres.push(t); const j = T.fechadas.findIndex(o => o.t === t); if (j >= 0) T.fechadas.splice(j, 1) },
    esvazia(carros) { T.quantos = T.contra = 0; for (let k = lista.length - 1; k >= 0; k--) { const t = lista[k]; if (t.quebrado) continue; let ve = false; for (const b of carros) { const m = volta(t.i - naPrincipal(b.c)) * e.passo; if (m > -130 && m < 450) { ve = true; break } } if (!ve) sai(t) } },
    // estudio de prints: poe estes veiculos parados na pista. [tipo, q, indice a frente, pintura]
    poeFila(L, i0) { while (lista.length) sai(lista[0]); T.ativo = true; T.quantos = T.contra = 0; for (const [tipo, q, d, cor = 0, sent = 1] of L) { const t = livres.pop() || novo(); veste(t, tipo, cor); t.sent = sent; t.v = t.quer = 0; t.q = t.qAlvo = q; t.mania = 0; t.faixa = abs(q) < 4 ? 0 : 1; t.i = le(i0 + d); poeNoLugar(t); t.parado = true; lista.push(t) } },
    liga(q, ref, largada = false, contra = largada ? TRAFEGO.contra : 0) { T.quantos = q; T.contra = q > 0 ? contra : 0; T_.corrida = largada; T.ativo = q > 0; while (lista.length) sai(lista[0]); T.fechadas.length = 0; if (!T.ativo) return; for (let k = 0; k < q; k++) { const m = largada ? 220 + k * (620 / q) + random() * 50 : -220 + k * (1100 / q) + random() * 60; if (!largada && abs(m) < 70) continue; nasce(ref, m) } for (let k = 0; k < T.contra; k++) nasce(ref, 420 + k * (520 / T.contra) + random() * 40, -1) },
    anda(dt, ref, carros) { if (!T.ativo || dt <= 0) return; T.hora = (T.hora || 0) + dt; const i0 = T.ref = naPrincipal(ref.c), vRef = max(0, ref.c.v); let ida = 0, vem_ = 0
      // quem ficou muito para tras ou muito na frente vai embora; e nasce gente nova longe da vista, na frente (ou atras, se voce anda devagar)
      for (let k = lista.length - 1; k >= 0; k--) { const t = lista[k]; if (t.quebrado) continue; const m = volta(t.i - i0) * e.passo; let fora = m < TRAFEGO.SOME[0] || m > TRAFEGO.SOME[1] || t.parado && m < -90
        if (!fora && T_.corrida && m < TRAFEGO.PASSOU) { fora = true; for (let j = 0; j < carros.length; j++) { const g = volta(t.i - naPrincipal(carros[j].c)) * e.passo; if (g > TRAFEGO.PASSOU && g < 260) { fora = false; break } } } // ninguem mais vai encontrar com ele
        // na Corrida ninguem vem de frente dentro da SERRA ESTREITA: quem ia cruzar com voce la dentro vai embora enquanto ainda esta longe da vista. Medido em corridas simuladas: corta as raspadas na mureta a um terco. No Passeio a mao dupla continua
        if (!fora && T_.corrida && t.sent < 0 && e.estreito && m > TRAFEGO.ALCANCE + 10) { const v = max(20, carros[0]?.c.v || 0), x = m * v / (v + t.v); for (const d of [-60, 0, 60]) if (aperto(e, i0 + (x + d) / e.passo) > 0) { fora = true; break } }
        if (fora) sai(t); else if (t.sent > 0) ida++; else vem_++ }
      if (ida < T.quantos) { const atras = vRef < 18 && random() < .5, m = atras ? TRAFEGO.TRAS - random() * 40 : TRAFEGO.FRENTE[0] + random() * (TRAFEGO.FRENTE[1] - TRAFEGO.FRENTE[0]); (T_.corrida ? nasceDupla : nasce)(i0, m, 1, carros) }
      if (vem_ < T.contra) nasceDupla(i0, TRAFEGO.CONTRA[0] + random() * (TRAFEGO.CONTRA[1] - TRAFEGO.CONTRA[0]), -1, carros)
      for (const t of lista) {
        const c = t.c
                const K = TIPOS[t.tipo]; t.giro = (t.giro + c.v / K.raio * dt) % (2 * PI)
        let lat = 0, freou = 0
        if (t.solto > 0) { derrapa(t, dt); t.freia = 1; t.farol = t.seta = 0; t.vira += (max(-.45, min(.45, -t.torto)) - t.vira) * (1 - exp(-dt * 6)); mola(t, 0, 0, dt); continue } // derrapando: as rodas da frente procuram o rumo
        if (t.parado) { c.v = c.vy = c.r = 0; t.freia = 0; t.seta = 3 /* rodou ou quebrou: pisca-alerta */; mola(t, 0, 0, dt); continue } // rodou: fica la, de lado, ate sair da vista
        const obra = obraNoLado(t.i, t.sent), fr = daFrente(t, carros), d = fr[0], vo = fr[1]; let f = t.faixa
        // a faixa: obra fecha a de fora; ilha empurra a de dentro; alguem devagar na frente e a outra faixa livre, troca
        const curva = CURVA[t.sent > 0 ? 0 : 1][le(floor(t.i))]
        const fn = T.fechadas.length ? funil(t, carros) : null, contra_ = T_.corrida ? ultrapassa(t, dt, d, vo, !fn && !curva && !ilhaPerto(t.i, t.sent) && !funilDeLa(t), carros) : -1
        if (t.man) f = 0 /* esta ultrapassando: quem manda e a manobra */
        else if (f === 1 && obra) { if (faixaLivre(t, 0, carros)) f = 0 } // ziper: so entra na outra faixa quando couber
        else if (f === 0 && curva && !obra) { if (faixaLivre(t, 1, carros)) f = 1 } else if (curva) { /* segura a faixa */ }
        else if (K.fora < 1 && d < 45 && vo < t.quer - 3 && !(f === 0 && obra)) { if (faixaLivre(t, 1 - f, carros)) f = 1 - f }
        else if (f === 0 && !obra && d > 80 && random() < dt * (K.fora === 1 ? .8 : T_.corrida ? .02 : K.fora > .5 ? .25 : 0) && faixaLivre(t, 1, carros)) f = 1 // quem e de faixa lenta volta para ela
        if (!T_.corrida && f === 0 && !obra && t.sent > 0) { for (let k = 0; k < carros.length; k++) { const o = carros[k].c; if (o.via) continue; const m = volta(o.p.i - t.i) * e.passo; if (m < 6 && m > -45 && o.v > t.v + 9 && abs(o.p.q - t.q) < 4) { if (faixaLivre(t, 1, carros)) f = 1; break } } } // passeando, quem ouve o motor atras da passagem. Na corrida ele nao sabe de nada: e obstaculo
        const U = TRAFEGO.SUSTO; let medo = 0; for (let k = 0; k < lista.length; k++) { const o = lista[k]; if (o.man < 2 || o.sent === t.sent || abs(o.q - t.q) > U.perto + t.extra) continue; const m = t.sent * volta(o.i - t.i) * e.passo; if (m > 0 && m / max(8, o.v + t.v) < U.s) { medo = 1; break } }  if (t.sent < 0) { for (let k = 0; k < carros.length; k++) { const o = carros[k].c; if (o.via || !carros[k].eu) continue; /* so com voce: rival ele encara, senao foge justo para onde o rival ia passar */ const m = volta(t.i - o.p.i) * e.passo; if (m < 2 || abs(o.p.q - t.q) > U.perto + t.extra) continue; const f_ = o.v + t.v; if (f_ > 25 && m / f_ < U.s) { medo = 1; break } } }
        t.susto = medo && t.man < 2 ? .9 : max(0, t.susto - dt)
        if (!t.man) t.seta = f !== t.faixa ? (f === 0 ? 1 : 2) : t.seta && abs(t.q - t.sent * FAIXAS[t.faixa] - t.mania) > .9 ? t.seta : 0; // seta tambem para trocar de faixa
        t.farol = t.susto > 0 ? (T.hora * 5 % 1 < .55 ? 1 : 0) : 0
        t.faixa = f; t.onda += dt; const foge = t.susto > 0 && !obra
        t.qAlvo = foge ? t.sent * (U.foge - t.extra) : fn && fn[0] === fn[0] ? t.sent * fn[0] : t.man === 2 || t.man === 4 ? t.sent * TRAFEGO.ULTRA.Q : t.sent * FAIXAS[f] + t.mania + TRAFEGO.BALANCA * sin(t.onda * .7) + (f === 0 && ilhaPerto(t.i, t.sent) ? t.sent * .8 : 0)
        let quer = contra_ >= 0 && t.man > 1 ? contra_ : d < 90 ? min(t.quer, vo + (d - 9 - t.v * .9) * .45) : t.quer; if (fn) quer = min(quer, fn[1]); else if (f === 1 && obra) quer = min(quer, sqrt(2 * 3 * max(0, falta_(t) - 16))) ; if (foge) quer *= .75; if (!t.man) for (let k = 0; k < lista.length; k++) { const o = lista[k]; if (o === t || o.sent !== t.sent || o.solto > 0 || o.parado || o.man || o.v < 6) continue; const m = t.sent * volta(o.i - t.i) * e.passo; if (m >= 0 && (m > 0 || o.vez > t.vez) && m < 16 + t.meio + o.meio) { quer = min(quer, o.v - 3.5); break } }
        const a = max(-8, min(2.2, (max(0, quer) - t.v) * 1.4)), v0 = t.v; t.v = max(0, t.v + a * dt); freou = (t.v - v0) / dt; t.freia += ((a < -1.2 ? 1 : 0) - t.freia) * (1 - exp(-dt * 12))
        { const vm = foge ? U.lado : t.man > 1 ? TRAFEGO.ULTRA.lado : fn ? 2.2 : 1.5, ac = foge ? 7 : t.man > 1 || fn ? 3.6 : 2.2, dq = t.qAlvo - t.q, alvo = max(-vm, min(vm, dq * 1.3)), dv = max(-ac * dt, min(ac * dt, alvo - t.vq)); t.vq += dv; t.q += t.vq * dt; lat = t.sent * dv / dt } // sai da faixa devagar, ganha velocidade de lado e chega devagar
        const antes = t.torto; t.torto = t.torto * exp(-dt * 6) + atan2(t.sent * t.vq, max(6, t.v)) * (1 - exp(-dt * 6)); t.vira += (max(-.3, min(.3, (K.eixos[0] - K.eixos[1]) * (t.sent * val(e.k, t.i) + (t.torto - antes) / dt / max(6, t.v)))) - t.vira) * (1 - exp(-dt * 8)) // o bico aponta para onde vai e as rodas da frente viram o que a curva pede
        t.i = le(t.i + t.sent * t.v * dt / e.passo); poeNoLugar(t); mola(t, lat + t.sent * t.v * t.v * val(e.k, t.i), freou, dt) } },
  // A PANCADA: cada carro de corrida (e o seu) contra cada um do trafego que esta perto; e carro comum que veio derrapando contra outro carro comum (engavetamento).
    // Quanto cada um perde sai do peso dos dois (parceiros.js: encosta). O que ela faz com o carro comum, jogar para o lado, rodar e balancar, sai de joga()
    bate(dt, carros, bateu) { if (!T.ativo) return; if (T.mureta > 0) { bateu?.(T.mureta * .6, null, T.quem); T.mureta = 0 }
      for (let k = 0; k < lista.length; k++) { const t = lista[k]; for (let j = 0; j < carros.length; j++) toca(carros[j], t, dt, bateu); for (let j = k + 1; j < lista.length; j++) if (t.solto > 0 || lista[j].solto > 0 || (t.man > 1 || lista[j].man > 1) && t.sent !== lista[j].sent) toca(lista[j], t, dt, bateu) } },
    // a borracha no asfalto de quem derrapa (efeitos.js: marcasDePneu)
    marca(M, cam) { for (const t of lista) { const c = t.c, X = TIPOS[t.tipo].eixos, raspa = T.ativo && t.solto > 0 && (c.x - cam.position.x) ** 2 + (c.z - cam.position.z) ** 2 < 19600 ? min(1, abs(c.vy) / 5) * min(1, hypot(c.v, c.vy) / 6) * .9 : 0, ux = cos(c.h), uz = sin(c.h); for (let w = 0; w < 4; w++) { const n = 60 + t.vaga * 4 + w; if (raspa < .1) { M.solta(n); continue } const a = X[w < 2 ? 0 : 1], b = w & 1 ? X[2] : -X[2]; M.risca(n, c.x + ux * a - uz * b, altoDaPista(c.p, c.p.q) + .012, c.z + uz * a + ux * b, -c.p.tz, c.p.tx, raspa) } } },
    // O DESENHO: so quem esta perto e na frente da camera vai para a placa de video
    escolhe(cam) { const E = cam.matrixWorld.elements, cx = E[12], cz = E[14], h = hypot(E[8], E[10]) || 1, fx = -E[8] / h, fz = -E[10] / h, zoom = Math.tan(cam.fov * PI / 360) / .4663, longe = TRAFEGO.ALCANCE / min(1, zoom) /* com a lente aberta da velocidade continua enxergando longe: carro que aparece de repente na frente assusta */
      for (const o of pecas) o.count = 0
      for (const t of lista) { const c = t.c, dx = c.x - cx, dz = c.z - cz, d = hypot(dx, dz); if (!T.ativo || d > longe || dx * fx + dz * fz < -8) continue; const o = mesh[t.tipo]; if (!o || o.count >= MAX) continue
        const f = min(1, (longe - d) / 30), y = altoDaPista(c.p, c.p.q), sobe = (val(e.y, c.p.i + 1.2) - val(e.y, c.p.i - 1.2)) / (2.4 * e.passo)
        EU.set(0, -c.h, atan2(sobe, 1) * cos(c.h - atan2(c.p.tz, c.p.tx)), 'YXZ'); QT.setFromEuler(EU); M4.compose(VP.set(c.x, y, c.z), QT, ES.set(f, f, f)); M4.toArray(o.instanceMatrix.array, o.count * 16); { const J = o.geometry.attributes.jeito.array, S = o.geometry.attributes.sinal.array, k = o.count; J[k * 4] = t.cor[0]; J[k * 4 + 1] = t.cor[1]; J[k * 4 + 2] = t.giro; J[k * 4 + 3] = t.vira; S[k * 4] = t.freia + 2 * Math.round(50 * solAli(c) * (1 - CLIMA.chuva.value) * (1 - CLIMA.escuro.value)); S[k * 4 + 1] = t.farol + (t.seta && (T.hora || 0) * 1.5 % 1 < .55 ? 2 * t.seta : 0); S[k * 4 + 2] = t.rola; S[k * 4 + 3] = t.nariz } o.count++ }
      for (const o of pecas) { o.visible = o.count > 0; if (o.visible) { o.instanceMatrix.needsUpdate = true; o.geometry.attributes.jeito.needsUpdate = o.geometry.attributes.sinal.needsUpdate = true } } },
  }
  return T
}
const EU = new THREE.Euler(), QT = new THREE.Quaternion(), M4 = new THREE.Matrix4(), VP = new THREE.Vector3(), ES = new THREE.Vector3()
