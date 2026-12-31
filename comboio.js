// Um carro passeando vira lider, outro encaixa atras e os dois (ate quatro) andam em fila na mesma faixa.
// Quem aceita avisa com duas piscadas de pisca-alerta. O jogador entra dando seta para o lado da fila.
// No fim, dois de cada tres comboios param juntos no recuo ou no mirante; no outro, alguem desiste e segue sozinho.
// So numeros: sem Three.js, sem HTML, sem som. O modulo decide; o jogo desenha e dirige. Nao importa nada do jogo.
//
// Contrato (o mesmo do resumo, com tres campos a mais, marcados com +):
//   mundo.carros[i] = { id, eu, s, q, v, sentido, genio, livre, quer, +seta }
//     genio = a ficha do GENIO de passeio.js (passo em m/s, junto, par...)
//     livre = pode ser convidado agora (nao esta em racha, duelo, parado, encostando nem saindo)
//     seta  = + a seta acesa agora (-1, 0 ou 1). So e lida no carro do jogador
//     quer  = objeto fixo que este modulo preenche: { manda, v, q, seta, pisca, alerta, para }
//       manda  = + true enquanto o comboio dirige este carro. Falso: o jogo faz o de sempre e ignora o resto
//       alerta = segundos de pisca-alerta que faltam (1,36 s = duas piscadas no ritmo de sinais.js)
//       para   = true: encoste no proximo lugar de parar, como o jogo ja faz no 'encosta'
//   mundo.estrada = { L, livre(s, carro), recuo(s, carro), +salto(s, carro) }
//     (o carro vai junto como segundo valor: com o mirante, o s sozinho nao diz em que estrada ele esta)
//     salto(s) = + opcional: metros ate o proximo salto a frente (Infinity se nao ha)
//     curva(s, carro) = + opcional: 0 na reta, 1 na curva mais fechada dos proximos 120 m (o lider ganha ritmo)
//   carros[i] do jogador: + gas (o pedal de 0 a 1, antes do ajuste). Usado so para a saida da fila
//   Andar em grupo: depois do passo, o jogo le grupo { ativo, na, lider, ritmo, teto, kmh, nitro, rotulo }
//     e troca o pedal do jogador por pedal(gas, dt). Freio e freio de mao continuam como sempre;
//   mundo.frente(a, b) = + opcional: quantos metros a esta na frente de b (o longe() de passeio.js).
//     Sem ela, a conta e pela volta: s de a menos s de b, dentro de L. Com o mirante, mande a do jogo.
// Regras do modulo: passo(dt, mundo) uma vez por quadro, sem criar lista nem objeto por quadro
// (o estado de cada carro nasce uma vez, na primeira vez que ele aparece). O acaso vem de sorte().

const { abs, min, max, sign } = Math

export const COMBOIO = {
  MAX: 4,              // carros por comboio, contando o jogador
  FAIXA: 3.4,          // metros do meio: a faixa de quem anda sozinho
  VAO: 10,             // metros minimos ate o carro da frente (centro a centro)
  SEG: 1.0,            // segundos ate o carro da frente, na estrada aberta (a 120 km/h, uns 33 m)
  SEG_CUIDADO: 1.5,    // onde estrada.livre(s) diz nao: tunel, obra
  SEG_SALTO: 2.0,      // perto de um salto: ninguem cai em cima do outro
  ANTES_SALTO: 150,    // metros antes do salto em que a fila ja abre
  FREIO: 3.5,
  ACELERA: 3,          // m/s por segundo: o quanto pode subir
  CONVITE: [15, 120],  // metros atras de quem puxa em que um carro pode decidir entrar
  DIF: 7,              // m/s (25 km/h): diferenca maxima de passeio entre quem entra e o lider
  ALERTA: 1.36,        // segundos de alerta: duas piscadas (sinais.js pisca a cada 0,68 s)
  ENTRA_EU: [40, 2],   // o jogador: ate 40 m atras do ultimo, com a seta para o lado da fila por 2 s
  LIDERA_EU: [6, 60, 5, 3], // o jogador vira lider: de 6 a 60 m na frente do lider, ate 5 m/s de diferenca, por 3 s
  PERDE: 120,          // metros: mais longe que isso do carro da frente, saiu da fila
  DURA: [120, 300],    // segundos de comboio, sorteado no comeco
  ESPERA: [20, 45],    // segundos entre um comboio e o proximo (era 40 a 90: com a fisica do jogo quase nunca saia um)
  TENTA: [3, 7],       // ninguem topou agora: segundos ate olhar de novo (era 10 a 25)
  PARA: [40, 600],     // metros ate o lugar de parar em que a fila decide encostar
  PARAM_JUNTOS: 2 / 3,
  QUER: { fila: .9, drift: .5, racha: .25 }, // chance de topar entrar, pelo jeito de andar
  GRUPO_VAO: 20,       // metros que o carro do jogador guarda sozinho do carro da frente
  FOLGA: 2.8,          // m/s (10 km/h): pe no fundo deixa passar o ritmo para fechar o vao...
  TRAVA: 8,            // ...ate 8 m do carro da frente, onde a trava volta e segura
  RAMPA: 1.2,          // o pedal de verdade sobe no maximo isso por segundo (0 a 1): sem tranco
  ARRANQUE: [8, .45],  // abaixo de 8 m/s o pedal nao passa de 45%: nao queima pneu saindo do recuo
  SAIR: .6,            // segundos de seta para o lado de fora com pe no fundo para sair da fila
  RITMO: [1.04, .88, 250, .85], // o lider: solta 4% na reta, cai para 88% na curva fechada, e chegando a menos de 250 m do recuo ou do mirante vai baixando ate 85%
}

export function novoComboio({ sorte, ...ajuste } = {}) {
  const K = { ...COMBOIO, ...ajuste }
  const entre = ([a, b]) => a + (b - a) * sorte()
  const fila = []                // ids na ordem da fila: fila[0] e o lider
  const est = new Map()          // id -> estado do carro dentro do comboio (nasce uma vez)
  const conta = { formados: 0, pararam: 0, desistiram: 0, desfeitos: 0 }
  let fase = 'nada'              // nada | anda | parando
  let t = 0, tFase = 0, espera = entre(K.ESPERA), olha = 0, duracao = 0, fim = 'para', novo = null, desiste = null
  let M = null, agora = 0
  const grupo = { ativo: false, na: false, lider: false, ritmo: 0, teto: 0, kmh: 0, nitro: true, rotulo: '', freio: 0 } // o que o jogador sente (objeto fixo)
  let pedalAntes = 0, sairT = 0, kmhF = 0, solto = 0
  let eu = null                  // o carro do jogador neste quadro

  const de = id => est.get(id)   // estado de um carro
  const carro = id => de(id)?.c  // o objeto do mundo deste quadro
  const frente = (a, b) => { if (M.frente) return M.frente(a, b); const L = M.estrada.L; let d = (a.s - b.s) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d }
  const naFila = id => fila.indexOf(id) >= 0
  // da para encaixar atras de a sem freada forte? (quem vem rapido demais e perto demais passa reto, como hoje)
  const cabe = (a, b, d) => { const dv = b.v - a.v; return dv <= 2 /* ate 7 km/h de sobra: e so tirar o pe */ || d - max(K.VAO, K.SEG * a.v) >= dv * dv / (2 * 2.5) }
  const chance = (b, a) => { if (b.genio?.par === a.id || a.genio?.par === b.id) return .95; return (K.QUER[b.genio?.junto] ?? .5) * (a.genio?.junto === 'racha' ? .5 : 1) }

  function comanda(id, liga) { const s = de(id); if (liga && !s.manda) s.vq = s.c.v; s.manda = liga; if (!liga) { s.para = false; s.firme = 0; s.pede = 0; s.aperto = false; s.g = undefined } }
  function solta(id) { comanda(id, false); const i = fila.indexOf(id); if (i >= 0) fila.splice(i, 1) }
  function acaba(como) { for (let i = fila.length - 1; i >= 0; i--) comanda(fila[i], false); fila.length = 0; novo = null; fase = 'nada'; espera = entre(K.ESPERA); conta[como]++ }

  // ---- 1. Comecar: um carro livre puxa, outro que vem atras resolve entrar ----
  function forma() {
    const C = M.carros
    for (let i = 0; i < C.length; i++) { const a = C[i]; if (a.eu || !a.livre) continue
      if (eu && (a.sentido !== eu.sentido || abs(frente(a, eu)) > 300)) continue // so onde o jogador pode ver
      if (a.v < .8 * (a.genio?.passo ?? a.v)) continue // quem acabou de sair do recuo ainda nao puxa fila
      for (let j = 0; j < C.length; j++) { const b = C[j]; if (b === a || b.eu || !b.livre || b.sentido !== a.sentido) continue
        const par = b.genio?.par === a.id || a.genio?.par === b.id, d = frente(a, b) // a dupla fixa ja anda colada: e a semente do comboio, entra de perto
        if (d < (par ? 3 : K.CONVITE[0]) || d > K.CONVITE[1] || !cabe(a, b, d)) continue
        if (abs((b.genio?.passo ?? b.v) - (a.genio?.passo ?? a.v)) > K.DIF) continue
        if (sorte() >= chance(b, a)) return false // nao topou: tenta de novo daqui a pouco
        fila.length = 0; fila.push(a.id, b.id); comanda(a.id, true); comanda(b.id, true); novo = b.id; de(b.id).firme = 0
        fase = 'anda'; t = 0; duracao = entre(K.DURA); fim = sorte() < K.PARAM_JUNTOS ? 'para' : 'desiste'; desiste = null; conta.formados++; return true } }
    return false
  }

  // ---- 2. Mais gente: outro carro de passeio, ou o jogador, encaixa atras do ultimo ----
  function cresce(dt) {
    const ultimo = carro(fila[fila.length - 1]); if (!ultimo) return
    if (eu && !naFila(eu.id) && fila.length < K.MAX && eu.sentido === ultimo.sentido) { // o jogador pede com a seta
      const s = de(eu.id), d = frente(ultimo, eu), dq = ultimo.q - eu.q, lado = abs(dq) > .8 ? sign(dq) : sign(ultimo.q) || 1
      s.quis = eu.seta === lado ? 4 : eu.seta ? 0 : max(0, (s.quis || 0) - dt)
      s.pede = !solto && d > 0 && d <= K.ENTRA_EU[0] && s.quis > 0 ? s.pede + dt : 0
      if (s.pede >= K.ENTRA_EU[1]) { s.pede = s.quis = 0; fila.push(eu.id); de(ultimo.id).alerta = K.ALERTA; return } }
    if (novo || fila.length >= K.MAX || (olha -= dt) > 0) return; olha = 6
    for (const b of M.carros) { if (b.eu || !b.livre || naFila(b.id) || b.sentido !== ultimo.sentido) continue
      const d = frente(ultimo, b); if (d < K.CONVITE[0] || d > K.CONVITE[1] + 30 || !cabe(ultimo, b, d)) continue
      if (abs((b.genio?.passo ?? b.v) - velFila()) > K.DIF + 3) continue
      if (sorte() < chance(b, ultimo) * .6) { fila.push(b.id); comanda(b.id, true); novo = b.id; de(b.id).firme = 0 } return }
  }

  // a velocidade da fila: um pouco abaixo do passeio do membro mais lento (o jogador nao conta)
  function velFila() { let v = Infinity; for (const id of fila) { const c = carro(id); if (c && !c.eu) v = min(v, (c.genio?.passo ?? c.v) * .95) } return v === Infinity ? 30 : v }
  function segundos(c) { const E = M.estrada; if (E.salto && E.salto(c.s, c) < K.ANTES_SALTO) return K.SEG_SALTO; return E.livre(c.s, c) ? K.SEG : K.SEG_CUIDADO }
  const vao = (frenteC, c) => max(K.VAO, segundos(c) * max(frenteC.v, c.v))

  function jogador(dt) {
    if (!eu) return; const s = de(eu.id), k = fila.indexOf(eu.id)
    if (k > 0) { const f = carro(fila[k - 1]); if (!f || f.sentido !== eu.sentido || frente(f, eu) > K.PERDE || frente(eu, f) > 2) { fila.splice(k, 1); s.lidera = 0; s.viuSeta = 0 } return }
    if (k === 0) { const atras = carro(fila[1]); if (!atras || frente(eu, atras) > K.PERDE) { fila.splice(0, 1) } return }
    const L = carro(fila[0]); if (!L || L.sentido !== eu.sentido) return
    const d = frente(eu, L); if (d > K.PERDE || d < -K.PERDE) { s.lidera = 0; return }
    if (eu.seta) s.viuSeta = 3
    s.viuSeta = max(0, (s.viuSeta || 0) - dt)
    s.lidera = d >= K.LIDERA_EU[0] && d <= K.LIDERA_EU[1] && abs(eu.v - L.v) <= K.LIDERA_EU[2] && s.viuSeta > 0 ? (s.lidera || 0) + dt : 0
    if (s.lidera >= K.LIDERA_EU[3] && fila.length < K.MAX) { fila.unshift(eu.id); s.lidera = 0; de(L.id).alerta = K.ALERTA } // quem puxava agradece e passa a seguir
  }

  // ---- 4. Cada um: o lider puxa na velocidade da fila; quem vem atras guarda o vao do carro da frente ----
  function dirige(dt) {
    const lider = carro(fila[0]); if (!lider) return
    const alvo = velFila(); let estica = false
    for (let k = 1; k < fila.length; k++) { const c = carro(fila[k]), f = carro(fila[k - 1]); if (c && f && fila[k] !== novo && frente(f, c) > 2.5 * vao(f, c)) estica = true }
    for (let k = 0; k < fila.length; k++) { const id = fila[k], c = carro(id), s = de(id); if (!c || c.eu) continue
      let vt
      if (k === 0) vt = (estica ? alvo * .85 : alvo) * ritmo(c) // quem ficou para tras: o lider alivia
      else { const f = carro(fila[k - 1]), d = frente(f, c), g0 = vao(f, c), chega = id === novo ? 8 : 4
        s.g = s.g === undefined ? min(g0, max(K.VAO, d)) : g0 > s.g ? min(g0, s.g + 5 * dt) : g0 // o vao maior (tunel, salto) cresce aos poucos, 5 m por segundo: ninguem da tranco
        const g = s.g, firme = max(K.VAO, K.SEG * f.v) // firme = o vao normal, sem cuidado extra
        vt = f.v + Math.max(-6, Math.min(chega, .35 * (d - g), Math.sqrt(2 * 3 * max(0, d - g)))) // chega perto so na velocidade em que ainda da para igualar freando de leve
        if (d < K.VAO * .8) vt = min(vt, f.v - 2); s.aperto = d < .6 * firme // perto demais de verdade: pode frear mais forte (isso e motivo)
        if (id === novo) { s.firme = abs(d - g) < .35 * g && abs(c.v - f.v) < 2 ? s.firme + dt : 0; if (s.firme >= 1) { novo = null; de(fila[k - 1]).alerta = K.ALERTA } } // encaixou: o da frente agradece
        if (d > K.PERDE + 30 && id !== novo) s.tchau = (s.tchau || 0) + dt; else s.tchau = 0 }
      s.vt = max(0, vt) }
  }

  // o ritmo do lider: solta na reta, segura na curva, vai baixando chegando no lugar de parar
  function ritmo(c) { const E = M.estrada, R = K.RITMO, k = E.curva ? min(1, max(0, E.curva(c.s, c))) : 0, r = E.recuo(c.s, c)
    return (R[0] + (R[1] - R[0]) * k) * (r < R[2] ? R[3] + (1 - R[3]) * r / R[2] : 1) }

  // ---- 6. Andar em grupo: o que muda no pedal do jogador quando ele esta na fila ----
  function sente(dt) {
    const k = eu ? fila.indexOf(eu.id) : -1, L = carro(fila[0])
    grupo.na = k >= 0; grupo.lider = k === 0; grupo.ativo = k > 0; grupo.nitro = k < 0
    if (k < 0 || !L) { kmhF = 0; if (grupo.rotulo) grupo.rotulo = ''; grupo.kmh = 0; grupo.freio = 0; return }
    kmhF = kmhF ? kmhF + (L.v * 3.6 - kmhF) * (1 - Math.exp(-dt / 1.5)) : L.v * 3.6 // o numero nao fica pulando
    const n = Math.round(kmhF); if (n !== grupo.kmh || !grupo.rotulo) { grupo.kmh = n; grupo.rotulo = 'Em comboio · ' + n + ' km/h' } // texto novo so quando o numero muda
    if (k > 0) { const f = carro(fila[k - 1]), d = frente(f, eu)
      grupo.teto = d <= K.TRAVA ? max(0, f.v - 1) : f.v + K.FOLGA * min(1, (d - K.TRAVA) / (K.GRUPO_VAO - K.TRAVA))
      grupo.ritmo = min(grupo.teto, max(0, f.v + max(-6, min(3, .35 * (d - K.GRUPO_VAO)))))
      // a trava segura de verdade: perto da trava, se o da frente freia ou voce chega mais rapido, o carro freia junto (no maximo 60%). O freio do jogador continua valendo por cima
      const af = de(f.id).af, fecha = eu.v - f.v, folga = d - K.TRAVA
      if (af < -.5 && d < K.GRUPO_VAO) grupo.teto = min(grupo.teto, max(0, f.v - .5)), grupo.ritmo = min(grupo.ritmo, grupo.teto) // o da frente esta freando: tira o pe ja
      const quer = folga < 6 + 2 * max(0, fecha) ? min(0, af) - (fecha > 0 ? min(1.2 * fecha, .7 * fecha * fecha / max(.5, folga)) : 0) + .5 * min(0, folga) : 0 // a freada que basta para igualar antes da trava, nao mais que isso
      const p = quer < -.6 ? min(.6, -quer / 8) : 0; grupo.freio = p > grupo.freio ? min(p, grupo.freio + (folga < 3 ? 6 : 1.5) * dt) : max(p, grupo.freio - 2 * dt) } // entra e sai em rampa: sem tranco
    else grupo.freio = 0
  }

  // ---- 5. O fim: parar juntos (2 de 3) ou um desiste e segue sozinho (1 de 3) ----
  function termina() {
    const lider = carro(fila[0]); if (!lider) return acaba('desfeitos')
    if (lider.eu) {
      const s = de(lider.id); s.parado = lider.v < 1.5 ? (s.parado || 0) + agora : 0
      if (s.parado > .5 && M.estrada.recuo(lider.s, lider) < 40) return comecaParar()
      if (s.parado > 4) return acaba('desfeitos')
      if (t > duracao + 60 && fim === 'para') fim = 'desiste' // ele nao parou no lugar: alguem cansa
      if (t < duracao || fim === 'para') return }
    if (t < duracao) return
    if (fim === 'para') { const r = M.estrada.recuo(lider.s, lider); if (r >= K.PARA[0] && r <= K.PARA[1]) comecaParar(); else if (t > duracao + 300) acaba('desfeitos'); return }
    // desiste: o ultimo do comboio que nao e o jogador. Se for mais rapido, passa; se nao, fica para tras
    for (let k = fila.length - 1; k >= 0; k--) { const c = carro(fila[k]); if (c && !c.eu) { desiste = fila[k]; break } }
    if (!desiste) return acaba('desfeitos')
    const c = carro(desiste), s = de(desiste), passo = c.genio?.passo ?? c.v, vf = velFila()
    if (fila[0] === desiste) { s.passa = false; s.vt = max(passo, vf + 2) }
    else { s.passa = passo > vf + 3; s.vt = s.passa ? passo : max(8, vf - 4) } // mais rapido passa a fila com seta; mais lento fica para tras
    s.tSai = 0
    const i = fila.indexOf(desiste); fila.splice(i, 1); for (let k = fila.length - 1; k >= 0; k--) comanda(fila[k], false); fila.length = 0
    fase = 'nada'; espera = entre(K.ESPERA); conta.desistiram++ // quem desiste ainda e dirigido aqui por uns segundos (abaixo)
  }
  function comecaParar() { fase = 'parando'; tFase = 0; for (const id of fila) { const c = carro(id); if (c && !c.eu) de(id).para = true } }

  // ---- escreve o que cada um quer, sempre suave ----
  function escreve(dt) {
    for (const c of M.carros) { const s = de(c.id), q = c.quer; if (!q || c.eu) continue
      if (!s.manda) { q.manda = false; q.para = false; q.alerta = s.alerta = max(0, (s.alerta || 0) - dt); continue }
      const vt = s.vt ?? c.v; s.vq = s.vq ?? c.v; s.vq = vt < s.vq ? max(vt, s.vq - (s.aperto ? 6 : K.FREIO) * dt) : min(vt, s.vq + K.ACELERA * dt)
      s.alerta = max(0, (s.alerta || 0) - dt)
      q.manda = true; q.v = s.vq; q.q = K.FAIXA; q.pisca = 0; q.alerta = s.alerta; q.para = !!s.para
      q.seta = s.para ? 0 /* o jogo ja da a seta do encosta */ : id_desiste(c.id) && s.passa && s.tSai < 2.5 ? -1 : 0 }
    if (eu) { const s = de(eu.id); s.alerta = 0 }
  }
  const id_desiste = id => id === desiste

  return {
    get membros() { return fila },     // ids na ordem da fila (fila[0] = lider). Nao guarde: muda de um quadro para o outro
    get fase() { return fase },
    get conta() { return conta },
    passo(dt, mundo) {
      M = mundo; agora = dt; eu = null; t += dt; tFase += dt
      for (const c of mundo.carros) { let s = est.get(c.id); if (!s) { s = { c, manda: false, vq: undefined, vt: undefined, alerta: 0, para: false, firme: 0, pede: 0, af: 0, vAnt: undefined }; est.set(c.id, s) } if (s.vAnt !== undefined && dt > 0) s.af += ((c.v - s.vAnt) / dt - s.af) * min(1, dt * 8); s.vAnt = c.v; s.c = c; if (c.eu) eu = c } // af = quanto ele esta acelerando (ou freando), suavizado
      // quem sumiu do mundo, mudou de sentido ou deixou de estar livre por outra razao sai da fila
      for (let k = fila.length - 1; k >= 0; k--) { const id = fila[k], s = de(id), c = s?.c; if (!c || !mundo.carros.includes(c) || (!c.eu && !c.livre && !s.para) || c.sentido !== carro(fila[0])?.sentido || s.tchau > 4) { if (s) comanda(id, false); fila.splice(k, 1); if (id === novo) novo = null } }
      if (novo && !naFila(novo)) novo = null
      if (desiste) { const s = de(desiste), c = s?.c; s.tSai = (s.tSai || 0) + dt; if (!c || s.tSai > 12 || !c.livre) { comanda(desiste, false); desiste = null } }
      if (fase === 'nada') { if ((espera -= dt) <= 0 && (olha -= dt) <= 0) { olha = 2; if (!forma()) espera = entre(K.TENTA) } }
      else if (fase === 'anda') { if (fila.length < 2) acaba('desfeitos'); else { jogador(dt); cresce(dt); if (fila.length < 2) acaba('desfeitos'); else { dirige(dt); termina() } } }
      else if (fase === 'parando') { let todos = true; for (const id of fila) { const c = carro(id); if (c && !c.eu && c.livre) todos = false } dirige(dt); if (todos || tFase > 60) acaba('pararam') }
      if (eu && fase === 'nada') { const s = de(eu.id); s.pede = 0; s.lidera = 0 }
      sente(dt); solto = max(0, solto - dt)
      escreve(dt)
    },
    get grupo() { return grupo },
    // o pedal do jogador, chamado depois do passo, no lugar do u.gas. Pe leve = acompanha o ritmo; pe no fundo = ate 10 km/h acima, para fechar o vao.
    // Seta para o lado de fora + pe no fundo por 0,6 s = sai da fila. Fora da fila, devolve o pedal como veio.
    pedal(gas, dt) {
      if (!grupo.ativo || !eu) { pedalAntes = gas; sairT = 0; return gas }
      const k = fila.indexOf(eu.id), f = carro(fila[k - 1]), fora = -(sign(f?.q ?? 1) || 1)
      sairT = eu.seta === fora && gas > .9 ? sairT + dt : 0
      if (sairT >= K.SAIR) { fila.splice(k, 1); de(eu.id).pede = 0; sairT = 0; solto = 4; grupo.ativo = false; grupo.nitro = true; pedalAntes = gas; return gas }
      const quer = gas < .05 ? -1 : gas >= .9 ? grupo.teto : grupo.ritmo
      let p = quer < 0 ? 0 : max(0, min(1, (quer - eu.v) * .6))
      p = min(p, pedalAntes + K.RAMPA * dt); if (eu.v < K.ARRANQUE[0]) p = min(p, K.ARRANQUE[1]) // a forca chega em rampa
      pedalAntes = p; return p
    },
  }
}
