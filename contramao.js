// indice j daqui = indice N - j da Rodovia; q troca de sinal; subida vira descida
export function espelho(e) {
  if (e.espelhada) return e.espelhada
  const { N } = e, vira = (v, s) => { const r = new Float32Array(N); for (let j = 0; j < N; j++) r[j] = s * v[(N - j) % N]; return r }, la = i => (((N - i) % N) + N) % N
  const M = { id: e.id, espelho: true, mae: e, s: -e.s, grip: e.grip, voltas: e.voltas, asfalto: e.asfalto, mar: e.mar, lagos: e.lagos, morros: e.morros, cruza: [], N, L: e.L, passo: e.passo, alto: la(e.alto), saltos: e.saltos.map(la), de: la, metro: j => e.metro(la(j)) }
  for (const [k, s] of [['x', 1], ['y', 1], ['z', 1], ['tx', -1], ['tz', -1], ['k', -1], ['inc', -1], ['rampa', -1], ['ponte', 1], ['onda', 1], ['escuro', 1], ['linha', -1], ['klinha', -1], ['torce', 1], ['estreito', 1]]) if (e[k]) M[k] = vira(e[k], s)
  if (e.tunel) M.tunel = { ...e.tunel, a: la(e.tunel.b), b: la(e.tunel.a) }; if (e.atalho) M.atalho = { ...e.atalho, a: la(e.atalho.b), b: la(e.atalho.a), lado: -e.atalho.lado }
  // a cerca muda quando a estrada do mirante abre, e a sombra so fica pronta com o cenario: as duas sao lidas na hora
  const pronta = new WeakMap(), lida = (v, faz) => { let r = pronta.get(v); if (!r) pronta.set(v, r = faz(v)); return r }
  Object.defineProperty(M, 'esq', { get: () => lida(e.dir, v => vira(v, 1)) }); Object.defineProperty(M, 'dir', { get: () => lida(e.esq, v => vira(v, 1)) })
  Object.defineProperty(M, 'faixa', { get: () => e.faixa && lida(e.faixa, v => { const r = new Float32Array(N * 5); for (let j = 0; j < N; j++) for (let n = 0; n < 5; n++) r[j * 5 + n] = v[la(j) * 5 + 4 - n]; return r }) })
  Object.defineProperty(M, 'ilhas', { get: () => (e.ilhas || []).map(la) }); Object.defineProperty(M, 'obras', { get: () => (e.obras || []).map(o => ({ ...o, i: la(o.i), lado: -o.lado })) })
  // o lugar p da Rodovia, contado daqui (e o contrario: a conta e a mesma)
  M.p = p => ({ ...p, i: la(p.i), q: -p.q, tx: -p.tx, tz: -p.tz, k: -p.k, inc: -p.inc, rampa: -p.rampa, esq: p.dir, dir: p.esq }); return e.espelhada = M
}
// o indice i da volta V, contado pela Rodovia
export const naIda = (V, i) => V?.espelho ? [null, V.de(i)] : [V || null, i]
