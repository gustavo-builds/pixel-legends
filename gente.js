// torcem para quem vem de lado, apontam para quem passa voando, acenam para quem chega e para quem pisca o farol. Com chuva, correm para o quiosque.
// So numeros, sem 3D, para dar para testar sem abrir o jogo. O corpo e o de boneco.js. O deque fica atras do guard-rail: carro nenhum chega nelas.
// Medidas do deque: s = metros ao longo da estrada a partir do meio do mirante; q = metros para o lado do mar a partir da beira de dentro. Angulo a: 0 = para onde s cresce, PI/2 = mar, -PI/2 = pista.
const { PI, sin, cos, abs, min, max, hypot, atan2, exp, floor } = Math
const lim = (v, a, b) => v < a ? a : v > b ? b : v, volta = a => atan2(sin(a), cos(a)), MAR = PI / 2, PISTA = -PI / 2
export const ALTO = .10, BANCO = .46 // o piso do deque e o assento, em metros
const ANDA = 1.25, CORRE = 3.1, CORREDOR = 3.85, SENTA = .8, VE = 58 // m/s; a faixa livre entre os bancos e as lunetas; segundos para sentar ou levantar; ate onde um carro chama atencao
const BANCOS = [-19, -11.5, 5, 12.5]
// os lugares. Os de dois sao para a dupla (d = quanto cada uma fica do meio)
const LUGAR = [...BANCOS.flatMap(s => [-.52, .52].map(d => ({ k: 'banco', s: s + d, q: 2.44, a: MAR, m: s }))), ...[-15.2, -3.5, 8.7].map(s => ({ k: 'luneta', s, q: 4.84, a: MAR })), ...[-23, -7.4, -.6, 2.2, 15.4].map(s => ({ k: 'mar', s, q: 5.58, a: MAR })), ...[-15.4, -8.2, -3, 1.4, 8.8, 16].map(s => ({ k: 'pista', s, q: .8, a: PISTA }))]
const ABRIGO = [{ s: 18.72, q: 1.9, a: PI }, { s: 18.72, q: 2.75, a: PI }, { s: 19.5, q: .72, a: PISTA }, { s: 22.8, q: .72, a: PISTA }].map(l => ({ k: 'abrigo', ...l }))
// quem e quem: curioso = quanto olha para a pista; festa = quanto comemora; calmo = quanto demora em cada lugar
export const QUEM = [
  { id: 'homem-vermelho', fixo: { k: 'quiosque', s: 21.2, q: 2.7, a: PISTA }, curioso: .8, festa: .6, calmo: 1 },
  { id: 'mulher-rosa', par: 2, curioso: .7, festa: 1, calmo: 1.1 }, { id: 'mulher-verde', par: 1, curioso: .6, festa: .9, calmo: 1.1 },
  { id: 'homem-cinza', curioso: 1, festa: .9, calmo: .8 }, { id: 'mulher-roxa', curioso: .5, festa: .7, calmo: 1.4 }]
export const DURA = { acenar: 1.6, apontar: 2.4, torcer: 1.2, comemorar: .8 }

export function novaGente(e, sorte = Math.random) {
  const B = e.mirante; if (!B) return null; const { a, b, lado: L } = B.mirante, m = (a + b) / 2, i = floor(m), f = m - i, le = v => v[i] + (v[i + 1] - v[i]) * f, Ox = le(B.x), Oy = le(B.y), Oz = le(B.z), Tx = le(B.tx), Tz = le(B.tz), Q0 = B.fechada[L > 0 ? 1 : 0][(a + b) >> 1] + .75, rumo = atan2(Tz, Tx), entre = (a, b) => a + (b - a) * sorte()
  const P = QUEM.map((w, n) => ({ n, id: w.id, w, s: 0, q: 0, a: 0, vs: 0, vq: 0, v: 0, x: 0, y: Oy + ALTO, z: 0, h: 0, lugar: null, faz: 'fica', t: 0, senta: 0, passo: 0, n_: 0, S: [0, 0, 0, 0, 0], Q: [0, 0, 0, 0, 0], gesto: '', gt: 0, gdura: 0, vem: '', espera: 0, folga: 0, cabeca: 0, alvo: -1, ps: 0, pq: 0, olha: 0, calor: 0, sauda: false, corre: false, pressa: 0 }))
  const carros = new Map() // o que cada carro ja fez por aqui
  let piscadas = -1, chove = false, tInicio = true, venceu = null // venceu: o carro que ganhou a ultima batalha de drift
  const G = { gente: P, e, meio: [Ox, Oy + ALTO, Oz], rumo, L, Q0, get chove() { return chove } }
  const mundo = p => { p.x = Ox + Tx * p.s - Tz * L * (Q0 + p.q); p.z = Oz + Tz * p.s + Tx * L * (Q0 + p.q); p.h = L > 0 ? rumo + p.a : rumo - p.a }
  const livre = l => !P.some(o => o.lugar === l), serve = (l, k) => l.k === k && livre(l)
  function escolhe(p) { const o = p.w.par, r = sorte(); let k = r < .28 ? 'mar' : r < .52 ? 'banco' : r < .76 ? 'luneta' : 'pista'; if (o && k === 'luneta') k = 'mar'; if (p.lugar?.k === k) k = k === 'mar' ? 'pista' : 'mar'; let bom = null, n = 0
    for (const l of LUGAR) if (serve(l, k) && (!o || k !== 'banco' || LUGAR.every(x => x.m !== l.m || x.k !== 'banco' || livre(x))) && !(abs(l.s - p.s) < 3)) { n++; if (sorte() < 1 / n) bom = l } return bom || LUGAR.find(l => serve(l, 'mar') || serve(l, 'pista')) }
  // a dupla fica no mesmo lugar, uma de cada lado; no banco, um assento para cada
  const vizinho = l => l.k === 'banco' ? LUGAR.find(x => x.m === l.m && x.k === 'banco' && x !== l) : (l.dois ||= { ...l, s: l.s + .92, dono: l })
  const ocupa = (p, l) => { p.lugar = l; p.faz = 'fica'; p.s = l.s; p.q = l.q; p.a = l.a; p.senta = l.k === 'banco' ? 1 : 0; p.vs = p.vq = p.v = 0; p.t = entre(6, 40) * p.w.calmo; mundo(p) }
  // o caminho: sai para o corredor, anda por ele e entra no lugar. Cada sentido usa um lado do corredor
  const vai = (p, l, corre = false) => { const s0 = p.s, c = CORREDOR + (l.s > s0 ? .2 : -.2), frente = l.k === 'abrigo' && l.a === PISTA, no = (s, q) => { p.S[p.n_] = s; p.Q[p.n_++] = q }; p.n_ = 0; p.passo = 0; p.lugar = l; p.corre = corre
    if (s0 > 18.9) { no(18.2, .72); no(17.7, c) } else if (frente && p.q < 1.7) no(18.2, .72); else if (abs(l.s - s0) > 1.3 || frente) no(s0, c); if (frente) { if (p.Q[p.n_ - 1] > 1) { no(17.7, c); no(18.2, .72) } } else if (p.n_) no(l.s, c); no(l.s, l.k === 'banco' ? 3.12 : l.q); p.faz = p.senta > 0 ? 'levanta' : 'anda' }
  const muda = p => { const o = p.w.par ? P[p.w.par] : null, l = escolhe(p); if (!l) return; p.vem = ''; vai(p, l); if (o) { vai(o, vizinho(l)); o.pressa = entre(.2, .7); o.t = p.t = 0 } }
  G.arruma = () => { for (const p of P) p.lugar = null; for (const p of P) { p.gesto = p.vem = ''; p.alvo = -1; p.cabeca = p.calor = 0; if (p.w.fixo) ocupa(p, p.w.fixo); else if (chove) ocupa(p, ABRIGO[p.n - 1]); else if (!p.w.par || p.w.par > p.n) { ocupa(p, escolhe(p)); if (p.w.par) ocupa(P[p.w.par], vizinho(p.lugar)) } } tInicio = false }
  const pede = (p, g, em, vezes = 1) => { if (p.gesto || p.vem || p.folga > 0 || p.faz === 'levanta' || p.faz === 'senta') return false; p.vem = g; p.espera = em; p.gdura = DURA[g] * vezes; return true }
  // UM QUADRO. m = { carros: lista de { id, c } , eu, piscadas: quantas vezes voce ja piscou o farol, chuva, ape: { x, z } ou null, briga(b): esta em racha? }
  G.anda = (dt, m) => { if (tInicio) { chove = m.chuva > .3; G.arruma() } if (!(dt > 0)) return
    if (!chove && m.chuva > .3) { chove = true; for (const p of P) if (!p.w.fixo) { p.gesto = p.vem = ''; vai(p, ABRIGO[p.n - 1], true); p.pressa = entre(0, .9) } } else if (chove && m.chuva < .12) { chove = false; for (const p of P) p.t = entre(3, 14) }
    // ---- o que se passa na pista
    let melhor = -1, forca = 0, ms = 0, mq = 0, gritos = 0; const piscou = piscadas >= 0 && m.piscadas > piscadas; piscadas = m.piscadas
    for (const b of m.carros) { const c = b.c, dx = c.x - Ox, dz = c.z - Oz; if (abs(dx) + abs(dz) > 160) { const k = carros.get(b.id); if (k) { k.festa = max(0, k.festa - dt); k.saudou = false; k.lado = k.voou = 0 } continue } const s = dx * Tx + dz * Tz, q = (-dx * Tz + dz * Tx) * L - Q0, d = hypot(max(0, abs(s) - 20), q), V = hypot(c.v, c.vy); let k = carros.get(b.id); if (!k) carros.set(b.id, k = { saudou: false, lado: 0, voou: 0, festa: 0 }); k.festa = max(0, k.festa - dt)
      const I = d > VE ? 0 : V / 30 + (c.deriva ? 1 : 0) + (c.queima ? 1.2 : 0) + (b === m.eu ? .25 : 0) - d / 90; if (V > 3 || c.queima) if (I > forca) { forca = I; melhor = 1; ms = s; mq = q }
      k.lado = d < 46 && (c.deriva && V > 7 || c.queima) ? k.lado + dt : 0; k.voou = V > 33 && d < 36 ? k.voou + dt : 0
      if (k.lado > .35 && !k.festa) { k.festa = 5; gritos = 2; for (const p of P) if (sorte() < p.w.festa) pede(p, sorte() < .5 ? 'torcer' : 'comemorar', entre(.1, .7), sorte() < .5 ? 2 : 3) } // de lado ou queimando pneu: festa
      else if (k.voou > .1 && !k.festa) { k.festa = 8; const briga = m.briga?.(b); for (const p of P) if (sorte() < p.w.festa * (briga ? .85 : .6)) pede(p, briga ? 'torcer' : 'apontar', entre(.05, .5), briga ? 2 : 1) }
      if (!k.saudou && V < 6 && d < 24) { k.saudou = true; let n = b === m.eu ? 2 : 1; for (const p of P) if (n && abs(p.s - s) < 26 && sorte() < .6 && pede(p, 'acenar', entre(.4, 1.5))) n-- } // chegou alguem
      if (piscou && b === m.eu && d < 50) for (const p of P) if (sorte() < .85) pede(p, p.w.festa > .85 && sorte() < .3 ? 'comemorar' : 'acenar', entre(.25, 1.2), 1) } // voce piscou o farol: elas respondem
    if (m.vence && m.vence !== venceu) { venceu = m.vence; for (const p of P) if (sorte() < .9) pede(p, sorte() < .55 ? 'comemorar' : 'apontar', entre(.2, 1.1), 2) } else if (!m.vence) venceu = null // ganhou a batalha: festa e dedo apontado
    let as = 0, aq = 0; if (m.ape) { const dx = m.ape.x - Ox, dz = m.ape.z - Oz; as = dx * Tx + dz * Tz; aq = (-dx * Tz + dz * Tx) * L - Q0 }
    for (const p of P) { const w = p.w; p.folga = max(0, p.folga - dt); p.pressa = max(0, p.pressa - dt)
      // ---- para quem ela olha: voce a pe bem perto, ou o carro que mais chama atencao
      const ve = m.ape && hypot(as - p.s, aq - p.q) < 7.5; if (ve && !p.sauda) { p.sauda = true; pede(p, 'acenar', .3) } else if (!m.ape || hypot(as - p.s, aq - p.q) > 16) p.sauda = false
      const quer = ve ? 1.5 : melhor > 0 ? forca * w.curioso : 0; p.calor += ((quer > .42 ? 1 : 0) - p.calor) * (1 - exp(-dt * (quer > .42 ? 5 : 1.3))); if (quer > .42) { const x = ve ? as : ms, y = ve ? aq : mq, k = p.alvo < 0 ? 1 : 1 - exp(-dt * 14); p.ps += (x - p.ps) * k; p.pq += (y - p.pq) * k; p.alvo = 1 } else if (p.calor < .05) p.alvo = -1
      const para = p.alvo > 0 ? atan2(p.pq - p.q, p.ps - p.s) : p.a
      // ---- o gesto que vem e o que esta fazendo
      if (p.vem) { p.espera -= dt; if (p.espera <= 0) { if (p.senta > 0) { if (p.faz === 'fica') { p.faz = 'levanta'; p.passo = -1; p.n_ = 0 } } else { p.gesto = p.vem; p.vem = ''; p.gt = 0 } } }
      if (p.gesto) { p.gt += dt; if (p.gt >= p.gdura) { p.gesto = ''; p.folga = entre(3, 7) } }
      let vira = null
      if (p.faz === 'levanta') { p.senta = max(0, p.senta - dt / SENTA); p.q = 2.44 + .68 * (1 - p.senta); if (!p.senta) { p.faz = p.passo < 0 ? 'depe' : 'anda'; p.t = entre(5, 9) } }
      else if (p.faz === 'senta') { p.senta = min(1, p.senta + dt / SENTA); p.q = 2.44 + .68 * (1 - p.senta); if (p.senta === 1) { p.faz = 'fica'; p.t = entre(28, 70) * w.calmo } }
      else if (p.faz === 'anda') { const j = p.passo, fim = j === p.n_ - 1, ds = p.S[j] - p.s, dq = p.Q[j] - p.q, d = hypot(ds, dq), parada = p.gesto || p.pressa > 0; let v = parada ? 0 : p.corre ? CORRE : ANDA * (.9 + .05 * p.n); if (fim) v = min(v, max(.35, d * 2.2)); let us = d ? ds / d : 0, uq = d ? dq / d : 0, ls = 0, lq = 0
        if (v > 0 && d > .3) for (const o of P) { if (o === p || o.w.fixo) continue; const x = o.s - p.s, y = o.q - p.q, l = hypot(x, y), frente = x * us + y * uq; if (l > 1.25 || frente < .1) continue; const lado = -x * uq + y * us, f = 1.25 - l, foge = lado > .02 || abs(lado) <= .02 && p.n > o.n ? -1 : 1; ls += -uq * foge * f * 1.3; lq += us * foge * f * 1.3; if (hypot(o.vs, o.vq) > .3 && o.vs * us + o.vq * uq > 0) v *= 1 - .7 * f } // tem alguem no caminho: abre para o lado; se vai para o mesmo lado, espera
        const k = 1 - exp(-dt * 7); p.vs += (us * v + ls - p.vs) * k; p.vq += (uq * v + lq - p.vq) * k; { const V = hypot(p.vs, p.vq), teto = p.corre ? 3.5 : 1.6; if (V > teto) { p.vs *= teto / V; p.vq *= teto / V } }
        p.s += p.vs * dt; p.q += p.vq * dt; if (p.q > 1.9 && p.q < 2.75) for (const s of BANCOS) if (abs(p.s - s) < 1.18) p.q = p.q < 2.3 ? 1.9 : 2.75; if (hypot(p.vs, p.vq) > .2) vira = atan2(p.vq, p.vs); if (d < (fim ? .07 : .4)) { if (!fim) { p.passo++; if (p.lugar === ABRIGO[2] && p.passo === p.n_ - 1) { const o = P.find(o => o.lugar === ABRIGO[3]); if (o && o.faz === 'anda' && o.passo < o.n_ - 1) { p.lugar = ABRIGO[3]; o.lugar = ABRIGO[2]; p.S[p.passo] = p.lugar.s; o.S[o.n_ - 1] = o.lugar.s } } /* quem chega primeiro vai para o fundo */ } else { p.vs = p.vq = 0; p.faz = 'chega' } } }
      else if (p.faz === 'chega') { vira = p.lugar.a; { const k = 1 - exp(-dt * 8), j = p.n_ - 1; if (j >= 0 && p.passo === j) { p.s += (p.S[j] - p.s) * k; p.q += (p.Q[j] - p.q) * k } } if (abs(volta(p.lugar.a - p.a)) < .12) { if (p.lugar.k === 'banco') p.faz = 'senta'; else { p.faz = 'fica'; p.t = entre(20, 50) * w.calmo } } }
      else if (p.faz === 'depe') { vira = p.lugar.a; if (!p.gesto && !p.vem && p.calor < .2 && (p.t -= dt) < 0) p.faz = 'chega' } // levantou para torcer: quando acalma, senta de novo
      else { vira = p.lugar.a; const guia = !w.par || p.n < w.par; if (!w.fixo && !chove && guia && !p.gesto && !p.vem && p.calor < .3 && (p.t -= dt) < 0 && P[w.par || p.n].faz === 'fica') muda(p) }
      if (p.faz !== 'anda') { p.vs = p.vq = 0 }
      // a dupla conversa: quando nada acontece, uma se vira um pouco para a outra
      const o = w.par ? P[w.par] : null, papo = o && p.faz === 'fica' && o.faz === 'fica' && !p.gesto ? atan2(o.q - p.q, o.s - p.s) : null
      if (p.faz !== 'levanta' && p.faz !== 'senta' && !(p.senta > 0)) { if (p.gesto && p.alvo > 0) vira = para; else if (p.faz === 'fica' || p.faz === 'depe') { if (p.calor > .5 && p.alvo > 0 && (p.lugar.k !== 'luneta' || forca > 1.3)) { const d = volta(para - p.lugar.a), livre = p.lugar.k === 'abrigo' || w.fixo ? .5 : 9; vira = p.lugar.a + lim(d, -livre, livre) } else if (papo !== null) vira = p.lugar.a + lim(volta(papo - p.lugar.a), -.6, .6) }
        if (vira !== null) { const d = volta(vira - p.a), passo = min(abs(d), dt * (p.faz === 'anda' ? 6 : 3.4) * min(1, .25 + abs(d) * 1.6)); p.a = volta(p.a + (d < 0 ? -passo : passo)); p.giro = passo / dt } else p.giro = 0 } else p.giro = 0
      // a cabeca chega primeiro que o corpo
      const mira = p.alvo > 0 && p.calor > .25 && !(p.lugar.k === 'luneta' && p.faz === 'fica' && forca < 1.3) ? volta(para - p.a) : papo !== null ? volta(papo - p.a) * (.55 + .45 * sin(p.olha * .7 + p.n * 2)) : p.faz === 'fica' && p.lugar.k !== 'luneta' ? .45 * sin(p.olha * .43 + p.n) * sin(p.olha * .19) : 0; p.olha += dt; p.cabeca += (lim(abs(mira) > 2.5 ? 0 : mira, -1.05, 1.05) - p.cabeca) * (1 - exp(-dt * 6))
      p.v = max(hypot(p.vs, p.vq), p.faz === 'anda' ? 0 : min(.5, (p.giro || 0) * .22)); mundo(p) }
    // duas andando nao se atravessam
    for (let i = 1; i < P.length; i++) for (let j = 1; j < i; j++) { const a = P[i], b = P[j]; if (a.faz !== 'anda' && b.faz !== 'anda') continue; const ds = a.s - b.s, dq = a.q - b.q, d = hypot(ds, dq); if (d > .44 || d < .001) continue; const k = (.44 - d) / d * min(1, dt * 2.5); if (a.faz === 'anda') { a.s += ds * k; a.q += dq * k } if (b.faz === 'anda') { b.s -= ds * k; b.q -= dq * k } }
    G.gritos = gritos }
  return G
}
