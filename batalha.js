// Formato tandem: um vai na frente de lado (o lider), o outro cola atras de lado (o perseguidor). Na segunda perna eles trocam. A soma das duas pernas decide.
// Como lider vale angulo, velocidade, tempo de lado e a LINHA (passar perto da beira de fora sem raspar). Como perseguidor vale a PROXIMIDADE e IMITAR o lider.
// Bater no lider por tras zera a perseguicao daquela perna. Rodar, endireitar no meio ou bater na mureta perde o que estava em jogo, como no drift de sempre.
// Uso: const B = novaBatalha({ sorte }); B.comeca('eu', 'rx7'); a cada quadro B.passo(dt, frente, atras, falta); no fim da troca B.pronto().
// frente e atras = { id, v /* m/s */, angulo /* graus */, deriva, lado: -1|1, bateu, rodou, toque /* encostou no outro */, dist /* metros entre os dois */, linha /* 0 a 1: perto da beira de fora */ }
// falta = metros que faltam para o lider acabar a perna. Nada e criado por quadro: os objetos nascem aqui e so mudam de valor.
const { abs, max, min } = Math
export const REGRA = { EMPATE: .05, GUARDA: 1, PERTO: [6, 12, 30], VEZES: [3, 2, 1], ANGULO: 8, V: 6, IMITA: 25, LONGE: 30, K: .62 }
const novoPiloto = () => ({ id: '', soma: 0, risco: 0, reto: 0, perna: [0, 0], papel: ['', ''], zerou: false, perto: 0, tempo: 0 })

export function novaBatalha({ sorte = Math.random } = {}) {
  const A = novoPiloto(), Bp = novoPiloto(), notas = {}, estado = { fase: 'espera', perna: 0, rodada: 0, lider: '', perseguidor: '', vencedor: null, motivo: '', t: 0 }
  let primeiro = ''
  const quem = id => (A.id === id ? A : Bp), guarda = P => { P.perna[estado.perna - 1] += P.risco; P.risco = 0 }, perde = P => { P.risco = 0 }
  const zeraPilotos = () => { for (const P of [A, Bp]) { P.soma = P.risco = P.reto = 0; P.perna[0] = P.perna[1] = 0; P.zerou = false; P.perto = P.tempo = 0 } }

  function comeca(a, b) { // a lidera a primeira perna
    if (estado.fase !== 'mais') { estado.rodada = 0; A.id = a; Bp.id = b; primeiro = a } else { a = primeiro; b = A.id === a ? Bp.id : A.id }
    estado.rodada++; zeraPilotos(); estado.perna = 1; estado.lider = a; estado.perseguidor = b; estado.vencedor = null; estado.motivo = ''; estado.fase = 'perna'; estado.t = 0
    quem(a).papel[0] = 'lider'; quem(b).papel[0] = 'persegue'; quem(a).papel[1] = 'persegue'; quem(b).papel[1] = 'lider'; atualiza() }

  // pontos de um quadro. lider: angulo x velocidade x linha. perseguidor: o mesmo, vezes a proximidade e o quanto imita
  function soma(P, eu, outro, lidera, dt) {
    if (eu.rodou || eu.bateu) { perde(P); P.reto = 0; return }
    if (!lidera && eu.toque && eu.dist < 7) { P.risco = 0; P.perna[estado.perna - 1] = 0; P.zerou = true } // bateu no lider por tras
    const vai = eu.deriva && eu.angulo > REGRA.ANGULO && eu.v > REGRA.V
    if (!vai) { P.reto += dt; if (P.reto > REGRA.GUARDA && P.risco > 0) guarda(P); return }
    P.reto = 0; let g = eu.angulo * eu.v * dt * REGRA.K
    if (lidera) g *= .75 + .5 * min(1, max(0, eu.linha))
    else {
      if (P.zerou) return
      const d = eu.dist, perto = d < REGRA.PERTO[0] ? REGRA.VEZES[0] : d < REGRA.PERTO[1] ? REGRA.VEZES[1] : d < REGRA.PERTO[2] ? REGRA.VEZES[2] : 0
      if (!perto) return // longe demais: nao e perseguicao
      const junto = outro.deriva && outro.angulo > REGRA.ANGULO, imita = junto ? 1 - .5 * min(1, abs(eu.angulo - outro.angulo) / REGRA.IMITA) : .5, mesmo = junto && eu.lado === outro.lado ? 1 : .6
      g *= perto * imita * mesmo; P.perto += dt * max(0, 1 - d / REGRA.LONGE); P.tempo += dt }
    P.risco += g }

  function passo(dt, frente, atras, falta) {
    if (estado.fase !== 'perna') return; estado.t += dt
    const L = quem(estado.lider), S = quem(estado.perseguidor)
    soma(L, frente, atras, true, dt); soma(S, atras, frente, false, dt)
    if (falta <= 0) { guarda(L); if (!S.zerou) guarda(S); else S.risco = 0
      if (estado.perna === 1) { estado.fase = 'troca'; estado.t = 0; const x = estado.lider; estado.lider = estado.perseguidor; estado.perseguidor = x } else fecha() }
    atualiza() }

  function pronto() { if (estado.fase !== 'troca') return; estado.perna = 2; estado.fase = 'perna'; estado.t = 0 } // acabou a troca: comeca a segunda perna

  function fecha() { A.soma = A.perna[0] + A.perna[1]; Bp.soma = Bp.perna[0] + Bp.perna[1]; const m = max(A.soma, Bp.soma)
    if (m <= 0) { estado.fase = 'fim'; estado.vencedor = null; estado.motivo = 'ninguem'; return }
    if (abs(A.soma - Bp.soma) >= REGRA.EMPATE * m) { estado.vencedor = A.soma > Bp.soma ? A.id : Bp.id; estado.motivo = 'notas'; estado.fase = 'fim'; return }
    if (estado.rodada < 2) { estado.fase = 'mais'; estado.motivo = 'empate'; return } // mais uma: as duas pernas de novo
    const pa = A.tempo ? A.perto / A.tempo : 0, pb = Bp.tempo ? Bp.perto / Bp.tempo : 0 // desempate: quem ficou mais perto como perseguidor
    estado.vencedor = abs(pa - pb) > 1e-6 ? (pa > pb ? A.id : Bp.id) : null; estado.motivo = estado.vencedor ? 'perto' : 'empate'; estado.fase = 'fim' }

  function cancela(motivo = 'cancelou') { if (estado.fase === 'fim') return; estado.fase = 'cancelada'; estado.vencedor = null; estado.motivo = motivo }
  function atualiza() { notas[A.id] = A.perna[0] + A.perna[1] + A.risco; notas[Bp.id] = Bp.perna[0] + Bp.perna[1] + Bp.risco }

  return { comeca, passo, pronto, cancela, REGRA,
    get fase() { return estado.fase }, get perna() { return estado.perna }, get rodada() { return estado.rodada }, get lider() { return estado.lider }, get perseguidor() { return estado.perseguidor },
    get vencedor() { return estado.vencedor }, get motivo() { return estado.motivo }, get notas() { return notas }, get pernas() { return { [A.id]: A.perna, [Bp.id]: Bp.perna } },
    get pertos() { return { [A.id]: A.tempo ? A.perto / A.tempo : 0, [Bp.id]: Bp.tempo ? Bp.perto / Bp.tempo : 0 } } }
}
