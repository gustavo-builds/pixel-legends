// O CONTA-GIROS. Um arco de 24 gomos em volta da velocidade: amarelo, laranja e, perto do corte, vermelho; com o nitro aceso, azul. So redesenha quando um gomo muda.
// Nos visuais de pixel ele e desenhado numa grade de 60 x 60 e esticado sem borrar; nos outros, liso.
const { PI, floor, min, max, atan2, hypot } = Math, GOMOS = 24, G = 60, DE = .75 * PI, VOLTA = 1.5 * PI, FORA = 28.6, DENTRO = 23.4, FUNDO = [18, 20, 44], VAZIO = [92, 92, 110], AMARELO = [255, 205, 44], LARANJA = [255, 138, 30], VERMELHO = [240, 58, 40], AZUL = [88, 196, 242], CLARO = [214, 246, 255], BRANCO = [255, 238, 214], TINTA = 'rgb(18 20 44 / .72)'
export function fazPainel(tela) {
  const g = tela.getContext('2d'), mapa = new Int8Array(G * G); let lado = 0, antes = ''
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const X = x + .5 - G / 2, Y = y + .5 - G / 2, r = hypot(X, Y), a = ((atan2(Y, X) - DE) / VOLTA * GOMOS + 4 * GOMOS) % (GOMOS * 4 / 3), s = floor(a); mapa[y * G + x] = r > 29.9 ? -3 : r > FORA ? -2 : r < DENTRO || s >= GOMOS || (a - s) * VOLTA / GOMOS * r < 1 ? -1 : s } // -3 fora, -2 aro, -1 fundo, 0 a 23 o gomo
  new ResizeObserver(() => { lado = tela.clientWidth; antes = '' }).observe(tela)
  const cor = (s, acesos, vermelho, nitro, hora) => s >= acesos ? s >= vermelho ? [122, 52, 58] : VAZIO : hora ? s >= acesos - 2 ? BRANCO : VERMELHO : nitro ? s >= acesos - 2 ? CLARO : AZUL : s >= vermelho ? VERMELHO : s >= vermelho - 5 ? LARANJA : AMARELO
  // giro = 0 a 1 do mostrador, corte = onde comeca o vermelho (0 a 1)
  // hora = o giro certo de subir a marcha: o arco inteiro acende em vermelho, uma vez por troca
  return (giro, corte, nitro, pixel, hora) => {
    if (!lado) return; const acesos = min(GOMOS, max(0, Math.round(giro * GOMOS))), vermelho = Math.round(corte * GOMOS), k = [acesos, vermelho, +nitro, +pixel, +hora, lado].join(); if (k === antes) return; antes = k
    if (pixel) { if (tela.width !== G) tela.width = tela.height = G; const I = g.createImageData(G, G), D = I.data; for (let i = 0; i < G * G; i++) { const s = mapa[i]; if (s === -3) continue; const [r, v, b] = s < 0 ? FUNDO : cor(s, acesos, vermelho, nitro, hora); D[i * 4] = r; D[i * 4 + 1] = v; D[i * 4 + 2] = b; D[i * 4 + 3] = s === -2 ? 255 : s === -1 ? 184 : 255 } g.putImageData(I, 0, 0); return }
    const L = Math.round(lado * min(2, devicePixelRatio || 1)); if (tela.width !== L) tela.width = tela.height = L; const e = L / G; g.setTransform(e, 0, 0, e, 0, 0); g.clearRect(0, 0, G, G); g.fillStyle = TINTA; g.beginPath(); g.arc(30, 30, 29.6, 0, 2 * PI); g.fill()
    g.lineWidth = 4.6; for (let s = 0; s < GOMOS; s++) { const a = DE + VOLTA * s / GOMOS; g.strokeStyle = `rgb(${cor(s, acesos, vermelho, nitro, hora)}${s < acesos ? '' : ' / .5'})`.replaceAll(',', ' '); g.beginPath(); g.arc(30, 30, 25.8, a + .022, a + VOLTA / GOMOS - .022); g.stroke() }
  }
}
