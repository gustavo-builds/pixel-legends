//   escalacao = antes da largada (na cena da turma queimando pneu e no 3, 2, 1): quem corre hoje, com rosto, carro e o humor do dia. O seu rival vem marcado
//   passou    = quando o seu rival te passa (ou voce passa ele), o cartao pisca por uns segundos com a frase
// So tela: nao decide nada da corrida. Quem escolhe o rival e quem diz o lugar e o jogo.js
import { piloto, comArtigo, rosto, DIZ } from './pilotos.js'
import { CARROS } from './garagem.js'

const CSS = `
#escalacao { position: absolute; left: calc(12px + env(safe-area-inset-left)); top: 18%; display: grid; gap: 6px; padding: 10px 12px 10px 10px; color: var(--creme, #fbecc8); background: rgb(18 20 44 / .84); border-left: 4px solid #ffcd2c; border-radius: 6px; pointer-events: none; transition: opacity .4s, transform .4s; max-width: min(300px, calc(100vw - 24px)) }
#escalacao[hidden] { display: none } #escalacao.some { opacity: 0; transform: translateX(-12px) }
#escalacao > b { font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: #ffcd2c }
#escalacao .p { display: flex; align-items: center; gap: 8px; line-height: 1.1; padding: 2px 4px 2px 2px; border-radius: 5px }
#escalacao .p.meu { background: rgb(255 205 44 / .16); outline: 2px solid #ffcd2c }
#escalacao img, #rival img { image-rendering: pixelated; image-rendering: crisp-edges; flex: none; border-radius: 3px; box-shadow: 0 0 0 2px #12142c }
#escalacao img { width: 36px; height: 36px } #escalacao span { display: grid; gap: 1px; min-width: 0 } #escalacao strong { font-size: 15px } #escalacao small { font-size: 12px; opacity: .85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
#escalacao em { font-style: normal; font-size: 10px; font-weight: 700; letter-spacing: .08em; color: #12142c; background: #ffcd2c; padding: 1px 4px; border-radius: 3px; margin-left: 4px; vertical-align: 1px }
#rival { position: absolute; display: flex; align-items: center; gap: 8px; padding: 5px 10px 5px 5px; color: var(--creme, #fbecc8); background: rgb(18 20 44 / .78); border-left: 3px solid #ffcd2c; border-radius: 6px; pointer-events: none; line-height: 1.1; transition: opacity .3s, background .25s, border-color .25s; max-width: 230px }
#rival[hidden] { display: none } #rival img { width: 34px; height: 34px } #rival span { display: grid; gap: 1px } #rival strong { font-size: 14px } #rival small { font-size: 12px; opacity: .85; white-space: nowrap }
#rival.frente small { color: #ffd98a } #rival.atras small { color: #9fe8b4 }
#rival.passou { background: rgb(150 30 30 / .9); border-color: #ff5a36 } #rival.ficou { background: rgb(20 90 50 / .9); border-color: #49e07a } #rival.lado { border-left-width: 0; border-right: 3px solid #ffcd2c }
body.semhud #escalacao, body.semhud #rival, body.escolhendo #rival, body.escolhendo #escalacao { display: none !important }
@media (orientation: portrait) { #escalacao { top: 31% } } /* em pe, o mapa mora embaixo do velocimetro, do lado esquerdo */
@media (prefers-reduced-motion: reduce) { #escalacao, #rival { transition: none } }`

const metros = m => m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m'
const segundos = s => s >= 60 ? '1 min+' : s.toFixed(1).replace('.', ',') + ' s'
const milhar = n => Math.round(n).toLocaleString('pt-BR')

export function novosRivais({ onde }) {
  const doc = onde.ownerDocument, st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st)
  const lista = doc.createElement('div'); lista.id = 'escalacao'; lista.hidden = true; lista.setAttribute('role', 'status'); lista.setAttribute('aria-live', 'polite')
  const chip = doc.createElement('div'); chip.id = 'rival'; chip.hidden = true; chip.setAttribute('aria-live', 'polite'); chip.innerHTML = '<img alt=""><span><strong></strong><small></small></span>'
  onde.append(lista, chip)
  const [cara, txt] = chip.children, nome = txt.firstChild, linha = txt.lastChild
  const R = { rival: null, frente: null, flash: 0, calma: 0, t: 0, lugarT: 0, some: 0, sig: '' }
  // (tamanho da tela, botoes sumindo ou voltando, texto da placa ou do cartao). Medir a tela obriga o navegador a refazer a pagina na hora: era o maior gasto de pagina da corrida
  const poeClasse = c => { if (chip.className !== c) chip.className = c }, poeLinha = t => { if (linha.textContent !== t) linha.textContent = t }
  const assinatura = () => [innerWidth, innerHeight, doc.body.className, doc.getElementById('crono')?.textContent.length, doc.getElementById('volta')?.textContent.length, linha.textContent.length].join()

  // a escalacao: L = [{ id, humor }], meu = o id do seu rival
  R.larga = (L, meu, titulo = 'Hoje na pista') => {
    R.rival = meu || null; R.frente = null; R.flash = R.t = R.lugarT = 0; R.calma = 4; chip.hidden = true; chip.className = ''
    if (!L?.length) { lista.hidden = true; return }
    lista.className = ''; lista.innerHTML = `<b>${titulo}</b>` + L.map(({ id, humor }) => { const P = piloto(id); return `<div class="p${id === meu ? ' meu' : ''}"><img src="${rosto(id, doc)}" alt=""><span><strong>${P.apelido}${id === meu ? '<em>SEU RIVAL</em>' : ''}</strong><small>${CARROS[id]?.nome || id} · ${DIZ[humor] || 'veio correr'}</small></span></div>` }).join('')
    lista.hidden = false; R.some = 0
    if (meu) { cara.src = rosto(meu, doc); nome.textContent = piloto(meu).apelido }
  }
  R.fechaLista = () => { if (lista.hidden || lista.classList.contains('some')) return; lista.classList.add('some'); R.some = .45 }
  R.limpa = () => { lista.hidden = chip.hidden = true; R.rival = null }

  // o cartao do rival fica logo abaixo da placa do lugar, do lado onde ela esta (no celular em pe, embaixo dos botoes do alto)
  const poeNoLugar = () => { const v = doc.getElementById('crono'), q = doc.getElementById('volta'); const A = [v, q].map(x => x?.getBoundingClientRect()).filter(r => r && r.width && r.height); if (!A.length) return
    const W = innerWidth, esq = Math.min(...A.map(r => r.left)) < W / 2, w = chip.offsetWidth || 180; let topo = Math.max(...A.map(r => r.bottom)) + 8
    const x0 = esq ? Math.min(...A.map(r => r.left)) : W - Math.max(...A.map(r => W - r.right)) - w // so conta o que esta em cima da faixa onde o cartao vai ficar
    for (const b of doc.querySelectorAll('#tempo button')) { const r = b.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(b).visibility === 'hidden') continue; if (r.right > x0 && r.left < x0 + w && r.top < topo + 40 && r.bottom > topo - 60) topo = Math.max(topo, r.bottom + 8) }
    Object.assign(chip.style, esq ? { left: x0 + 'px', right: 'auto' } : { right: (W - x0 - w) + 'px', left: 'auto' }); chip.style.top = topo + 'px'; R.lado = !esq; chip.classList.toggle('lado', !esq) }

  R.anda = (dt, E) => {
    if (R.some > 0 && (R.some -= dt) <= 0) lista.hidden = true
    if (!R.rival || !E) { chip.hidden = true; return }
    if (!E.valendo) { chip.hidden = true; return }
    R.t += dt; R.calma = Math.max(0, R.calma - dt); if ((R.lugarT -= dt) <= 0) { R.lugarT = .5; if (!chip.hidden) { const s_ = assinatura(); if (s_ !== R.sig) { R.sig = s_; poeNoLugar() } } }
    const naFrente = E.lugar < E.meuLugar, quem = comArtigo(R.rival)
    if (R.frente !== null && naFrente !== R.frente && R.calma <= 0 && R.t > 4) { R.flash = 2.6; R.calma = 3.5; poeClasse((naFrente ? 'passou' : 'ficou') + (R.lado ? ' lado' : '')); poeLinha(naFrente ? `${maiuscula(quem)} te passou` : `Você passou ${quem}`) }
    R.frente = naFrente
    if (chip.hidden) { chip.hidden = false; R.sig = assinatura(); poeNoLugar() }
    if (R.flash > 0) { R.flash -= dt; if (R.flash > 0) return }
    const g = Math.abs(E.frente), lado = naFrente ? 'frente' : 'atras', quanto = E.drift ? `${milhar(g)} pts` : E.segundos ? segundos(g) : metros(g)
    poeClasse(lado + (R.lado ? ' lado' : '')); poeLinha(`${E.lugar}º · ${naFrente ? 'na frente' : 'atrás'} ${quanto}`)
  }
  R.fim = (meuLugar, lugar) => !R.rival ? '' : meuLugar === 1 ? `Você venceu! ${maiuscula(comArtigo(R.rival))} ficou em ${lugar}º. ` : meuLugar < lugar ? `Você venceu ${comArtigo(R.rival)}. ` : `${maiuscula(comArtigo(R.rival))} chegou na frente. `
  return R
}
const maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1)
