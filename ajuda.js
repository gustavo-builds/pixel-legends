// A TELA DE CONTROLES (menu de pausa). Abre no aparelho de quem joga: dedo = desenho da tela, teclado = teclas em tres grupos.
// As teclas vem de teclas.js; os gestos daqui sao os de verdade (jogo.js e a camada #pe). Mudou um gesto la, muda aqui
import { GRUPOS, tambem, trocaTecla, originais, mudou, nomeDaTecla, nomeDaAcao, teclaDe, PROIBIDA } from './teclas.js'
const el = (tag, classe, ...dentro) => { const e = document.createElement(tag); if (classe) e.className = classe; e.append(...dentro.filter(Boolean)); return e }
const novo = () => el('em', 'novo', 'Novo')
const zona = (onde, nome, gesto, eNovo) => { const z = el('li', 'zona z-' + onde, el('b', '', nome, eNovo && novo()), gesto && el('span', '', gesto)); return z }
const VIRAR = { arrastar: 'Arraste para os lados', setas: 'Toque nas setas', inclinar: 'Incline o celular' }
const NO_CARRO = vira => [
  zona('velo', 'Velocímetro', 'Toque: piscar o farol'), zona('topo', 'Pausa, câmera e visual', 'Um toque em cada botão'),
  zona('cam', 'Pista', 'Arraste: girar a câmera. Dois dedos: aproximar'),
  zona('luz', 'Setas, alerta e farol', 'Lampejo: 3 piscadas. Farol: baixo, alto, apagado', true), zona('mao', 'Freio de mão'), zona('nitro', 'Nitro'),
  zona('vira', 'Virar', VIRAR[vira]), zona('freio', 'Freio', 'Deslize para cima: freio de mão'), zona('gas', 'Acelerar', 'Dois toques: nitro. Desça o dedo: menos força')]
const A_PE = () => [
  zona('olha', 'Metade direita', 'Arraste: girar a câmera. Dois dedos: aproximar'), zona('anda', 'Metade esquerda', 'Arraste: andar. Até a beirada: correr'),
  zona('sair', 'Sair e entrar', 'Aparece com o carro parado')]
const linha = pede => ([texto, teclas, o = {}]) => { const s = el('span', 'caps', ...teclas.map(t => { const fixa = t[0] === '=', nome = fixa ? t.slice(1) : nomeDaTecla(teclaDe(t)), k = el('kbd', nome.length > 2 ? 'larga' : '', nome); if (fixa) return k; const b = el('button', 'troca', k); b.type = 'button'; b.dataset.acao = t; b.setAttribute('aria-label', `${nomeDaAcao(t)}: ${nome}. Trocar a tecla`); b.onclick = () => pede(t, b); return b })); return el('li', o.classe || '', el('span', '', texto, o.novo && novo()), s) }

export function fazAjuda(caixa, { vira, aoFechar, aoTrocar = () => { } }) {
  // TROCAR TECLA: clicou numa, a proxima que apertar fica no lugar. Esc desiste. Quem ouve vem antes do jogo (fase de captura), entao a tecla nova nao faz nada alem disso
  let espera = null; const dica = () => 'Clique em uma tecla para trocar. ' + tambem(), recado = el('p', 'recado', dica()), volta = el('button', 'volta', 'Teclas originais'), rodape = el('footer', '', recado, volta); recado.setAttribute('role', 'status'); volta.type = 'button'
  const desiste = () => { if (!espera) return; espera.b.classList.remove('ouvindo'); espera = null; recado.textContent = dica(); caixa.classList.remove('trocando') }
  const pede = (acao, b) => { const era = espera?.b; desiste(); if (era === b) return; espera = { acao, b }; b.classList.add('ouvindo'); caixa.classList.add('trocando'); recado.textContent = `${nomeDaAcao(acao)}: aperte a tecla nova. Esc desiste.` }
  volta.onclick = () => { desiste(); originais(); aoTrocar(); mostra(); recado.textContent = 'Todas as teclas voltaram ao original.' }
  addEventListener('keydown', e => { if (!espera || caixa.hidden) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') return desiste()
    if (PROIBIDA(e.code)) { recado.textContent = 'Essa o navegador usa. Aperte outra, ou Esc para desistir.'; return }
    const { acao } = espera, perdeu = trocaTecla(acao, e.code, e.key); espera = null; aoTrocar(); const topo = corpo.scrollTop; mostra(); corpo.scrollTop = topo; caixa.querySelector(`[data-acao=${acao}]`)?.focus({ preventScroll: true })
    recado.textContent = `${nomeDaAcao(acao)} agora é ${nomeDaTecla(teclaDe(acao))}.` + (perdeu ? ` ${nomeDaAcao(perdeu)} ficou com ${nomeDaTecla(teclaDe(perdeu))}.` : '') }, true)
  let modo = 'celular', parte = { celular: 0, teclado: 0 }
  const escolhas = (rotulo, nomes, aoMudar) => { const g = el('div', 'escolhas'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', rotulo); g.append(...nomes.map((n, i) => { const b = el('button', '', n); b.type = 'button'; b.onclick = () => aoMudar(i); return b })); return g }
  const marca = (g, i) => [...g.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i))
  const aparelho = escolhas('Aparelho', ['Celular', 'Teclado'], i => { modo = i ? 'teclado' : 'celular'; mostra() })
  const partes = { celular: escolhas('Situação', ['No carro', 'A pé'], i => { parte.celular = i; mostra() }), teclado: escolhas('Grupo de teclas', GRUPOS.map(g => g.curto), i => { parte.teclado = i; mostra() }) }
  partes.celular.lastElementChild.append(novo())
  const titulo = el('h2', '', 'Controles'), fecha = el('button', 'fecha', 'Fechar'), corpo = el('div', 'corpo'); titulo.id = 't-ajuda'; fecha.type = 'button'
  fecha.onclick = () => aoFechar(); caixa.append(el('header', '', titulo, aparelho, fecha), partes.celular, partes.teclado, corpo, rodape)
  function mostra() {
    desiste(); rodape.hidden = modo !== 'teclado'; volta.hidden = !mudou(); caixa.dataset.modo = modo; marca(aparelho, modo === 'teclado' ? 1 : 0); for (const k in partes) { partes[k].hidden = k !== modo; marca(partes[k], parte[k]) }
    if (modo === 'celular') { const v = vira(), pe = parte.celular === 1, tela = el('ul', 'tela ' + (pe ? 'ape' : v === 'inclinar' ? 'inclina' : ''), ...(pe ? A_PE() : NO_CARRO(v))); corpo.replaceChildren(el('p', '', pe ? 'Só no modo Passeio.' : 'Cada bloco fica no lugar do botão de verdade.'), tela) }
    else corpo.replaceChildren(...GRUPOS.map((g, i) => { const s = el('section', i === parte.teclado ? 'atual' : ''); for (const b of g.blocos) { s.append(el('h3', '', b.titulo, b.nota && el('small', '', b.nota)), el('ul', 'teclas', ...b.linhas.map(linha(pede)))) } return s }))
    corpo.scrollTop = 0
  }
  return { abre(toque) { modo = toque ? 'celular' : 'teclado'; parte = { celular: 0, teclado: 0 }; recado.textContent = dica(); caixa.classList.remove('trocando'); mostra(); caixa.hidden = false; aparelho.children[toque ? 0 : 1].focus({ preventScroll: true }) }, fecha() { desiste(); caixa.hidden = true }, get aberta() { return !caixa.hidden } }
}
