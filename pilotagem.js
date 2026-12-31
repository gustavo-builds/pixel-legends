// Aqui sao so duas coisas, e nenhuma tem interruptor:
//  1) o CAMINHO: por onde o carro vai. Obedece ao volante na hora, ate o teto do pneu
//  2) o CORPO: para onde o bico aponta. Agarrado, quase igual ao caminho; de lado, abre. Uma mola que nao passa do ponto
// Como a velocidade e guardada como caminho + angulo, o carro nunca perde embalo sem motivo nem anda para onde nao aponta.
import { escapou, foge } from './pulo.js'
const { abs, min, max, exp, sign, atan2, hypot, sin, cos, tan, PI } = Math, G = 9.81, lim = (x, a, b) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, perto = (dt, w) => 1 - exp(-dt * w)
// O QUE DA PARA MEXER no campo de testes. 1 = o meu acerto. resposta: pressa do volante; curva: quanto ele fecha; angulo: quanto a traseira abre; solta: facilidade de sair de lado; embalo: quanto o drift guarda de velocidade; trilho: quanto a pista guia o carro de lado; motor: forca
export const JEITOS = { equilibrado: { nome: 'Equilibrado', resposta: 1, curva: 1, angulo: 1, solta: 1, embalo: 1, trilho: 1, motor: 1 }, firme: { nome: 'Firme', resposta: 1.25, curva: 1.12, angulo: .75, solta: .7, embalo: 1, trilho: 1, motor: 1.05 }, solto: { nome: 'Solto', resposta: .9, curva: 1.05, angulo: 1.3, solta: 1.4, embalo: 1.25, trilho: 1, motor: 1 } }
export const MAO = { ...JEITOS.equilibrado }; delete MAO.nome
export const PIL = {
  vira: [12, 8], corpo: [11, 6], alvo: 11, // pressa do caminho e do corpo, [agarrado, de lado]; pressa do alvo do angulo (nada pula)
  pneu: [1.18, 1.5], raio: 6.5, // teto da curva em vezes o pneu, [devagar, depressa: o ar aperta o carro no chao]; curva mais fechada parado (m)
  lado: 1.2, fecha: 1.14, abre: .96, cabe: 1.4, // de lado a curva fecha mais; sem gas fecha ainda mais, com gas abre: a linha se dosa no pe. cabe: quanto a mais ele acha para caber numa curva apertada
  angulo: [.76, .50], nariz: .055, mais: .10, // angulo maximo (rad) devagar e depressa; o bico um pouco para dentro mesmo agarrado; a mais com o freio de mao puxado
  mola: { hz: 2.8, segura: .95, rola: .058, arfa: .040 } /* a carroceria: deita e assenta de uma vez, sem balancar */,
  trilho: .85, faixa: [-.50, .50], puxa: 1.7, cruza: .115, // forca; onde voce anda na largura da pista (-1 fora, 1 dentro); pressa de acertar o rumo; angulo maximo com que ele troca de faixa (rad)
  custa: .50, vira_: .07, freio: 1.45, mao: .22, tracao: .74 // o drift come velocidade na medida do angulo; virar custa pouco; freios; quanto do pneu a arrancada usa
}
// O pulo escolhido no menu continua mandando no formato do pouso (quanto passa do lugar); aqui so muda quanto afunda e com que pressa volta.
export const FIRME = { de: 1.35, ate: 2.0, rola: .60, arfa: .65, hz: 3.3, fundo: .62, desce: 1.25, volta: 1.35 } // hz de fabrica em que comeca e em que e esportivo inteiro; o que sobra do deitar e do mergulho; mola nova; o que sobra do afundar; pressa de descer e de voltar
export function molaDoSeu(M) {
  const e = suave(FIRME.de, FIRME.ate, M.hz), cai = M.cai && [M.cai[0] * mix(1, FIRME.fundo, e), M.cai[1] * mix(1, FIRME.desce, e), M.cai[2], M.cai[3] * mix(1, FIRME.volta, e), M.cai[4]]
  return { ...M, ...PIL.mola, hz: mix(PIL.mola.hz, FIRME.hz, e), rola: PIL.mola.rola * mix(1, FIRME.rola, e), arfa: PIL.mola.arfa * mix(1, FIRME.arfa, e), ...(cai ? { cai } : {}), esporte: e }
}
// Agora ele tem dois jeitos, e a passagem de um para o outro e lisa:
//  RETO ou DEVAGAR: segura, na medida de RETO (o pedal vale 1,45: ele para em umas 2,5 vezes a distancia), e o motor nao empurra, porque a roda de tras esta travada. Parou, fica parado, na ladeira tambem.
//  DE LADO, andando (volante virado ou traseira ja solta): os numeros de sempre (PIL.mao e .55 do motor), para nao matar a derrapada. Segurou mais que uns 2 segundos, ele vai virando freio ate parar.
export const PUXADO = { reto: .55, volante: [.08, .22], solta: [.08, .22], anda: [3.5, 8], cansa: [1.6, 3.0] } // forca (vezes o pneu); volante e angulo (rad) em que comeca e em que e derrapada inteira; velocidade (m/s) idem; segundos segurando ate virar so freio
const derrapando = (c, a, b, V) => max(suave(PUXADO.volante[0], PUXADO.volante[1], a), suave(PUXADO.solta[0], PUXADO.solta[1], abs(b))) * suave(PUXADO.anda[0], PUXADO.anda[1], V) * (1 - suave(PUXADO.cansa[0], PUXADO.cansa[1], c.maoT))
export function dirige(c, { gas, freio, volante, mao }, dt, { F0, R, A, mu, gx, frente = 0, via = null }) {
  const V = hypot(c.v, c.vy), seg = mu * G, puxa = mao > .3, re = c.re || c.v < -.3, nitro = c.nitro || 0
  if (c.pousos !== c.pousou_) { if (c.pousos > c.pousou_) escapou(c, volante); else c.fuga = null; c.pousou_ = c.pousos; c.db = 0; if (c.tonto > .5) c.solta = max(c.solta, .3 + .5 * c.grave); c.tonto = 0 } // caiu do salto atravessado: sai de lado, na medida do angulo
  c.vira += (volante - c.vira) * perto(dt, 22 * MAO.resposta); const s = c.vira, a = abs(s), [fuga, raspa] = re ? [0, 0] : foge(c, volante, dt) // fuga: a traseira que escapou no pouso (pulo.js)
  c.maoT = puxa ? (c.maoT || 0) + dt : 0
  if (c.pir || (puxa && !re && a > GIRA.volante && c.maoT > GIRA.segura && V > 2 && V < GIRA.ate)) return pirueta(c, gas, freio, s, a, puxa, dt, F0, R, seg, nitro)
  let b = V > 1.5 && !re ? lim(-atan2(c.vy, max(c.v, .5)), -1.1, 1.1) : 0, w = c.r - c.db // w = o giro do CAMINHO; o que a mureta mexeu no giro cai aqui
  // QUANTO ESTA SOLTO. Freio de mao solta depressa; freio de pe segurado com o volante virado solta tambem; tirar o pe no fim do volante solta devagar. Um toque curto nao engata: so mexe o corpo
  const anda = suave(6, 11, V) * (re ? 0 : 1), guia = via && via.k * s > 0 ? c.guia_ || 0 : 0, pega = suave(mix(.20, .06, guia), mix(.48, .22, guia), a), M = MAO.solta, molhado = c.molhado || 0
  let quer = 0, vem = 0; const pede = (q, r) => { if (q > quer) quer = q; if (q > c.solta) vem = max(vem, r) }
  if (puxa) pede(.35 + .65 * suave(.05, .25, a), 7 * M); if (freio > .3) pede(.9 * suave(.42, .75, a) * suave(.3, .7, freio), 2.4 * M)
  if (gas < .15) pede(.75 * suave(.72, .95, a) * suave(24, 36, V), 1.3 * M * mix(.7, 1.3, F0.pendulo ?? .5)); else pede(.7 * suave(.86, .98, a) * suave(24, 13, V) * suave(.8, 1, gas) * (F0.reparte ?? 1), 1.6 * M)
  if (molhado > .05) pede(.6 * molhado * suave(.8, 1, a) * suave(14, 24, V), 1.6)
  const fica = pega * suave(.28, .6, c.solta); if (fica > quer) quer = fica // depois que saiu, volante e gas seguram. Endireitou, ele fecha
  quer *= anda; c.solta += (quer - c.solta) * perto(dt, quer > c.solta ? vem || 3 : a < .1 ? 4.2 : 2.6); if (c.solta < .004) c.solta = 0; const D = c.solta
  // CAMINHO
  const rapido = suave(16, 58, V), pneu = seg * mix(PIL.pneu[0], PIL.pneu[1], rapido) * MAO.curva; c.pe += (gas - c.pe) * perto(dt, 7)
  let teto = pneu * mix(1, PIL.lado * mix(PIL.fecha, PIL.abre, c.pe), D) * (1 - raspa * (c.fuga?.falta || 0)); const precisa = frente * s > 0 ? 1.18 * abs(frente) * V * V : 0; teto = max(teto, min(precisa, teto * PIL.cabe) * D) // vira para dentro de uma curva apertada, de lado: ele cabe. So aumenta o curso, nunca vira sozinho
  const cheio = V < .3 ? 0 : 1 / hypot(PIL.raio / V, V / teto), ang = mix(PIL.angulo[0], PIL.angulo[1], suave(16, 66, V)) * MAO.angulo * mix(.88, 1.10, F0.pendulo ?? .5), leva = mix(s, .8 * s + .2 * lim(b / ang, -1, 1), D)
  let querW = leva * cheio * (re ? -1 : 1) * (1 - .25 * min(1, freio) * (1 - D))
  { const T = PIL.trilho * MAO.trilho, dentro = via && !re && via.k * s > 0, vale = dentro && T > .36 ? min(1, T) * suave(.25, .6, D) * suave(.06, .20, a) * suave(.15, .5, c.pe) * suave(.0012, .0035, abs(via.k)) : 0; c.guia_ = (c.guia_ || 0) + (vale - (c.guia_ || 0)) * perto(dt, vale > (c.guia_ || 0) ? 5 : 7)
    if (c.guia_ > .003 && dentro) { const faixa = sign(via.k) * via.meia * mix(PIL.faixa[0], PIL.faixa[1], suave(.15, 1, a)), d = via.h + lim((faixa - via.q) * .034, -PIL.cruza, PIL.cruza) - (c.h - b), torto = atan2(sin(d), cos(d)), max_ = max(teto, seg * 1.25 * PIL.cabe) / max(V, 6); querW = mix(querW, lim(V * via.k / max(.4, 1 - via.q * via.k) + PIL.puxa * torto, -max_, max_), c.guia_) } }
  w += (querW - w) * perto(dt, mix(PIL.vira[0], PIL.vira[1], D) * MAO.resposta)
  // CORPO
  let abre = s * ang * mix(.70, 1, c.pe); if (guia > .003) { const kk = abs(via.k), bot = sign(s) * (.34 + .15 * suave(.004, .020, kk)) * MAO.angulo * mix(.94, 1.06, F0.pendulo ?? .5) * mix(.80, 1.16, a) * mix(.85, 1, c.pe); abre = mix(abre, bot, guia * .8) } // no trilho o angulo e o que os bots usam: quanto mais fechada a curva, mais de lado (20 a 32 graus). O volante ainda abre ou fecha um pouco
  const alvo = re ? 0 : s * PIL.nariz * suave(8, 30, V) * (1 - D) + D * (abre + s * (puxa ? PIL.mais : 0)) + fuga; c.alvo += (alvo - c.alvo) * perto(dt, PIL.alvo); const k = mix(PIL.corpo[0], PIL.corpo[1] * MAO.resposta ** .5, D); c.db += dt * (k * k * (c.alvo - b) - 2 * k * c.db); if (re || V < 1.5) c.db = 0; const nb = lim(b + c.db * dt, -1.1, 1.1)
  // VELOCIDADE. O motor e o de cada carro
  const forca = F0.forca * MAO.motor * (1 + .45 * nitro), empurra = min(PIL.tracao * seg, forca / max(V, 4)) * (1 - .55 * c.raspa * suave(12, 22, V)) * (1 - .8 * (c.afogado || 0))
  let ac = gx * (re ? -1 : 1) - F0.ar[2] * V * V / F0.massa * (1 - .2 * nitro) - (V > .2 ? .12 : 0)
  const lado_ = puxa ? derrapando(c, a, nb, V) : 0, segura = puxa ? mix(PUXADO.reto, PIL.mao, lado_) * seg : 0 // o freio de mao: freio de verdade reto ou devagar, o de sempre na derrapada
  if (re) ac += puxa ? -max(segura, c.re ? gas * 9 : 6) : (c.re ? (V < 7 ? freio * 5 : 0) - gas * 9 : -6)
  else { ac += gas * empurra * cos(nb) * (puxa ? .55 * lado_ : 1) - (1 - gas) * .9 * suave(1, 8, V) - PIL.vira_ * abs(w * V) * suave(20, 45, V) - PIL.custa / MAO.embalo * seg * abs(sin(nb)) * suave(.06, .30, abs(nb)) - segura; if (freio > 0) ac -= freio * PIL.freio * seg * (1 - .35 * D) }
  let W = V + ac * dt; if ((!c.re || puxa) && W < 0) W = 0; if (puxa && !W) ac = -V / dt; /* parou no freio de mao: a freada acabou, o bico volta ao lugar */ if (V < .5 && gas < .05 && !(c.re && freio > .1)) W *= exp(-dt * 25); if (c.re && !puxa && c.v > -.3 && freio > .1) W = max(W, .4)
  const rumo = c.h - b, r2 = rumo + w * dt, m = rumo + w * dt / 2, S = re || c.re ? -1 : 1; c.x += cos(m) * W * S * dt; c.z += sin(m) * W * S * dt
  c.r = w + c.db; { const h = r2 + nb; c.h = atan2(sin(h), cos(h)) } c.v = W * cos(nb) * S; c.vy = re ? 0 : -W * sin(nb)
  // o que o resto do jogo le: pontos, nitro, fumaca, som, camera
  const ab = abs(nb); if (c.deriva) { c.dura += dt; if (ab < .07 || D < .12) { c.deriva = false; c.pausa = .3 } } else if (D > .4 && ab > .14 && V > 7) { c.deriva = true; c.dura = 0 }
  c.pausa = max(0, (c.pausa || 0) - dt); c.angulo = c.deriva ? ab : 0; if (ab > .05) c.lado = sign(nb); else c.lado ||= sign(s); c.vivo = c.deriva ? min(1, c.vivo + dt * 6) : max(0, c.vivo - dt * 4)
  c.caminho = w; c.ax += (ac - c.ax) * perto(dt, 18); c.ay += (w * V * S - c.ay) * perto(dt, 18); c.rola = c.ay; c.merg = c.ax; c.rolav = c.mergv = 0; c.larga = c.sabao = c.alivio = 0; c.tc = 1; c.turbo = gas; c.agindo = ''; c.queima = false; c.forte = 1; c.curso = .5
  const roda = lim(max(D, raspa) * -nb * .85 + s * mix(mix(.5, .10, suave(4, 60, V)), .14, D), -.62, .62); c.d += (roda - c.d) * perto(dt, 20) // de lado, as rodas da frente apontam sozinhas para onde o carro vai (o contraesterco e do jogo)
  for (let i = 0; i < 4; i++) { const tras = i < 2, gira = puxa && tras ? 0 : c.v / R * (tras ? 1 + .3 * D * gas + .06 * raspa : 1); c.om[i] += (gira - c.om[i]) * perto(dt, 22); c.gira[i] = (c.gira[i] + c.om[i] * dt) % (2 * PI); c.ks[i] = 0; c.carga[i] = F0.massa * G / 4; c.desliza[i] = tras ? min(3, 5.5 * D * ab + 3.6 * raspa + (puxa && V > 6 ? 1.2 : 0) + .55 * min(1, abs(w * V) / pneu)) : freio > .85 && V > 14 ? .95 : .7 * min(1, abs(w * V) / pneu) }
}
// Antes o angulo parava em uns 45 graus e o freio de mao so freava em roda: a 40 por hora com tudo virado o bico girava 80 graus e o carro parava.
// Agora: freio de mao SEGURADO (mais de um instante) com o volante bem virado, abaixo de uns 80 por hora, a traseira trava e o carro gira em volta de si,
// quanto mais volante mais depressa. Um toque curto continua sendo o comeco do drift de sempre. Soltou com o carro de lado: volta ao drift e o gas segura.
// Soltou atravessado ou de costas: as rodas voltam a rolar, ele escorrega de re ate parar e o gas leva para o lado novo, sem tranco.
// Aqui a velocidade e um vetor de verdade (o carro pode andar de costas); o resto do jogo le os mesmos campos de sempre.
export const GIRA = {
  volante: .55, segura: .30, ate: 22, // volante minimo; segundos de freio de mao seguro antes de girar; acima disso (m/s, ~80 km/h) e drift
  gira: 3.4, pega: [5, 3], // giro maximo do bico (rad/s, meia volta em ~1 s); pressa de ganhar e de perder o giro
  lado: .6, trava: .22, rola: .03, freio: 1.1, // atrito de lado (vezes o pneu), freio da traseira travada, rolagem solta, freio de pe
  sai: .5, para: .8 // volta ao drift abaixo deste angulo (rad); abaixo disto (m/s) o carro parou e sai do giro
}
function pirueta(c, gas, freio, s, a, puxa, dt, F0, R, seg, nitro) {
  const f0 = cos(c.h), f1 = sin(c.h); let vx = f0 * c.v - f1 * c.vy, vz = f1 * c.v + f0 * c.vy // vetor velocidade no mundo
  if (!c.pir) { c.pir = 1; c.solta = 1 }
  const V0 = hypot(vx, vz), u0 = c.v, l0 = c.vy, L = F0.frente + F0.tras
  // GIRO DO BICO. Freio de mao puxado: a traseira travada escorrega e o bico gira para o lado do volante, mais com mais volante, e so enquanto ha embalo.
  // Solto: as rodas rolam e o carro vira como carro, para a frente ou de re
  const rq = puxa ? sign(s) * GIRA.gira * suave(GIRA.volante * .6, 1, a) * suave(.6, 5, V0) * (1 + .25 * gas) : lim(u0 * tan(s * .55) / L, -2.2, 2.2)
  c.r += (rq - c.r) * perto(dt, abs(rq) > abs(c.r) ? GIRA.pega[0] : GIRA.pega[1]); c.h = atan2(sin(c.h + c.r * dt), cos(c.h + c.r * dt))
  // PNEUS no corpo novo: o de lado segura (e o que mata a escorregada), o travado freia, o gas empurra para onde o bico aponta
  const g0 = cos(c.h), g1 = sin(c.h); let u = vx * g0 + vz * g1, l = -vx * g1 + vz * g0
  const empurra = min(.74 * seg, F0.forca * (1 + .45 * nitro) / max(abs(u), 4)) * gas * (puxa ? .55 * suave(2.5, 5.5, V0) * (1 - suave(PUXADO.cansa[0], PUXADO.cansa[1], c.maoT)) : 1) * (u < -1 ? .7 : 1) // puxado e quase parando, ou seguro ha muito tempo: a roda travada nao empurra mais, e o giro acaba
  const dl = GIRA.lado * seg * Math.tanh(l / 1.2) * dt; l -= abs(dl) > abs(l) ? l : dl
  const du = ((puxa ? GIRA.trava : GIRA.rola) + freio * GIRA.freio) * seg * Math.tanh(u / .8) * dt; u -= abs(du) > abs(u) ? u : du; u += empurra * dt
  vx = u * g0 - l * g1; vz = u * g1 + l * g0; c.x += vx * dt; c.z += vz * dt
  const V = hypot(vx, vz), b = V > .3 ? atan2(-l, u) : 0, ab = abs(b) // b: angulo entre o bico e para onde ele vai (ate 180)
  c.v = u; c.vy = l; c.ax += ((u - u0) / dt - c.ax) * perto(dt, 18); c.ay += (lim(c.r * V * (ab < PI / 2 ? 1 : -1), -12, 12) - c.ay) * perto(dt, 18); c.rola = c.ay; c.merg = c.ax; c.rolav = c.mergv = 0
  c.caminho = c.r; c.db = 0; c.alvo = lim(b, -1.1, 1.1); c.pe += (gas - c.pe) * perto(dt, 7); c.re = false
  // o que o resto do jogo le: de lado ate uns 80 graus conta como drift; passou disso, rodou (os pontos em jogo se perdem, como sempre)
  const deLado = ab > .14 && ab < 1.4 && V > 6; if (deLado && !c.deriva) { c.deriva = true; c.dura = 0 } else if (!deLado && c.deriva) { c.deriva = false; c.pausa = .3 } if (c.deriva) c.dura += dt
  c.angulo = c.deriva ? ab : 0; if (ab > .05) c.lado = sign(b); c.vivo = c.deriva ? min(1, c.vivo + dt * 6) : max(0, c.vivo - dt * 4)
  c.larga = c.sabao = c.alivio = 0; c.tc = 1; c.turbo = gas; c.agindo = ''; c.queima = false; c.forte = 1; c.curso = .5
  c.d += (lim(s * .6, -.62, .62) - c.d) * perto(dt, 14)
  for (let i = 0; i < 4; i++) { const tras = i < 2, gira = puxa && tras ? 0 : u / R * (tras ? 1 + .4 * gas : 1); c.om[i] += (gira - c.om[i]) * perto(dt, 22); c.gira[i] = (c.gira[i] + c.om[i] * dt) % (2 * PI); c.ks[i] = 0; c.carga[i] = F0.massa * G / 4
    c.desliza[i] = tras ? min(3, abs(l) * .45 + (puxa && V > 1 ? 1.4 : 0) + (gas > .5 && V < 12 ? .8 * gas : 0)) : min(1, abs(l) * .15) } // a fumaca le isto: o visual dela nao mudou
  // SAIDA. Parou: volta tudo ao normal, o bico manda. Soltou o freio de mao com pouco angulo e andando: o drift de sempre continua dali
  if (V < GIRA.para) { c.pir = 0; c.v = c.vy = 0; c.r = 0; c.solta = 0; c.deriva = false; c.angulo = 0; c.vivo = 0; c.alvo = 0 }
  else if (!puxa && ab < GIRA.sai && u > 2) { c.pir = 0; c.solta = max(c.solta, suave(.05, .4, ab)); c.alvo = b }
}
// a pista debaixo do carro, vista de quem dirige: para onde ela aponta (h), quanto dobra logo ali (k), onde voce esta na largura (q, direita = mais) e quanto ha de asfalto para cada lado
export function viaDaqui(e, c) { const N = e.N, S = cos(c.h) * c.p.tx + sin(c.h) * c.p.tz < 0 ? -1 : 1, i = Math.floor(c.p.i + S * abs(c.v) * .16 / e.passo); let k = 0; for (let j = -2; j <= 2; j++) k += e.k[((i + j) % N + N) % N] * S / 5; return { k, h: atan2(c.p.tz * S, c.p.tx * S), q: c.p.q * S, meia: min(e.asfalto || 7, 9) - 1.1 } }
// a curva que vem pela frente (1/m), para o drift caber nela
export function curvaNaFrente(e, c) { const N = e.N, i0 = Math.floor(c.p.i), n = Math.round(max(12, c.v * .55) / e.passo), S = cos(c.h) * c.p.tx + sin(c.h) * c.p.tz < 0 ? -1 : 1; let k = 0; for (let j = 0; j <= n; j += 2) { const q = e.k[((i0 + S * j) % N + N) % N] * S; if (abs(q) > abs(k)) k = q } return k }
