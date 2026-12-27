// PILOTAGEM: a direcao do jogo desde a v75 (27/12/2026), escrita do zero. So vale para voce no volante; rivais e piloto seguem em direcao.js.
// Ele: "a direcao pra mim ta uma porcaria, acho q erramos em seguir parametros". A antiga somava uns 15 mecanismos que ligavam e desligavam cada um na sua hora: dai o molenga e os puxoes.
// Aqui sao so duas coisas, e nenhuma tem interruptor:
//  1) o CAMINHO: por onde o carro vai. Obedece ao volante na hora, ate o teto do pneu
//  2) o CORPO: para onde o bico aponta. Agarrado, quase igual ao caminho; de lado, abre. Uma mola que nao passa do ponto
// Entre agarrado e de lado existe um numero so, c.solta (0 a 1), que sobe e desce liso. Tudo o mais (angulo, curva mais fechada, custo, fumaca) sai dele.
// Como a velocidade e guardada como caminho + angulo, o carro nunca perde embalo sem motivo nem anda para onde nao aponta.
const { abs, min, max, exp, sign, atan2, hypot, sin, cos, PI } = Math, G = 9.81, lim = (x, a, b) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, perto = (dt, w) => 1 - exp(-dt * w)
// O QUE DA PARA MEXER no campo de testes. 1 = o meu acerto. resposta: pressa do volante; curva: quanto ele fecha; angulo: quanto a traseira abre; solta: facilidade de sair de lado; embalo: quanto o drift guarda de velocidade; trilho: quanto a pista guia o carro de lado; motor: forca
export const JEITOS = { equilibrado: { nome: 'Equilibrado', resposta: 1, curva: 1, angulo: 1, solta: 1, embalo: 1, trilho: 1, motor: 1 }, firme: { nome: 'Firme', resposta: 1.25, curva: 1.12, angulo: .75, solta: .7, embalo: 1, trilho: 1, motor: 1.05 }, solto: { nome: 'Solto', resposta: .9, curva: 1.05, angulo: 1.3, solta: 1.4, embalo: 1.25, trilho: 1, motor: 1 } }
export const MAO = { ...JEITOS.equilibrado }; delete MAO.nome
export const PIL = {
  vira: [12, 8], corpo: [11, 6], alvo: 11, // pressa do caminho e do corpo, [agarrado, de lado]; pressa do alvo do angulo (nada pula)
  pneu: [1.18, 1.5], raio: 6.5, // teto da curva em vezes o pneu, [devagar, depressa: o ar aperta o carro no chao]; curva mais fechada parado (m)
  lado: 1.2, fecha: 1.14, abre: .96, cabe: 1.4, // de lado a curva fecha mais; sem gas fecha ainda mais, com gas abre: a linha se dosa no pe. cabe: quanto a mais ele acha para caber numa curva apertada
  angulo: [.76, .50], nariz: .055, mais: .10, // angulo maximo (rad) devagar e depressa; o bico um pouco para dentro mesmo agarrado; a mais com o freio de mao puxado
  mola: { hz: 2.8, segura: .95, rola: .058, arfa: .040 } /* a carroceria: deita e assenta de uma vez, sem balancar */,
  // O TRILHO (v78). Ele: "queria poder comecar o drift e o carro ir acompanhando o contorno da pista enquanto acelero". De lado, com gas e o volante para dentro da curva, o caminho dobra junto com a estrada; o volante so escolhe a faixa: pouco = por fora, tudo = por dentro. Soltou o volante, o gas ou acabou a curva: volta a ser so voce
  trilho: .85, faixa: [-.50, .50], puxa: 1.7, cruza: .115, // forca; onde voce anda na largura da pista (-1 fora, 1 dentro); pressa de acertar o rumo; angulo maximo com que ele troca de faixa (rad)
  custa: .50, vira_: .07, freio: 1.45, mao: .22, tracao: .74 // o drift come velocidade na medida do angulo; virar custa pouco; freios; quanto do pneu a arrancada usa
}
export function dirige(c, { gas, freio, volante, mao }, dt, { F0, R, A, mu, gx, frente = 0, via = null }) {
  const V = hypot(c.v, c.vy), seg = mu * G, puxa = mao > .3, re = c.re || c.v < -.3, nitro = c.nitro || 0
  if (c.pousos !== c.pousou_) { c.pousou_ = c.pousos; c.db = 0; if (c.tonto > .5) c.solta = max(c.solta, .3 + .5 * c.grave); c.tonto = 0 } // caiu do salto atravessado: sai de lado, na medida do angulo
  c.vira += (volante - c.vira) * perto(dt, 22 * MAO.resposta); const s = c.vira, a = abs(s)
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
  let teto = pneu * mix(1, PIL.lado * mix(PIL.fecha, PIL.abre, c.pe), D); const precisa = frente * s > 0 ? 1.18 * abs(frente) * V * V : 0; teto = max(teto, min(precisa, teto * PIL.cabe) * D) // vira para dentro de uma curva apertada, de lado: ele cabe. So aumenta o curso, nunca vira sozinho
  const cheio = V < .3 ? 0 : 1 / hypot(PIL.raio / V, V / teto), ang = mix(PIL.angulo[0], PIL.angulo[1], suave(16, 66, V)) * MAO.angulo * mix(.88, 1.10, F0.pendulo ?? .5), leva = mix(s, .8 * s + .2 * lim(b / ang, -1, 1), D)
  let querW = leva * cheio * (re ? -1 : 1) * (1 - .25 * min(1, freio) * (1 - D))
  { const T = PIL.trilho * MAO.trilho, dentro = via && !re && via.k * s > 0, vale = dentro && T > .36 ? min(1, T) * suave(.25, .6, D) * suave(.06, .20, a) * suave(.15, .5, c.pe) * suave(.0012, .0035, abs(via.k)) : 0; c.guia_ = (c.guia_ || 0) + (vale - (c.guia_ || 0)) * perto(dt, vale > (c.guia_ || 0) ? 5 : 7)
    if (c.guia_ > .003 && dentro) { const faixa = sign(via.k) * via.meia * mix(PIL.faixa[0], PIL.faixa[1], suave(.15, 1, a)), d = via.h + lim((faixa - via.q) * .034, -PIL.cruza, PIL.cruza) - (c.h - b), torto = atan2(sin(d), cos(d)), max_ = max(teto, seg * 1.25 * PIL.cabe) / max(V, 6); querW = mix(querW, lim(V * via.k / max(.4, 1 - via.q * via.k) + PIL.puxa * torto, -max_, max_), c.guia_) } }
  w += (querW - w) * perto(dt, mix(PIL.vira[0], PIL.vira[1], D) * MAO.resposta)
  // CORPO
  let abre = s * ang * mix(.70, 1, c.pe); if (guia > .003) { const kk = abs(via.k), bot = sign(s) * (.34 + .15 * suave(.004, .020, kk)) * MAO.angulo * mix(.94, 1.06, F0.pendulo ?? .5) * mix(.80, 1.16, a) * mix(.85, 1, c.pe); abre = mix(abre, bot, guia * .8) } // no trilho o angulo e o que os bots usam: quanto mais fechada a curva, mais de lado (20 a 32 graus). O volante ainda abre ou fecha um pouco
  const alvo = re ? 0 : s * PIL.nariz * suave(8, 30, V) * (1 - D) + D * (abre + s * (puxa ? PIL.mais : 0)); c.alvo += (alvo - c.alvo) * perto(dt, PIL.alvo); const k = mix(PIL.corpo[0], PIL.corpo[1] * MAO.resposta ** .5, D); c.db += dt * (k * k * (c.alvo - b) - 2 * k * c.db); if (re || V < 1.5) c.db = 0; const nb = lim(b + c.db * dt, -1.1, 1.1)
  // VELOCIDADE. O motor e o de cada carro
  const forca = F0.forca * MAO.motor * (1 + .45 * nitro), empurra = min(PIL.tracao * seg, forca / max(V, 4)) * (1 - .55 * c.raspa * suave(12, 22, V)) * (1 - .8 * (c.afogado || 0))
  let ac = gx * (re ? -1 : 1) - F0.ar[2] * V * V / F0.massa * (1 - .2 * nitro) - (V > .2 ? .12 : 0)
  if (re) ac += (c.re ? (V < 7 ? freio * 5 : 0) - gas * 9 : -6)
  else { ac += gas * empurra * cos(nb) * (puxa ? .55 : 1) - (1 - gas) * .9 * suave(1, 8, V) - PIL.vira_ * abs(w * V) * suave(20, 45, V) - PIL.custa / MAO.embalo * seg * abs(sin(nb)) * suave(.06, .30, abs(nb)) - (puxa ? PIL.mao * seg : 0); if (freio > 0) ac -= freio * PIL.freio * seg * (1 - .35 * D) }
  let W = V + ac * dt; if (!c.re && W < 0) W = 0; if (V < .5 && gas < .05 && !(c.re && freio > .1)) W *= exp(-dt * 25); if (c.re && c.v > -.3 && freio > .1) W = max(W, .4)
  const rumo = c.h - b, r2 = rumo + w * dt, m = rumo + w * dt / 2, S = re || c.re ? -1 : 1; c.x += cos(m) * W * S * dt; c.z += sin(m) * W * S * dt
  c.r = w + c.db; { const h = r2 + nb; c.h = atan2(sin(h), cos(h)) } c.v = W * cos(nb) * S; c.vy = re ? 0 : -W * sin(nb)
  // o que o resto do jogo le: pontos, nitro, fumaca, som, camera
  const ab = abs(nb); if (c.deriva) { c.dura += dt; if (ab < .07 || D < .12) { c.deriva = false; c.pausa = .3 } } else if (D > .4 && ab > .14 && V > 7) { c.deriva = true; c.dura = 0 }
  c.pausa = max(0, (c.pausa || 0) - dt); c.angulo = c.deriva ? ab : 0; if (ab > .05) c.lado = sign(nb); else c.lado ||= sign(s); c.vivo = c.deriva ? min(1, c.vivo + dt * 6) : max(0, c.vivo - dt * 4)
  c.caminho = w; c.ax += (ac - c.ax) * perto(dt, 18); c.ay += (w * V * S - c.ay) * perto(dt, 18); c.rola = c.ay; c.merg = c.ax; c.rolav = c.mergv = 0; c.larga = c.sabao = c.alivio = 0; c.tc = 1; c.turbo = gas; c.agindo = ''; c.queima = false; c.forte = 1; c.curso = .5
  const roda = lim(D * -nb * .85 + s * mix(mix(.5, .10, suave(4, 60, V)), .14, D), -.62, .62); c.d += (roda - c.d) * perto(dt, 20) // de lado, as rodas da frente apontam sozinhas para onde o carro vai (o contraesterco e do jogo)
  for (let i = 0; i < 4; i++) { const tras = i < 2, gira = puxa && tras ? 0 : c.v / R * (tras ? 1 + .3 * D * gas : 1); c.om[i] += (gira - c.om[i]) * perto(dt, 22); c.gira[i] = (c.gira[i] + c.om[i] * dt) % (2 * PI); c.ks[i] = 0; c.carga[i] = F0.massa * G / 4; c.desliza[i] = tras ? min(3, 5.5 * D * ab + (puxa && V > 6 ? 1.2 : 0) + .55 * min(1, abs(w * V) / pneu)) : freio > .85 && V > 14 ? .95 : .7 * min(1, abs(w * V) / pneu) }
}
// a pista debaixo do carro, vista de quem dirige: para onde ela aponta (h), quanto dobra logo ali (k), onde voce esta na largura (q, direita = mais) e quanto ha de asfalto para cada lado
export function viaDaqui(e, c) { const N = e.N, S = cos(c.h) * c.p.tx + sin(c.h) * c.p.tz < 0 ? -1 : 1, i = Math.floor(c.p.i + S * abs(c.v) * .16 / e.passo); let k = 0; for (let j = -2; j <= 2; j++) k += e.k[((i + j) % N + N) % N] * S / 5; return { k, h: atan2(c.p.tz * S, c.p.tx * S), q: c.p.q * S, meia: min(e.asfalto || 7, 9) - 1.1 } }
// a curva que vem pela frente (1/m), para o drift caber nela
export function curvaNaFrente(e, c) { const N = e.N, i0 = Math.floor(c.p.i), n = Math.round(max(12, c.v * .55) / e.passo), S = cos(c.h) * c.p.tx + sin(c.h) * c.p.tz < 0 ? -1 : 1; let k = 0; for (let j = 0; j <= n; j += 2) { const q = e.k[((i0 + S * j) % N + N) % N] * S; if (abs(q) > abs(k)) k = q } return k }
