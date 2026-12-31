//  salto  = troca numeros de SALTO. impulso: quanto da forca da rampa vira voo; g + arMax: gravidade igual na subida e na descida; se o voo fosse passar de arMax segundos, ela cresce so o bastante (a 230 por hora, com 9,8, ele voaria 130 m e cairia na curva)
//  mola   = a carroceria depois da pancada, no formato de VOLTA (suspensao.js): [pressa de voltar, amortecedor]. rabo: quanto a traseira desaba ate raspar; fundo: quanto afunda
//  camera = cola: metros que ela pode se atrasar da altura do carro (0 = solta, como sempre foi); toque: quanto a tela sente a pancada
const { abs, atan2, exp, sin, max, min, sign, sqrt } = Math, suave = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const PULOS = {
  padrao: { nome: 'Padrão', diz: 'O seu acerto do laboratório: pulo baixo, câmera colada no carro. Caiu reto, pousa reto; caiu virando ou torto, a traseira escapa.', salto: { impulso: .8, volta: 1.6 }, sai: { graus: 8, tempo: 2.1, falta: .30 }, mola: { outra: [1.2, .45], frente: [1.9, .42], rabo: 1, fundo: 1 }, camera: { cola: .05, toque: .5 } },
  realista: { nome: 'Realista', diz: 'Gravidade de verdade até onde a pista deixa. O carro encosta macio e a mola faz o trabalho.', salto: { g: 9.8, arMax: 1.1, pesado: 0, baixa: [.022, .034], perde: .08 }, sai: { graus: 3.5, tempo: 1.2, falta: .15 }, mola: { outra: [1, .8], frente: [1.15, .75], rabo: .3, fundo: 1.1 }, camera: { cola: 0, toque: .5 } },
  cinema: { nome: 'Cinema', diz: 'Voo alto e longo, pancada forte e a traseira bem solta se você cair virando.', salto: { impulso: 1.12, g: 13, arMax: 1.35, pesado: 0, perde: .10 }, sai: { graus: 11, tempo: 2.2, falta: .35 }, mola: { outra: [1.15, .42], frente: [1.8, .36], rabo: 1, fundo: 1.2 }, camera: { cola: .9, toque: 1 } },
  original: { nome: 'Original', diz: 'O pulo de antes: cai pesado e pousa reto.' } }
let atual = PULOS.padrao
export const pulo = () => atual, usaPulo = id => atual = PULOS[id] || PULOS.padrao
// A DERRAPADA DO POUSO: nasce sem degrau, chega ao pico, passa um pouco para o outro lado e alinha. u = 1 e o fim do tempo
const onda = u => u <= 0 || u > 2 ? 0 : (1 - exp(-14 * u)) * exp(-3.4 * u) * sin(6.283 * u), PICO = (() => { let m = 0; for (let u = 0; u < 1; u += .002) m = max(m, onda(u)); return m })()
export const PEDE = { volante: [.05, .7], torto: [.02, .20] } // de que valor em diante conta, e onde vale inteiro: volante (0 a 1) e angulo entre o bico e o caminho (radianos)
export function escapou(c, volante) { const P = c.pulo?.sai; c.fuga = null; if (!P || !(c.pouso > .12)) return; const torto = -atan2(c.vy, max(c.v, 1)), pede = max(-1, min(1, sign(volante) * suave(...PEDE.volante, abs(volante)) + sign(torto) * suave(...PEDE.torto, abs(torto)))), quanto = abs(pede); if (quanto < .01) return; const seca = 1 - .45 * (c.molhado || 0) // na chuva o pneu segura quase metade
  c.fuga = { t: 1e-6, lado: sign(pede), quanto, forca: quanto * P.graus * Math.PI / 180 * min(1, .25 + .9 * c.pouso) / sqrt(seca), tempo: P.tempo / seca, falta: quanto * min(.6, P.falta * min(1, c.pouso * 1.2) / seca) } }
// devolve [angulo a mais do corpo (rad), quanto a roda raspa (0 a 1)]. Contraesterco apressa o fim: a mao de quem dirige vale
export function foge(c, volante, dt) { const f = c.fuga; if (!f) return NADA; f.t += dt * (1 + 1.4 * suave(.05, .5, -volante * f.lado)); const u = f.t / f.tempo; if (u > 1.6) { c.fuga = null; return NADA } return [f.lado * f.forca * onda(u) / PICO, f.quanto * exp(-f.t * 2.6 / f.tempo)] }
const NADA = [0, 0]
export function atravessaRival(c, dt) { if (c.nova) return 0; if (c.pousos !== c.pousouR) { if (c.pousos > c.pousouR) escapou(c, c.d * 3); else c.fuga = null; c.pousouR = c.pousos } if (!c.fuga || c.voa) return 0
  const [a, raspa] = foge(c, 0, dt), r = Math.min(3, 3.6 * raspa); c.desliza[0] = max(c.desliza[0], r); c.desliza[1] = max(c.desliza[1], r); return a }
