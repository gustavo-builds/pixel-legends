// Uma lista so, ◂ nome ▸, nas opcoes da corrida e na garagem: Real, Pixel classico e os sete estilos. Escolher um estilo liga o Pixel sozinho; escolher Real desliga.
// A lista e a conta de cada estilo moram em pixel.js (OPCOES). O estilo fica guardado em serra-pixel-opcao; Real ou Pixel, em serra-visual, como antes
import { OPCOES, opcaoPixel, trocaPixel } from './pixel.js'
const L = ['real', ...Object.keys(OPCOES)], linhas = [], css = document.createElement('style')
css.textContent = `.estilo-pixel{grid-column:1/-1;display:grid;grid-template-columns:44px 1fr 44px;gap:4px;align-items:center;min-height:44px}.estilo-pixel button{min-width:44px;min-height:44px;padding:0;justify-content:center;text-align:center;font-size:18px}.estilo-pixel output{display:grid;text-align:center;line-height:1.15;font-weight:600}.estilo-pixel small{font-size:13px;font-weight:400;color:var(--sub)}#visual>button[data-id],#visual-garagem>button[data-id]{display:none}`
document.head.append(css)
const ePixel = () => document.querySelector('#visual button[data-id=pixel3d]')?.getAttribute('aria-pressed') === 'true'
const atual = () => ePixel() ? opcaoPixel() : 'real'
const mostra = () => { const k = atual(), o = k === 'real' ? { nome: 'Real', era: 'imagem lisa, sem pixel' } : OPCOES[k]; for (const l of linhas) l.replaceChildren(o.nome, Object.assign(document.createElement('small'), { textContent: o.era })) }
const poe = k => { const quer = k === 'real' ? 'real' : 'pixel3d'; if (k !== 'real') trocaPixel(k); if ((quer === 'pixel3d') !== ePixel()) document.querySelector(`#visual button[data-id=${quer}]`)?.click(); mostra() }
const passa = d => poe(L[(L.indexOf(atual()) + d + L.length) % L.length])
for (const id of ['visual', 'visual-garagem']) { const onde = document.getElementById(id); if (!onde) continue
  const R = document.createElement('div'), nome = document.createElement('output'), B = (t, r, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', r); b.onclick = ev => { ev.stopPropagation(); passa(d) }; return b }
  R.className = 'estilo-pixel'; R.setAttribute('role', 'group'); R.setAttribute('aria-label', 'Visual'); R.append(B('◂', 'Visual anterior', -1), nome, B('▸', 'Próximo visual', 1)); onde.append(R); linhas.push(nome) }
// a tecla de trocar visual e o botao do painel ainda alternam Real e Pixel: o nome acompanha
const olha = new MutationObserver(mostra); for (const b of document.querySelectorAll('#visual button[data-id]')) olha.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] })
addEventListener('estilo-pixel', mostra); mostra()
// para a tela inicial (menu.js): a mesma lista, com o nome e a epoca de cada um
export const visuais = { lista: L, atual, poe, sobre: k => k === 'real' ? { nome: 'Real', era: 'sem pixel' } : OPCOES[k] }
