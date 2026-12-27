// VIRAR INCLINANDO O CELULAR. O sensor diz para onde aponta a gravidade; aqui isso vira volante.
// Usa a direcao da gravidade dentro da tela, e nao o angulo cru do sensor (beta/gamma): com o celular em pe na sua frente o angulo cru pula de um lado para o outro.
const { sin, cos, asin, hypot, min, max, abs, sign, exp, PI } = Math, R = PI / 180
export const ALCANCE = { baixa: 36, media: 28, alta: 20 }, MORTO = 3.5 // graus para o volante todo; graus parados no meio, para a mao que treme nao mexer no carro
// graus de inclinacao, positivo = para a direita. tela = quanto a tela esta girada (0 em pe, 90 e 270 deitada)
export function graus(beta, gamma, tela = 0) { const b = beta * R, g = gamma * R, s = tela * R, x = -cos(b) * sin(g), y = sin(b), dir = cos(s) * x - sin(s) * y, cima = sin(s) * x + cos(s) * y; return -asin(max(-1, min(1, dir / max(.6, hypot(dir, cima))))) / R }
export const volanteDe = (g, alcance) => { const a = abs(g); return a < MORTO ? 0 : sign(g) * min(1, (a - MORTO) / (alcance - MORTO)) ** 1.25 }
const giro = () => screen.orientation?.angle ?? ((window.orientation || 0) + 360) % 360, espera = ms => new Promise(r => setTimeout(r, ms))

export function fazInclina(sens = 'media') {
  const I = { ligado: false, bruto: 0, zero: 0, valor: 0, sens: ALCANCE[sens] ? sens : 'media', quando: -1e9 }
  const ouve = e => { if (e.beta == null || e.gamma == null) return; const g = graus(e.beta, e.gamma, giro()); I.bruto = performance.now() - I.quando > 400 ? g : I.bruto + (g - I.bruto) * .45; I.quando = performance.now() }
  I.centra = () => { I.zero = max(-25, min(25, I.bruto)) } // a posicao de agora vira o meio
  I.quadro = dt => { if (I.ligado) I.valor += (volanteDe(I.bruto - I.zero, ALCANCE[I.sens]) - I.valor) * (1 - exp(-dt * 16)); return I.valor }
  I.desliga = () => { I.ligado = false; I.valor = 0; removeEventListener('deviceorientation', ouve) }
  // comeca a ouvir e espera o primeiro sinal; sem sinal, nao ha sensor aqui. No iPhone o navegador ainda pergunta, e so aceita a pergunta dentro de um toque
  I.escuta = async () => { if (!('DeviceOrientationEvent' in window)) return false; try { const pede = window.DeviceOrientationEvent.requestPermission || window.DeviceMotionEvent?.requestPermission; if (pede && await pede.call(window.DeviceOrientationEvent.requestPermission ? window.DeviceOrientationEvent : window.DeviceMotionEvent) !== 'granted') return false } catch { return false }
    addEventListener('deviceorientation', ouve); const t0 = performance.now(); while (I.quando < t0 && performance.now() - t0 < 1300) await espera(60); if (I.quando < t0) { I.desliga(); return false } I.ligado = true; I.centra(); return true }
  // primeira vez: a pagina pede licenca. Se voce deixa, ela recarrega sozinha e ja volta com a inclinacao ligada
  I.pede = async () => { const p = await Promise.race([Promise.resolve(window.claude?.use?.('permissions')).catch(() => null), espera(2500).then(() => null)]); if (p) try { if (await p.state?.('motion') === 'unavailable') return false; await p.request(['motion']) } catch { return false } return I.escuta() }
  return I
}
