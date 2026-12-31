// AS TECLAS, num lugar so: o jogo, a tela de controles e as letras do menu leem daqui. Mudou aqui, mudou nos tres.
const PADRAO = { // acao: [tecla principal, outras que tambem valem]
  gas: ['KeyW', 'ArrowUp'], freio: ['KeyS', 'ArrowDown'], esq: ['KeyA', 'ArrowLeft'], dir: ['KeyD', 'ArrowRight'], mao: ['Space'], nitro: ['ShiftLeft', 'KeyN', 'KeyX', 'Enter', 'Tab'], tras: ['KeyB', 'KeyQ'],
  volta: ['KeyR'], pisca: ['KeyF'], farois: ['KeyE'] , camera: ['KeyC'], outro: ['KeyV'], garagem: ['KeyG'], pausa: ['KeyP'], hud: ['KeyH'], visual: ['KeyT'], chuva: ['KeyK'], noite: ['KeyO'], antiga: ['KeyJ'], nivel: ['KeyU'], piloto: ['KeyI'], som: ['KeyM'], embalo: ['KeyL'], ritmo: ['KeyY'], ape: ['KeyZ'], setaE: ['Comma'], setaD: ['Period'], alerta: ['Slash'] }
const APERTADA = new Set(['gas', 'freio', 'esq', 'dir', 'mao', 'nitro', 'tras'])
// SEGURA = vale enquanto esta apertada. ACAO = um toque, uma vez. As duas saem de "suas" e sao refeitas no lugar: quem guardou a referencia continua certo
export const SEGURA = {}, ACAO = {}
export const SO_CORRENDO = ['volta', 'pisca', 'ape', 'setaE', 'setaD', 'alerta'] // em pausa nao fazem nada
let suas = {}, letras = {} // letras: o que esta escrito na tecla deste teclado (o codigo e a posicao: "Slash" e o ; no teclado brasileiro)
const NOME = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', Enter: 'Enter', Tab: 'Tab', Backspace: 'Apagar', CapsLock: 'Caps', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: ';', Semicolon: 'Ç', IntlRo: '/', Quote: '~', BracketLeft: '´', BracketRight: '[', Backslash: ']', IntlBackslash: '\\', Minus: '-', Equal: '=', Backquote: "'", Delete: 'Del', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn' }
export const nomeDaTecla = c => letras[c] || NOME[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ')
export const teclaDe = acao => suas[acao][0]
const refaz = () => { for (const o of [SEGURA, ACAO]) for (const c in o) delete o[c]; for (const a in suas) for (const c of suas[a]) (APERTADA.has(a) ? SEGURA : ACAO)[c] = a }
const donoDe = c => SEGURA[c] || ACAO[c]
const GUARDA = 'serra-teclas', salva = () => { try { mudou() ? localStorage.setItem(GUARDA, JSON.stringify({ suas, letras, v: 2 })) : localStorage.removeItem(GUARDA) } catch { } }
export const mudou = () => Object.keys(PADRAO).some(a => suas[a].join() !== PADRAO[a].join())
export function originais() { suas = {}; letras = {}; for (const a in PADRAO) suas[a] = [...PADRAO[a]]; refaz(); salva() }
export const PROIBIDA = c => !c || /^(Escape|F\d+|Control|Alt|Meta|ContextMenu|OS|PrintScreen|Unidentified)/.test(c) // o navegador ou o sistema usam: Ctrl + W, por exemplo, fecharia o jogo
// poe a tecla nova na acao. Se ela era a principal de outra, as duas trocam: nenhuma acao fica sem tecla. Devolve de quem era (ou nada)
export function trocaTecla(acao, codigo, letra) {
  if (PROIBIDA(codigo)) return null; const velha = suas[acao][0], dono = donoDe(codigo); if (letra && letra.trim().length === 1) letras[codigo] = letra.toUpperCase()
  if (codigo === velha) return ''; let perdeu = ''
  if (dono === acao) suas[acao] = [codigo, ...suas[acao].filter(c => c !== codigo)]
  else { suas[acao][0] = codigo; if (dono) { const L = suas[dono], k = L.indexOf(codigo); if (k === 0) { L[0] = velha; perdeu = dono } else L.splice(k, 1) } }
  refaz(); salva(); return perdeu }
{ originaisSemGravar(); let v = null; try { v = JSON.parse(localStorage.getItem(GUARDA)) } catch { }
  if (v?.suas && !v.v && v.suas.farois?.[0] === 'KeyL' && v.suas.embalo?.[0] === 'KeyE') { v.suas.farois[0] = 'KeyE'; v.suas.embalo[0] = 'KeyL' } // gravado antes de o farol vir para o E
  if (v && typeof v.suas === 'object' && v.suas) { const usada = new Set(), nova = {}; for (const a in PADRAO) if (Array.isArray(v.suas[a])) nova[a] = v.suas[a].filter(c => typeof c === 'string' && !PROIBIDA(c) && !usada.has(c) && usada.add(c))
    const livres = Object.keys(PADRAO).every(a => { if (!nova[a]?.length) nova[a] = PADRAO[a].filter(c => !usada.has(c) && usada.add(c)); return nova[a].length }) // acao que nasceu depois de ele ter gravado: entra com a tecla dela, se estiver livre
    if (livres) { suas = nova; for (const c in v.letras || {}) if (typeof v.letras[c] === 'string') letras[c] = v.letras[c].slice(0, 2); refaz() } } }
function originaisSemGravar() { for (const a in PADRAO) suas[a] = [...PADRAO[a]]; refaz() }
// A TELA DE CONTROLES (ajuda.js) mostra a tecla principal de cada acao; as outras que valem vao na linha de baixo. '=' na frente: nao se troca. classe so-nitro some onde nao tem nitro
export const GRUPOS = [
  { curto: 'Pilotagem e luzes', blocos: [
    { titulo: 'Pilotagem', linhas: [['Acelerar', ['gas']], ['Frear e dar ré', ['freio']], ['Virar', ['esq', 'dir']], ['Freio de mão', ['mao']], ['Nitro', ['nitro'], { classe: 'so-nitro' }], ['Olhar para trás', ['tras']], ['Voltar à pista', ['volta']]] },
    { titulo: 'Luzes', linhas: [['Lampejo (3 piscadas), desafiar', ['pisca']], ['Farol baixo, alto, apagado', ['farois']], ['Setas', ['setaE', 'setaD']], ['Pisca-alerta', ['alerta']]] }] },
  { curto: 'Câmera e a pé', blocos: [
    { titulo: 'Câmera', linhas: [['Trocar a câmera', ['camera']], ['Ver outro carro', ['outro']], ['Girar', ['=Arrastar']], ['Aproximar', ['=Rodinha']]] },
    { titulo: 'A pé', nota: 'Só no Passeio', linhas: [['Sair e entrar no carro', ['ape']], ['Andar', ['gas', 'esq', 'freio', 'dir']], ['Correr', ['nitro']]] }] },
  { curto: 'Clima e sistema', blocos: [
    { titulo: 'Clima e visual', linhas: [['Chuva', ['chuva']], ['Noite', ['noite']], ['Visual', ['visual']], ['Efeitos de velocidade', ['embalo']], ['Painel na tela', ['hud']]] },
    { titulo: 'Sistema', linhas: [['Pausar', ['=Esc', 'pausa']], ['Garagem', ['garagem']], ['Som', ['som']], ['Piloto automático', ['piloto']], ['Ritmo do piloto', ['ritmo']], ['Nível dos rivais', ['nivel']], ['Direção antiga', ['antiga']]] }] }]
export const nomeDaAcao = a => ({ esq: 'Virar à esquerda', dir: 'Virar à direita', setaE: 'Seta esquerda', setaD: 'Seta direita' })[a] || GRUPOS.flatMap(g => g.blocos.flatMap(b => b.linhas)).find(l => l[1].includes(a))[0]
export function tambem() { const setas = ['gas', 'freio', 'esq', 'dir'], juntas = setas.every(a => suas[a].length === 2 && suas[a][1].startsWith('Arrow')), L = Object.keys(suas).filter(a => suas[a].length > 1 && !(juntas && setas.includes(a))).map(a => `${suas[a].slice(1).map(nomeDaTecla).join(' ')} (${nomeDaAcao(a).toLowerCase()})`); if (juntas) L.unshift('setas (dirigir)'); return L.length ? 'Também valem: ' + L.join(', ') + '.' : '' }
export function escreveTeclas(menu) { for (const k of menu.querySelectorAll('kbd[data-acao]')) k.textContent = nomeDaTecla(teclaDe(k.dataset.acao)) }
