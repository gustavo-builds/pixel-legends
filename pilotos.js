// Cada carro tem um piloto fixo: apelido, artigo (o/a) e um rosto de 16 x 16 pontos, desenhado aqui ponto por ponto, sem arquivo baixado.
// O jeito de cada um segue o GENIO do passeio (passeio.js): quem provoca muito tem cara de briga, quem so quer andar de lado tem cara de festa.
// So dados e desenho em canvas 2D: nada aqui mexe na corrida.

// cores do jogo: tinta do letreiro (azul-marinho), creme, ouro
const TINTA = '#12142c'
const PELE = { a: ['#f6d2b3', '#d9ab8a'], b: ['#e8b48c', '#c48c66'], c: ['#c98d62', '#a26a44'], d: ['#9a6440', '#784a2c'], e: ['#6e4428', '#52301a'] } // clara a escura: [luz, sombra]

// fundo = cor de equipe (lembra o carro); roupa; pele; cabelo; olhos; boca; extras
export const PILOTOS = {
  r34: { apelido: 'Faísca', artigo: 'o', fundo: '#2f5fd0', roupa: '#1b2a6b', pele: 'b', cabelo: '#1a1a24', estilo: 'espeto', ponta: '#ffcd2c', olhos: 'bravo', boca: 'riso', extra: ['faixa:#e8402f'] },
  rx7: { apelido: 'Rotor', artigo: 'o', fundo: '#e9e4d8', roupa: '#c3202e', pele: 'c', cabelo: '#2b1a10', estilo: 'curto', olhos: 'normal', boca: 'malicia', extra: ['bandana:#c3202e', 'barba-rala'] },
  s13: { apelido: 'Neblina', artigo: 'a', fundo: '#9fd8bd', roupa: '#2e4b45', pele: 'a', cabelo: '#1f3b3f', estilo: 'longo', olhos: 'calmo', boca: 'sorri', extra: ['gorro:#8a93a6'] },
  ae86: { apelido: 'Caju', artigo: 'o', fundo: '#f2f2ee', roupa: '#1d1d22', pele: 'c', cabelo: '#3b2414', estilo: 'curto', olhos: 'sono', boca: 'sorri', extra: ['bone:#ffcd2c', 'sardas'] },
  f40: { apelido: 'Condessa', artigo: 'a', fundo: '#d8262e', roupa: '#12142c', pele: 'a', cabelo: '#111118', estilo: 'coque', olhos: 'normal', boca: 'batom', extra: ['escuros:#12142c'] },
  delta: { apelido: 'Barro', artigo: 'o', fundo: '#f4f1e8', roupa: '#3a6fc4', pele: 'a', cabelo: '#6b4424', estilo: 'baguncado', olhos: 'normal', boca: 'riso', extra: ['barba:#6b4424', 'lama', 'oculos-testa'] },
  e30: { apelido: 'Seu Bento', artigo: 'o', fundo: '#b8242c', roupa: '#5a4a3a', pele: 'a', cabelo: '#e6e3dc', estilo: 'careca-lado', olhos: 'sono', boca: 'serio', extra: ['boina:#4a5a3a', 'bigode:#ecebe6', 'rugas'] },
}
const SEM = { apelido: '', artigo: 'o', fundo: '#555a70', roupa: '#22253a', pele: 'b', cabelo: '#222', estilo: 'curto', olhos: 'normal', boca: 'reta', extra: [] }
export const piloto = id => PILOTOS[id] || { ...SEM, apelido: id }
export const comArtigo = id => `${piloto(id).artigo} ${piloto(id).apelido}`
// o ponto de vista do humor do dia (parceiros.js: HUMORES.diz), dito do jeito do piloto
export const DIZ = { frio: 'quer ganhar', show: 'veio dar show', tudo: 'vai no tudo ou nada', brecha: 'espera a brecha' }

// ---------- O DESENHO: 16 x 16, do fundo para a frente ----------
function pinta(P) {
  const G = Array.from({ length: 16 }, () => Array(16).fill(null)), F = Array.from({ length: 16 }, () => Array(16).fill(false)) // F = e figura (ganha contorno)
  const px = (x, y, c, fig = true) => { if (x < 0 || y < 0 || x > 15 || y > 15) return; G[y][x] = c; if (fig) F[y][x] = true }
  const ret = (x, y, w, h, c, fig) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c, fig) }
  const tira = (x, y, c) => { const [a, b] = c.split(':'); return [a, b] }
  const [luz, sombra] = PELE[P.pele] || PELE.b, cab = P.cabelo, ex = new Map(P.extra.map(s => { const [a, b] = s.split(':'); return [a, b || ''] }))
  // fundo de equipe com uma faixa diagonal mais clara (corrida) e o pe mais escuro
  ret(0, 0, 16, 16, P.fundo, false); for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) { const x = i + k - 6, y = 15 - i; if (x >= 0 && x < 16) px(x, y, mistura(P.fundo, '#ffffff', .22), false) }
  // ombros e pescoco
  ret(2, 13, 12, 3, P.roupa); ret(1, 14, 14, 2, P.roupa); ret(6, 12, 4, 2, sombra); px(7, 13, mistura(P.roupa, '#ffffff', .25)); px(8, 13, mistura(P.roupa, '#ffffff', .25))
  // cabeca: oval de 8 de largura, orelhas, sombra do lado direito e do queixo
  ret(5, 3, 6, 1, luz); ret(4, 4, 8, 7, luz); ret(5, 11, 6, 1, luz); ret(6, 12, 4, 1, luz); px(3, 7, luz); px(3, 8, sombra); px(12, 7, luz); px(12, 8, sombra)
  for (let y = 4; y <= 10; y++) px(11, y, sombra); px(10, 11, sombra); px(9, 12, sombra); px(8, 9, sombra) // nariz
  // cabelo
  const C = cab, P2 = P.ponta || mistura(cab, '#ffffff', .25)
  const cabelo = {
    curto: () => { ret(4, 2, 8, 2, C); ret(5, 1, 6, 1, C); px(4, 4, C); px(11, 4, C); px(4, 5, C); px(11, 5, C) },
    espeto: () => { ret(4, 3, 8, 1, C); ret(4, 4, 1, 2, C); ret(11, 4, 1, 2, C); for (const x of [4, 6, 8, 10]) { px(x, 2, C); px(x + 1, 2, C); px(x, 1, P2) } px(5, 0, P2); px(9, 0, P2); ret(5, 4, 3, 1, C) },
    repartido: () => { ret(4, 2, 8, 2, C); ret(5, 1, 6, 1, C); px(4, 4, C); px(4, 5, C); px(11, 4, C); ret(5, 4, 3, 1, C); px(8, 2, mistura(C, '#ffffff', .3)) },
    longo: () => { ret(4, 2, 8, 2, C); ret(5, 1, 6, 1, C); ret(3, 4, 2, 9, C); ret(11, 4, 2, 9, C); ret(5, 4, 2, 1, C); px(2, 11, C); px(13, 11, C); px(2, 12, C); px(13, 12, C) },
    coque: () => { ret(4, 2, 8, 2, C); ret(6, 0, 4, 2, C); px(4, 4, C); px(11, 4, C); px(4, 5, C); px(11, 5, C); px(7, 0, mistura(C, '#ffffff', .2)) },
    gel: () => { ret(4, 2, 8, 2, C); ret(5, 1, 7, 1, C); px(12, 2, C); px(4, 4, C); px(11, 4, C); px(6, 2, mistura(C, '#ffffff', .35)); px(9, 1, mistura(C, '#ffffff', .35)) },
    raspado: () => { ret(4, 3, 8, 1, C); ret(5, 2, 6, 1, C); px(4, 4, mistura(C, luz, .5)); px(11, 4, mistura(C, luz, .5)) },
    cacho: () => { for (const [x, y] of [[4, 2], [6, 1], [8, 1], [10, 2], [3, 4], [12, 4], [3, 6], [12, 6], [5, 2], [7, 2], [9, 2], [11, 3], [4, 3]]) { px(x, y, C); px(x + 1, y, C) } ret(4, 3, 8, 1, C); px(6, 1, mistura(C, '#ffffff', .4)); px(10, 2, mistura(C, '#000000', .2)) },
    baguncado: () => { ret(4, 2, 8, 2, C); for (const [x, y] of [[4, 1], [7, 0], [8, 1], [11, 1], [12, 3], [3, 3]]) px(x, y, C); ret(5, 1, 6, 1, C); px(4, 4, C); px(11, 4, C); px(5, 4, C) },
    'careca-lado': () => { px(4, 5, C); px(4, 6, C); px(11, 5, C); px(11, 6, C); px(3, 6, C); px(12, 6, C) },
    rabo: () => { ret(4, 2, 8, 2, C); ret(5, 1, 6, 1, C); px(4, 4, C); px(11, 4, C); ret(12, 2, 2, 1, C); ret(13, 3, 2, 3, C); px(14, 6, C); px(6, 2, P.mecha || C); px(7, 2, P.mecha || C); px(6, 1, P.mecha || C) },
    careca: () => { px(6, 3, mistura(luz, '#ffffff', .35)); px(7, 3, mistura(luz, '#ffffff', .35)) },
    'raspado-lado': () => { ret(4, 2, 8, 2, C); ret(5, 1, 6, 1, C); ret(4, 4, 4, 1, C); px(4, 5, C); px(3, 5, C); px(11, 4, mistura(C, luz, .6)); px(11, 3, mistura(C, luz, .6)); px(10, 1, mistura(C, '#ffffff', .3)) },
    moicano: () => { ret(7, 0, 2, 4, C); px(7, 0, P2); px(8, 1, P2); px(4, 4, mistura(C, luz, .55)); px(11, 4, mistura(C, luz, .55)); ret(4, 3, 3, 1, mistura(C, luz, .55)); ret(9, 3, 3, 1, mistura(C, luz, .55)) },
  }
  ;(cabelo[P.estilo] || cabelo.curto)()
  // olhos (linha 7) e sobrancelhas (linha 6)
  const B = mistura(cab === '#c9c6c0' || cab === '#d9d6d2' || cab === '#e6e3dc' || cab === '#dfe6ee' ? '#8a8a8a' : cab, '#000000', .1), BR = '#f4f1ea'
  const olhos = {
    normal: () => { px(5, 7, BR); px(6, 7, TINTA); px(9, 7, TINTA); px(10, 7, BR); px(5, 6, B); px(6, 6, B); px(9, 6, B); px(10, 6, B) },
    bravo: () => { px(5, 7, BR); px(6, 7, TINTA); px(9, 7, TINTA); px(10, 7, BR); px(5, 5, B); px(6, 6, B); px(10, 5, B); px(9, 6, B) },
    frio: () => { px(5, 7, TINTA); px(6, 7, TINTA); px(9, 7, TINTA); px(10, 7, TINTA); ret(5, 6, 2, 1, B); ret(9, 6, 2, 1, B) },
    calmo: () => { px(5, 7, BR); px(6, 7, TINTA); px(9, 7, TINTA); px(10, 7, BR); px(5, 6, B); px(10, 6, B); px(6, 5, B); px(9, 5, B) },
    sono: () => { ret(5, 7, 2, 1, sombra); ret(9, 7, 2, 1, sombra); px(6, 7, TINTA); px(9, 7, TINTA); ret(5, 6, 2, 1, B); ret(9, 6, 2, 1, B) },
  }
  ;(olhos[P.olhos] || olhos.normal)()
  // boca (linhas 10 e 11)
  const L = mistura(sombra, '#7a1e1e', .35)
  const boca = {
    reta: () => ret(6, 10, 4, 1, L), serio: () => ret(7, 10, 2, 1, L),
    sorri: () => { px(6, 9, L); px(9, 9, L); ret(7, 10, 2, 1, L) },
    riso: () => { ret(6, 10, 4, 1, BR); px(6, 9, L); px(9, 9, L); ret(7, 11, 2, 1, L) },
    malicia: () => { ret(6, 10, 3, 1, L); px(9, 9, L) },
    batom: () => { ret(6, 10, 4, 1, '#d8262e'); px(7, 11, '#a51c22'); px(8, 11, '#a51c22') },
  }
  ;(boca[P.boca] || boca.reta)()
  // extras
  const tem = k => ex.has(k), cor = (k, d) => ex.get(k) || d
  if (tem('sardas')) { px(5, 9, sombra); px(10, 9, sombra); px(4, 8, sombra) }
  if (tem('rugas')) { px(4, 8, sombra); px(11, 8, mistura(sombra, '#000', .2)); px(5, 9, sombra) }
  if (tem('barba-rala')) for (const [x, y] of [[5, 10], [10, 10], [5, 11], [6, 11], [9, 11], [10, 11], [7, 12], [8, 12]]) px(x, y, mistura(luz, cab, .45))
  if (tem('barba')) { const c = cor('barba', cab); ret(4, 9, 1, 2, c); ret(11, 9, 1, 2, c); ret(5, 10, 1, 2, c); ret(10, 10, 1, 2, c); ret(6, 11, 4, 2, c); px(6, 10, c); px(9, 10, c); if (P.boca !== 'serio') ret(7, 10, 2, 1, L) }
  if (tem('bigode')) { const c = cor('bigode', cab); ret(6, 9, 4, 1, c); px(5, 10, c); px(10, 10, c) }
  if (tem('oculos')) { ret(4, 7, 3, 1, TINTA, true); ret(9, 7, 3, 1, TINTA); px(7, 7, TINTA); px(8, 7, TINTA); px(5, 7, '#cfe8ff'); px(10, 7, '#cfe8ff') }
  if (tem('redondo')) { const c = '#9c7a22'; for (const [x, y] of [[4, 7], [7, 7], [5, 8], [6, 8], [8, 7], [11, 7], [9, 8], [10, 8]]) px(x, y, c) }
  if (tem('escuros')) { const c = cor('escuros', TINTA); ret(4, 7, 8, 1, c); ret(5, 6, 2, 1, c); ret(9, 6, 2, 1, c); ret(4, 8, 3, 1, c); ret(9, 8, 3, 1, c); px(5, 6, '#9aa4c8'); px(9, 6, '#9aa4c8') }
  if (tem('aviador')) { const c = cor('aviador'); ret(4, 7, 3, 2, c); ret(9, 7, 3, 2, c); ret(7, 7, 2, 1, '#c9a227'); px(4, 6, '#c9a227'); px(11, 6, '#c9a227'); px(5, 7, '#e6a6d8'); px(10, 7, '#e6a6d8') }
  if (tem('visor')) { const c = cor('visor'); ret(3, 6, 10, 2, c); ret(4, 6, 8, 1, mistura(c, '#ffffff', .55)); px(2, 7, '#8a90a8'); px(13, 7, '#8a90a8') }
  if (tem('faixa')) { const c = cor('faixa'); ret(4, 4, 8, 1, c); px(3, 5, c); px(12, 4, c); px(13, 5, c) }
  if (tem('bandana')) { const c = cor('bandana'); ret(4, 2, 8, 3, c); ret(5, 1, 6, 1, c); px(6, 3, '#ffffff'); px(9, 2, '#ffffff'); px(10, 4, '#ffffff'); px(12, 3, c); px(13, 4, c); px(13, 5, c) }
  if (tem('gorro')) { const c = cor('gorro'); ret(4, 1, 8, 3, c); ret(5, 0, 6, 1, c); ret(4, 4, 8, 1, mistura(c, '#000000', .25)); px(7, 0, '#ffffff'); px(8, 0, '#ffffff') }
  if (tem('bone')) { const c = cor('bone'); ret(4, 1, 8, 3, c); ret(5, 0, 6, 1, c); ret(10, 3, 4, 1, c); px(13, 2, c); px(6, 2, mistura(c, '#ffffff', .5)) } // aba para tras (do lado direito)
  if (tem('boina')) { const c = cor('boina'); ret(4, 2, 9, 2, c); ret(5, 1, 6, 1, c); ret(3, 4, 10, 1, mistura(c, '#000000', .25)) }
  if (tem('fone')) { ret(4, 1, 8, 1, '#2a2d3a'); px(3, 2, '#2a2d3a'); px(12, 2, '#2a2d3a'); ret(2, 6, 2, 3, '#2a2d3a'); ret(12, 6, 2, 3, '#2a2d3a'); px(3, 9, '#2a2d3a'); px(4, 10, '#2a2d3a'); px(5, 10, '#ff5a36') }
  if (tem('oculos-testa')) { ret(4, 3, 8, 1, '#3a3a44'); px(5, 3, '#8fd0ff'); px(6, 3, '#8fd0ff'); px(9, 3, '#8fd0ff'); px(10, 3, '#8fd0ff') }
  if (tem('lama')) { px(10, 5, '#7a5432'); px(11, 6, '#7a5432'); px(5, 12, '#7a5432') }
  if (tem('brinco')) { const c = cor('brinco'); px(3, 9, c); px(12, 9, c) }
  if (tem('piercing')) px(10, 9, '#d8dbe6')
  if (tem('cicatriz')) { px(10, 5, '#b84a4a'); px(10, 6, mistura(sombra, '#b84a4a', .5)); px(9, 8, '#b84a4a') }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!F[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => F[y + b]?.[x + a] && !(y + b > 12))) G[y][x] = TINTA
  return G
}
function mistura(a, b, t) { const n = h => { const v = parseInt(h.slice(1).padEnd(6, h.slice(-1)), 16); return [v >> 16, v >> 8 & 255, v & 255] }, A = n(a.length === 4 ? '#' + [...a.slice(1)].map(c => c + c).join('') : a), B = n(b.length === 4 ? '#' + [...b.slice(1)].map(c => c + c).join('') : b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }

// um canvas de 16 x 16 por piloto, feito uma vez. Quem mostra escala com image-rendering: pixelated
const feitos = new Map()
export function rosto(id, doc = document) {
  if (feitos.has(id)) return feitos.get(id)
  const G = pinta(piloto(id)), c = doc.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d')
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (G[y][x]) { g.fillStyle = G[y][x]; g.fillRect(x, y, 1, 1) }
  const url = c.toDataURL(); feitos.set(id, url); return url
}
