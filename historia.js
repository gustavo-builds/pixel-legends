// A HISTORIA DO CLIMA (v82): na corrida o tempo muda. Cada historia e uma lista de passos: [em que parte da corrida, clima, em quantos segundos muda].
// Quem faz a passagem e o environmentManager.js. Aqui so se diz o que vem e quando. Uma historia por corrida, em rodizio; a primeira e a que ele pediu: sol, fim de tarde com a lua no ceu, chuva
const SOL = {}, TARDE = { tarde: true }, NOITE = { noite: true }, CHUVA = { chuva: true }, TEMPORAL = { tarde: true, chuva: true }
export const HISTORIAS = [
  { nome: 'sol, tarde e chuva', passos: [[0, SOL, 0], [.16, TARDE, 24], [.60, TEMPORAL, 11]] },
  { nome: 'tarde e noite', passos: [[0, TARDE, 0], [.42, NOITE, 30]] },
  { nome: 'chuva que abre', passos: [[0, CHUVA, 0], [.34, SOL, 12], [.62, TARDE, 22]] },
  { nome: 'noite e chuva', passos: [[0, NOITE, 0], [.52, { noite: true, chuva: true }, 11]] }]
const CAMPOS = ['noite', 'chuva', 'tarde']
// parte: 0 na largada, 1 na chegada. Devolve o passo quando chega a hora de mudar; nada, enquanto nao
export function novaHistoria(n) {
  const H = HISTORIAS[(n % HISTORIAS.length + HISTORIAS.length) % HISTORIAS.length]; let k = -1
  return { nome: H.nome, usa: H.passos.map(p => p[1]), anda(parte) { let j = k; while (j + 1 < H.passos.length && parte >= H.passos[j + 1][0]) j++; if (j === k) return null; k = j; const [, c, seg] = H.passos[k]; return { ...Object.fromEntries(CAMPOS.map(q => [q, !!c[q]])), seg } } } }
// o botao da garagem passa por estes, nesta ordem
export const CLIMAS = { muda: 'Clima muda', sol: 'Sol', tarde: 'Fim de tarde', noite: 'Noite', chuva: 'Chuva' }
