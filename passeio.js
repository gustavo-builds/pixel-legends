// PASSEIO VIVO (rodovia): a estrada com gente. Oito carros existem na volta inteira e cada um vive a vida dele; so os quatro mais perto de voce tem corpo, pneu e fumaca.
// Quem esta longe e so conta: um ponto que anda pela estrada. Ganha corpo antes de poder ser visto e perde depois de sumir. Nada de menu nem de texto: a conversa e pelo farol.
// So numeros, sem 3D, para dar para testar sem abrir o jogo. Quem dirige os carros de perto sao as mesmas maos de sempre (parceiros.js).
import { lim, mix, suave, naPista } from './estrada.js'
import { le, partitura, novaTurma } from './parceiros.js'
import { distancia, juntas } from './mirante.js'
import { usaCarro, CARRO } from './direcao.js'
import { lampeja, provoca_, novoSinal } from './sinais.js'
const { abs, min, max, sign, sin, cos, sqrt, floor, round } = Math

export const VIVOS = 8, CORPOS = 4
const LIGA = [285, -140], SOME = [335, -190], METROS = [1300, 1900] // onde o carro ganha corpo e onde perde (m a frente e atras; ninguem e desenhado alem de 260); tamanho do racha
// O GENIO de cada carro, fixo: da para aprender quem e quem. passo = a que velocidade passeia na reta (m/s); lado = faz as curvas fechadas de lado; aceita = quando topa um racha; chama = o quanto provoca (0 a 1); para = o quanto gosta do recuo; par e junto = com quem anda e como: racha (lado a lado na reta), drift (colado, de lado na curva), fila (um atras do outro)
export const GENIO = {
  r34: { passo: 46, aceita: 'sempre', chama: 1, para: .3, par: 'supra', junto: 'racha', humor: 'tudo' },
  supra: { passo: 43, lado: 1, aceita: 'sempre', chama: .6, para: .5, par: 'r34', junto: 'racha', humor: 'frio' },
  rx7: { passo: 37, lado: 1, aceita: 'sempre', chama: .4, para: .5, par: 'nvision', junto: 'drift', humor: 'show' },
  s13: { passo: 35, lado: 1, aceita: 'sempre', chama: .3, para: .5, par: 'ae86', junto: 'drift', humor: 'show' },
  ae86: { passo: 33, lado: 1, aceita: 'sempre', chama: .2, para: .4, par: 's13', junto: 'drift', humor: 'show' },
  f40: { passo: 44, aceita: 'rapido', chama: .3, para: .6, par: 'f1lm', junto: 'racha', humor: 'frio' },
  f1lm: { passo: 42, aceita: 'rapido', chama: .2, para: .4, par: 'f40', junto: 'racha', humor: 'frio' },
  delta: { passo: 36, aceita: 'sempre', chama: .5, para: .4, par: 'e30', junto: 'fila', humor: 'brecha' },
  e30: { passo: 28, lado: 1, aceita: 'nunca', chama: 0, para: .8, par: null, junto: 'fila', humor: 'brecha' },
  nvision: { passo: 40, lado: 1, aceita: 'rapido', chama: .3, para: .3, par: 'rx7', junto: 'drift', humor: 'show' },
}
const COMUM = { passo: 38, aceita: 'sempre', chama: .4, para: .4, par: null, junto: 'fila', humor: 'brecha' }, genio = b => GENIO[b.id] || COMUM
// QUEM ESTA NA ESTRADA: primeiro os que voce chamou na garagem, depois o par de cada um, depois os outros, ate oito
export function escala(meu, chamados, todos) { const L = chamados.filter(n => n !== meu), poe = n => { if (n && n !== meu && todos.includes(n) && !L.includes(n) && L.length < VIVOS) L.push(n) }; for (const n of [...L]) poe(GENIO[n]?.par); for (const n of todos) { if (L.length < VIVOS) { poe(n); if (L.at(-1) === n) poe(GENIO[n]?.par) } } return L.slice(0, VIVOS) }

export function novoPasseio(e, T) {
  const P = { vivos: [], duelo: null, racha: null, mudou: true, t: 0, so: 0, espera: 6, calma: 14, esperaRacha: 26, sorte: Math.random }, N = e.N, B = e.mirante || null, TB = B && (T.irma ||= novaTurma(B)) /* a turma da volta do mirante: as mesmas maos, na outra estrada */
  if (B) { B.ilhas = (e.ilhas || []).map(B.daMae).filter(j => j >= 0); TB.todos = [] }
  // ONDE CADA UM ESTA: via = null (Rodovia) ou B (a volta que passa pelo mirante), e o indice dentro dela. LOTES = os dois lugares de parar
  const LOTES = [e.recuo && { via: null, ...e.recuo }, B && { via: B, ...B.mirante }].filter(Boolean), R = LOTES[0], V_ = b => (b.vida?.perto === false ? b.vida.via : b.c.via) || null, X_ = via => via ? TB : T, junto_ = (b, o) => juntas(e, V_(b), onde(b), V_(o), onde(o)), longeDe = (via, i, o) => distancia(e, via, i, V_(o), onde(o)) // quantos metros um ponto esta na frente de o
  const normal = v => { if (!v.via) { v.i = ((v.i % N) + N) % N; return } v.i = ((v.i % B.N) + B.N) % B.N; if (v.i >= B.n) { v.i = B.paraMae(v.i); v.via = null } } // passou do fim da estrada do mirante: volta a contar pela Rodovia
  const volta = d => { d %= N; return d > N / 2 ? d - N : d < -N / 2 ? d + N : d }, onde = b => b.vida?.perto === false ? b.vida.i : b.c.p.i, longe = (b, o) => distancia(e, V_(b), onde(b), V_(o), onde(o)) // quantos metros b esta na frente de o
  const entre = (a, b) => a + (b - a) * P.sorte(), corre = b => b.vida?.perto === false ? b.vida.v : max(0, b.c.v * cos(b.c.h) * b.c.p.tx + b.c.v * sin(b.c.h) * b.c.p.tz)
  const torta = (via, i, de = 0, ate = 70) => { let k = 0; for (let m = de; m <= ate; m += 7) k = max(k, abs(le((via || e).k, i + m / e.passo))); return k }
  // OBRA na pista: quem passeia muda de lado antes. E onde a pista aperta (obra ou ilha) ninguem anda lado a lado
  const obra = (via, i) => { if (via) { i = B.paraMae(i); if (i < 0) return 0 } for (const z of e.obras || []) { const m = -volta(z.i - i) * e.passo; if (m > -95 && m < 74) return z.lado } return 0 }, aperta = (via, i) => obra(via, i) || !(via && (i = B.paraMae(i)) < 0) && (e.ilhas || []).some(z => { const m = -volta(z - i) * e.passo; return m > -120 && m < 60 })
  const parados = lote => P.vivos.filter(b => b.vida.faz === 'parado' && (!lote || b.vida.lote === lote)), novaVida = () => ({ faz: 'passeia', perto: false, via: null, i: 0, q: 3, lote: null, sobe: undefined, v: 0, par: null, lider: true, t: 0, vaga: null, cola: 0, surdo: entre(2, 8), abre: 0, arranca: 0, convite: 0, alerta: 0, flash: 0, segue: 0, corre: 0, susto: 0, viu: false, visto: 0, ritmo: 1, muda: 0, seta: 0, setaT: 0, cor: false })

  // ---- SUBIR PARA O MIRANTE: quem o jogo dirige troca de volta no comeco da boca, com calma, e so volta para a Rodovia no fim ----
  const naBoca = i => { const d = (((i - B.iA) % N) + N) % N; return d < (((B.bico[0].i - B.iA) % N) + N) % N - 9 }, entraB = b => { const c = b.c, t = B.deE(c.p.i); c.via = c.rota = B; c.p = naPista(B, c.x, c.z, t); b.faixa_ = undefined; b.ilha_ = null }
  const subiu = o => !!B && (o.c.via === B || (d => d < 60 && o.c.p.q * B.lado > 8.6)((((o.c.p.i - B.iA) % N) + N) % N)) // voce esta entrando la?
  function rumoDe(b, L, auto) { if (!B) return; const c = b.c, v = b.vida; if (c.via) { if (c.rota && c.p.i >= B.n - 1.5 && c.p.i < B.n + 60) c.rota = null; return } const i = c.p.i, d = volta(B.iA - i) * e.passo; if (d > 5 && d < 70 && v.sobe === undefined) v.sobe = P.sorte() < .22 + .45 * genio(b).para; if (naBoca(i)) { if (L ? subiu(L) : v.sobe && !v.convite && !v.arranca) entraB(b) } else if (d < -200 || d > 90) v.sobe = undefined }
  // os outros, vistos da estrada de b. Quem esta na outra volta mas ainda no mesmo chao (a boca) entra na conta com a posicao traduzida; separado, nao existe
  let vista = new Map(); const pEm = (via, o) => { if ((o.c.via || null) === via) return o.c.p; const t = via ? B.deE(o.c.p.i) : B.paraE(o.c.p.i); if (t === null) return null; const p = naPista(via || e, o.c.x, o.c.z, t); return p.q > p.dir + 2 || -p.q > p.esq + 2 ? null : p }
  const vistos = via => { let L = vista.get(via); if (!L) { L = []; for (const o of T.vistos) { if ((o.c.via || null) === via) { L.push(o); continue } const p = pEm(via, o); if (p) L.push({ __proto__: o, de: o, c: { __proto__: o.c, via, p } }) } vista.set(via, L) } return L }

  // ---- vagas do recuo e do mirante ----
  const livre = (lote, n) => !P.vivos.some(b => b.vida.lote === lote && b.vida.vaga === n), vagaPara = lote => { const L = [5, 6, 9, 4, 11, 7, 13, 8]; return L.find(n => livre(lote, n)) ?? 15 }
  const estacionaLonge = (b, lote, t) => { const v = b.vida; v.faz = 'parado'; v.vaga = vagaPara(lote); v.lote = lote; v.via = lote.via; v.i = lote.vagas[v.vaga].i; v.q = lote.vagas[v.vaga].q; v.v = 0; v.t = t }
  const estaciona = b => { const S = b.vida.lote.via || e, w = b.vida.lote.vagas[b.vida.vaga], n = round(w.i), o = (w.i - n) * e.passo, k = (n % S.N + S.N) % S.N, c = b.c; X_(b.vida.lote.via).poe(b, n, w.q, 0); c.x += S.tx[k] * o; c.z += S.tz[k] * o; c.h += w.h; c.p = naPista(S, c.x, c.z, k); c.d = sign(w.q) * .34; b.quieto = true }

  // ---- ganhar e perder corpo ----
  const liga = b => { const v = b.vida, eu = CARRO.id; if (v.faz === 'parado' && v.vaga !== null) estaciona(b); else { let q = v.q; for (const o of T.vistos) if (abs(longeDe(v.via, v.i, o)) < 9 && abs(o.c.p.q - q) < 2.3) q = o.c.p.q > 0 ? o.c.p.q - 3.2 : o.c.p.q + 3.2; X_(v.via).poe(b, v.i, q, v.v); b.quieto = false } b.c.rota = v.via; usaCarro(eu)
    b.c.percorrido = 0; b.total = v.corre; b.humor = genio(b).humor; b.ritmo = 1.02; Object.assign(b, { mola: null, ar: 0, claro: 1, d: undefined, vr: 0, lf: 0, sinal: novoSinal(), garra: undefined }); if (!v.cor || v.cor !== 'sua' && P.t - v.visto > 45) { v.cor = true; P.pinta?.(b, T.vistos) } /* quem voce nao ve ha um tempo volta de outra cor */ v.perto = true; T.lista.push(b); T.vistos.push(b); P.mudou = true }
  const desliga = b => { const v = b.vida; v.visto = P.t; v.i = b.c.p.i; v.via = b.c.via || null; if (v.faz !== 'parado') normal(v); v.v = corre(b); v.q = lim(b.c.p.q, -5, 5); v.perto = false; b.quieto = false; T.lista = T.lista.filter(o => o !== b); T.vistos = T.vistos.filter(o => o !== b); if (b.K) b.K.posto.visible = false; P.mudou = true }
  const grupo = b => { const o = b.vida.par; return o && o.vida && o.vida.faz === b.vida.faz && abs(longe(o, b)) < 45 ? [b, o] : [b] }
  const naBriga = b => !!P.duelo?.quem.includes(b)
  function corpos(ref) {
    for (const b of [...T.lista]) { if (b === ref || naBriga(b)) continue; const fora = o => { const d = longe(o, ref); return d > SOME[0] || d < SOME[1] }, G = grupo(b); if (G.every(o => !o.vida.perto || fora(o) && o !== ref)) for (const o of G) if (o.vida.perto) desliga(o) }
    const L = P.vivos.filter(b => !b.vida.perto).map(b => [longe(b, ref), b]).filter(([d]) => d < LIGA[0] && d > LIGA[1]).sort((a, b) => abs(a[0]) - abs(b[0])); for (const b of P.vivos) b.vida.espera = false
    for (const [d, b] of L) { if (b.vida.perto) continue; const G = grupo(b).filter(o => !o.vida.perto); let cabe = CORPOS - T.lista.length
      if (G.length > cabe) { const sobra = T.lista.filter(o => o !== ref && !naBriga(o)).map(o => [longe(o, ref), o]).filter(([m]) => m > 262 || m < -105).sort((x, y) => abs(y[0]) - abs(x[0])).slice(0, G.length - cabe); if (sobra.length === G.length - cabe && abs(sobra[0][0]) > abs(d) + 25) { for (const [, o] of sobra) desliga(o); cabe = G.length } }
      if (G.length <= cabe) G.forEach(liga); else for (const o of G) o.vida.espera = true } }

  // ENCONTRO MARCADO: ninguem por perto ha uns segundos? Quem voce nao ve ha mais tempo muda de lugar na volta, sempre fora da vista: a frente se voce anda mais que ele, atras se anda menos. E o recuo nunca esta vazio quando voce chega
  const chefe = b => b.vida.lider || b.vida.par?.vida.faz !== b.vida.faz, muda = (b, via, i) => { const G = grupo(b); for (const x of G) { x.vida.via = via; x.vida.i = x === b ? i : i - 4.3; normal(x.vida); x.vida.v = max(12, min(genio(x).passo, le(X_(x.vida.via).folha.V, x.vida.i))) } }
  function marca(ref) { const vr = corre(ref), L = P.vivos.filter(b => !b.vida.perto && b.vida.faz === 'passeia' && chefe(b) && grupo(b).every(o => !o.vida.perto)).sort((x, y) => x.vida.visto - y.vida.visto)
    for (const lote of LOTES) { const d = longeDe(lote.via, lote.a, ref), tem = parados(lote).length; if (d < 430 || d > 1300 || tem > 1) continue; const outro = P.vivos.filter(b => !b.vida.perto && b.vida.faz === 'parado' && b.vida.lote !== lote && chefe(b) && !b.vida.ir) /* os que ficaram la no outro, ja fora da vista, vao na frente: assim a estrada nao esvazia */
      const b = [...outro, ...(L.length > 1 ? L.slice().sort((x, y) => y.vida.visto - x.vida.visto || genio(y).para - genio(x).para) : [])].find(b => grupo(b).length + tem < 4 && grupo(b).every(o => !o.vida.perto && abs(longe(o, ref)) > 380)); if (b) { for (const x of grupo(b)) estacionaLonge(x, lote, entre(50, 150)); if (L.includes(b)) L.splice(L.indexOf(b), 1) } }
    if (P.so < P.espera || P.duelo) return; P.espera = entre(7, 16); const b = L.find(b => { const d = longe(b, ref); return d > 520 || d < -330 }); if (!b) return; P.so = 0; const frente = vr > genio(b).passo - 2; muda(b, V_(ref), onde(ref) + (frente ? 345 : -215) / e.passo) }

  // ---- LONGE: um ponto na estrada. A velocidade estica um pouco para haver encontro: faz tempo que voce nao ve ninguem? o da frente anda mais devagar e o de tras vem depressa
  function trilhos(dt, ref) { const vr = corre(ref), Q = P.vivos.filter(b => !b.vida.perto && b.vida.faz !== 'parado'); if (!Q.length) return
    const lider = b => { const o = b.vida.par; return !b.vida.lider && o?.vida && o.vida.faz === b.vida.faz ? o : null }, D = new Map(Q.map(b => [b, longe(b, ref)])); let vem = null, vai = null; if (P.so > 9) for (const b of Q) { if (lider(b)) continue; const d = D.get(b); if (d > 0 && (!vai || d < D.get(vai))) vai = b; if (d < 0 && (!vem || d > D.get(vem))) vem = b }
    for (const b of Q) { const v = b.vida, G = genio(b), d = D.get(b), L = lider(b), curva = le(X_(v.via).folha.V, v.i) * (v.faz === 'racha' ? 1.3 : 1); let quer = min(v.faz === 'racha' ? 72 : G.passo * v.ritmo, curva)
      if (L) { const f = longe(L, b); quer = max(4, corre(L) + lim((f - 8.5) * .35, -14, 22)) } else { if (b === vai && d < 1700) quer *= d > 420 ? .4 : .62; if (b === vem) quer = max(quer, min(vr + 24, 74)); if (v.faz === 'passeia') for (const o of Q) if (o !== b && !lider(o) && o.vida.par !== b) { const f = longe(o, b); if (f > 0 && f < 160) quer = min(quer, max(8, o.vida.v * .85)) } }
      if (v.espera) quer = d > 0 ? max(quer, vr + (d < 270 ? 3 : 0)) : min(quer, max(0, vr - (d > -150 ? 3 : 0))) // nao ha lugar para ele agora: fica onde nao se ve
      v.v += (quer - v.v) * (1 - Math.exp(-dt * 1.1)); const antes = v.i, via = v.via; v.i += v.v * dt / e.passo; normal(v); if (B && !via && v.faz === 'passeia' && antes < B.iA && v.i >= B.iA && v.i < B.iA + 40) { if (!L) v.sobe = P.sorte() < .22 + .45 * G.para; if (L ? V_(L) === B : v.sobe) { v.via = B; v.i -= B.iA } } v.q += ((L ? 1.2 : 3.4) - v.q) * dt; if (v.corre > 0) v.corre = max(0, v.corre - v.v * dt)
      if (v.faz === 'passeia' && !v.par && !v.segue && v.via === via) for (const lote of LOTES) if (lote.via === via && antes < lote.a && v.i >= lote.a && v.i < lote.a + 40 && parados(lote).length < 3 && P.sorte() < G.para * .8) { estacionaLonge(b, lote, entre(60, 170)); break } } }

  // ---- as maos: velocidade e faixa que ele quer; desvia de quem estiver no caminho ----
  function dirige(b, dt, quero, q, { forca = 0, folga = 1, fora = false } = {}) { let teto = 99; const via = b.c.via || null, X = X_(via), M = X.maos; if (!fora) { [q, teto] = M.desvia(b, q, quero, vistos(via), dt); const z = obra(via, b.c.p.i); if (z && z * q > -1.6) q = -z * 2.5; q = M.porIlha(b, q) } const s = b.c.p.i; b.forca = forca; b.q = q; b.quer = max(0, min(quero, teto)); b.c.cola = 1; b.ajuda = 0; b.lance = b.plano = null; if (via) folga *= .92 // a estrada do mirante tem ladeira e cotovelo: ali eles vao com um pouco mais de calma
    const a = M.guia(b, m => min(b.quer, le(X.folha.V, s + m / e.passo) * folga), q); if (b.eu) return a; M.aperta(b, a, dt); M.socorre(b, dt, b.quer, b, false) }
  // vem alguem muito mais depressa por tras? encosta na direita e deixa passar
  const vemForte = b => T.vistos.some(o => { if (o === b || o.quieto) return false; const d = longe(o, b); return d < -5 && d > -110 && corre(o) - corre(b) > 7 })
  const passeia = (b, dt, extra = 0, q0 = 3.3) => { const G = genio(b), v = b.vida, c = le(X_(b.c.via).folha.curva, b.c.p.i), lado = G.lado ? 1 : 0, q = vemForte(b) ? 4.7 : lado ? mix(q0, 1, c) : q0; return dirige(b, dt, G.passo * (v?.ritmo || 1) + extra, q, { forca: lado, folga: lado ? .96 : 1 }) }
  // SEGUIR alguem (o par, ou voce): racha = porta com porta na reta e atras na curva; drift = colado, de lado junto; fila = um atras do outro
  const segue = (b, L, jeito, dt) => { const d = longe(L, b), vl = corre(L), s = b.c.p.i, reta = jeito === 'racha' && !aperta(V_(b), s) && !vemForte(b) ? suave(.0065, .0030, torta(V_(b), s, -10, 90)) * suave(9, 16, vl) : 0, vao = mix(jeito === 'fila' ? 11 + .22 * vl : 8.2 + .05 * vl, 0, reta), ql = (pEm(V_(b), L) || L.c.p).q
    const q = mix(jeito === 'drift' ? ql * .7 : lim(ql, -4.6, 4.6), ql > .4 ? ql - 3.4 : ql + 3.4, reta), quero = max(0, vl + lim((d - vao) * .55, -9, 11)); return dirige(b, dt, quero, lim(q, -4.8, 4.8), { forca: jeito === 'drift' || genio(b).lado && L.vida ? 1 : 0, folga: jeito === 'drift' ? 1 : 1.05 }) }

  // ---- RACHA: a corrida de sempre (parceiros.js), entre quem topou. Os outros continuam na estrada e sao obstaculo
  function disputa(quem, dt, eu, auto) { const via = V_(quem[0]), X = X_(via), tudo = X.lista, viam = X.vistos, m = eu.c.molhado, F = partitura(via || e, m, 'corrida'); X.lista = quem; X.vistos = vistos(via); X.disputa = X.erram = true; X.pista = F.V; X.fora = F.Vfora; const r = X.corrida(dt, eu, auto); X.lista = tudo; X.vistos = viam; X.disputa = X.erram = false; return r }
  const ondeAcaba = (via, i) => { const N = (via || e).N; let bom = null; for (let m = METROS[0]; m <= METROS[1]; m += 20) { const k = torta(via, i + m / e.passo, -80, 60); if (!bom || k < bom.k - .0004) bom = { k, m } } return ((i + bom.m / e.passo) % N + N) % N } // a chegada cai numa reta
  const solta_ = b => { const v = b.vida; if (!v) return; v.faz = 'passeia'; v.corre = 0; v.alerta = 0; v.convite = v.cola = v.arranca = 0; b.nit && (b.nit.quer = false) }
  const sepultaDuelo = () => { if (P.duelo) for (const b of P.duelo.quem) solta_(b); P.duelo = null }
  const topa = (b, eu) => { const A = genio(b).aceita; return A === 'sempre' || A === 'rapido' && corre(eu) > 42 || A === 'reta' && torta(V_(b), b.c.p.i, 0, 320) < .0045 }
  const combina = (b, eu) => { const o = b.vida.par, L = [b]; if (o?.vida?.perto && genio(b).junto === 'racha' && o.vida.faz === b.vida.faz && abs(longe(o, b)) < 40 && topa(o, eu)) L.push(o); if (P.racha?.quem.includes(b)) P.racha = null; for (const x of L) { x.vida.faz = 'combina'; x.vida.alerta = 99; x.vida.convite = x.vida.segue = 0 } P.duelo = { fase: 'combina', quem: L, t: 0, lado: eu.c.p.q > 0 ? -1 : 1, lugar: 1 } }
  // VOCE PISCOU: primeiro responde quem tinha chamado voce, depois o mais perto. Quem nao topa agradece com o pisca-alerta e abre passagem
  P.pisca = eu => { if (P.duelo || P.resposta) return null; const L = T.lista.filter(b => b.vida && !b.c.voa && junto_(b, eu)).map(b => [longe(b, eu), b]), anda = L.filter(([d, b]) => b.vida.faz !== 'parado' && b.vida.faz !== 'sai' && b.vida.faz !== 'encosta' && d > -22 && d < 85).sort((x, y) => (y[1].vida.convite > 0) - (x[1].vida.convite > 0) || abs(x[0]) - abs(y[0]))[0], par = L.filter(([d, b]) => b.vida.faz === 'parado' && abs(d) < 45).sort((x, y) => abs(x[0]) - abs(y[0]))[0]
    if (anda) { const b = anda[1]; P.resposta = { b, t: .45, sim: b.vida.convite > 0 || topa(b, eu) }; return P.resposta.sim ? 'topa' : 'abre' } if (par && corre(eu) < 17) { P.resposta = { b: par[1], t: .5, sai: true }; return 'vem' } return null }

  P.vaiDeLado = b => !!genio(b).lado && b.c.v > 10 && torta(V_(b), b.c.p.i, 0, 130) > .0056 // vem curva de drift ai: a camera do espectador quer estar nele
  function decide(dt, eu, auto) { const ve = corre(eu), reto = torta(V_(eu), eu.c.p.i, 0, 90) < .0045
    P.calma = max(0, P.calma - dt); P.esperaRacha -= dt; P.so = T.lista.some(b => b.vida.faz !== 'parado' && abs(longe(b, eu)) < 130) ? 0 : P.so + dt
    const r = P.resposta; if (r && (r.t -= dt) <= 0) { P.resposta = null; const b = r.b, v = b.vida; if (v?.perto) { if (r.sai) { if (v.faz === 'parado') { lampeja(b); v.t = 0; v.ir = true; v.segue = 70 } } else if (r.sim && !P.duelo) combina(b, eu); else if (!r.sim) { v.abre = 6; v.alerta = 1.4; v.surdo = 10 } } }
    for (const b of P.vivos) { const v = b.vida, G = genio(b); for (const k of ['surdo', 'abre', 'arranca', 'convite', 'segue', 'susto']) v[k] = max(0, v[k] - dt); if (v.alerta < 50) v.alerta = max(0, v.alerta - dt); if ((v.muda -= dt) <= 0) { v.muda = entre(12, 30); v.ritmo = entre(.92, 1.08) }
      if (v.flash > 0 && (v.flash -= dt) <= 0) lampeja(b)
      if (v.faz === 'parado') { v.t -= dt; const outros = parados(v.lote).length; if (v.t <= 0 && (v.ir || outros > 1) && !naBriga(b)) { if (v.perto) { v.faz = 'sai'; v.t = 0; v.alerta = 0 } else { v.faz = 'passeia'; v.via = v.lote.via; v.i = v.lote.b + 12; v.q = 3; v.v = 16; v.vaga = v.lote = null } v.ir = false } else if (v.t <= 0) v.t = 20
        if (!v.perto || auto || v.surdo) continue; const d = longe(b, eu), V = Math.hypot(eu.c.v, eu.c.vy); if (abs(d) < 32 && (V > 55 || eu.c.deriva && V > 14)) { v.flash = entre(.05, .4); v.surdo = 14 } else if (abs(d) < 16 && V < 2.5 && abs(eu.c.p.q) > 8) { v.flash = entre(.4, 1.2); v.surdo = 45 } continue }
      if (v.perto && v.faz === 'passeia') rumoDe(b, v.segue && !auto ? eu : !v.lider && v.par?.vida?.perto && v.par.vida.faz === 'passeia' ? v.par : null)
      if (!v.perto || v.faz !== 'passeia') continue
      // o recuo esta chegando e ele gosta de parar
      { let chega = null; for (const l of LOTES) { if (l.via !== V_(b)) continue; const m = longeDe(l.via, l.a, b); if (m > 70 && m < 120) chega = l } if (chega && !v.viu && !v.par && !v.segue && parados(chega).length < 3 && P.sorte() < G.para * .5) { v.faz = 'encosta'; v.lote = chega; v.i_ = chega.a + 16 + 9 * parados(chega).length; continue } v.viu = !!chega }
      if (auto || P.duelo || !junto_(b, eu)) { v.cola = 0; continue } const d = longe(b, eu), colado = d > 3.5 && d < 17 && abs(eu.c.p.q - b.c.p.q) < 2.6 && ve > 14; v.cola = colado ? v.cola + dt : max(0, v.cola - 2 * dt)
      // VOCE COLOU NA TRASEIRA: quem e de briga dispara na frente e fica esperando o seu farol; quem e calmo vai para a direita e tira o pe
      if (v.cola > 1.7 && !v.surdo) { v.cola = 0; v.surdo = 13; if (G.chama >= .5) { v.arranca = 3.4; v.convite = 9; v.alerta = 1.4 } else v.abre = 5.5 }
      // ELE CHAMA VOCE: vem por tras, segura o farol alto e encosta do seu lado. Piscou de volta, esta combinado; se nao, em nove segundos ele desiste
      if (!v.surdo && !P.calma && G.chama && reto && ve > 24 && d > -30 && d < 2 && P.sorte() < G.chama * .5 * dt) { provoca_(b); v.convite = 9; v.surdo = 40; P.calma = entre(25, 45) } }
    // RACHA ENTRE ELES: um par que gosta disso, perto de voce e a frente; se nao ha, um que venha la de tras e passe por voce
    if (!P.racha && !P.duelo && P.esperaRacha <= 0) { P.esperaRacha = 5; const L = P.vivos.filter(b => b.vida.par && b.vida.lider && genio(b).junto === 'racha' && b.vida.faz === 'passeia' && grupo(b).length === 2 && !b.vida.segue && !b.vida.par.vida.segue).filter(b => { if (V_(b) || V_(b.vida.par)) return false; /* so na Rodovia */ const d = longe(b, eu); return b.vida.perto ? d > -40 && d < 230 && torta(null, b.c.p.i, 0, 200) < .004 && !aperta(null, b.c.p.i) : d < -160 && d > -1100 }); const b = L.sort((x, y) => y.vida.perto - x.vida.perto)[0]
      if (b) { P.racha = { quem: [b, b.vida.par] }; const fim = ondeAcaba(null, onde(b)); for (const x of P.racha.quem) { x.vida.faz = 'racha'; x.vida.corre = ((volta(fim - onde(x)) + N) % N) * e.passo; x.total = x.c.percorrido + x.vida.corre; x.chegou = 0; x.humor = genio(x).humor; if (x.vida.perto && x !== b) lampeja(x) } } }
    if (P.racha) { const Q = P.racha.quem; for (const x of Q) if (x.vida.perto) x.vida.corre = T.falta(x); if (Q.some(x => x.vida.corre <= 0 || x.vida.faz !== 'racha')) { const g = Q.find(x => x.vida.corre <= 0); for (const x of Q) if (x.vida.faz === 'racha') solta_(x); if (g) g.vida.alerta = 3.5; P.racha = null; P.esperaRacha = entre(35, 65) * (P.plateia ? .5 : 1) } }
    // O SEU RACHA. combina: eles ligam o pisca-alerta e emparelham com voce. O pisca apagou, valeu
    const D = P.duelo; if (!D) return; D.t += dt; const A = D.quem[0], d = longe(A, eu), via = V_(eu)
    if (B && via && D.fase === 'combina') for (const x of D.quem) if (!x.c.via && naBoca(x.c.p.i)) entraB(x) // combinaram e voce entrou na estrada do mirante: eles vem junto
    if (D.fase === 'corre' ? via !== D.via : D.fase === 'combina' && !D.quem.every(x => junto_(x, eu))) { sepultaDuelo(); return } // cada um foi para um lado: acabou
    if (D.fase === 'combina') { const junto = abs(d) < 8 && ve > 14; D.ok = junto ? (D.ok || 0) + dt : 0; if ((D.ok > .7 && D.t > 1.7 || D.t > 7 && abs(d) < 45 && ve > 14) && !eu.c.voa && !auto && D.quem.every(x => V_(x) === via)) { const N = (via || e).N; D.via = via; if (via) for (const x of [...D.quem, eu]) x.c.rota = B; const fim = ondeAcaba(via, D.quem.concat(eu).reduce((m, x) => longe(x, eu) > longe(m, eu) ? x : m, eu).c.p.i); D.fase = 'corre'; D.t = 0; D.fim = fim; for (const x of [...D.quem, eu]) { x.total = x.c.percorrido + ((volta(fim - x.c.p.i) + N) % N) * e.passo; x.chegou = 0; x.lugar = 0; x.troco = 0; if (x !== eu) { x.vida.faz = 'duelo'; x.vida.alerta = 0; x.humor = genio(x).humor; x.garra = undefined } } }
      else if (auto || D.t > 15 || abs(d) > 170 || ve < 3 && D.t > 5) sepultaDuelo(); return }
    if (D.fase === 'corre') { D.falta = T.falta(eu); for (const x of D.quem) if (!x.chegou && T.falta(x) <= 0) x.chegou = D.t; D.lugar = 1 + D.quem.filter(x => x.chegou || T.frente(x, eu) > 0).length; D.parou = ve < 4 ? (D.parou || 0) + dt : 0
      const atras = max(...D.quem.map(x => T.frente(x, eu))); if (D.falta <= 0 || D.quem.every(x => x.chegou) && D.t - max(...D.quem.map(x => x.chegou)) > 4) { D.fase = 'fim'; D.t = 0; const g = D.lugar > 1 ? D.quem.slice().sort((x, y) => (x.chegou || 1e9) - (y.chegou || 1e9))[0] : null; for (const x of D.quem) { solta_(x); x.chegou = 0; x.vida.segue = 24; x.vida.surdo = 20; if (x === g) x.vida.alerta = 4; else if (!g) x.vida.flash = .5 } P.calma = 30 } else if (atras > 430 || D.parou > 5) sepultaDuelo(); return }
    if (D.fase === 'fim' && D.t > 3.4) P.duelo = null }

  // ---- A SETA: vai parar, vai sair da vaga, vai entrar na estrada do mirante, vai voltar dela, vai dar passagem ou trocar de faixa. Fica ligada pelo menos tres piscadas, como quem encosta na alavanca
  const querSeta = b => { const v = b.vida, c = b.c; if (v.faz === 'encosta') return v.lote.lado; if (v.faz === 'sai') return -v.lote.lado; if (v.faz !== 'passeia') return 0
    if (B) { if (c.via) { const f = (B.bico[1].j - c.p.i) * e.passo; if (f > -40 && f < 55) return -B.lado; if (c.p.i < B.bico[0].j) return B.lado } else if (v.sobe && !v.convite && !v.arranca) { const d = volta(B.iA - c.p.i) * e.passo; if (d > -30 && d < 70) return B.lado } }
    if (v.abre > 3.5 && c.p.q < 4) return 1; const dq = (b.q ?? c.p.q) - c.p.q; return !c.deriva && c.v > 10 && abs(c.p.q) < 6 && abs(dq) > 2.4 && !genio(b).lado ? sign(dq) : 0 }
  const seta = (b, dt) => { const v = b.vida, L = querSeta(b); if (L && (L === v.seta || v.setaT <= 0)) { v.seta = L; v.setaT = 1.7 } else if ((v.setaT -= dt) <= 0) v.seta = 0; if (v.faz === 'parado' || v.faz === 'duelo' || v.faz === 'racha' || v.faz === 'combina') v.seta = v.setaT = 0; b.sinal.seta = v.seta }

  // ---- um passo: devolve os comandos do seu carro quando o piloto automatico esta ligado
  P.pensa = (dt, eu, { auto = false, ref = eu } = {}) => { const id = CARRO.id, m = eu.c.molhado; P.t += dt; T.passou_ = dt; T.tempo += dt; T.folha = partitura(e, m); T.disputa = T.erram = T.placar = false; T.vistos = [...T.lista, eu]; vista.clear(); if (TB) { TB.folha = partitura(B, m); TB.tempo = T.tempo; TB.passou_ = dt; TB.nivel = T.nivel; TB.disputa = TB.erram = TB.placar = false; TB.lista = []; if (!(P.duelo?.fase === 'corre' && P.duelo.via)) { if (!auto) eu.c.rota = null; else if (eu.c.via) { if (eu.c.rota && eu.c.p.i >= B.n - 1.5) eu.c.rota = null } else if (naBoca(eu.c.p.i)) { if (P.sobeEu ??= P.sorte() < .5) entraB(eu) } else P.sobeEu = undefined } } if (!P.duelo || P.duelo.fase !== 'corre') eu.total = eu.c.percorrido + 1e6
    if ((P.olha = (P.olha || 0) - dt) < 0) { P.olha = .5; marca(ref) } trilhos(dt, ref); corpos(ref); decide(dt, auto && !P.duelo ? ref : eu, auto) /* so olhando, a estrada se arruma em volta de quem a camera mostra */; for (const b of T.lista) b.c.molhado = m; vista.clear(); T.todos = T.vistos; if (TB) { TB.todos = T.vistos; TB.vistos = T.vistos }
    let manda; const D = P.duelo; if (D?.fase === 'corre') manda = disputa(D.quem, dt, eu, auto); if (P.racha) { const Q = P.racha.quem.filter(b => b.vida.perto); if (Q.length) { const t = eu.total; if (D?.fase !== 'corre') eu.total = eu.c.percorrido + 1e6; disputa(Q, dt, eu, false); eu.total = t } }
    for (const b of T.lista) { const v = b.vida, G = genio(b); if (b.sinal) { b.sinal.alerta = v.alerta > 0 || v.faz === 'parado'; seta(b, dt) }
      if (v.faz === 'duelo' || v.faz === 'racha') continue
      if (v.faz === 'parado') { Object.assign(b.u, { gas: 0, freio: 0, volante: 0, mao: 1 }); if (b.c.toque > .04 && b.quieto) { b.quieto = false; v.susto = 1.5; v.flash = .5 } if (!b.quieto && !v.susto && abs(b.c.v) + abs(b.c.vy) < .25) b.quieto = true; continue }
      b.quieto = false
      if (v.faz === 'sai') { const lado = v.lote.lado, fundo = b.c.p.q * lado, frente = T.vistos.some(o => o !== b && Math.hypot(o.c.x - b.c.x - cos(b.c.h) * 4.4, o.c.z - b.c.z - sin(b.c.h) * 4.4) < 2.3), vem = T.vistos.some(o => { if (o === b || abs(o.c.p.q) > 9 || o.quieto) return false; const d = longe(o, b); return d < 9 && d > -20 - 3.4 * max(0, corre(o) - 8) }); v.t += dt
        if (v.vaga !== null && fundo > 14.4) { const pode = !frente && b.c.v < 4; Object.assign(b.u, { gas: pode ? .32 : 0, freio: 0, volante: 0, mao: frente ? 1 : 0 }); continue }
        v.vaga = null; if (fundo > 10.5 && vem && v.t < 40) { Object.assign(b.u, { gas: 0, freio: 0, volante: b.u.volante * .9, mao: 1 }); continue } if (fundo < 6) { v.faz = 'passeia'; v.lote = null; v.surdo = 6; continue } dirige(b, dt, min(G.passo, corre(b) + 5), fundo > 11 ? lado * 8 : 3.2, { fora: true }); continue }
      if (v.faz === 'encosta') { const l = v.lote, NV = (l.via || e).N, f = longeDe(l.via, v.i_, b); if (f < 1.6 && b.c.v < .8 || f < -6) { v.faz = 'parado'; v.vaga = null; v.t = entre(50, 120); v.surdo = 5; continue } const q = l.lado * mix(4.2, 12.4, suave(l.a - 6, l.a + 12, b.c.p.i > NV / 2 + l.a ? b.c.p.i - NV : b.c.p.i)); dirige(b, dt, min(G.passo * .75, sqrt(2 * 3 * max(0, f)) + .3), q, { fora: b.c.p.i > l.a - 8 && b.c.p.i < l.b + 20 }); continue }
      if (v.faz === 'combina') { const k = D.quem.indexOf(b), d = longe(b, eu); dirige(b, dt, max(20, corre(eu) + lim((-9 * k - d) * .6, -13, 12)), D.lado * 3.1); continue }
      if (v.convite && !v.arranca && !auto && junto_(b, eu) && longe(b, eu) < 25) { segue(b, eu, 'racha', dt); continue }
      if (v.segue && !auto) { const d = longe(eu, b); if (abs(d) > 130 || !junto_(eu, b) || corre(eu) < 6 && v.segue < 60) v.segue = 0; else { segue(b, eu, G.junto === 'fila' ? 'racha' : G.junto, dt); continue } }
      const o = v.par; if (!v.lider && o?.vida?.perto && o.vida.faz === 'passeia' && junto_(o, b) && !v.abre && !v.arranca) { segue(b, o, G.junto, dt); continue }
      if (v.abre) { dirige(b, dt, min(G.passo, max(14, corre(eu) - 5)), 5); continue }
      const espera = v.lider && o?.vida && o.vida.faz === 'passeia' && longe(b, o) > 30 ? -.22 * G.passo : 0; passeia(b, dt, v.arranca ? 15 : espera) }
    if (auto && !manda) manda = passeia(eu, dt, 0, 3); usaCarro(id); return manda }

  // ---- comecar: tres no recuo, os outros espalhados pela volta. Voce sai um pouco antes do recuo, na faixa da direita
  P.comeca = (ids, veste = () => { }) => { const id = CARRO.id; T.folha = partitura(e, 0); if (TB) { TB.folha = partitura(B, 0); partitura(B, 0, 'corrida') } partitura(e, 0, 'corrida') /* a conta do racha fica pronta antes: feita na hora, dava um soluco */; T.lista = []; T.vistos = []; T.fila = []; P.vivos = ids.map(n => { const b = T.cria(n); b.vida = novaVida(); veste(b); return b }); for (const b of P.vivos) { const o = !b.vida.par && P.vivos.find(o => o !== b && !o.vida.par && (genio(b).par === o.id || genio(o).par === b.id)); if (o) { b.vida.par = o; o.vida.par = b; o.vida.lider = false } }
    const sos = P.vivos.filter(b => !b.vida.par).sort((x, y) => genio(y).para - genio(x).para), pares = P.vivos.filter(b => b.vida.par && b.vida.lider), ficam = sos.slice(0, 3); if (ficam.length < 2 && pares.length > 1) { const b = pares.sort((x, y) => genio(x).passo - genio(y).passo)[0]; for (const x of [b, b.vida.par]) { ficam.push(x) } }
    if (R) ficam.forEach((b, n) => estacionaLonge(b, R, n ? entre(70, 160) : 7)) // o primeiro sai junto com voce
    const L = P.vivos.filter(b => b.vida.faz !== 'parado' && b.vida.lider), de = R ? R.b : 0; L.forEach((b, n) => { const m = n ? 420 + n * (e.L - 700) / L.length : 330; b.vida.i = (de + m / e.passo) % N; b.vida.v = genio(b).passo * .8; const o = b.vida.par; if (o) { o.vida.i = (b.vida.i - 4.3 + N) % N; o.vida.v = b.vida.v } }); usaCarro(id); return [((R ? R.a - 45 : e.alto) + N) % N, 3] }
  // voce assumiu o carro de um deles: o que era seu entra na vida do outro
  P.trocou = b => { if (P.duelo) { P.duelo.quem = P.duelo.quem.filter(o => o !== b); if (!P.duelo.quem.length) P.duelo = null; else sepultaDuelo() } if (P.racha?.quem.includes(b)) P.racha = null; const o = b.vida.par; if (o) { o.vida.par = null; o.vida.lider = true; if (o.vida.faz === 'racha') solta_(o) } b.vida = { ...novaVida(), perto: true, cor: 'sua' }; b.quieto = false }
  P.acaba = () => { for (const b of P.vivos) { b.quieto = false; if (b.K) b.K.posto.visible = false } T.lista = [...P.vivos]; T.vistos = null; if (TB) { TB.lista = []; TB.vistos = null; TB.todos = [] } }
  return P
}
