// COMO O CARRO ANDA. Sem 3D: recebe pedal e volante, devolve posicao, velocidade, rotacao do motor e o angulo da asa.
// Cada pneu e calculado sozinho: quanto peso tem em cima, em que piso esta e quanto escorrega. O resto (sair de frente, rodar, travar) nasce disso.
import { naPista, altoDaPista, poca, mix, lim, suave, ASFALTO } from './estrada.js'
import { FICHAS } from './garagem.js'
const { min, max, abs, sin, cos, tan, atan, atan2, exp, sign, hypot, sqrt, floor, PI } = Math
const volta = a => atan2(sin(a), cos(a)), G = 9.81
// A ficha de cada carro vem da garagem. tras/frente = distancia do centro de peso ate os eixos; adere = quanto o pneu segura no [seco, molhado]; reparte = quanto da forca vai para tras; corrida = forca a mais so na rodovia, para todos chegarem juntos
// solta_ = pisar fundo em baixa e media velocidade vence os pneus de tras: [quanto, ate que velocidade em m/s]. As duas rodas giram juntas (diferencial blocante) e a eletronica deixa. Quem nao tem, nao tem
export { FICHAS }
// rodas: 0 tras direita, 1 tras esquerda, 2 frente direita, 3 frente esquerda (x para a frente, y para a direita)
const LENTA = 900; let CORTE, GI, F0, MA, IZ, A, B, T, H, R, IR, L, CG, RX, RY, MARCHAS, FINAL, TORQUE
const prontas = {}; export let CARRO; export function usaCarro(id) { if (F0?.id === id && prontas[id] === F0) return; CARRO = F0 = prontas[id] ||= { id, ...FICHAS[id], forca: .9 * (FICHAS[id].corrida || 1) * max(...FICHAS[id].torque.map(([r, t]) => r * t / 9.549)) / FICHAS[id].massa }; /* forca = watts por quilo na roda: quanto maior a velocidade, menos ele empurra */ ({ massa: MA, giro: IZ, frente: A, tras: B, bitola: T, altura: H, raio: R, roda: IR, marchas: MARCHAS, final: FINAL, torque: TORQUE } = F0); L = A + B; CORTE = F0.corte; GI = CORTE / 7000; CG = (B - A) / 2; RX = [-B, -B, A, A]; RY = [T, -T, T, -T] } usaCarro('r34')
// PISTA MOLHADA E CASTIGO, NAO LENTIDAO. O carro anda quase no passo do seco; mas na curva, perto do limite do pneu, a traseira escorrega de repente (c.sabao, 0 a 1) e o pe pesado, no gas ou no freio, piora. Aliviou, ela volta aos poucos. [a partir de quanto do limite, sabao inteiro], quanto a traseira e a frente perdem, com que pressa vem e vai
export const SABAO = { de: [.92, 1.10], tras: .34, frente: .07, vem: 7, vai: 1.7 }
const segura = molhado => mix(F0.adere[0], F0.adere[1], molhado) // aderencia do asfalto para este pneu
const torque = r => { for (let i = 1; i < TORQUE.length; i++) if (r <= TORQUE[i][0]) return mix(TORQUE[i - 1][1], TORQUE[i][1], (r - TORQUE[i - 1][0]) / (TORQUE[i][0] - TORQUE[i - 1][0])); return 0 }

export function novoCarro(e, i = 8, q = 2) {
  const c = { asa: 0, percorrido: 0, molhado: 0, ajudas: true, solto: false, vivo: 0, larga: 0, pausa: 0, piso: Array.from({ length: 4 }, () => ({ mu: 1, tipo: 'asfalto', poca: 0 })), carga: [0, 0, 0, 0], om: [0, 0, 0, 0], gira: [0, 0, 0, 0], desliza: [0, 0, 0, 0], ks: [0, 0, 0, 0], abs: [1, 1, 1, 1], }
  return poe(e, c, i, q, 0)
}
export function poe(e, c, i, q = 2, v = 0) { // coloca o carro num ponto da pista, ja na velocidade pedida
  i = ((Math.round(i) % e.N) + e.N) % e.N; Object.assign(c, { v, vy: 0, bico: 0, bicov: 0, torto: 0, tonto: 0, grave: 0, alivio: 0, afogado: 0, folego: ALIVIO.dura, mantem: false, tirou: 0, cresce: 1, sabao: 0, deve: 0, custo: 0, r: v * e.k[i], h: atan2(e.tz[i], e.tx[i]), d: 0, ax: 0, ay: 0, rola: 0, rolav: 0, merg: 0, mergv: 0, tc: 1, freiando: false, rapido: v > 20, asa: v > 20 ? 12 : 0, estado: 'recolhida', batida: 0, raspa: 0, preso: 0, rumo_: 0, toca: 0, apertado: false, solta: 0, engates: 0, chute: 9, chuta: 0, passa_: 0, kf: 0, idade: 9, pega: 1, ay0: 0, ayr: 0, b0: 0, v0: 0, semPe: 0, durou: 0, curvou: 0, sai: 0, borda: 0, agil: 0, turbo: 0, troca: 0, espera: 0, re: false, agindo: '', deriva: false, vivo: 0, larga: 0, lado: 0, angulo: 0, alvo: 0, db: 0, forte: 1, dura: 0, embalo: 0, pe: 0, vira: 0, voa: false, alto: 0, vz: null, noAr: 0, pouso: 0, pousos: c.pousos || 0, voou: 0, proa: 0, antes: 0, resto: 0, vq: 0, toques: c.toques || 0, rpm: LENTA, x: e.x[i] - e.tz[i] * q, z: e.z[i] + e.tx[i] * q })
  c.om.fill(v / R); c.marcha = 0; while (!F0.eletrico && c.marcha < MARCHAS.length - 1 && v / R * MARCHAS[c.marcha] * FINAL * 9.549 > 4200) c.marcha++; c.p = naPista(e, c.x, c.z, i); return c
}

// A asa decide sozinha, pela velocidade e pelo pedal de freio
function asaAtiva(c, freio, dt) {
  if (!F0.asa) { c.asa = 0; c.estado = 'fixa'; return }
  const kmh = abs(c.v) * 3.6
  if (freio > .15 && c.v > 0 && kmh > 55) c.freiando = true; else if (freio < .05 || kmh < 28) c.freiando = false
  if (kmh > 72) c.rapido = true; else if (kmh < 55) c.rapido = false
  c.estado = c.freiando ? 'freio' : c.rapido ? 'velocidade' : 'recolhida'
  const alvo = c.freiando ? 30 : c.rapido ? 12 : 0; c.asa += (alvo - c.asa) * (1 - exp(-dt * (c.freiando ? 11 : 4)))
}
// Que chao esta debaixo de um pneu, e quanto ele segura
function pisoDe(e, o, i, q, molhado, v) {
  const a = abs(q); o.poca = 0; o.fora = 0
  if (a < (e.asfalto || ASFALTO)) { o.tipo = 'asfalto'; o.poca = molhado > .05 ? poca(e, i, q) * molhado : 0
    // numa poca, acima de uns 65 km/h, o pneu comeca a boiar na agua (aquaplanagem)
    o.mu = segura(molhado) * (1 - .52 * o.poca * suave(16, 30, abs(v))) }
  else { o.tipo = 'asfalto'; o.fora = 1; o.mu = segura(molhado) * .93 } // acostamento e area de escape: pavimentados, seguram um pouco menos e freiam um pouco
  return o
}
// Curva do pneu: a forca cresce com o escorregamento, chega ao maximo em 1 e depois cai (pneu cantando)
const pneu = s => sin(1.5 * atan(1.732 * s))

// ---------- DRIFT ----------
// Dois rumos separados: para onde o carro ANDA e para onde o bico APONTA. O angulo entre os dois e a derrapagem.
// COMECA de tres jeitos: puxar o freio de mao com o volante virado; cutucar o freio ja apoiado na curva (o peso sai de tras); ou sozinho, quando a
//   velocidade e o volante pedem mais do que o pneu de tras tem.
// DURANTE: volante para dentro = mais angulo. Gas segura o angulo aberto; tirou o pe, ele fecha devagar e o carro perde embalo; um toque de gas abre de novo.
//   O caminho obedece ao volante e ao PE: com gas a traseira empurra e o carro abre a curva, sem gas ele fecha. E assim que se dosa a linha sem mexer no volante.
//   O pneu tem limite: rapido demais, o carro abre e usa a area de escape.
//   O bico tem peso: acelera e freia o proprio giro (como uma mola com amortecedor), nunca pula para o angulo. O contraesterco das rodas e por conta do jogo.
// SOLTOU O VOLANTE: o bico quase nao gira e o carro passa a andar para onde ele aponta. Virou para o outro lado: a traseira balanca ate la, sem tranco.
export const ACERTO = { AGARRA: 1.25, DIRETO: .8, FECHA: 1.22, ABRE: .90, ARRASTA: .25 } // quanto o drift segura alem do pneu reto; quanto do caminho obedece ao volante na hora (o resto vem do angulo do corpo); sem gas o carro FECHA a curva, com o pe no fundo ele ABRE; quanto o pneu patinando segura a mais
const doPe = pe => ACERTO.FECHA + (ACERTO.ABRE - ACERTO.FECHA) * pe
const LADO = .62, PEGA = 1.7, PERDE = .43, FORCA = 5.7, SOLTOU = .14, CEDE = .20 // 36 graus com volante e gas no fundo; m/s2 que o motor da de lado; quanto do caminho obedece ao volante na hora
const puxao = a => sign(a) * abs(a) ** .85 // quanto da aderencia o volante pede (0 a 1)
// TIROU O PE NO MEIO DA CURVA RAPIDA (so na rodovia, acima de 130 por hora): o peso corre para a frente, a traseira fica leve e comeca a sair, sem freio e sem freio de mao. Precisa do carro ja apoiado na curva e do pe fora por um instante: um toque curto so aponta o bico (ALIVIO).
// Cada carro pede um tanto (pendulo, na garagem.js): 911 e V8 de mola mole soltam logo; tracao nas quatro so com mais volante e mais tempo. Depois que saiu, o gas segura o angulo e soltar o volante alinha.
export const PE = { v: 36, volante: [.62, .36], tempo: [.36, .20], apoio: .5, sobe: [.8, .5] }
function tirouOPe(c, gas, freio, volante, mao, pede, dt) { const p = min(1, F0.pendulo + .25 * c.molhado), quer = c.guia != null ? abs(c.guia) > .08 : abs(volante) > mix(PE.volante[0], PE.volante[1], p) && pede > PE.apoio; c.tirou = gas < .12 && freio < .1 && mao < .3 && c.v > PE.v && quer ? c.tirou + dt : 0; return c.tirou > mix(PE.tempo[0], PE.tempo[1], p) }
// DE LADO NA RODOVIA. Pouco angulo: o pneu ainda rola, segura quase tudo e quase nao freia. Muito angulo: ele raspa, segura menos e come velocidade, e quanto mais depressa pior, porque o motor ja nao tem forca de sobra. E isso que da peso: escancarou a 200 por hora, o carro para de correr
const alta = V => suave(34, 72, V), pegaDeLado = ab => mix(1, .88, suave(.14, .52, ab)), raspaDeLado = (ab, V) => 1.3 * mix(.45, 1 + .5 * alta(V), suave(.14, .46, ab))
const MAO = .62 // o freio de mao trava as rodas de tras: freia quase como o pedal no fundo
// Na rodovia (limpo) soltar a traseira e escolha sua: freio de mao com volante, ou freio forte com o volante quase todo virado, abaixo de 160 km/h. Aliviou o volante, o carro endireita sozinho. Curva rapida e freada em linha reta ficam no trilho.
function derrapa(c, gas, freio, volante, mao, mu, dt, limpo) {
  const v = c.v, V = hypot(v, c.vy), b = -atan2(c.vy, max(v, 1)); c.pausa = max(0, c.pausa - dt); c.vira += (volante - c.vira) * (1 - exp(-dt * 9)); c.embalo += (gas - c.embalo) * (1 - exp(-dt * (gas > c.embalo ? 6 : 1.3))); c.pe += (gas - c.pe) * (1 - exp(-dt * 7)); const hp = c.hp && c.guia == null && !c.re; if (hp) contaToque(c, freio, mao, dt); if (hp && limpo && !c.tonto && !c.queima) return derrapaDeUmToque(c, gas, freio, volante, mao, dt, v, V, b); c.preso = 0; c.rumo_ = 0 // o pe tem um atraso curto: o carro responde com peso, nao na hora
  if (!c.deriva) { const tras = -atan2(c.vy - B * c.r, max(v, 1)), pede = abs(c.r * v) / (mu * G), largou = limpo ? tirouOPe(c, gas, freio, volante, mao, pede, dt) : false, puxou = mao > .3 && abs(volante) > .2, cutucou = hp && c.toca > 0 && abs(volante) > HP.volante + .06 && v > HP.v || freio > (limpo ? .6 : .3) && abs(volante) > (limpo ? .8 : .5) && v > 14 && !(limpo && v > 44) && pede > (limpo ? .84 : .55), soltou = abs(tras) > (limpo ? .34 : c.pausa > 0 ? .28 : SOLTOU) && c.batida < .3
    if (v < 8 || c.re || c.queima || !(puxou || cutucou || soltou || largou)) { c.angulo = 0; c.alvo = 0; return }
    c.deriva = true; c.dura = 0; c.forte = puxou || largou ? 1 : .86; c.mantem = puxou || largou; c.cresce = largou && !puxou ? 0 : 1; c.tirou = 0; c.vira = volante; c.larga = 0; c.embalo = max(c.embalo, .6) }
  c.tonto = max(0, (c.tonto || 0) - dt * POUSO.volta); c.dura += dt; c.cresce = mao > .3 ? 1 : min(1, c.cresce + dt / mix(PE.sobe[0], PE.sobe[1], F0.pendulo)); if (mao > .3) { c.forte = 1; c.mantem = true } else if (limpo) c.forte *= exp(-dt * .8 * (c.mantem ? 1 - suave(.35, .6, gas) * suave(.15, .4, abs(c.vira)) : 1)) // na rodovia: o drift que nasceu de um toque no freio de mao dura enquanto houver gas e volante. O que nasceu sem querer (freada, traseira solta) se desfaz em 1 ou 2 segundos
  const a = abs(c.vira), D = sign(c.vira), puxa = mao > .3 ? 1 : 0, guiado = c.guia != null, larga = puxa || guiado ? 0 : 1 - (limpo && !c.tonto ? (c.mantem ? suave(.15, .42, a) : suave(.42, .78, a)) * suave(.30, .55, c.forte) : suave(.06, .30, a)); c.larga += (larga - c.larga) * (1 - exp(-dt * 9))
  c.alvo = D * (LADO * a ** .85 * (.5 + .5 * max(c.embalo, puxa * .8)) * c.forte * suave(5, 13, V) + .15 * puxa * suave(.1, .4, a)); if (limpo) c.alvo *= (1 - .42 * alta(V)) * mix(.88, 1.06, F0.pendulo) * mix(.35, 1, suave(0, 1, c.cresce)); /* quanto mais depressa, menos angulo cabe; saindo so de tirar o pe, o angulo abre aos poucos */ if (guiado) c.alvo = c.guia
  c.angulo = abs(b); if (c.angulo > .04) c.lado = sign(b); else c.lado ||= D
  const nasce = limpo && c.cresce < 1 && (guiado ? abs(c.guia) > .1 : a > .25); if (V < 5 || v < 2 || c.angulo > 1.35 || c.re || c.batida > .6 || !nasce && (c.dura > .4 && c.angulo < .07 && abs(c.db) < .35 && (abs(c.alvo) < .14 || c.larga > .5)) || (limpo && c.dura > .5 && c.angulo < .12 && c.larga > .4)) { c.deriva = false; c.angulo = 0; c.pausa = .5 }
}
// ---------- DRIFT DE UM TOQUE (c.hp: so voce no volante, na rodovia; os rivais e o piloto seguem na conta de cima) ----------
// Pedido dele, no jeito do Hot Pursuit. Medido antes: a 130 por hora o drift virava MENOS que o carro agarrado (16 graus contra 27 no primeiro segundo), e frear tirava volante. Era isso que levava para a mureta.
// ENTRA: um toque no freio ou no freio de mao com o volante virado (ate um quarto de segundo antes ou depois), ou so tirar o pe e virar, acima de 108 por hora. Dali em diante fica preso no lado (c.preso), sem segurar botao.
// DURANTE: o carro ja faz um arco sozinho; virar para dentro fecha, virar para fora abre. Quem aponta e voce: a pista nao dirige por ninguem. So perto da mureta de fora ele puxa um pouco mais, e perto da de dentro um pouco menos (c.borda).
// SAI AOS POUCOS (c.solta, de 0 a 1): comeca no instante em que voce devolve o volante e e tanto mais rapido quanto mais voce puxa para fora; voltou o volante para dentro, ele agarra de novo. Nada de esperar um tempo e soltar de uma vez: o arco, o angulo e o pneu passam juntos para a direcao normal. Com a curva ainda viva (c.kf, a pista daqui a .3 s), volante no meio segura o arco. Fez a curva de lado de verdade (c.curvou = quanto a pista virou enquanto isso)? Sai com um empurrao curto (c.sai). Ziguezague na reta nao rende nada
export const HP = { janela: .25, volante: .22, v: 14, angulo: [.15, .34, .60], puxa: [.22, 1.1, 2.1], giro: 1.3, raspa: 1, fecha: .1, patina: .4, entra: .75, mola: [5, 5.5], solta: [3.4, 6, 6, 12], semPe: 1.1, tirou: [.36, .16, 30], borda: .8, dentro: 1.5, freia: .42, sai: [.75, .65, 6.5], chuva: [.24, .22] } // chuva: no molhado o arco abre e a traseira sai mais, tudo com o pe no fundo; aliviou, ela volta
const folga = c => { const p = c.p, V = hypot(c.v, c.vy), T = .7, q = p.q + V * sin(volta(c.h + atan2(c.vy, max(c.v, 1)) - atan2(p.tz, p.tx))) * T + .5 * (c.r - p.k * V) * V * T * T; return suave(-.5, 2.5, min(p.dir - q, q + p.esq) - 1.2) } // onde o carro vai estar daqui a .7 s, do jeito que ele vem virando e a pista tambem: sobra espaco ate a mureta?
const contaToque = (c, freio, mao, dt) => { const aperta = freio > .3 || mao > .3; c.toca = aperta && !c.apertado ? HP.janela : max(0, c.toca - dt); c.apertado = aperta }
function derrapaDeUmToque(c, gas, freio, volante, mao, dt, v, V, b) {
  const a = abs(volante), D = sign(volante), tras = -atan2(c.vy - B * c.r, max(v, 1)); c.tirou = !c.deriva && gas < .15 && freio < .1 && a > HP.tirou[0] && v > HP.tirou[2] ? c.tirou + dt : 0
  const tocou = c.toca > 0 && a > HP.volante && v > HP.v, escapou = !c.deriva && abs(tras) > .34 && c.batida < .3 && v > 8
  if (tocou && D !== c.preso || !c.deriva && (c.tirou > HP.tirou[1] || escapou)) { const outro = c.deriva; if (!outro) { c.deriva = true; c.durou = 0; c.curvou = 0; c.idade = 0; c.ay0 = c.ayr; c.b0 = b; c.v0 = V } c.solta = c.larga = outro ? 1 : 0; c.preso = c.rumo_ = tocou || !escapou ? D : sign(tras); c.semPe = c.toca = c.tirou = c.dura = 0; c.vira = volante; c.embalo = max(c.embalo, .7); c.cresce = c.forte = 1; c.mantem = true }
  if (!c.deriva) { c.angulo = 0; c.alvo = 0; c.preso = 0; c.borda = 0; c.passa_ = 0; return }
  const s0 = volante * c.rumo_, viva = suave(.45, .9, c.kf * c.rumo_ * V * V / 17), era = c.solta, fica = mix(.26, .14, viva) /* volante que mantem o carro de lado: na reta precisa de mais */; c.durou += dt; c.curvou += max(0, c.p.k * c.rumo_) * V * dt; c.semPe = gas < .1 && mao < .3 ? c.semPe + dt : 0
  c.solta = lim(era + dt * (s0 > fica && era < .5 && c.semPe < HP.semPe ? -HP.solta[2] : HP.solta[0] * (era < .5 ? (1 - .85 * viva) * suave(fica, fica - .1, s0) : 1) /* passou da metade: vai ate o fim, so agarra de novo com outro toque */ + HP.solta[1] * suave(.05, .5, -s0) + (c.semPe > HP.semPe || v < 8 ? 4 : 0)), 0, 1)
  if (era < .35 && c.solta >= .35) { if (c.durou > HP.sai[0] && c.raspa < .4 && v > 12) c.sai = HP.sai[1] * suave(.12, .45, c.curvou) * (1 - .35 * c.molhado); c.durou = c.curvou = 0 }
  c.idade += dt; c.pega = 1 - (1 - min(1, c.idade / HP.entra)) ** 2 /* a ENTRADA e o espelho da saida: parte da curva e do angulo que o carro ja tinha e chega no arco aos poucos, sem puxao */
  c.larga += (suave(0, 1, c.solta) - c.larga) * (1 - exp(-dt * HP.solta[3])); c.preso = c.solta < .6 ? c.rumo_ : 0; c.dura = c.solta < 1 ? 0 : c.dura + dt; c.vira += (volante - c.vira) * (1 - exp(-dt * 9 * c.larga)); c.passa_ = suave(.6, 1, c.larga) * max(suave(.05, .005, b * c.rumo_), suave(.25, .75, c.dura)) /* quanto o carro ja esta nos pneus, na direcao normal: so quando ele ja esta reto, senao o pneu puxa de volta */
  const s = lim(c.vira * c.rumo_, -1, 1), puxa = mao > .3 ? 1 : 0
  c.alvo = (1 - c.larga) * mix(c.b0, c.rumo_ * ((s > 0 ? mix(HP.angulo[1], HP.angulo[2], s) : mix(HP.angulo[1], HP.angulo[0], -s)) * mix(.8, 1, c.embalo) * (1 - .28 * alta(V)) * suave(6, 15, V) * (1 + HP.chuva[1] * c.molhado * c.pe) + .10 * puxa), c.pega)
  { const p = c.p, R = c.rumo_, passa = V * sin(volta(c.h - b - atan2(p.tz, p.tx))) * R, fora = (R > 0 ? p.q + p.esq : p.dir - p.q) - 1.2 + min(0, passa) * .65, dentro = (R > 0 ? p.dir - p.q : p.q + p.esq) - 1.4 - 1.7 * abs(sin(b)) - max(0, passa) * .8
    c.borda += (HP.borda * suave(4.5, .5, fora) * suave(-.30, -.05, s0) /* puxou para fora? a ajuda nao briga com voce */ - HP.dentro * suave(3, .3, dentro) - c.borda) * (1 - exp(-dt * 10)) }
  c.angulo = abs(b); if (c.angulo > .04) c.lado = sign(b); else c.lado ||= c.rumo_
  if (V < 5 || v < 2 || c.angulo > 1.35 || c.batida > .6 || c.solta >= 1 && (b * c.rumo_ < .012 || c.dura > .75)) { c.deriva = false; c.preso = 0; c.passa_ = 0; c.angulo = 0; c.pausa = .5; c.borda = 0 }
}
// As forcas do drift no carro inteiro: [para a frente, para a direita] em m/s2 e o giro em rad/s2
function forcasDoDrift(c, mu, acel, para, mao, gx, gy, limpo) {
  if (limpo) mu *= pegaDeLado(abs(atan2(c.vy, max(c.v, .5))))
  const V = max(hypot(c.v, c.vy), 2), b = -atan2(c.vy, max(c.v, .5)), ab = abs(b), S = sign(b), cb = cos(b), sb = sin(b), mg = mu * G, puxa = mao > .3 ? 1 : 0
  const s_ = c.rumo_ ? lim(c.vira * c.rumo_, -1, 1) : 0, curva = c.rumo_ ? mix(mix(c.ay0, c.rumo_ * min((s_ > 0 ? mix(HP.puxa[1], HP.puxa[2], s_) : mix(HP.puxa[1], HP.puxa[0], -s_)) * doPe(c.pe) * (1 + c.borda) * mg, HP.giro * V) * (1 - HP.chuva[0] * c.molhado * (.4 + .6 * c.pe)), c.pega), (sign(c.vira) * 1.8 * (1 - (1 - min(1, abs(c.vira))) ** 1.6) /* o mesmo que os pneus dao com esse volante na direcao normal: os dois modos se encontram sem degrau */ + S * .16 * suave(.4, 0, -s_) * min(1, 3.2 * ab) + .5 * c.rumo_ * c.borda) * mg, c.larga) /* na saida quem manda e o caminho: o corpo se alinha com ele, em vez de levar o carro para onde o bico aponta (a mureta de dentro) */ * (1 - .08 * para) : lim(mix(ACERTO.AGARRA * (ACERTO.DIRETO * puxao(c.vira) + (1 - ACERTO.DIRETO) * S * min(1, PEGA * ab)) * doPe(c.pe), S * min(.95, 3 * ab), c.larga), -ACERTO.AGARRA, ACERTO.AGARRA) * mg * (1 - .35 * para) * (1 - .12 * puxa) * (1 - (c.tonto ? c.tonto * (POUSO.solta * c.grave + .9 * c.larga * (1 - c.grave)) : 0)) // para dentro da curva. O caminho obedece ao volante logo; o corpo vem atras, com peso. Sem gas a frente pega um pouco mais
  const segue = (limpo ? min(FORCA * mu / F0.adere[0], F0.forca * (1 + .35 * (c.nitro || 0)) / V) : FORCA * mu / F0.adere[0]) * c.turbo * acel * (1 - puxa) * cb * (c.rumo_ ? 1 - HP.patina * min(1, c.idade / .25) * (1 - c.larga) : 1) /* de lado a roda patina: o motor empurra menos */ - (PERDE + ACERTO.ARRASTA * acel) * mg * abs(sb) * (limpo ? raspaDeLado(ab, V) : 1) * (c.rumo_ ? HP.raspa + HP.fecha * max(0, s_) ** 2 : 1) - .3 - F0.ar[2] * V * V / MA - .72 * mg * para - (limpo ? MAO * mg * min(1, mao) : 3) * puxa
  c.db = c.r - (curva + gx * sb + gy * cb) / V // quanto o angulo esta abrindo
  const w = (c.rumo_ ? mix(HP.mola[0], HP.mola[1], c.larga) : mix(3.6, 5, puxa)) * (limpo ? 1 - .15 * alta(V) : 1), mola = w * w * (c.alvo - b) - 1.8 * w * c.db, solto = (-(.5 + (c.tonto ? POUSO.acerta * (1 - c.grave) * min(1, 2 * c.tonto) : 0)) * b - c.r) * 7
  return [segue * cb + curva * sb, curva * cb - segue * sb, lim(c.rumo_ ? mola : mix(mola, solto, c.larga), -14, 14)]
}

// O TRANCO DA TROCA, so para voce no volante e na rodovia (c.eu_): enquanto a embreagem esta aberta o carro segura; quando a marcha engata, a rotacao que sobrou vai de uma vez para as rodas e ele chuta.
// O que perde na segurada volta inteiro no chute: a arrancada leva o mesmo tempo (medidas/arrancada.mjs). segura em m/s2, dura = segundos do chute
export const TRANCO = { segura: 3.4, dura: .20, forte: 6 }
const tranco = c => { const T = F0.troca, t = c.chute; if (!(t < T + TRANCO.dura)) return 0; const S = TRANCO.segura * c.chuta; return t < T ? -S : S * T * Math.PI / (2 * TRANCO.dura) * sin(Math.PI * (t - T) / TRANCO.dura) }

function cambio(c, gas, freio, dt) {
  c.chute += dt
  if (F0.eletrico) { const r = abs(c.om[0] + c.om[1]) / 2 * FINAL * 9.549, C = CORTE * (1 + .18 * (c.nitro || 0)); c.marcha = 0; c.troca = 0; c.corte = r > C ? .06 : max(0, (c.corte || 0) - dt); c.rpm += (min(r, C + 150) - c.rpm) * (1 - exp(-dt * 45)); return } // sem cambio nem marcha lenta: o giro segue a roda
  const roda = c.queima ? (c.om[0] + c.om[1]) / 2 : .4 * (c.om[2] + c.om[3]) / 2 + .6 * (c.om[0] + c.om[1]) / 2, em = m => abs(roda) * MARCHAS[m] * FINAL * 9.549, r = em(c.marcha); c.troca = max(0, c.troca - dt); c.espera -= dt; c.corte = r > CORTE ? .06 : max(0, (c.corte || 0) - dt) // no limite de giro a injecao corta e volta: e o pipoco
  if (c.queima) c.marcha = 0; else if (c.espera < 0 && !c.re) { const patina = c.ks[0] > .25 || c.ks[1] > .25, segue = c.deriva && c.v > 6, sobe = mix(2400, 6500 * GI, gas ** 1.4), desce = max(mix(1250, 3300 * GI, gas), freio > .3 ? 2700 * GI : 0)
    if (r > (segue ? 6700 * GI : sobe) && c.marcha < MARCHAS.length - 1 && !(patina && r < 6600 * GI) && freio < .1) { c.marcha++; c.troca = F0.troca; c.espera = .45; if (gas > .6) { c.engates++; if (c.eu_ && c.limpo_ && !c.deriva) { c.chute = 0; c.chuta = lim(c.ax / TRANCO.forte, .4, 1.15) } } } else if (c.marcha > 0 && r < (segue ? 3400 * GI : desce) && em(c.marcha - 1) < 6000 * GI) { c.marcha--; c.troca = .09; c.espera = freio > .3 ? .28 : .4; c.trocou = -1 } }
  const alvo = max(em(c.marcha), LENTA + (c.queima ? gas * 3300 : c.marcha === 0 || c.re ? (c.re ? freio : gas) * F0.largada[0] * (1 - suave(0, F0.largada[1], abs(c.v))) : 0)); c.rpm += (min(alvo, CORTE + 150) - c.rpm) * (1 - exp(-dt * (c.troca > 0 ? 24 : 45)))
}

// ---- O SALTO (so onde ha relevo: e.saltos). Enquanto o chao cai mais devagar que a gravidade, o carro anda colado como sempre. Quando a pista despenca mais depressa, as rodas soltam.
// No ar nao ha pneu: a direcao e a velocidade ficam as da decolagem, so o ar segura e o giro do carro morre. As rodas livres sobem um pouco de giro.
// O POUSO depende de como o carro SAIU do chao: c.torto = angulo entre o bico e o caminho na decolagem.
// Saiu alinhado (menos de 10 graus): no ar o bico acaba de se acertar com o caminho e ele pousa reto, com a aderencia inteira. So a suspensao trabalha, para cima e para baixo (suspensao.js le c.pouso e c.pousos).
// Saiu de lado: as rodas de tras tocam o chao atravessadas. A traseira abre mais um pouco e segura menos por quase um segundo, na medida do angulo (c.grave, 0 a 1; c.tonto = quanto falta passar). Pouco torto o carro se acerta quase sozinho; muito torto, so com um toque de contraesterco.
// PESO NO AR: caindo a 9,8 como na vida real, um salto a 250 por hora dura quase um segundo e parece balao. O carro sobe com duas vezes isso, chega ao topo e despenca com tres e meia: perto de 0,8 s no ar, como no filme do Most Wanted que ele mandou. Os pesados (Challenger, GT500, N Vision) caem um pouco mais depressa que os leves (AE86, F1 LM)
// CARGA: a asa e o assoalho empurram o carro para baixo, cada vez mais com a velocidade. Carro de aerodinamica solta do chao mais tarde, sobe menos e cai antes; carro alto e sem asa voa mais. O Mustang, o R34 e o 180SX sao a regua (.4): neles nada muda
const prende = c => (F0.carga < .4 ? .4 * (F0.carga - .4) : F0.carga - .4) * SALTO.ar * (c.v / 68) ** 2 // quem nao tem asa voa so um pouco mais: a conta inteira erguia o Trueno a 2,4 m, o dobro da F40 (v66)
export const G_AR = 30
// O NARIZ sai no angulo da rampa e vai baixando ate casar com a pista onde o carro vai cair (ondeCai), um pouco mais baixo conforme o PESO DO MOTOR (mergulho): motor na frente cai de bico, motor no meio quase nivelado, motor atras mais nivelado ainda. Antes ele caia sozinho pelo peso do motor e passava do ponto: chegava ate 6 graus abaixo da pista, de bico. Soltar o gas ou frear no ar baixa mais um pouco.
// O POUSO TEM DOIS TEMPOS. 1) toca o eixo que esta mais baixo (quase sempre o da frente): ele engole a queda, os pneus dele ja mordem e o bico se acerta. 2) o carro gira em cima desse eixo e a outra ponta despenca: ai o carro inteiro assenta. Motor na frente: um decimo de segundo ou mais entre as duas pancadas. Motor central ou atras: quase juntas
export const SALTO = { sobe: 20, cai: 56, vira: [1.2, -1.8], pesado: .22, sai: .16, baixa: [.066, .096], ritmo: [.45, 1.8], bicudo: [.115, .15, .05], mira: 12, gas: .012, freio: .05, sobra: .06, gira: 30, forte: 16, vale: 14.2, perde: .115, chumbo: .20, afoga: .85, volta: 1.2, ar: 17 } // forca que puxa para baixo na subida e na descida (a queda vale quase 3 vezes a subida, v66: antes era 1,7 e o carro parecia boiar no topo); de que velocidade vertical ate qual uma vira a outra, em m/s: troca quase no topo; quanto o peso do carro mexe nisso; giro do nariz ao sair da rampa; quantos radianos ele chega abaixo da pista (motor atras, motor na frente) e com que pressa mira; quanto o gas e o freio mudam isso; quanto da queda sobra para a outra ponta e com que forca ela cai; que queda (m/s) vale pancada inteira; quanto da velocidade um pouso forte custa, e quanto a mais num carro de duas toneladas; quanto da forca do motor some na pancada e em quantos segundos ela volta; quanto a carga do ar vale a 245 por hora (m/s2)
export const POUSO = { torto: .18, cheio: .45, gira: 2.6, solta: .5, volta: 1.1, acerta: 5 } // de quantos radianos em diante conta; quantos a mais para o efeito inteiro; giro da traseira (rad/s); aderencia que some; quanto do efeito passa por segundo; quanto o carro pouco torto se acerta sozinho
function atravessa(c, volante) { const s = min(1, (abs(c.torto) - POUSO.torto) / POUSO.cheio) * suave(.05, .5, c.pouso), S = sign(c.torto)
  if (!c.deriva) { c.deriva = true; c.embalo = max(c.embalo, .6) } c.vira = volante; c.larga = 1 - suave(.06, .30, abs(volante)); c.dura = 0; /* vale o volante de agora: da para virar as rodas ainda no ar */ c.vivo = 1; c.lado = S; c.forte = max(c.forte, .8); c.tonto = 1; c.grave = s; c.r += S * POUSO.gira * s }
function chaoSobe(c) { const p = c.p, ca = cos(c.h), sa = sin(c.h), vx = ca * c.v - sa * c.vy, vz = sa * c.v + ca * c.vy; return (vx * p.tx + vz * p.tz) * p.rampa - (-vx * p.tz + vz * p.tx) * p.inc } // a quantos m/s o chao sobe embaixo do carro
// quanto o nariz pesa: 1,4 no GT500 e no R34, perto de 1,3 nos outros. Antes o carro de motor central voava nivelado e caia com as quatro rodas de uma vez, chapado: sem a frente bater primeiro, o salto nao tem peso. Quem voa menos tempo (asa) baixa o nariz mais depressa, quem voa mais baixa mais devagar: todos chegam ao chao com quase o mesmo mergulho
const noNariz = c => (F0.nariz || max(1.25 + (B / L - .39) * .3, 1 + (B / L - .49) * 5)) * (1 + prende(c) / SALTO.sobe)
// O SALTO CUSTA VELOCIDADE: no ar ninguem empurra, e na pancada o pneu e a mola comem embalo. Sai em dois goles, um por eixo, na medida da queda. Depois o motor ainda demora a empurrar de novo (c.afogado): o carro tem de se levantar da pancada
const cobra = (c, dt) => { if (!(c.deve > 0)) return; const V = hypot(c.v, c.vy), tira = min(c.deve, (c.deve * 16 + 4) * dt), f = max(0, 1 - tira / max(V, 1)); c.deve -= tira; c.v *= f; c.vy *= f }
// quanto o nariz chega abaixo da pista: B / L e a parte do peso que esta nas rodas da frente (930 .39, F40 .42, RX-7 .50, R34 .57, Delta .60). Salto mais longo mergulha mais, com teto de 4 graus
const mergulho = tempo => min(.105, mix(SALTO.baixa[0], SALTO.baixa[1], lim((B / L - .39) / .21, 0, 1)) * lim(tempo / .6, .75, 1.15)) // v66: de 4 a 6 graus. Ele: 'o natural e o carro cair de bico por causa do peso'
// ONDE ELE VAI CAIR: segue o voo ate achar a pista. Devolve (segundos que faltam, inclinacao da pista la)
const pesa = (vz, peso) => mix(SALTO.sobe, SALTO.cai * peso, suave(SALTO.vira[0], SALTO.vira[1], vz))
function ondeCai(e, c) { const N = e.N, p = c.p, anda_ = max(c.v, 8) / e.passo, peso = 1 + SALTO.pesado * (lim((MA - 950) / 1000, 0, 1.1) - .5), h = .04; let y = 0, vz = c.vz, t = 0, j = 0, alto = c.alto
  for (; t < 1.6; ) { vz -= (pesa(vz, peso) + prende(c)) * h; y += vz * h; t += h; const a = p.i + anda_ * t, i = Math.floor(a), f = a - i; j = ((i % N) + N) % N; const agora = c.alto + y - (mix(e.y[j], e.y[(j + 1) % N], f) - p.y); if (agora <= 0 && vz < 0) { t -= h * min(1, -agora / max(.001, alto - agora)); break } alto = agora }
  return [t, e.rampa[j]] }
function noAr(e, c, gas, volante, dt, freio = 0) {
  if (c.proa) cobra(c, dt)
  if (!c.proa) { const cam_ = c.vz / max(c.v, 12); const [falta, la] = ondeCai(e, c), quer = la - mergulho(c.noAr + falta) - SALTO.freio * freio + SALTO.gas * (gas - 1); c.bicov += ((quer - c.bico) / max(falta, .06) * mix(SALTO.ritmo[0], SALTO.ritmo[1], c.noAr / max(.02, c.noAr + falta)) /* pulinho de um quadro: 0 / 0 deixava o carro voando para sempre */ /* na subida o nariz quase nao mexe; na queda o motor puxa cada vez mais depressa */ - c.bicov) * (1 - exp(-dt * SALTO.mira)); c.bico = min(c.bico + c.bicov * dt, cam_ + .22) }
  const p0 = c.p, N = e.N, R0 = c.r; let vx = cos(c.h) * c.v - sin(c.h) * c.vy, vz = sin(c.h) * c.v + cos(c.h) * c.vy; const V = hypot(vx, vz), f = 1 - F0.ar[2] * V * dt / MA; vx *= f; vz *= f; c.x += vx * dt; c.z += vz * dt
  const reto = abs(c.torto) < POUSO.torto, b0 = -atan2(c.vy, max(c.v, 1)); c.r = R0 * exp(-dt * mix(9, 4, suave(POUSO.torto, .6, abs(c.torto)))); c.h = volta(c.h + c.r * dt - (reto ? b0 * (1 - exp(-dt * (c.proa > 0 ? 14 : 5))) : 0)); c.v = cos(c.h) * vx + sin(c.h) * vz; c.vy = -sin(c.h) * vx + cos(c.h) * vz
  c.ax += (0 - c.ax) * (1 - exp(-dt * 14)); c.ay += (0 - c.ay) * (1 - exp(-dt * 14)); c.merg += (0 - c.merg) * (1 - exp(-dt * 6)); c.rola += (0 - c.rola) * (1 - exp(-dt * 6)); c.mergv = c.rolav = 0; { const a = volante * (c.curso || 0); c.d += lim(a - c.d, -dt * 3, dt * 3) } // as rodas viram no ar, mas so valem quando tocam o chao
  for (let w = 0; w < 4; w++) { c.carga[w] = 0; c.desliza[w] = 0; c.ks[w] = 0; const livre = c.v / R * (1 + (w < 2 ? .09 * gas : 0)); c.om[w] += (livre - c.om[w]) * (1 - exp(-dt * 9)); c.gira[w] = (c.gira[w] + c.om[w] * dt) % (2 * PI) } cambio(c, gas, 0, dt); c.turbo += (gas - c.turbo) * (1 - exp(-dt * F0.turbo))
  let q = naPista(e, c.x, c.z, p0.i); if (bate(e, c, q, 0, 0, dt)) q = naPista(e, c.x, c.z, q.i); let di = q.i - p0.i; if (di > N / 2) di -= N; else if (di < -N / 2) di += N; c.percorrido += di * e.passo; c.p = q
  const chao = altoDaPista(q, q.q), sobe = chaoSobe(c), meio = L / 2; c.noAr += dt
  if (!c.proa) { const peso = 1 + SALTO.pesado * (lim((MA - 950) / 1000, 0, 1.1) - .5); c.vz -= (pesa(c.vz, peso) + prende(c)) * dt; c.y += c.vz * dt; c.alto = c.y - chao; const ponta = c.noAr > .12 ? meio * (c.bico - q.rampa) : 0 /* logo na saida a rampa ainda esta embaixo da traseira */
    if (c.alto <= 0 && c.vz > sobe) { c.y = chao; c.alto = 0 } // raspou a crista mas sobe mais depressa que ela: nao e pouso, senao perdia o impulso e o mesmo salto saia ora alto, ora baixo
    else if (c.alto <= abs(ponta)) { c.resto = 2 * abs(ponta); c.proa = c.antes = ponta <= 0 ? 1 : -1; const queda = max(0, sobe - c.vz - c.proa * meio * c.bicov); c.vq = SALTO.sobra * queda; if (c.noAr > .12) { c.pouso = min(1, queda / SALTO.forte); c.custo = SALTO.perde * (1 + SALTO.chumbo * lim((MA - 950) / 1000, 0, 1.1)) * min(.95, (queda / SALTO.vale) ** 1.3) * c.v + SALTO.bicudo[2] * c.v * suave(SALTO.bicudo[0], SALTO.bicudo[1], q.rampa - c.bico) /* freou no ar e bateu bicudo demais: paga mais 5% */; c.deve += .4 * c.custo; c.toques++ } } } // tocou o primeiro eixo
  if (c.proa) { c.vq += SALTO.gira * dt; c.resto = max(0, c.resto - c.vq * dt); c.alto = c.resto / 2; c.y = chao + c.alto; c.vz = sobe; c.bicov = 0; c.bico = q.rampa - c.proa * c.resto / L
    if (c.resto <= 0) { c.alto = 0; c.voa = false; c.proa = 0; c.y = chao; if (c.noAr > .12) { c.deve += .6 * c.custo; c.pousos++; c.afogado = c.pouso; c.voou = c.noAr; if (!reto) atravessa(c, volante); else if (c.deriva) { c.deriva = false; c.vivo = 0; c.angulo = 0; c.pausa = .5 } } for (let w = 0; w < 4; w++) c.om[w] = c.v / R } } // a outra ponta caiu: agora sao quatro rodas no chao
  return c
}
export const ALIVIO = { bico: .25, pneu: .25, dura: .45, some: 4.5 } // soltar o pe: quanto o giro cresce, quanto o pneu da frente segura a mais, por quantos segundos, e com que pressa passa
export function anda(e, c, { gas = 0, freio = 0, volante = 0, mao = 0 }, dt) {
  if (c.deve) cobra(c, dt)
  if (c.voa) return noAr(e, c, gas, volante, dt, freio)
  if (c.afogado) c.afogado = max(0, c.afogado - dt / SALTO.volta)
  asaAtiva(c, freio, dt); const n = max(1, Math.ceil(dt / .0024)), h = dt / n; c.batida *= exp(-dt * 5); c.raspa = max(0, c.raspa - dt * 5); c.agindo = ''
  const p0 = c.p, th = atan2(p0.tz, p0.tx), i0 = Math.floor(p0.i), N = e.N, rel0 = volta(c.h - th), ca = cos(rel0), sa = sin(rel0)
  // ladeira, inclinacao da curva e lombadas: mudam o empurrao e o peso
  const gt = -G * p0.rampa, gq = G * p0.inc, gx = gt * ca + gq * sa, gy = -gt * sa + gq * ca, vale = (e.rampa[(i0 + 4) % N] - e.rampa[(i0 - 4 + N) % N]) / (8 * e.passo), peso = lim(G + c.v * c.v * (vale + p0.k * p0.inc * sign(ca) * sign(ca)), 3, 18)
  for (let w = 0; w < 4; w++) pisoDe(e, c.piso[w], p0.i + (RX[w] * ca - RY[w] * sa) / e.passo, p0.q + RX[w] * sa + RY[w] * ca, c.molhado, c.v)
  if (c.cola) for (const ps of c.piso) ps.mu *= c.cola // so os parceiros: um pouco mais de aderencia para acompanhar voce. O seu carro nunca tem isso
  const nitro = c.nitro || 0, limpo = c.limpo_ = e.grip || 0; if (limpo) for (const ps of c.piso) ps.mu *= limpo
  // FREAR VIRANDO aponta o carro para dentro (so voce no volante): o freio da frente alivia e o pneu segura mais, na medida do volante e do pedal
  if (c.hp || c.agil) { const quer = c.hp && c.guia == null && !c.re && !c.deriva ? suave(.10, .42, abs(volante)) * suave(.1, .5, freio) * suave(7, 16, c.v) : 0; c.agil += (quer - c.agil) * (1 - exp(-dt * 16)); if (c.agil < .003) c.agil = 0; if (c.agil) for (const ps of c.piso) ps.mu *= 1 + HP.freia * (1 - .5 * c.molhado) * c.agil; c.sai = freio > .3 || c.raspa > .4 || c.voa ? 0 : max(0, c.sai - dt) }
  const mu = (c.piso[2].mu + c.piso[3].mu + c.piso[0].mu + c.piso[1].mu) / 4
  // re: com o carro parado, o freio vira marcha a re
  if (!c.re && freio > .1 && gas < .1 && !mao && c.v < .3) c.parado = (c.parado || 0) + dt; else c.parado = 0
  if (c.parado > .25) c.re = true; if (c.re && (gas > .1 || (freio < .05 && abs(c.v) < .3))) { if (c.v > -.4) c.re = false }
  // freio de mao + acelerador com o carro parado: segura a frente, solta a traseira e queima pneu
  if (c.hp) c.kf = e.k[(i0 + Math.round(max(0, c.v) * .3 / e.passo)) % N]; derrapa(c, gas, freio, volante, mao, mu, dt, limpo)
  // SOLTOU O PE NA ENTRADA DA CURVA (so na rodovia): o peso vai para a frente e o bico morde ate 25% mais. Vale por menos de meio segundo e so recarrega pisando de novo: e um toque, nao um jeito de andar
  if (limpo) { const tirou = gas < .2 && freio < .1 && mao < .3 && !c.deriva && c.folego > 0 && c.v > 24 && abs(volante) > .18; if (gas > .5) c.folego = min(ALIVIO.dura, c.folego + dt * 1.2); if (tirou) c.folego -= dt; c.alivio += ((tirou ? suave(.18, .4, abs(volante)) * suave(24, 32, c.v) : 0) - c.alivio) * (1 - exp(-dt * (tirou ? 18 : ALIVIO.some))) }
  const morde = limpo ? c.alivio : 0
  { const quer = c.molhado > .05 && !c.re && !c.deriva && c.v > 9 ? c.molhado * suave(SABAO.de[0], SABAO.de[1], abs(c.r * c.v) / (mu * G) / (limpo ? mix(1, 1.35, suave(28, 50, c.v)) : 1) /* em alta velocidade o ar aperta o carro no chao */) * (.45 + .55 * max(gas, freio)) * suave(9, 17, c.v) : 0; c.sabao = quer || c.sabao > .001 ? c.sabao + (quer - c.sabao) * (1 - exp(-dt * (quer > c.sabao ? SABAO.vem : SABAO.vai))) : 0 }
  c.queima = !c.re && !c.deriva && mao > .3 && gas > .25 && abs(c.v) < (c.queima ? 5 : 2.5); const queima = c.queima, puxa = mao > .3 && !queima
  const acel = (c.re ? freio : gas) * (1 - .55 * c.raspa * suave(12, 22, c.v)), para = queima ? 0 : c.re ? gas : freio; cambio(c, acel, para, dt); c.turbo += (acel * (F0.eletrico ? 1 : suave(1300, 2700, c.rpm)) - c.turbo) * (1 - exp(-dt * F0.turbo))
  for (let passo = 0; passo < n; passo++) {
    const v = c.v, va = max(abs(v), 4), v2 = v * abs(v)
    // volante: o maximo diminui com a velocidade, e se a traseira escapa as rodas da frente buscam o caminho sozinhas (caster), como num carro de verdade
    const beta = v > 3 ? atan2(c.vy - B * c.r, v) : 0, firme = limpo ? suave(16, 46, v) : 0, curso = min(.56, L * mu * G / (va * va) + (.072 + .06 * mu) * F0.folga * (1 - .58 * firme)), contra = sign(beta) * max(0, abs(beta) - .055) * .5
    c.curso = curso; c.vivo = c.deriva ? c.rumo_ && c.passa_ > 0 ? c.vivo + lim(1 - c.passa_ - c.vivo, -h * 8, h * 6) : min(1, c.vivo + h * 6) : max(0, c.vivo - h * 4); const nosPneus = c.deriva ? c.rumo_ ? c.passa_ : 0 : 1 // entra e sai do drift sem degrau
    // de lado, as rodas da frente apontam para onde o carro anda (contraesterco) e mais um pouco para onde o volante pede
    const normal = lim(volante * curso + contra, -.6, .6), alvo = c.deriva ? mix(lim(atan2(c.vy + A * c.r, max(v, 3)) + .12 * c.vira, -.68, .68), normal, c.rumo_ ? 1 - min(1, 2 * c.pega) * (1 - suave(.6, 1, c.larga) * suave(.24, .04, abs(beta))) : 0) : normal
    c.d += lim(alvo - c.d, -h * (c.deriva ? 9 : 5.5), h * (c.deriva ? 9 : 5.5))
    // ar: a asa em 12 graus aperta a traseira; em 30 aperta mais e ainda segura o carro
    const a12 = suave(0, 12, c.asa), a30 = suave(12, 30, c.asa), aperta = F0.asa ? [v * v * (.10 + .55 * a12 + .75 * a30) / 2, v * v * .12 / 2] : [v * v * F0.ar[0] / 2, v * v * F0.ar[1] / 2], ar = -v2 * (F0.asa ? .40 + .06 * a12 + .75 * a30 : F0.ar[2]) * (1 - .18 * nitro) // asa fixa: aperta e segura sempre igual
    // peso que muda de lado: freou vai para a frente, acelerou para tras, curva para fora
    const lon = MA * (.35 * c.ax + .65 * c.merg) * H / L / 2, lat = MA * (.35 * c.ay + .65 * c.rola) * H / (2 * T)
    // motor e ajudas eletronicas
    let m = 0; if (c.troca <= 0) { const cheio = torque(F0.eletrico ? c.rpm / (1 + .18 * nitro) : c.rpm) * (1 + .35 * nitro) * (limpo && F0.corrida || 1) * (.55 + .45 * c.turbo) * (1 - SALTO.afoga * suave(0, .8, c.afogado)) * acel, solto = F0.eletrico ? -260 * (1 - acel) * suave(150, 900, c.rpm) : -(22 + .011 * c.rpm) * (1 - acel) * suave(850, 1500, c.rpm); m = (cheio * c.tc + solto) * MARCHAS[c.marcha] * FINAL * .9; if (c.corte > 0) m = min(m, 0) } if (c.re) m = v > -5.5 ? -freio * MA * 1.06 : 0
    const torce = suave(.3, .6, abs(volante)), abusa = F0.solta_ && !c.re && !queima && !c.deriva ? F0.solta_[0] * suave(.72, .98, acel) * (1 - suave(F0.solta_[1] * .55, F0.solta_[1], v)) * (1 - .7 * c.molhado) * mix(.15 + .55 * suave(20, 12, v), 1, torce) : 0 // pe no fundo num carro forte de tracao traseira
    // perto do limite o pneu de tras cede antes do da frente: quanto mais rapido e mais volante, mais cedo o carro sai de traseira. Gas ou freio na curva ajudam a soltar
    const pede = abs(c.r * v) / (mu * G), aperto = !c.deriva && v > 8 ? suave(.45, .9, abs(volante)) * suave(.60, .92, pede) : 0, cede = limpo ? 1 : 1 - CEDE * aperto * (.6 + .4 * max(acel, para, suave(19, 27, v)))
    let fx = ar - (abs(v) > .2 ? sign(v) * .013 * MA * G : 0), fy = 0, mz = 0, patina = 0; const trasMais = c.deriva ? max(.94, F0.reparte) : F0.reparte
    for (let w = 0; w < 4; w++) {
      const f = w > 1, dir = w % 2 ? -1 : 1, ps = c.piso[w], fz = max(40, MA * peso * (f ? B : A) / L / 2 + aperta[f ? 1 : 0] + (f ? -lon : lon) - dir * lat * 2 * (f ? .57 : .43)); c.carga[w] = fz
      const d = f ? c.d : 0, cd = cos(d), sd = sin(d), ux = v - c.r * RY[w], uy = c.vy + c.r * RX[w], ul = ux * cd + uy * sd, ut = -ux * sd + uy * cd, base = max(abs(ul), 2.5)
      const m1 = ps.mu * (f ? F0.largo[2] * (1 + ALIVIO.pneu * morde) : F0.largo[0]) * (1.07 - .07 * fz / (MA * G / 4)) * (f ? 1 : cede) * (1 - (f ? SABAO.frente : SABAO.tras) * c.sabao), kp = ps.tipo === 'terra' ? .20 : .11, ap = ps.tipo === 'terra' ? .24 : f ? .150 : F0.largo[1] // pneu com muito peso rende um pouco menos por quilo
      const k = (c.om[w] * R - ul) / base, sx = k / kp, sy = ut / base / ap, s = hypot(sx, sy) + 1e-6, F = m1 * fz * pneu(s) / s, fl = F * sx, ff = -F * sy
      c.ks[w] = k; c.desliza[w] = s * suave(.6, 3, hypot(ul, ut) + abs(c.om[w] * R - ul)); if (k > patina && acel > .05) patina = k
      // giro da roda: motor empurra, freio segura, chao responde
      let tm = m * (queima ? (f ? 0 : 1) : puxa ? (f ? .4 : 0) : f ? 1 - trasMais : trasMais) / 2 - lim((60 + (f ? 0 : 200 * abusa)) * (c.om[w] - c.om[w ^ 1]), -350 - (f ? 0 : 2600 * abusa), 350 + (f ? 0 : 2600 * abusa)) * (puxa && !f ? 0 : 1) - (queima || puxa || c.deriva ? 0 : F0.liga * lim(18 * (c.om[w] - c.om[w ^ 2]), -200, 200)), tb = F0.freio * ((queima && f ? 4000 : puxa && !f ? 2600 : 0) + para * (f ? 1980 : 1010) * c.abs[w] * (1 - (f ? .55 : .40) * c.agil))
      if (para > .05 && k < -.15 && abs(ul) > 2) { c.abs[w] = max(.10, c.abs[w] - h * 16); if (f) c.agindo ||= 'abs' } else c.abs[w] = min(1, c.abs[w] + h * 6)
      const inercia = IR + (c.troca > 0 || para > .1 ? 0 : .10 * (MARCHAS[c.marcha] * FINAL) ** 2 / 4) + h * R * R * 2.6 * m1 * fz / kp / base / (1 + s * s); let o = c.om[w] + h * (tm - R * fl) / inercia; const seg = h * tb / inercia; o = abs(o) <= seg ? 0 : o - sign(o) * seg
      if (c.deriva && !f) o = c.om[w] + ((puxa ? 0 : (ul + base * (.02 + .40 * acel) * (1 - nosPneus) * (c.rumo_ ? c.pega : 1)) / R) - c.om[w]) * (1 - exp(-h * (puxa ? 9 : 14))) // de lado a roda de tras gira em falso conforme o pe; no freio de mao ela trava
      c.om[w] = o; c.gira[w] = (c.gira[w] + o * h) % (2 * PI)
      const agua = ps.poca * lim(ul, -30, 30) * 16, X = fl * cd - ff * sd - agua - (ps.tipo === 'terra' ? lim(ul, -8, 8) * 28 : 0), Y = fl * sd + ff * cd; fx += X; fy += Y; mz += RX[w] * Y - RY[w] * X; if (ps.fora) fx -= .012 * fz * lim(v, -1, 1)
    }
    if (c.vivo > 0) { const [dx, dy, giro] = forcasDoDrift(c, mu, acel, para, mao, gx, gy, limpo); fx = mix(fx, MA * dx, c.vivo); fy = mix(fy, MA * dy, c.vivo); mz = mix(mz, IZ * giro, c.vivo) }
    if (c.sai > 0) { const F = MA * HP.sai[2] * suave(0, .25, c.sai) * suave(HP.sai[1], HP.sai[1] - .2, c.sai) * acel * (1 - .4 * nitro) * folga(c) * suave(c.v0 * .96, c.v0 * .86, hypot(v, c.vy)) /* devolve parte do que a curva custou, nunca mais do que isso */, V = hypot(v, c.vy) + .1; fx += F * v / V; fy += F * c.vy / V } /* para onde o carro anda, nao para onde o bico aponta: senao ele puxa de volta para dentro da curva */ // o estilingue da saida: so empurra se ha pista na frente
    if (abusa > 0) mz += IZ * 8 * abusa * (1 - torce) * (v * tan(c.d) / L - c.r) // patinando em linha reta ele solta fumaca, mas nao rebola
    if (firme > 0 && nosPneus > 0 && !puxa) mz += nosPneus * IZ * 11 * firme * (.96 * mu * G / va * (1 + ALIVIO.bico * morde) * lim(c.d / curso, -1, 1) - c.r) // rodovia: em alta velocidade o carro gira na medida do volante, sem passar do ponto e sem ficar balancando
    if (!queima && !c.deriva) { // tracao: segura a patinada aos poucos, sem cortar e soltar. Volante virado = deixa patinar mais
      const deixa = mix(F0.solta, .30, suave(.3, .8, abs(volante)) * suave(6, 9, v)) * (1 - .3 * c.molhado) + .5 * abusa * (.5 + .5 * suave(.15, .5, abs(volante))), quer = lim(1 - (patina - deixa) * 6, .12, 1); c.tc += (quer - c.tc) * (1 - exp(-h * 14)); if (patina > deixa + .1) c.agindo ||= 'tc' } else c.tc = min(1, c.tc + h * 3.5)
    if (c.chute < 1 && !c.deriva) fx += MA * tranco(c); const ax = fx / MA, ay = fy / MA; c.ayr = ay; c.ax += (ax - c.ax) * (1 - exp(-h * 22)); c.ay += (ay - c.ay) * (1 - exp(-h * 22))
    // carroceria na suspensao: balanca e assenta, nao pula para o lugar
    c.rolav += h * (150 * (c.ay - c.rola) - 12.5 * c.rolav); c.rola += h * c.rolav; c.mergv += h * (130 * (c.ax - c.merg) - 12 * c.mergv); c.merg += h * c.mergv
    const nv = v + h * (ax + gx + c.r * c.vy), nvy = c.vy + h * (ay + gy - c.r * v); c.r += h * mz / IZ; c.v = nv; c.vy = nvy
    if (abs(c.v) < .35 && acel < .05 && !queima) { const q = exp(-h * 25); c.v *= q; c.vy *= q; c.r *= q; c.om.fill(c.v / R) } // parado: o cambio segura na ladeira
    const mh = c.h + c.r * h / 2, lado = c.vy - c.r * CG; c.x += (cos(mh) * c.v - sin(mh) * lado) * h; c.z += (sin(mh) * c.v + cos(mh) * lado) * h; c.h = volta(c.h + c.r * h)
  }
  let q = naPista(e, c.x, c.z, p0.i); if (bate(e, c, q, volante, acel, dt)) q = naPista(e, c.x, c.z, q.i)
  let di = q.i - p0.i; if (di > N / 2) di -= N; else if (di < -N / 2) di += N; c.percorrido += di * e.passo; c.p = q
  if (e.saltos?.length) { const antes = c.vz, sobe = chaoSobe(c); if (antes !== null && c.v > 30 && antes - (G_AR + prende(c)) * dt > sobe) { c.voa = true; c.bico = p0.rampa; c.bicov = -SALTO.sai * noNariz(c) * min(1.8, 68 / c.v); c.proa = 0; c.torto = -atan2(c.vy, c.v); c.noAr = 0; c.custo = 0; c.y = altoDaPista(q, q.q); c.vz = antes; c.alto = 0 } else c.vz = sobe }
  return c
}
// GUARD-RAIL. A lataria escorrega nele: perde so a velocidade que ia contra a parede, quase sem atrito, e o carro vai se alinhando com ela.
// Nada de quicar nem de grudar: quem esterca para fora descola, e de frente para a parede o bico gira para o lado da pista.
const QUINAS = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
function bate(e, c, p, volante, acel, dt) {
  c.ajeita = max(0, (c.ajeita || 0) - dt); if (min(p.dir - p.q, p.q + p.esq) > 5) return false
  const f = [cos(c.h), sin(c.h)], l = [-f[1], f[0]], N = e.N, le = (v, i) => { const a = floor(i), o = i - a; return mix(v[(a % N + N) % N], v[((a + 1) % N + N) % N], o) }; let fundo = -9, nx = 0, nz = 0, s = 0; const toca = []
  for (const [a, b] of QUINAS) { const lx = a * F0.quina[0], ly = b * F0.quina[1], ox = f[0] * lx + l[0] * ly, oz = f[1] * lx + l[1] * ly, ao = ox * p.tx + oz * p.tz, q = p.q - ox * p.tz + oz * p.tx - p.k * ao * ao / 2, i = p.i + ao / e.passo, S = q > 0 ? 1 : -1, W = S > 0 ? e.dir : e.esq, dentro = S * q - le(W, i); if (dentro <= fundo && dentro <= -.08) continue
    const abre = (le(W, i + 2) - le(W, i - 2)) / (4 * e.passo), n = hypot(1, abre), ax = (-p.tz * S - p.tx * abre) / n, az = (p.tx * S - p.tz * abre) / n; if (dentro > -.08) toca.push([ox, oz, ax, az]); if (dentro > fundo) { fundo = dentro; nx = ax; nz = az; s = S } } // a 8 cm ja conta como encostado: assim o contato nao liga e desliga
  let vx = f[0] * c.v + l[0] * c.vy, vz = f[1] * c.v + l[1] * c.vy; const V0 = hypot(vx, vz); if (!toca.length && !(c.ajeita > 0 && fundo > -1.6 && V0 < 7)) return false
  // rumo da parede no sentido da pista (ou no contrario, se o carro ja vem virado). bico > 0: apontado para a parede
  let tx = -nz * s, tz = nx * s, vai = 1; if (tx * p.tx + tz * p.tz < 0) { tx = -tx; tz = -tz } if (f[0] * tx + f[1] * tz < -.55) { tx = -tx; tz = -tz; vai = -1 }
  const S = s * vai, bico = S * atan2(tx * f[1] - tz * f[0], tx * f[0] + tz * f[1])
  if (toca.length) { if (fundo > 0) { const sai = fundo > .12 ? fundo - .06 : fundo * .5; c.x -= nx * sai; c.z -= nz * sai } if (vx * nx + vz * nz > -.12) c.raspa = 1; if (bico > .3) c.ajeita = 1.2
    // pancada: a quina que bateu gira o carro (de frente, nao: ele so para). Encostada leve: so tira a velocidade que ia contra a parede, sem mexer no giro (era isso que piscava)
    const gira = 1 - suave(.6, 1.1, bico); for (const [ox, oz, ax, az] of toca) { const vn = (vx - oz * c.r) * ax + (vz + ox * c.r) * az; if (vn > 1.2) { const u = -az, w = ax, vt = vx * u + vz * w, on = (ox * az - oz * ax) * gira, j = vn / (1 / MA + on * on / IZ); vx -= j * ax / MA; vz -= j * az / MA; c.r -= j * on / IZ; const at = sign(vt) * min(.10 * j / MA, abs(vt)); vx -= at * u; vz -= at * w; c.batida = max(c.batida, min(1, vn / 11)) } }
    const vn = vx * nx + vz * nz, foge = max(0, -S * volante), quer = -.9 * suave(.1, .5, foge); if (vn > quer) { const m = max(vn, 0), d = (quer - min(vn, 0)) * (1 - exp(-dt * 8)) - m; vx += d * nx; vz += d * nz } } // volante para longe da parede: descola
  // o carro acompanha a parede: gira junto com a curva dela e, se o bico aponta para dentro, vira para o lado da pista
  const V = hypot(vx, vz), gira = vai * V * p.k - S * min(2.8, 2.8 * max(0, bico) + (V < 4 ? .5 * suave(.05, .3, bico) : 0)); if ((acel > .05 || V > 2) && S * (c.r - gira) > 0) c.r += (gira - c.r) * (1 - exp(-dt * 14)) * suave(-.12, .03, bico)
  if (toca.length && V > 14) { const raspa = min(V, 45) * .10 * dt; vx -= vx / V * raspa; vz -= vz / V * raspa } // raspar custa embalo: depressa demais para a curva, ele perde velocidade ate conseguir sair
  c.v = vx * f[0] + vz * f[1]; c.vy = vx * l[0] + vz * l[1]; return toca.length > 0
}
export const anguloDaRoda = c => c.d * 180 / PI

// ---------- PILOTO AUTOMATICO ----------
// Escolhe a velocidade de cada curva e, de tras para a frente, onde tirar o pe. O volante mira a curva que vem, porque o carro demora a responder.
// c.guia (so para quem o jogo dirige): o angulo de derrapagem que a partitura pede agora. Com ninguem ao volante, ele vale no lugar do que o volante pediria.
const planos = new WeakMap()
function plano(e, mol, ritmo) {
  if (!planos.has(e)) planos.set(e, {}); const guarda = planos.get(e), chave = [F0.id, Math.round(mol * 12), ritmo].join(); if (guarda[chave]) return guarda[chave]
  const N = e.N, mu = segura(mol), v = new Float32Array(N), P = e.passo; for (let i = 0; i < N; i++) v[i] = min(mix(38, 35, mol), sqrt(mu * G * ritmo / max(abs(e.k[i]), .0004)))
  for (let i = 2 * N; i-- > 0;) { const a = i % N, b = (i + 1) % N; v[a] = min(v[a], sqrt(v[b] * v[b] + 2 * mu * 3.4 * P)) } return guarda[chave] = v
}
export function piloto(e, c, ritmo = mix(.74, .68, c.molhado), ensaio = null) {
  if (ensaio) return ensaiado(e, c, ensaio); c.guia = null
  const N = e.N, V = plano(e, c.molhado, ritmo), v = max(c.v, 0), mu = segura(c.molhado), le = (a, s) => { const i = c.p.i + s / e.passo, f = floor(i), o = i - f, n = ((f % N) + N) % N; return mix(a[n], a[(n + 1) % N], o) }
  const u = max(hypot(c.v, c.vy), 6), sobra = v - le(V, 3 + v * .25), torto = volta(c.h + (v > 3 ? atan2(c.vy, v) : 0) - atan2(c.p.tz, c.p.tx)), kv = le(e.k, v * (c.deriva ? .34 : .20)), kd = le(e.k, v * .75), w = 1.25
  const k = kv + w * w / (u * u) * lim(-c.p.q, -2.5, 2.5) - 1.9 * w / u * sin(torto), a = lim(k * u * u / (mu * G), -1.05, 1.05)
  if (c.deriva) { const b = -atan2(c.vy, max(v, 1)), quer = (a / ACERTO.AGARRA / doPe(c.pe) - (1 - ACERTO.DIRETO) * lim(PEGA * b, -1, 1)) / ACERTO.DIRETO; return { gas: lim(.52 - sobra * .22, 0, 1), freio: sobra > 5 ? .3 : 0, volante: lim(sign(quer) * abs(quer) ** (1 / .85), -1, 1), mao: 0 } }
  if (abs(kd) > .0075 && v > 11 && sobra < 5) return { gas: .7, freio: 0, volante: sign(kd) * .75, mao: 1 }
  return { gas: sobra > 0 ? 0 : lim(.35 - sobra * .4, 0, 1), freio: sobra > 1.5 ? lim((sobra - 1) * .16, 0, 1) : 0, volante: lim(k * (L + F0.abre * v * v) / (c.curso || .5), -1, 1), mao: 0 }
}
// O mesmo volante, seguindo um ensaio: v(m) = velocidade daqui a m metros, angulo(m) = derrapagem daqui a m metros, q = faixa.
// O pe sai da conta das forcas (quanto falta acelerar, menos o que a derrapagem e o ar roubam), entao cada carro acerta a velocidade com o motor que tem.
// curva e cruza (so na rodovia): a curvatura do tracado de corrida daqui a m metros, e quanto ele atravessa a pista
const AMORTECE = .28 // segura o balanco da traseira em alta velocidade
const DOSA = .7 // de lado, abriu mais do que queria: quanto do gas ele tira para a curva fechar
const T_MAO = .4 // o piloto do jogo da um toque leve no freio de mao: ele ja chega na velocidade certa e nao precisa dele para frear
const PULSO = .28 // rodovia: um toque no freio de mao solta a traseira, e dali em diante e so acelerador e volante
function ensaiado(e, c, { v: quer, angulo, q, w = 1.25, curva, cruza = 0, soPe = false, peFora = false }) {
  const N = e.N, v = max(c.v, 0), mu = segura(c.molhado) * (c.cola || 1) * (e.grip || 1), mg = mu * G, u = max(hypot(c.v, c.vy), 6), V = hypot(v, c.vy), le = (a, s) => { const i = c.p.i + s / e.passo, f = floor(i), o = i - f, n = ((f % N) + N) % N; return mix(a[n], a[(n + 1) % N], o) }
  const erro_ = e.grip && c.deriva ? 5 : 2.5 /* de lado na rodovia, longe da linha ele vira mais o volante */, torto = volta(c.h + (v > 3 ? atan2(c.vy, v) : 0) - atan2(c.p.tz, c.p.tx) - atan(cruza)), k = (curva ? curva(v * (c.deriva ? .34 : .20)) : le(e.k, v * (c.deriva ? .34 : .20))) + w * w / (u * u) * lim(q - c.p.q, -erro_, erro_) - 1.9 * w / u * sin(torto), a = lim(k * u * u / mg, -1.05, 1.05)
  c.guia = angulo(u * .5); const acelera = lim((quer(1 + V * (curva ? .42 : .55)) - V) / (curva ? .42 : .55), curva ? -15 : -9, 12), b = -atan2(c.vy, max(v, 1)), ladeira = -G * c.p.rampa, ar = F0.ar[2] * V * V / MA
  if (c.deriva) { const pega_ = e.grip ? pegaDeLado(abs(b)) : 1, raspa_ = e.grip ? pega_ * raspaDeLado(abs(b), V) : 1, empurra = FORCA * mu / F0.adere[0], sb = abs(sin(b)), falta = acelera + PERDE * mg * sb * raspa_ + .3 + ar - ladeira, tem = max(1.2, (e.grip ? min(empurra * pega_, F0.forca / max(V, 2)) : empurra) * max(c.turbo, .4) * cos(b) - ACERTO.ARRASTA * mg * sb * raspa_), pede = ((e.grip ? lim(k * u * u / (mg * pega_), -1.05, 1.05) : a) / ACERTO.AGARRA / doPe(c.pe) - (1 - ACERTO.DIRETO) * lim(PEGA * b, -1, 1)) / ACERTO.DIRETO
    const abriu = e.grip ? suave(.8, 4, sign(b || 1) * (q - c.p.q)) : 0 /* rodovia: abriu mais do que queria? alivia o gas, que de lado e o que fecha a curva. A linha se dosa no pe */
    return { gas: lim(falta / tem, 0, 1) * (1 - DOSA * abriu) * (peFora ? 1 - suave(.84, 1.0, abs(pede)) : 1) /* volante no fim: quem fecha a curva e o pe */, freio: peFora ? 0 : falta < -.5 ? lim(-falta / (.72 * mg), 0, .5) : 0, volante: lim(sign(pede) * abs(pede) ** (1 / .85), -1, 1), mao: e.grip && !peFora && c.dura < PULSO && abs(c.guia) > .1 ? T_MAO : 0 } }
  const lado_ = abs(c.guia) > .10 && v > 8.5 && c.pausa <= 0; if (lado_ && !peFora) return { gas: .7, freio: 0, volante: sign(c.guia) * .75, mao: e.grip ? T_MAO : 1 }
  const reduz = MARCHAS[c.marcha] * FINAL * .9 / R / MA, motor = max(.5, torque(c.rpm) * (e.grip && F0.corrida || 1) * (.55 + .45 * max(c.turbo, .5)) * reduz), segura_ = F0.eletrico ? 260 * reduz * suave(150, 900, c.rpm) : (22 + .011 * c.rpm) * reduz, falta = acelera + .013 * G + ar - ladeira, trava = 5980 * F0.freio / R / MA
  // na rodovia o piloto tem mao firme: o pneu de corrida abre menos a curva, e o que sobrar de desvio ele corrige aos poucos (c.sobra)
  // sobrou pouca velocidade: so tira o pe. Freio so quando tirar o pe nao basta, e ai de verdade, ate caber na curva
  if (curva) { if (lado_) return { gas: 0, freio: 0, volante: lim((k * (L + F0.abre / e.grip * v * v) + AMORTECE * (k * v - c.r)) / (c.curso || .5) + (c.sobra || 0) + sign(c.guia) * .12, -1, 1), mao: 0 } /* curva aberta: so tira o pe, com um pouco mais de volante, e a traseira sai sozinha */; const muito = -falta - segura_; c.freia_ = !soPe && muito > (c.freia_ ? .4 : 4); c.sobra = lim((c.sobra || 0) * .998 + lim(q - c.p.q, -1.5, 1.5) * .00055, -.10, .10); return { gas: lim((falta + segura_) / (motor + segura_), 0, 1), freio: c.freia_ ? lim((-falta - segura_) / trava, 0, 1) : 0, volante: lim((k * (L + F0.abre / e.grip * v * v) + AMORTECE * (k * v - c.r)) / (c.curso || .5) + c.sobra, -1, 1), mao: 0 } }
  return { gas: lim((falta + segura_) / (motor + segura_), 0, 1), freio: falta < -segura_ - .1 ? lim((-falta - segura_) / trava, 0, 1) : 0, volante: lim(k * (L + F0.abre * v * v) / (c.curso || .5), -1, 1), mao: 0 }
}
export const massaDe = id => FICHAS[id].massa
