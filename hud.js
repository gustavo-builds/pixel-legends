// O MAPA E O RETROVISOR. Os dois sao desenho 2D pequeno, por cima do jogo: nenhuma segunda camera 3D, que dobraria o peso.
const { PI, min, max, abs, sin, cos, round, exp, atan2 } = Math, NOITE = '#12142c', CREME = '#fbecc8', OURO = '#ffcd2c', CORAL = '#ff6b4a'
const mede = (tela, ao) => new ResizeObserver(() => ao(tela.clientWidth, tela.clientHeight)).observe(tela)
// O MAPA: a estrada perto de voce, com o rumo sempre para cima, para mostrar a curva que vem. 90 m para tras, 250 para a frente
export function fazMapa(tela) {
  const g = tela.getContext('2d'); let W = 0, giro = null; mede(tela, w => { W = w })
  // e = a pista, c = o carro, rivais = os outros carros, falta = metros ate a linha de chegada
  return (e, c, rivais, falta, dt, pixel) => {
    if (!W) { giro = null; return } const L = pixel ? round(W / 2) : round(W * min(2, devicePixelRatio || 1)); if (tela.width !== L) tela.width = tela.height = L
    const p = c.p, quer = atan2(p.tz, p.tx); giro = giro === null || abs(atan2(sin(quer - giro), cos(quer - giro))) > 1.5 ? quer : giro + atan2(sin(quer - giro), cos(quer - giro)) * (1 - exp(-dt * 6)) // o rumo e o da ESTRADA: de lado no drift, o mapa nao balanca
    const k = L / 250, cx = L / 2, cy = L * .70, C = cos(giro), S = sin(giro), em = (x, z) => { const X = x - c.x, Z = z - c.z; return [cx + (Z * C - X * S) * k, cy - (X * C + Z * S) * k] }, N = e.N, i0 = round(p.i), de = -90 / e.passo, ate = 250 / e.passo, fio = L * .042
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L, L); g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let j = de; j <= ate; j += 4) { const i = i0 + j; if (!e.voltas && !e.campo && (i < 0 || i >= N)) continue; const n = (i % N + N) % N; g.lineTo(...em(e.x[n], e.z[n])) }
    { const B = e.ramal ? e : e.mirante, o = e.ramal ? e.mae : B; if (B && (e.ramal || e.aberta)) { const [a, b] = B.bico, trechos = e.ramal ? [[a.i, a.i + 130], [b.i - 130, b.i]] : [[a.j - 6, b.j + 6]]; for (const [de_, ate_] of trechos) { let solta = true; for (let i = round(de_); i <= ate_ + 3; i += 4) { const n = (min(i, round(ate_)) % o.N + o.N) % o.N, [x, y] = em(o.x[n], o.z[n]), longe = abs(x - cx) > L || abs(y - cy) > L; longe || solta ? g.moveTo(x, y) : g.lineTo(x, y); solta = longe } } } } // a outra estrada, quando passa por perto
    { const B = e.fazenda?.aberta ? e.fazenda : null; if (B) { let solta = true; const [a, b] = B.bico; for (let j = a.j - 4; j <= b.j + 4; j += 3) { const [x, y] = em(B.x[j], B.z[j]), longe = abs(x - cx) > L || abs(y - cy) > L; longe || solta ? g.moveTo(x, y) : g.lineTo(x, y); solta = longe } } } // o atalho da fazenda
    g.strokeStyle = NOITE; g.globalAlpha = .8; g.lineWidth = fio * 2.3; g.stroke(); g.globalAlpha = 1; g.strokeStyle = CREME; g.lineWidth = fio; g.stroke()
    if (falta > 0 && falta < 250) { const n = (i0 + round(falta / e.passo)) % N, a = 13, [x0, y0] = em(e.x[n] + e.tz[n] * a, e.z[n] - e.tx[n] * a), [x1, y1] = em(e.x[n] - e.tz[n] * a, e.z[n] + e.tx[n] * a); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = NOITE; g.lineWidth = fio * 2; g.stroke(); g.strokeStyle = OURO; g.lineWidth = fio; g.stroke() }
    if (!pixel) { const F = g.createRadialGradient(cx, L / 2, L * .36, cx, L / 2, L * .5); F.addColorStop(0, '#000'); F.addColorStop(1, 'transparent'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = F; g.fillRect(0, 0, L, L); g.globalCompositeOperation = 'source-over' } // as pontas da estrada somem no fundo redondo, que e o mesmo do conta-giros
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgb(18 20 44 / .55)'; g.beginPath(); g.arc(cx, L / 2, L * .495, 0, 2 * PI); g.fill(); g.globalCompositeOperation = 'source-over'
    const bola = (x, y, r, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill() }; for (const b of rivais) { const [x, y] = em(b.c.x, b.c.z); if (Math.hypot(x - cx, y - L / 2) > L * .46) continue; bola(x, y, fio * 1.25, NOITE); bola(x, y, fio * .85, CORAL) }
    g.translate(cx, cy); g.rotate(c.h - giro); const seta = r => { g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r * .9, r); g.lineTo(0, r * .55); g.lineTo(-r * .9, r); g.closePath() }; seta(fio * 1.8); g.fillStyle = g.strokeStyle = NOITE; g.lineWidth = fio * .9; g.stroke(); g.fill(); g.fillStyle = OURO; seta(fio * 1.7); g.fill() }
}
// O RETROVISOR: so aparece com alguem na sua cola. O carro que vem atras cresce conforme chega e fica do lado em que vai tentar passar
export function fazRetro(tela) {
  const g = tela.getContext('2d'); let W = 0, H = 0, aceso = false; mede(tela, (w, h) => { W = w; H = h }); const mostra = v => { if (v !== aceso) tela.classList.toggle('aceso', aceso = v) }
  return (c, rivais, corDe, vale, pixel) => {
    const C = cos(c.h), S = sin(c.h), L = vale ? rivais.map(b => { const X = b.c.x - c.x, Z = b.c.z - c.z; return { b, d: -(X * C + Z * S), q: Z * C - X * S } }).filter(o => o.d > 2 && o.d < (aceso ? 34 : 27) && abs(o.q) < o.d * .5 + 3).sort((a, b) => b.d - a.d) : []; mostra(L.length > 0); if (!L.length || !W) return
    const w = pixel ? round(W / 2) : round(W * min(2, devicePixelRatio || 1)), u = w / 168, h = round(H * w / W); if (tela.width !== w) { tela.width = w; tela.height = h } g.clearRect(0, 0, w, h); g.fillStyle = '#5b5d72'; g.fillRect(0, h * .74, w, h)
    const caixa = (x, y, l, a, cor) => { g.fillStyle = cor; pixel ? g.fillRect(round(x), round(y), max(1, round(l)), max(1, round(a))) : g.fillRect(x, y, l, a) }
    for (const { b, d, q } of L) { const l = min(w * .34, 330 * u / (d + 2)), a = l * .60, x = min(w - l * .6, max(l * .6, w / 2 + q / (d + 3) * w * .62)), y = h * .80 + min(h * .16, 20 * u / (d + 3)), cor = corDe(b)
      caixa(x - l * .52, y - a * .10, l * 1.04, a * .16, '#0b0c1c'); caixa(x - l * .36, y - a, l * .72, a * .52, cor); caixa(x - l * .31, y - a * .90, l * .62, a * .40, '#1b2036'); caixa(x - l * .5, y - a * .56, l, a * .46, cor); caixa(x - l * .22, y - a * .34, l * .44, a * .14, '#12142c'); for (const s of [-1, 1]) caixa(x + s * l * .37 - l * .1, y - a * .46, l * .2, a * .17, '#fff3c4') } }
}
