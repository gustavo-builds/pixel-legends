// Ouve os eventos do Passeio (passeio.js: P.ouve) para drift, corrida e comboio. So tela: nao decide nada do jogo.
//   convite   = cartao no canto, com o icone do tipo, quem chama e a tecla (ou o botao) de aceitar. Some em uns 5 s
//   recusado / expirou / cancelado = o cartao apaga em cinza
// No celular o botao de aceitar aparece em cima do botao do farol, onde o dedo ja esta. Som: nenhum por enquanto (so gravacao real, e ainda nao ha uma boa para isso)
const ICONE = { // 12 x 12, no mesmo desenho de pixel das luzes do painel
  drift: 'M2 7h1v-1h1v-1h4v1h1v1h1v2h-1v1h-1v-1h-4v1h-1v-1h-1zM1 3h2v1h-2zM0 5h2v1h-2zM9 2h2v1h-2z',
  corrida: 'M2 1h1v10h-1zM3 1h2v2h-2zM7 1h2v2h-2zM5 3h2v2h-2zM9 3h1v2h-1zM3 5h2v2h-2zM7 5h2v2h-2z',
  comboio: 'M0 5h3v3h-3zM4 5h3v3h-3zM8 5h3v3h-3zM1 8h1v1h-1zM5 8h1v1h-1zM9 8h1v1h-1z' }
const TITULO = { drift: 'Batalha de drift', corrida: 'Racha', comboio: 'Comboio à frente' }
const CSS = `
#desafio { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(56px + env(safe-area-inset-top)); display: flex; align-items: center; gap: 10px; padding: 8px 10px 8px 8px; min-width: 210px; color: var(--creme, #fbecc8); background: rgb(18 20 44 / .82); border-left: 4px solid #ffcd2c; border-radius: 6px; font-weight: 600; line-height: 1.15; transition: opacity .35s, filter .35s, border-color .2s; overflow: hidden }
#desafio[hidden] { display: none } #desafio .cara { width: 34px; height: 34px; flex: none; image-rendering: pixelated; border-radius: 3px; box-shadow: 0 0 0 2px #12142c } #desafio .cara[hidden] { display: none } #desafio svg { width: 30px; height: 30px; flex: none; color: #ffcd2c } #desafio .txt { display: grid; gap: 2px; flex: 1 } #desafio small { font-weight: 500; opacity: .8 }
#desafio button { min-height: 36px; padding: 0 10px; font-size: 14px; border-radius: 8px; color: #12142c; background: #ffcd2c; white-space: nowrap }
#desafio i { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: #ffcd2c; transform-origin: left; transform: scaleX(var(--falta, 1)) }
#desafio.aceito { border-color: #49e07a } #desafio.aceito svg { color: #49e07a } #desafio.aceito i, #desafio.apaga i, #desafio:not(.convite) button { display: none }
#desafio.apaga { filter: grayscale(1); opacity: .55; border-color: #8a8fa8 } #desafio.some { opacity: 0 }
#aceita-toque { position: fixed; right: calc(67px + env(safe-area-inset-right)); bottom: calc(254px + env(safe-area-inset-bottom)); width: 41px; min-height: 40px; padding: 0; border-radius: 12px; display: none; place-items: center; font-size: 22px; font-weight: 700; color: #12142c; background: #ffcd2c; animation: pede 1s ease-in-out infinite alternate }
.toque #aceita-toque.ve { display: grid } .toque #desafio button { display: none }
@keyframes pede { to { transform: translateY(-3px) } } @media (prefers-reduced-motion: reduce) { #aceita-toque { animation: none } }
#comboio { left: 50% !important; right: auto !important; transform: translateX(-50%) !important; top: calc(8px + env(safe-area-inset-top)) !important; padding: 2px 14px !important; font-size: 14px !important; border-radius: 0 0 6px 6px; border-bottom: 2px solid #ffcd2c } /* a faixa fina do desafio */
#resultado { position: absolute; left: 50%; top: 28%; transform: translateX(-50%); font-size: 44px; font-weight: 800; letter-spacing: .04em; color: var(--painel, #ffcd2c); -webkit-text-stroke: 7px var(--ink, #12142c); paint-order: stroke fill; pointer-events: none; transition: opacity .3s }
#resultado[hidden] { display: none } #resultado.perdeu { color: #c9cde0 } #resultado.some { opacity: 0 }`

export function novoAviso({ onde, nome = id => id, tecla = () => 'F', aceitar = () => { }, rosto = () => null  }) {
  const doc = onde.ownerDocument, st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st)
  const card = doc.createElement('div'); card.id = 'desafio'; card.hidden = true; card.setAttribute('role', 'status')
  card.innerHTML = '<img class="cara" alt="" hidden><svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path/></svg><span class="txt"><b></b><small></small></span><button type="button"></button><i aria-hidden="true"></i>'
  const dedo = doc.createElement('button'); dedo.type = 'button'; dedo.id = 'aceita-toque'; dedo.setAttribute('aria-label', 'Aceitar o desafio'); dedo.textContent = '✓'
  const fim = doc.createElement('div'); fim.id = 'resultado'; fim.hidden = true; fim.setAttribute('role', 'status')
  onde.append(card, dedo, fim)
  const [cara, svg, , botao, barra] = card.children, path = svg.firstChild, tit = card.querySelector('b'), sub = card.querySelector('small')
  const aperta = ev => { ev.preventDefault(); ev.stopPropagation(); if (A.convite) aceitar(A.convite) }; botao.addEventListener('pointerdown', aperta); dedo.addEventListener('pointerdown', aperta)
  // o botao do celular fica logo acima do botao do farol, onde o dedo ja esta. Sem o farol na tela, fica embaixo do cartao
  const poeDedo = () => { const f = doc.getElementById('s-farol'), r = f?.getBoundingClientRect(), c = card.getBoundingClientRect(); if (r && r.width && r.height) Object.assign(dedo.style, { left: r.left + (r.width - 41) / 2 + 'px', top: r.top - 48 + 'px', right: 'auto', bottom: 'auto' }); else Object.assign(dedo.style, { left: c.right - 41 + 'px', top: c.bottom + 8 + 'px', right: 'auto', bottom: 'auto' }) }
  const A = { convite: null, t: 0, dura: 0, fimT: 0, mostra: '' }
  const poe = (jogo, titulo, quem, classe, dura) => { path.setAttribute('d', ICONE[jogo] || ICONE.corrida); const u = quem && rosto(quem); cara.hidden = !u; if (u) cara.src = u; svg.style.display = u ? 'none' : ''; tit.textContent = titulo; sub.textContent = quem ? nome(quem) : ''; card.className = classe; card.hidden = false; A.t = 0; A.dura = dura }
  // um evento do passeio: { jogo, tipo, quem, vencedor, motivo, de }
  A.ouve = ev => { const j = ev.jogo
    if (ev.tipo === 'convite') { A.convite = ev; poe(j, TITULO[j] || 'Desafio', ev.quem, 'convite', 5.2); botao.textContent = tecla() + ' · Aceitar'; dedo.classList.add('ve'); poeDedo(); return }
    if (ev.tipo === 'aceito') { A.convite = null; dedo.classList.remove('ve'); poe(j, j === 'comboio' ? 'Entrou no comboio' : 'Desafio aceito', ev.quem, 'aceito', 1.8); return }
    if (ev.tipo === 'recusado' || ev.tipo === 'expirou' || ev.tipo === 'cancelado') { if (ev.tipo === 'expirou' && A.convite && A.convite.jogo !== j) return; A.convite = null; dedo.classList.remove('ve'); poe(j, ev.tipo === 'recusado' ? 'Recusou' : ev.tipo === 'expirou' ? 'Passou' : 'Desafio cancelado', ev.quem, 'apaga', 1.4); return }
    if (ev.tipo === 'mais') { poe(j, 'Empate: mais uma', ev.quem, 'aceito', 1.8); return }
    if (ev.tipo === 'terminou') { A.convite = null; dedo.classList.remove('ve'); card.hidden = true; const meu = ev.vencedor === 'eu', txt = j === 'comboio' ? 'Fim do comboio' : !ev.vencedor ? 'Empate' : meu ? 'Venceu' : 'Perdeu'; fim.textContent = txt; fim.className = meu || j === 'comboio' || !ev.vencedor ? '' : 'perdeu'; fim.hidden = false; A.fimT = 2 } }
  A.anda = dt => { if (!card.hidden) { A.t += dt; const f = 1 - A.t / A.dura; if (card.classList.contains('convite')) card.style.setProperty('--falta', Math.max(0, f).toFixed(3)); if (f < .12 && !card.classList.contains('convite')) card.classList.add('some'); if (f <= 0) { card.hidden = true; if (A.convite) { A.convite = null; dedo.classList.remove('ve') } } }
    if (A.fimT > 0 && (A.fimT -= dt) <= 0) fim.hidden = true; else if (A.fimT > 0 && A.fimT < .3) fim.classList.add('some') }
  A.limpa = () => { card.hidden = fim.hidden = true; A.convite = null; dedo.classList.remove('ve') }
  return A
}
