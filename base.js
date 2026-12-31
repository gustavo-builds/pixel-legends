// Aqui fica so o que APARECE no menu. Nada foi apagado: o que saiu da lista continua no codigo e volta pondo o nome de novo aqui.
// O estudio de testes ainda abre os modos escondidos (window.__jogo.vai), para eles nao estragarem guardados.
export const BASE = {
  modos: ['corrida', 'passeio', 'assistir'],
  pistas: ['rodovia'],
  oficina: true,
  menu: true,                       // a tela inicial nova, no pe do morro do farol (menu.js). false: a garagem antiga, na orla
  filtros: false,                   // Limpo, CRT e VHS. Sem a escolha, fica sempre Limpo
}
