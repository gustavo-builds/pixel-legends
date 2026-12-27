// AS TECLAS, num lugar so: o jogo, a lista da pausa e as letras do menu leem daqui. Mudou aqui, mudou nos tres.
// SEGURA = vale enquanto esta apertada. ACAO = um toque, uma vez
export const SEGURA = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'freio', KeyS: 'freio', ArrowLeft: 'esq', KeyA: 'esq', ArrowRight: 'dir', KeyD: 'dir', Space: 'mao', ShiftLeft: 'nitro', KeyN: 'nitro', KeyX: 'nitro', Enter: 'nitro', Tab: 'nitro', KeyB: 'tras', KeyQ: 'tras' }
export const ACAO = { KeyR: 'volta', KeyF: 'pisca', KeyL: 'farois', KeyC: 'camera', KeyV: 'outro', KeyG: 'garagem', KeyP: 'pausa', KeyH: 'hud', KeyT: 'visual', KeyK: 'chuva', KeyO: 'noite', KeyJ: 'antiga', KeyU: 'nivel', KeyI: 'piloto', KeyM: 'som', KeyE: 'embalo' }
export const SO_CORRENDO = ['volta', 'pisca'] // em pausa nao fazem nada
// [o que faz, as teclas, classe]: so-nitro some onde nao tem nitro; no-menu some na janela baixa, porque o menu ja mostra
const LISTA = [['Acelerar, frear e virar', 'Setas WASD'], ['Freio de mão', 'Espaço'], ['Nitro', 'Shift N X', 'so-nitro'], ['Olhar para trás', 'B Q'], ['Voltar à pista', 'R'], ['Piscar farol, desafiar', 'F'], ['Ligar ou apagar o farol', 'L'], ['Pausar', 'Esc P', 'grupo'], ['Câmera', 'C'], ['Ver outro carro', 'V'], ['Garagem', 'G'],
  ['Mostrar o painel', 'H', 'no-menu'], ['Visual', 'T', 'no-menu'], ['Chuva', 'K', 'no-menu'], ['Noite', 'O', 'no-menu'], ['Direção antiga', 'J', 'no-menu'], ['Nível dos rivais', 'U', 'no-menu'], ['Piloto automático', 'I', 'no-menu'], ['Som', 'M', 'no-menu'], ['Efeitos de velocidade', 'E', 'no-menu']]
export function escreveTeclas(ul, menu) {
  ul.replaceChildren(...LISTA.map(([texto, quais, classe]) => { const li = document.createElement('li'), s = document.createElement('span'); li.textContent = texto; if (classe) li.className = classe; for (const t of quais.split(' ')) { const k = document.createElement('kbd'); k.textContent = t; s.append(k) } li.append(s); return li }))
  for (const k of menu.querySelectorAll('kbd[data-acao]')) k.textContent = Object.keys(ACAO).find(c => ACAO[c] === k.dataset.acao).slice(3)
}
