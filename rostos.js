// O PAINEL DE CADA CARRO. Quem tem um rosto aqui troca o conta-giros do jogo pelo do proprio carro; quem nao tem continua com o de sempre.
// Duas montagens com as mesmas pecas: tela pequena = so o conta-giros (a marcha mora no miolo do ponteiro, a velocidade na janelinha); tela larga = o painel inteiro.
// A velocidade e a marcha sao texto da pagina (#vel e #marcha), por cima da tela: aqui so se desenham mostradores, ponteiros e luzes.
const { PI, abs, cos, sin, min, max, round, hypot } = Math, A0 = .75 * PI, A1 = 2.25 * PI
export const ROSTOS = {
  // max e vermelho em giros por minuto; cada numero = um traco grande; meio = tracos entre dois numeros
  f40: { fundo: '#101114', placa: '#17181d', aro: '#2b2d34', risco: '#f4f4f0', alerta: '#e2382b', ponteiro: '#ffffff', giros: { max: 10000, vermelho: 8000, passo: 1000, meio: 4, nome: n => n / 100 }, vel: { max: 360, passo: 40, meio: 4, nome: n => n }, pressao: { max: 1.5, marcas: [0, 1.5] } },
}
const NUM = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']
export function fazRosto(tela) {
  const g = tela.getContext('2d'), fixo = document.createElement('canvas'), f = fixo.getContext('2d', { willReadFrequently: true }); let W = 0, H = 0, antes = '', feito = ''
  new ResizeObserver(() => { W = tela.clientWidth; H = tela.clientHeight; antes = feito = '' }).observe(tela)
  const LARGO = { w: 172, h: 72, vel: [56.5, 35, 28.5], giros: [115.5, 35, 28.5], nitro: [18, 54.5, 13.5], turbo: [154, 54.5, 13.5], luz: [[86, 9, 4.2], [86, 62, 4.2]] }, SO = { w: 60, h: 60, giros: [30, 30, 29.4] }
  const ang = q => A0 + (A1 - A0) * q, MEIA = [PI * 1.12, PI * 1.88]
  function rosto(R, D, e, pixel, P) { // tudo que nao se mexe
    const disco = (x, y, r, cor) => { f.fillStyle = cor; f.beginPath(); f.arc(x, y, r, 0, 2 * PI); f.fill() }, risca = (x, y, a, r0, r1, l, cor) => { f.strokeStyle = cor; f.lineWidth = l; f.beginPath(); f.moveTo(x + cos(a) * r0, y + sin(a) * r0); f.lineTo(x + cos(a) * r1, y + sin(a) * r1); f.stroke() }, letras = []
    const diz = (t, x, y, s, cor, estica = .8) => { if (pixel) { letras.push([String(t), x, y, cor]); return } f.save(); f.translate(x, y); f.scale(estica, 1); f.font = `600 ${s}px Jost, sans-serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillStyle = cor; f.fillText(t, 0, s * .06); f.restore() }
    const relogio = ([x, y, r], d, salta) => { disco(x, y, r, R.aro); disco(x, y, r * .955, R.fundo); const n = d.max / d.passo, total = n * (d.meio + 1); for (let k = 0; k <= total; k++) { const v = k / total * d.max, grande = k % (d.meio + 1) === 0; if (pixel && !grande && r * e < 40) continue; risca(x, y, ang(k / total), r * (grande ? .76 : .83), r * .91, grande ? max(r * .042, 1 / e) : max(r * .018, .7 / e), d.vermelho && v >= d.vermelho ? R.alerta : R.risco) }
      for (let k = 0; k <= n; k += salta) { if (salta > 1 && (!k || k === n)) continue; const a = ang(k / n), t = String(d.nome(k * d.passo)); diz(t, x + cos(a) * r * .59 + (pixel && t.length > 2 && abs(cos(a)) < .3 ? Math.sign(cos(a)) * 2 / e : 0), y + sin(a) * r * .59, r * (salta > 1 ? .25 : .19), R.risco, t.length > 2 ? .64 : .8) } }
    const pequeno = ([x, y, r], marcas, maximo) => { disco(x, y, r, R.aro); disco(x, y, r * .93, R.fundo); for (let k = 0; k <= 8; k++) risca(x, y + r * .12, MEIA[0] + (MEIA[1] - MEIA[0]) * k / 8, r * .60, r * (k % 4 ? .72 : .78), max(r * .05, .8 / e), R.risco); if (!pixel) for (const m of marcas) { const a = MEIA[0] + (MEIA[1] - MEIA[0]) * m[0] / maximo; diz(m[1], x + cos(a) * r * .52, y + r * .40, r * .27, R.risco) } }
    const janela = (x, y, l, a) => { f.fillStyle = '#3a3c45'; f.fillRect(x - l / 2 - .5, y - a / 2 - .5, l + 1, a + 1); f.fillStyle = '#000'; f.fillRect(x - l / 2, y - a / 2, l, a) }
    if (P === LARGO) { f.fillStyle = R.placa; f.beginPath(); f.moveTo(40, .6); f.arcTo(133, .6, 171, 47, 7); f.arcTo(171, 48, 171, 71, 7); f.arcTo(171, 71.4, 90, 71.4, 9); f.arcTo(1, 71.4, 1, 48, 9); f.arcTo(1, 47, 39, .6, 7); f.arcTo(39, .6, 90, .6, 7); f.closePath(); f.fill(); f.strokeStyle = '#34363f'; f.lineWidth = .6; f.stroke()
      for (const [x, y] of [[35, 8], [137, 8]]) disco(x, y, 1, '#4b4e59')
      relogio(P.vel, R.vel, 1); relogio(P.giros, R.giros, 1); janela(P.vel[0], P.vel[1] + 19.6, 19.5, 10); pequeno(P.nitro, [], 1); pequeno(P.turbo, R.pressao.marcas.map(m => [m, String(m).replace('.', ',')]), R.pressao.max)
      const [nx, ny, nr] = P.nitro, b = nr * .07; f.fillStyle = '#58c4f2'; for (const [x, y, w, h] of [[-1, 4, 2, 1], [-1.6, 5.2, 3.2, 5]]) f.fillRect(nx + x * b, ny + y * b + nr * .05, w * b, h * b); diz('bar', P.turbo[0], P.turbo[1] + nr * .68, nr * .26, R.risco) }
    else { relogio(P.giros, R.giros, W < 150 ? 2 : 1); janela(30, 48.6, 23, 12.4) }
    if (pixel) { const I = f.getImageData(0, 0, fixo.width, fixo.height), D = I.data, C = [R.fundo, R.placa, R.aro, R.risco, R.alerta, '#000000', '#58c4f2', '#3a3c45', '#8b8d96', '#c6c7c8'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))) // cada pontinho vira a cor mais parecida da caixa de lapis: sem meio-tom borrado
      for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 128) { D[i + 3] = 0; continue } let m = 1e9, c = C[0]; for (const k of C) { const d = (k[0] - D[i]) ** 2 + (k[1] - D[i + 1]) ** 2 + (k[2] - D[i + 2]) ** 2; if (d < m) { m = d; c = k } } D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255 } f.putImageData(I, 0, 0)
      f.setTransform(1, 0, 0, 1, 0, 0); for (const [t, x, y, cor] of letras) { if (!/^\d+$/.test(t)) continue; const l = t.length * 4 - 1, X = round(x * e - l / 2), Y = round(y * e - 2.5); f.fillStyle = cor; [...t].forEach((n, j) => [...NUM[n]].forEach((b, k) => { if (+b) f.fillRect(X + j * 4 + k % 3, Y + (k / 3 | 0), 1, 1) })) } }
  }
  // d: rpm, vel (km/h), turbo e nitro (0 a 1), usa (nitro aberto), troca (hora de subir a marcha)
  return (R, d, pixel) => {
    if (!W) return; const P = W > H * 1.6 ? LARGO : SO, q = min(1, max(0, d.rpm / R.giros.max)), v = min(1, d.vel / R.vel.max), k = [round(q * 540), P === LARGO ? [round(v * 540), round(d.turbo * 60), round(d.nitro * 60)] : 0, +d.troca, +d.usa, d.fogo, +pixel].join(); if (k === antes) return; antes = k
    const L = pixel ? round(W / 2) : round(W * min(2, devicePixelRatio || 1)), e = L / P.w, h = round(P.h * e); const novo = feito !== `${L},${+pixel}`; if (novo) { feito = `${L},${+pixel}`; tela.width = fixo.width = L; tela.height = fixo.height = h; f.setTransform(e, 0, 0, e, 0, 0); f.clearRect(0, 0, P.w, P.h); rosto(R, P, e, pixel, P) }
    const linha = (x, y, a, r0, r1, l, cor) => { if (!pixel) { g.setTransform(e, 0, 0, e, 0, 0); g.strokeStyle = cor; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + cos(a) * r0, y + sin(a) * r0); g.lineTo(x + cos(a) * r1, y + sin(a) * r1); g.stroke(); return } g.fillStyle = cor; for (let s = r0 * e; s <= r1 * e; s += .5) g.fillRect(round(x * e + cos(a) * s - 1), round(y * e + sin(a) * s - 1), 2, 2) }
    const bola = (x, y, r, cor, g = tela.getContext('2d')) => { if (!pixel) { g.setTransform(e, 0, 0, e, 0, 0); g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); return } g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = cor; const X = round(x * e), Y = round(y * e), n = Math.ceil(r * e); for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) if (hypot(i + .5, j + .5) < r * e) g.fillRect(X + i, Y + j, 1, 1) }, [cx, cy, cr] = P.giros
    if (novo) { bola(cx, cy, cr * .285, R.aro, f); bola(cx, cy, cr * .24, '#0a0a0c', f); if (P === LARGO) { bola(P.vel[0], P.vel[1], P.vel[2] * .09, R.aro, f); for (const [x, y, r] of P.luz) { bola(x, y, r, '#08080a', f); bola(x, y, r * .74, '#54100e', f) } } } // o miolo e as lampadas apagadas ficam no fundo, que so se desenha uma vez
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L, h); g.drawImage(fixo, 0, 0)
    const ponteiro = ([x, y, r], q, r0) => linha(x, y, ang(q), r * r0, r * .86, max(r * .058, 1.4 / e), R.ponteiro)
    if (P === LARGO) { ponteiro(P.vel, v, .11); for (const [[x, y, r], q, cor] of [[P.nitro, d.nitro, d.fogo || (d.usa ? '#d6f6ff' : '#58c4f2')], [P.turbo, d.turbo, R.ponteiro]]) linha(x, y + r * .12, MEIA[0] + (MEIA[1] - MEIA[0]) * min(1, max(0, q)), 0, r * .70, max(r * .07, 1 / e), cor)
      if (d.troca) for (const [x, y, r] of P.luz) bola(x, y, r * .74, '#ff3b2c') }
    ponteiro(P.giros, q, .31); if (d.troca) bola(cx, cy, cr * .24, R.alerta)
  }
}
