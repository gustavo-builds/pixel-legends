// Nao e um motor de corpo rigido. Sao dois jeitos de andar com a mesma velocidade de verdade (c.v = para a frente, c.vy = de lado, no eixo do carro), e um terceiro numero para as pancadas:
//  1) ANDANDO e NO DRIFT: caminho + corpo, como na atual (o drift que acompanha a curva veio inteiro), com peso, aderencia que cai e volta aos poucos e ajuda de contraesterco
//  2) SOLTO (c.pir): freio de mao segurado com o volante virado, de frente ou de re. A velocidade vira um vetor livre: o bico gira por cima dela, o pneu so rouba o que escorrega de lado. E o J-Turn
//  3) EMPURRAO (c.emp): a velocidade de lado que uma pancada deixou. Move o carro, some no pneu e NUNCA muda para onde ele vai. Era isso que faltava: antes o toque virava rumo, e a 200 por hora 3 graus de rumo sao uma mureta
import { escapou, foge } from './pulo.js'
import { MAO, PIL, molaDoSeu } from './pilotagem.js'
const { abs, min, max, exp, sign, sqrt, atan2, hypot, sin, cos, tanh, PI } = Math, G = 9.81

// ======================= TUDO O QUE SE CALIBRA =======================
export const FISICA = {
  carMass: 1500,
  angularInertia: 3600,             // kg.m2 a 1500 kg (de fabrica seriam uns 2400). Mais alto: o bico demora mais a comecar e a parar de girar, no volante, no freio de mao e na batida
  collisionMassBoost: 1.8,          // na pancada o seu carro pesa mais que a balanca (ja era assim na atual; o transito foi calibrado com isto)
  collisionRotationResistance: .35, // quanto do giro de uma pancada chega ao carro: 0 = nada, 1 = tudo
  collisionRestitution: .12,        // quanto a pancada devolve, em carro e em mureta. Raspao leve nao devolve nada
  collisionSlideGrip: .22,          // quanto do pneu segura o carro empurrado de lado. Menor: escorrega mais longe antes de firmar
  collisionMaxShove: 4.5,           // m/s: o maximo que uma pancada empurra de lado
  scrapeFriction: .10,              // raspar lataria com lataria: quanto da forca do encosto vira freada
  wallScrapeLoss: [.18, .60],       // mureta: quanto da pancada vira perda de velocidade, [de raspao, em cheio]
  wallScrapeDrag: .05,              // mureta: freada enquanto raspa (a atual usa .10)
  impactAngularDamping: 9,          // por segundo: com que forca o giro morre logo depois da pancada
  impactDampingTime: .6,            // segundos em que isso vale
  // --- QUEDA E AR ---
  gravityScale: 2.0,                // vezes a gravidade na subida do salto (o pulo Padrao da atual ja usava 2,04)
  fallScale: 2.8,
  downforceFactor: .046,            // o ar aperta o carro no chao: m/s2 para cada m/s. A 200 por hora da 0,26 g a mais de pneu; no salto, puxa para baixo
  landingGrip: .55,                 // quanto da escapada do pouso sobra (0 = nunca escapa). Volante reto continua pousando reto
  // --- CARROCERIA ---
  bodyPitch: 1.30, bodyRoll: 1.15,  // vezes o mergulho e o deitar da atual
  suspensionStiffness: 1.10,        // vezes a dureza da mola
  suspensionDamping: 1.0,           // 1 = assenta sem passar do ponto; menos que isso, balanca
  landingDamping: .92,              // o mesmo, na volta do pouso (a atual usa .45: quica uma vez)
  // --- DIRECAO ---
  stopSpeed: 1.4,                   // m/s (5 km/h): daqui para baixo o freio de mao nao gira o carro
  minSpeedToTurn: 6,                // m/s: daqui para cima ele gira com forca inteira. No meio, na proporcao: (velocidade - stopSpeed) / (minSpeedToTurn - stopSpeed)
  highSpeedSteerCut: .08,           // quanto do volante some a 230 por hora
  highSpeedSteerRate: [22, 11],     // pressa do volante, [devagar, a 200 por hora]: tira a chicotada
  normalLateralGrip: 1.18,          // aderencia de lado rodando (vezes o pneu)
  handbrakeLateralGrip: .15,        // aderencia de lado das rodas de tras travadas
  handbrakeBrakeForce: .16,         // freada do freio de mao com o carro de lado (vezes o pneu)
  handbrakeStraightBrake: .55,
  gripLossSpeed: 10,                // por segundo: com que pressa a traseira solta ao puxar
  gripRecoverySpeed: 1.8,           // por segundo: soltou o freio de mao, em 1 / 1.8 = 0,55 s o pneu mordeu inteiro
  // --- J-TURN ---
  spinSteer: .55,                   // volante minimo para rodar
  spinHold: [.26, .60],             // segundos segurando o freio de mao ate rodar, [a 50, a 120 por hora]. Toque mais curto que isto e o comeco do drift
  spinMaxSpeed: 37,                 // m/s (133 km/h): acima disto o freio de mao so faz drift
  spinRate: 3.3,                    // rad/s do bico com tudo virado
  spinResponse: 7,                  // pressa de chegar nele (a inercia divide)
  spinFrontScrub: .13,              // o que os pneus da frente ainda raspam com o carro atravessado
  momentumKeep: .60,                // do que o pneu tira de lado, quanto volta como velocidade para a frente (ou de re)
  alignSpeed: 4.6,                  // soltou: pressa com que o bico se alinha com o caminho, de frente ou de costas, o que estiver mais perto
  reverseMaxSpeed: 13,              // m/s (47 km/h): a re da atual parava em 25 km/h, pouco para um J-Turn
  // --- DRIFT ---
  counterSteerAssist: .45,          // 0 a 1: quanto o jogo segura do angulo que passa de counterSteerFrom
  counterSteerFrom: .50             // rad (29 graus)
}
// ======================================================================

const lim = (x, a, b) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, perto = (dt, w) => 1 - exp(-dt * w), volta = a => atan2(sin(a), cos(a))
// de onde sai o jeito de cada carro
export const massaNova = F0 => FISICA.carMass * F0.massa / 1500
const inercia = F0 => FISICA.angularInertia * F0.giro / 2400
const agil = F0 => lim(sqrt(1.6 * massaNova(F0) / inercia(F0)), .4, 1.3)
const fatorVelocidade = V => lim((V - FISICA.stopSpeed) / (FISICA.minSpeedToTurn - FISICA.stopSpeed), 0, 1)
const pneuDeLado = V => FISICA.normalLateralGrip * (1 + FISICA.downforceFactor * V / G)
const seguraTras = c => mix(FISICA.handbrakeLateralGrip, 1, c.pega) // aderencia das rodas de tras agora: c.pega cai de 1 a 0 com o freio de mao e volta aos poucos
function aderencia(c, puxa, dt) { c.pega = puxa ? c.pega * exp(-dt * FISICA.gripLossSpeed) : min(1, c.pega + FISICA.gripRecoverySpeed * dt) }
const tempoDoGiro = V => mix(FISICA.spinHold[0], FISICA.spinHold[1], lim((V - 14) / 19, 0, 1))
// o empurrao: anda de lado e morre no pneu. Devolve nada; muda c.x, c.z
function empurrao(c, seg, dt) { if (!c.emp) return; c.x -= sin(c.h) * c.emp * dt; c.z += cos(c.h) * c.emp * dt; const tira = FISICA.collisionSlideGrip * seg * dt; c.emp = abs(c.emp) <= tira ? 0 : c.emp - sign(c.emp) * tira }

// NA FISICA ATUAL (direcao.js chama antes de cada passo): o empurrao anda e some, e o giro da pancada morre depressa. Sem pancada nao faz nada, e pilotagem.js nem sabe que existe
export function depoisDaPancada(c, seg, dt) { if (c.emp) empurrao(c, seg, dt); if (!(c.abalo > 0)) return; c.abalo = max(0, c.abalo - dt / FISICA.impactDampingTime); if (!c.pir) { const tira = c.db * perto(dt, FISICA.impactAngularDamping * c.abalo); c.db -= tira; c.r -= tira } }

export function dirigeNova(c, { gas, freio, volante, mao }, dt, { F0, R, mu, gx, frente = 0, via = null }) {
  const V = hypot(c.v, c.vy), seg = mu * G, puxa = mao > .3, nitro = c.nitro || 0, ag = agil(F0), forca = F0.forca * F0.massa / massaNova(F0)
  if (c.v < -1 && freio > .1 && gas < .1 && !puxa && !c.pir) c.re = true // ja vem de costas e pisou no freio: a re engata sem parar antes
  const re = c.re || c.v < -.3
  if (c.pousos !== c.pousou_) { if (c.pousos > c.pousou_) escapou(c, volante); else c.fuga = null; c.pousou_ = c.pousos; c.db = 0; if (c.tonto > .5) c.solta = max(c.solta, .3 + .5 * c.grave); c.tonto = 0 }
  c.vira += (volante - c.vira) * perto(dt, mix(FISICA.highSpeedSteerRate[0], FISICA.highSpeedSteerRate[1], suave(20, 56, V)) * MAO.resposta); const s = c.vira, a = abs(s), [fuga, raspa] = re ? NADA : foge(c, volante, dt)
  c.maoT = puxa ? (c.maoT || 0) + dt : 0; c.abalo = max(0, c.abalo - dt / FISICA.impactDampingTime); aderencia(c, puxa, dt); empurrao(c, seg, dt)
  if (c.pir || puxa && a > FISICA.spinSteer && V > 2 * FISICA.stopSpeed && V < FISICA.spinMaxSpeed && c.maoT > tempoDoGiro(V)) return solto(c, gas, freio, s, a, puxa, dt, F0, R, seg, forca, nitro, ag)
  let b = V > 1.5 && !re ? lim(-atan2(c.vy, max(c.v, .5)), -1.1, 1.1) : 0, w = c.r - c.db
  // QUANTO ESTA SOLTO: igual a atual (o drift aprovado), menos a pancada, que nao solta mais a traseira
  const anda = suave(6, 11, V) * (re ? 0 : 1), guia = via && via.k * s > 0 ? c.guia_ || 0 : 0, pega = suave(mix(.20, .06, guia), mix(.48, .22, guia), a), M = MAO.solta, molhado = c.molhado || 0
  let quer = 0, vem = 0; const pede = (q, r) => { if (q > quer) quer = q; if (q > c.solta) vem = max(vem, r) }
  if (puxa) pede(.35 + .65 * suave(.05, .25, a), 7 * M); if (freio > .3) pede(.9 * suave(.42, .75, a) * suave(.3, .7, freio), 2.4 * M)
  if (gas < .15) pede(.75 * suave(.72, .95, a) * suave(24, 36, V), 1.3 * M * mix(.7, 1.3, F0.pendulo ?? .5)); else pede(.7 * suave(.86, .98, a) * suave(24, 13, V) * suave(.8, 1, gas) * (F0.reparte ?? 1), 1.6 * M)
  if (molhado > .05) pede(.6 * molhado * suave(.8, 1, a) * suave(14, 24, V), 1.6)
  const fica = pega * suave(.28, .6, c.solta); if (fica > quer) quer = fica
  quer *= anda; c.solta += (quer - c.solta) * perto(dt, quer > c.solta ? vem || 3 : a < .1 ? 4.2 : 2.6); if (c.solta < .004) c.solta = 0; const D = c.solta
  // CAMINHO. O pneu cresce com o ar (downforceFactor), perde o que a traseira solta deixou de segurar (c.pega) e o volante encurta em alta velocidade
  c.pe += (gas - c.pe) * perto(dt, 7)
  let teto = seg * pneuDeLado(V) * MAO.curva * mix(1, PIL.lado * mix(PIL.fecha, PIL.abre, c.pe), D) * (1 - .30 * (1 - seguraTras(c))) * (1 - raspa * (c.fuga?.falta || 0)); const precisa = frente * s > 0 ? 1.18 * abs(frente) * V * V : 0; teto = max(teto, min(precisa, teto * PIL.cabe) * D)
  const cheio = V < .3 ? 0 : (1 - FISICA.highSpeedSteerCut * suave(30, 64, V)) / hypot(PIL.raio / V, V / teto), ang = mix(PIL.angulo[0], PIL.angulo[1], suave(16, 66, V)) * MAO.angulo * mix(.88, 1.10, F0.pendulo ?? .5), leva = mix(s, .8 * s + .2 * lim(b / ang, -1, 1), D)
  let querW = leva * cheio * (re ? -1 : 1) * (1 - .25 * min(1, freio) * (1 - D))
  { const T = PIL.trilho * MAO.trilho, dentro = via && !re && via.k * s > 0, vale = dentro && T > .36 ? min(1, T) * suave(.25, .6, D) * suave(.06, .20, a) * suave(.15, .5, c.pe) * suave(.0012, .0035, abs(via.k)) : 0; c.guia_ = (c.guia_ || 0) + (vale - (c.guia_ || 0)) * perto(dt, vale > (c.guia_ || 0) ? 5 : 7)
    if (c.guia_ > .003 && dentro) { const faixa = sign(via.k) * via.meia * mix(PIL.faixa[0], PIL.faixa[1], suave(.15, 1, a)), d = via.h + lim((faixa - via.q) * .034, -PIL.cruza, PIL.cruza) - (c.h - b), torto = volta(d), max_ = max(teto, seg * 1.25 * PIL.cabe) / max(V, 6); querW = mix(querW, lim(V * via.k / max(.4, 1 - via.q * via.k) + PIL.puxa * torto, -max_, max_), c.guia_) } }
  w += (querW - w) * perto(dt, mix(PIL.vira[0], PIL.vira[1], D) * MAO.resposta * sqrt(ag))
  // CORPO: a mola do bico, mais lenta quanto maior a inercia. Passou de counterSteerFrom, o contraesterco do jogo segura parte do que sobra
  let abre = s * ang * mix(.70, 1, c.pe); if (guia > .003) { const kk = abs(via.k), bot = sign(s) * (.34 + .15 * suave(.004, .020, kk)) * MAO.angulo * mix(.94, 1.06, F0.pendulo ?? .5) * mix(.80, 1.16, a) * mix(.85, 1, c.pe); abre = mix(abre, bot, guia * .8) }
  let alvo = re ? 0 : s * PIL.nariz * suave(8, 30, V) * (1 - D) + D * (abre + s * (puxa ? PIL.mais : 0)) + fuga; { const passa = abs(alvo) - FISICA.counterSteerFrom; if (passa > 0) alvo -= sign(alvo) * passa * FISICA.counterSteerAssist }
  c.alvo += (alvo - c.alvo) * perto(dt, PIL.alvo); const k = mix(PIL.corpo[0], PIL.corpo[1] * MAO.resposta ** .5, D) * ag; c.db += dt * (k * k * (c.alvo - b) - 2 * k * c.db); if (abs(b) > FISICA.counterSteerFrom && b * c.db > 0) c.db *= exp(-dt * 8 * FISICA.counterSteerAssist) /* ainda abrindo com o angulo ja alto: segura a chicotada */; if (c.abalo) c.db *= exp(-dt * FISICA.impactAngularDamping * c.abalo)
  if (re || V < 1.5) c.db = 0; const nb = lim(b + c.db * dt, -1.1, 1.1)
  // VELOCIDADE
  const empurra = min(PIL.tracao * seg, forca * MAO.motor * (1 + .45 * nitro) / max(V, 4)) * (1 - .55 * c.raspa * suave(12, 22, V)) * (1 - .8 * (c.afogado || 0)) * mix(.6, 1, c.pega) // o pneu morde aos poucos: a saida de curva traciona firme quando c.pega volta a 1
  let ac = gx * (re ? -1 : 1) - F0.ar[2] * V * V / massaNova(F0) * (1 - .2 * nitro) - (V > .2 ? .12 : 0)
  const lado_ = puxa ? max(suave(.08, .22, a), suave(.08, .22, abs(nb))) * suave(2, 6, V) * (1 - suave(1.6, 3.0, c.maoT)) : 0, segura = puxa ? mix(FISICA.handbrakeStraightBrake, FISICA.handbrakeBrakeForce, lado_) * seg : 0
  if (re) ac += puxa ? -max(segura, gas * 9) : (c.re ? freio * 5.5 * suave(FISICA.reverseMaxSpeed, FISICA.reverseMaxSpeed - 3, V) : 0) - gas * max(empurra, 6) - (1 - max(gas, freio)) * .9 // de costas e sem pedal ele rola; antes, sem a re engatada, levava uma freada de 6 m/s2 e estancava
  else { ac += gas * empurra * cos(nb) * (puxa ? .55 * lado_ : 1) - (1 - gas) * .9 * suave(1, 8, V) - PIL.vira_ * abs(w * V) * suave(20, 45, V) - PIL.custa / MAO.embalo * seg * abs(sin(nb)) * suave(.06, .30, abs(nb)) - segura; if (freio > 0) ac -= freio * PIL.freio * seg * (1 - .35 * D) }
  let W = V + ac * dt; if ((!c.re || puxa) && W < 0) W = re && gas > .1 && !puxa ? W : 0; if (puxa && !W) ac = -V / dt; if (V < .5 && gas < .05 && !(c.re && freio > .1)) W *= exp(-dt * 25); if (c.re && !puxa && c.v > -.3 && freio > .1) W = max(W, .4)
  const rumo = c.h - b, r2 = rumo + w * dt, m = rumo + w * dt / 2, S = re || c.re ? -1 : 1; c.x += cos(m) * W * S * dt; c.z += sin(m) * W * S * dt
  c.r = w + c.db; c.h = volta(r2 + nb); c.v = W * cos(nb) * S; c.vy = re ? 0 : -W * sin(nb)
  // o que o resto do jogo le: pontos, nitro, fumaca, som, camera (os mesmos campos da atual)
  const ab = abs(nb); if (c.deriva) { c.dura += dt; if (ab < .07 || D < .12) { c.deriva = false; c.pausa = .3 } } else if (D > .4 && ab > .14 && V > 7) { c.deriva = true; c.dura = 0 }
  c.pausa = max(0, (c.pausa || 0) - dt); c.angulo = c.deriva ? ab : 0; if (ab > .05) c.lado = sign(nb); else c.lado ||= sign(s); c.vivo = c.deriva ? min(1, c.vivo + dt * 6) : max(0, c.vivo - dt * 4)
  c.caminho = w; c.ax += (ac - c.ax) * perto(dt, 18); c.ay += (w * V * S - c.ay) * perto(dt, 18); c.rola = c.ay; c.merg = c.ax; c.rolav = c.mergv = 0; c.larga = c.sabao = c.alivio = 0; c.tc = 1; c.turbo = gas; c.agindo = ''; c.queima = false; c.forte = 1; c.curso = .5
  const roda = lim(max(D, raspa) * -nb * .85 + s * mix(mix(.5, .10, suave(4, 60, V)), .14, D), -.62, .62); c.d += (roda - c.d) * perto(dt, 20)
  for (let i = 0; i < 4; i++) { const tras = i < 2, gira = puxa && tras ? 0 : c.v / R * (tras ? 1 + .3 * D * gas + .06 * raspa : 1); c.om[i] += (gira - c.om[i]) * perto(dt, 22); c.gira[i] = (c.gira[i] + c.om[i] * dt) % (2 * PI); c.ks[i] = 0; c.carga[i] = F0.massa * G / 4; c.desliza[i] = tras ? min(3, 5.5 * D * ab + 3.6 * raspa + (puxa && V > 6 ? 1.2 : 0) + .55 * min(1, abs(w * V) / teto)) : freio > .85 && V > 14 ? .95 : .7 * min(1, abs(w * V) / teto) }
}
const NADA = [0, 0]

// SOLTO: o J-Turn. A velocidade e um vetor no mundo; o bico gira por cima dela.
//  Freio de mao puxado: traseira travada (handbrakeLateralGrip), freada leve (handbrakeBrakeForce) e o motor desligado das rodas: gas nao sustenta giro parado.
//  Soltou: o pneu volta aos poucos, o bico acaba de se alinhar com o caminho (de frente ou de costas) e o que ele andava de lado vira velocidade no eixo do carro. De costas, sai rolando de re.
function solto(c, gas, freio, s, a, puxa, dt, F0, R, seg, forca, nitro, ag) {
  if (!c.pir) { c.pir = 1; c.solta = 1; c.giroS = sign(s); c.giroL = sign(s) * (c.v < 0 ? -1 : 1); c.vy += c.emp; c.emp = 0; c.fuga = null } // de re o bico vai para o outro lado, e continua nesse lado depois que o carro fica de frente
  const f0 = cos(c.h), f1 = sin(c.h); let vx = f0 * c.v - f1 * c.vy, vz = f1 * c.v + f0 * c.vy; const V0 = hypot(vx, vz), u0 = c.v, l0 = c.vy, fv = fatorVelocidade(V0), pega = c.pega
  // GIRO DO BICO: tudo vezes o fator de velocidade. Parado nao ha giro nenhum
  let rq, pressa; if (puxa) { const x = s * c.giroS; rq = c.giroL * FISICA.spinRate * (x > 0 ? suave(FISICA.spinSteer * .5, 1, x) : .5 * x); pressa = FISICA.spinResponse * ag * ag }
  else { const f = atan2(c.vy, c.v), costas = abs(volta(f - c.r * .12)) > PI / 2, falta = costas ? volta(f - PI) : f, w = V0 < .3 ? 0 : s / hypot(PIL.raio / V0, V0 / (seg * pneuDeLado(V0))) * (costas ? -1 : 1); rq = lim(falta * FISICA.alignSpeed, -2.8, 2.8) + w * pega; pressa = mix(9, 14, pega) * ag }
  rq *= fv; c.r += (rq - c.r) * perto(dt, max(pressa, 14 * (1 - fv)) + FISICA.impactAngularDamping * c.abalo); c.h = volta(c.h + c.r * dt)
  // PNEUS no corpo novo. u = para a frente, l = de lado
  const g0 = cos(c.h), g1 = sin(c.h); let u = vx * g0 + vz * g1, l = -vx * g1 + vz * g0; const de = l
  const lado = (seguraTras(c) + FISICA.spinFrontScrub * (1 - pega)) * seg * tanh(l / 1.2) * dt; l -= abs(lado) > abs(l) ? l : lado
  const guarda_ = sqrt(u * u + (de * de - l * l) * FISICA.momentumKeep * u * u / (u * u + l * l + .01)) - abs(u); u += (u < 0 ? -1 : 1) * guarda_ // o que o pneu tirou de lado volta em parte no eixo do carro, quanto mais alinhado mais. Atravessado de tudo nao volta nada: senao ele ficava preso de lado, sem nunca passar para a re
  const freia = (puxa ? mix(FISICA.handbrakeBrakeForce, FISICA.handbrakeStraightBrake, max(suave(1.8, 3.2, c.maoT), suave(3, 1.6, V0))) : .02) + (u > 0 || puxa ? freio * PIL.freio : 0), fr = freia * seg * tanh(u / .8) * dt; u -= abs(fr) > abs(u) ? u : fr
  if (!puxa) u += min(PIL.tracao * seg, forca * MAO.motor * (1 + .45 * nitro) / max(abs(u), 4)) * gas * mix(.6, 1, pega) * dt
  vx = u * g0 - l * g1; vz = u * g1 + l * g0; c.x += vx * dt; c.z += vz * dt
  const V = hypot(vx, vz), b = V > .3 ? atan2(-l, u) : 0, ab = abs(b), costas = ab > PI / 2, vira = V0 > .5 && V > .5 ? volta(atan2(vz, vx) - atan2(f1 * u0 + f0 * l0, f0 * u0 - f1 * l0)) / dt : 0
  c.v = u; c.vy = l; c.ax += ((u - u0) / dt - c.ax) * perto(dt, 18); c.ay += (lim(c.r * V * (costas ? -1 : 1), -12, 12) - c.ay) * perto(dt, 18); c.rola = c.ay; c.merg = c.ax; c.rolav = c.mergv = 0
  c.caminho = c.r; c.db = 0; c.alvo = lim(b, -1.1, 1.1); c.pe += (gas - c.pe) * perto(dt, 7); c.re = false
  const deLado = ab > .14 && ab < 1.4 && V > 6; if (deLado && !c.deriva) { c.deriva = true; c.dura = 0 } else if (!deLado && c.deriva) { c.deriva = false; c.pausa = .3 } if (c.deriva) c.dura += dt
  c.angulo = c.deriva ? ab : 0; if (ab > .05) c.lado = sign(b); c.vivo = c.deriva ? min(1, c.vivo + dt * 6) : max(0, c.vivo - dt * 4)
  c.larga = c.sabao = c.alivio = 0; c.tc = 1; c.turbo = gas; c.agindo = ''; c.queima = false; c.forte = 1; c.curso = .5
  c.d += (lim(puxa ? s * .6 : lim(costas ? 0 : -b, -.5, .5) + s * .2, -.62, .62) - c.d) * perto(dt, 14)
  for (let i = 0; i < 4; i++) { const tras = i < 2, gira = puxa && tras ? 0 : u / R * (tras ? 1 + .4 * gas : 1); c.om[i] += (gira - c.om[i]) * perto(dt, 22); c.gira[i] = (c.gira[i] + c.om[i] * dt) % (2 * PI); c.ks[i] = 0; c.carga[i] = F0.massa * G / 4; c.desliza[i] = tras ? min(3, abs(l) * .45 + (puxa && V > 1 ? 1.4 : 0) + (gas > .5 && u < 4 ? 1.1 * gas : 0)) : min(1, abs(l) * .15) }
  // SAIDA, sempre sem degrau: a velocidade que ele tem e a que ele leva
  if (V < .8) { c.pir = 0; c.vy = 0; c.r = 0; c.solta = 0; c.deriva = false; c.angulo = 0; c.alvo = 0; if (puxa) c.v = 0 }
  else if (!puxa && !costas && ab < .55 && u > 2) { c.pir = 0; c.solta = max(suave(.05, .4, ab), .1); c.alvo = b; c.db = c.r - lim(vira, -2, 2) } // de frente: o drift (ou a reta) continua dali
  else if (!puxa && costas && PI - ab < .22 && u < -1) { c.pir = 0; c.solta = 0; c.emp = lim(l, -FISICA.collisionMaxShove, FISICA.collisionMaxShove); c.vy = 0; c.alvo = 0; if (freio > .1 && gas < .1) c.re = true } // de costas: rola de re; o resto de lado vira empurrao e some
}

// ---------- PANCADAS (parceiros.js chama) ----------
// A pancada se parte em tres: no comprimento do carro mexe na velocidade; de lado vira empurrao; o giro chega cortado por collisionRotationResistance e morre em impactDampingTime.
// f = [cos, sin] do bico; n = direcao do encosto, S = de que lado dela estou, J = forca, rx/rz = velocidade do outro vista daqui, o = onde pegou (m a frente do meio)
export function recebe(c, F0, f, nx, nz, S, J, m, rx, rz, o) {
  const dx = S * J / m * nx, dz = S * J / m * nz; let v = c.v + dx * f[0] + dz * f[1], de = -dx * f[1] + dz * f[0]
  { const rn = rx * nx + rz * nz, tx = rx - rn * nx, tz = rz - rn * nz, t = hypot(tx, tz); if (t > .2) { const q = min(FISICA.scrapeFriction * J / m, t * .3) / t; v += (tx * f[0] + tz * f[1]) * q } } // raspar: freada leve, no rumo do outro
  { const antes = c.v; c.v = antes > 0 ? max(v, 0) : v; if (!c.pir && antes > 1) c.vy *= c.v / antes } /* perde velocidade sem mudar de rumo */ const w = o * (f[0] * nz - f[1] * nx) * S * J / (inercia(F0) * FISICA.collisionMassBoost) * FISICA.collisionRotationResistance
  if (c.pir) { c.vy += de; c.r += w } else { c.emp = lim(c.emp + de, -FISICA.collisionMaxShove, FISICA.collisionMaxShove); c.r += w; c.db += w }
  c.abalo = 1
}
// para trafego.js e a peca dura da praia: a mesma ideia, sem conta
export const empurraDeLado = (c, v) => { if (c.pir) c.vy += v; else c.emp = lim(c.emp + v, -FISICA.collisionMaxShove, FISICA.collisionMaxShove); c.abalo = 1 }

// DE COSTAS NA MURETA (rolando de re, muitas vezes na saida de um J-Turn): perde o que ia contra ela e um pouco mais, escorrega e vai ficando paralelo. n = para dentro da parede, t = ao longo dela
export function raspaDeCostas(c, nt, fundo, nx, nz, tx, tz, vx, vz, dt) { if (!nt) return false
  if (fundo > 0) { const sai = fundo > .12 ? fundo - .06 : fundo * .5; c.x -= nx * sai; c.z -= nz * sai } const f0 = cos(c.h), f1 = sin(c.h), vn = vx * nx + vz * nz, vt = vx * tx + vz * tz, torto = atan2(f0 * tz - f1 * tx, f0 * tx + f1 * tz), perto_ = abs(torto) > PI / 2 ? volta(torto - PI) : torto; c.raspa = 1
  if (vn > 0) { if (vn > 1.2) { c.batida = max(c.batida, min(1, vn / 11)); c.abalo = 1 } const a = atan2(vn, abs(vt) + .01), perde = vn * mix(FISICA.wallScrapeLoss[0], FISICA.wallScrapeLoss[1], suave(.26, .9, a)) * (vn > 1.2 ? 1 : .15); c.v = -max(0, hypot(vx, vz) * cos(a) - perde) }
  c.v *= 1 - FISICA.wallScrapeDrag * dt; c.vy = 0; c.r += (lim(perto_ * 5, -1.6, 1.6) - c.r) * perto(dt, 16); return true }

// ---------- POUSO E CARROCERIA ----------
// o pulo escolhido no menu, com a gravidade, o ar e a firmeza daqui. Um objeto por pulo, feito uma vez
const pulos = new Map()
export function pousoFirme(P) { let q = pulos.get(P); if (q) return q; const s = P.salto || {}, o = P.mola || { outra: [1.5, .5], frente: [2.3, .42], rabo: 1, fundo: 1 }
  q = { ...P, salto: { ...s, sobe: G * FISICA.gravityScale, cai: G * FISICA.gravityScale * FISICA.fallScale, ar: 17 * FISICA.downforceFactor / .046, volta: min(s.volta ?? 1.2, 1.1) }, mola: { outra: [o.outra[0] * 1.35, FISICA.landingDamping], frente: [o.frente[0], FISICA.landingDamping], rabo: o.rabo * .6, fundo: o.fundo }, ...(P.sai ? { sai: { ...P.sai, graus: P.sai.graus * FISICA.landingGrip, falta: P.sai.falta * FISICA.landingGrip } } : {}) }
  pulos.set(P, q); return q }
export function molaNova(M) { const m = molaDoSeu(M); return { ...m, hz: m.hz * FISICA.suspensionStiffness, segura: FISICA.suspensionDamping, rola: m.rola * FISICA.bodyRoll, arfa: m.arfa * FISICA.bodyPitch } }
