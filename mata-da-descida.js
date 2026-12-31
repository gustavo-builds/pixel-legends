// SO NUMEROS: onde fica cada arvore. Quem desenha e arvores-leves.js.
// As distancias (perto, fundo) contam da BEIRA DA PISTA para fora, nunca do meio: se a descida estreitar, a mata chega junto sozinha. BEIRA soma metros a todas de uma vez.
export const BEIRA = 0
// raio e altura da copa no tamanho 1 (m), de onde a copa comeca, e a sombra que ela faz na pista [altura, raio]
export const NOVAS = {
  platano: { raio: 4.9, alto: 15.5, copa: 6.2, sombra: [11, 4.4], tam: [.72, .98] },   // alta e clara, tronco limpo
  acacia: { raio: 4.1, alto: 11.3, copa: 6.0, sombra: [9, 3.4], tam: [.85, 1.2] },     // fina, copa aberta: o ceu passa
  nogueira: { raio: 5.4, alto: 11, copa: 3.6, sombra: [7.6, 5], tam: [.85, 1.18] },    // copa larga
  faia: { raio: 4.5, alto: 12, copa: 3.2, sombra: [8, 4.2], tam: [.72, 1.02] },        // cheia, escura, fecha o fundo
  carpino: { raio: 4.0, alto: 9.2, copa: 3.0, sombra: [6.4, 3.6], tam: [.75, 1.1] },   // varios troncos finos
  aveleira: { raio: 2.3, alto: 3.6, copa: .4, sombra: [2, 1.9], tam: [.65, 1.05] },    // arbusto da beira
  galhos: { raio: 3.4, alto: 9.2, copa: 3.4, sombra: [6, 1], tam: [1, 1] } }           // a arvore seca, uma so
export const LIGA = { novas: false } // arvores-leves.js liga quando o arquivo delas chega. Sem ele, a descida fica com as arvores de antes
export const DESCIDA = [1420, 2440]
// AS CENAS, na ordem de quem desce. lado: mar | morro. perto: a primeira linha, [da beira, ate], com quantos metros de pista por arvore. fundo: o que vem atras.
// cada tipo com o seu peso. Por dentro das curvas a primeira linha recua: quem corre precisa ver a saida
const CENAS = [
  { de: 1420, ate: 1535, lado: 'mar', cada: 12, perto: [5, 10], tipos: { acacia: 5, platano: 4, aveleira: 2 }, fundo: { acacia: 3, platano: 3, carpino: 2 } },          // 1. a entrada: altas e finas, o ceu aparece entre os troncos
  { de: 1420, ate: 1530, lado: 'morro', cada: 10.4, perto: [4.6, 10], tipos: { platano: 5, acacia: 4, aveleira: 2 }, fundo: { platano: 3, faia: 3, acacia: 2 } },
  { de: 1535, ate: 1640, lado: 'mar', cada: 12, perto: [8, 14], tipos: { aveleira: 5, carpino: 3 }, fundo: { faia: 4, carpino: 3 } },                                     // 2. a curva: por dentro, baixo e recuado; por fora, um muro de mata escura
  { de: 1530, ate: 1625, lado: 'morro', cada: 7.2, perto: [4.4, 8], tipos: { faia: 6, carpino: 3, aveleira: 1.5 }, fundo: { faia: 5, nogueira: 2 } },
  { de: 1640, ate: 1755, lado: 'mar', cada: 13.6, perto: [5.5, 11], tipos: { platano: 5, acacia: 3, aveleira: 2 }, fundo: { platano: 3, acacia: 3 } },                      // 3. a curva para o morro: do lado do mar, troncos altos com o mar embaixo da copa
  { de: 1625, ate: 1745, lado: 'morro', cada: 11.2, perto: [8, 14], tipos: { aveleira: 5, carpino: 4 }, fundo: { carpino: 3, faia: 4, nogueira: 2 } },
  { de: 1755, ate: 1895, lado: 'mar', cada: 9.2, perto: [4.2, 6.5], tipos: { nogueira: 8, aveleira: 1.5 }, fundo: { nogueira: 5, faia: 2 } },                            // 4. as copas largas: as nogueiras dos dois lados passam por cima do guard-rail
  { de: 1745, ate: 1890, lado: 'morro', cada: 8.8, perto: [4.2, 6.5], tipos: { nogueira: 8, aveleira: 1.5 }, fundo: { nogueira: 4, faia: 3, carpino: 2 } },
  { de: 1895, ate: 1985, lado: 'mar', cada: 12.8, perto: [9, 15], tipos: { aveleira: 4, carpino: 3 }, fundo: { carpino: 4, acacia: 2 } },                                   // 5. o cotovelo: a arvore seca sozinha na saida (SECA), com mato baixo em volta
  { de: 1890, ate: 1985, lado: 'morro', cada: 10.4, perto: [7, 13], tipos: { aveleira: 5, carpino: 3 }, fundo: { faia: 4, carpino: 3 } },
  { de: 2065, ate: 2150, lado: 'mar', cada: 11.2, perto: [7.5, 12], tipos: { platano: 5, acacia: 4, aveleira: 1 }, fundo: { platano: 2, acacia: 3 } },                      // 6. as janelas do mar: entre elas, primeiro troncos altos, depois mata fechada
  { de: 2250, ate: 2325, lado: 'mar', cada: 7.6, perto: [4.6, 9], tipos: { faia: 5, carpino: 4, aveleira: 1.5 }, fundo: { faia: 4, carpino: 3 } },
  { de: 1985, ate: 2095, lado: 'morro', cada: 9.6, perto: [4.6, 9], tipos: { carpino: 7, aveleira: 3 }, fundo: { carpino: 4, faia: 4 } },                                  // 7. a reta longa, lado do morro: um bosque de troncos finos, uma clareira, nogueiras, e a mata abrindo para a praia
  { de: 2095, ate: 2195, lado: 'morro', cada: 16.8, perto: [6, 15], tipos: { platano: 4, aveleira: 5 }, fundo: { platano: 4, faia: 3 } },
  { de: 2195, ate: 2325, lado: 'morro', cada: 10.4, perto: [4.4, 8], tipos: { nogueira: 6, faia: 3, aveleira: 2 }, fundo: { nogueira: 3, faia: 4 } },
  { de: 2325, ate: 2440, lado: 'morro', cada: 15.2, perto: [5.5, 13], tipos: { acacia: 6, aveleira: 4 }, fundo: { acacia: 4, carpino: 3 } } ]
const SECA = { metro: 1948, lado: 'mar', fora: 6.5, tam: 1.05, limpo: 13 } // a arvore seca: metro, da beira, e quantos metros em volta ficam sem arvore alta
const VOLTA_DA_FAZENDA = { de: 2070, ate: 2186, lado: 'morro', fora: 11 } // onde a estrada de terra da fazenda (fazenda-pista.js) volta para a pista, metro 2154: nesse pedaco, ate tantos metros da beira, nada nasce. Quem volta ve quem vem, e quem vem ve quem volta
const RAMPA = 26 // m em que uma cena vai virando a outra
// L = a lista do jogo; e a pista, t o terreno; f = as contas de estrada.js (dado, naPista, solo, mix, ruidos)
export function plantaDescida(e, t, L, { dado, naPista, solo, mix, ruidos }) {
  if (!LIGA.novas || !e.metro) return
  const r = dado(1442), S = e.s, ladoDe = q => q * S < 0 ? 'mar' : 'morro', velhas = [], postas = [], grade = new Map(), chave = (x, z) => Math.floor(x / 12) * 8192 + Math.floor(z / 12), sorteia = P => { let s = 0; for (const k in P) s += P[k]; s *= r(); for (const k in P) if ((s -= P[k]) <= 0) return k }
  const onde = (x, z) => { const k = t.perto[t.celula(x, z)]; if (k >= e.N) return null; const p = naPista(e, x, z, k), m = e.metro(Math.round(p.i) % e.N); return { p, m, lado: ladoDe(p.q), fora: Math.hypot(x - p.px, z - p.pz) - (p.q > 0 ? p.dir : p.esq) } }
  // saem a arvore redonda e a moita; o lugar delas la no fundo vira lugar de arvore nova e de aveleira
  { let k = 0; for (const o of L) { if (o.tipo === 'mata' || o.tipo === 'moita') { const u = onde(o.x, o.z); if (u && u.m >= DESCIDA[0] && u.m < DESCIDA[1]) { if (u.fora > 17) velhas.push(o); continue } } L[k++] = o } L.length = k }
  const noPonto = (m, lado, fora) => { const i = e.em(m), q = (lado === 'mar' ? -S : S) * ((((lado === 'mar' ? -S : S) > 0 ? e.dir : e.esq)[i]) + fora + BEIRA), x = e.x[i] - e.tz[i] * q, z = e.z[i] + e.tx[i] * q; return { x, z, p: naPista(e, x, z, i) } }
  // a arvore seca fica sozinha: em volta dela saem tambem as araucarias
  const seca = noPonto(SECA.metro, SECA.lado, SECA.fora), longeDaSeca = (x, z, tipo) => Math.hypot(x - seca.x, z - seca.z) > (tipo === 'aveleira' ? 4.5 : SECA.limpo)
  { let k = 0; for (const o of L) { if (/araucaria|ipe/.test(o.tipo) && !longeDaSeca(o.x, o.z)) continue; L[k++] = o } L.length = k }
  for (const o of L) if (o.tipo === 'araucaria' || o.tipo === 'palmeira') { const k = chave(o.x, o.z); grade.has(k) || grade.set(k, []); grade.get(k).push([o.x, o.z, 1.6]) }
  const cabe = (x, z, raio) => { const cx = Math.floor(x / 12), cz = Math.floor(z / 12); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ox, oz, or] of grade.get((cx + a) * 8192 + cz + b) || []) if ((ox - x) ** 2 + (oz - z) ** 2 < (or + raio) ** 2) return false; return true }
  const poe = (tipo, x, z, p, tam) => { const N = NOVAS[tipo], raio = N.raio * tam * (tipo === 'aveleira' ? .55 : .62), k = chave(x, z); grade.has(k) || grade.set(k, []); grade.get(k).push([x, z, raio]); const y = solo(t, p, x, z); postas.push({ x, y: y - .3, z, tipo, tam, gira: r() * 2 * Math.PI, tom: r(), luz: t.luz(x, y + 6, z) }) }
  const cenaDe = (m, lado) => { const j = m + (r() - .5) * RAMPA; return CENAS.find(c => c.lado === lado && j >= c.de && j < c.ate) || CENAS.find(c => c.lado === lado && m >= c.de && m < c.ate) }
  poe('galhos', seca.x, seca.z, seca.p, SECA.tam)
  // a primeira linha: em grupos e vaos, nunca em fila. O ruido junta as arvores; onde ele e baixo fica o vao
  for (const c of CENAS) for (let m = c.de; m < c.ate; m += c.cada * (.45 + 1.1 * r())) { const n = ruidos(m * .021 + 40, c.lado === 'mar' ? 3 : 17); if (n < .40 && r() < .55) continue
    for (let k = 0, quantas = n > .58 && r() < .6 ? 2 : 1; k < quantas; k++) { const a = r(), fora = mix(c.perto[0], c.perto[1], a * a), mm = m + (k ? (r() - .5) * 9 : 0), cena = cenaDe(mm, c.lado) || c, tipo = sorteia(cena.tipos), N = NOVAS[tipo], tam = mix(...N.tam, r()), f = tipo === 'aveleira' ? Math.max(2.6, fora - 2.4) : fora + (k ? 2.5 : 0), u = noPonto(mm, c.lado, f)
      const livre = Math.abs(u.p.q) - (u.p.q > 0 ? u.p.dir : u.p.esq); if (livre < (tipo === 'aveleira' ? 2.3 : 3.9)) continue; if (!longeDaSeca(u.x, u.z, tipo) || !cabe(u.x, u.z, N.raio * tam * .5)) continue; poe(tipo, u.x, u.z, u.p, tam) } }
  // o mato da beira: aveleiras em tufos de duas ou tres, com vaos grandes. Por dentro das curvas ficam baixas
  for (const lado of ['mar', 'morro']) for (let m = DESCIDA[0]; m < DESCIDA[1]; m += 13 + 24 * r()) for (let k = 0, quantas = 1 + Math.floor(r() * 3); k < quantas; k++) { const u = noPonto(m + (r() - .5) * 9, lado, 2.8 + 6.5 * r()), tam = mix(.5, .9, r()), livre = Math.abs(u.p.q) - (u.p.q > 0 ? u.p.dir : u.p.esq); if (livre < 2.3 || !longeDaSeca(u.x, u.z, 'aveleira') || !cabe(u.x, u.z, .7)) continue; poe('aveleira', u.x, u.z, u.p, tam) }
  // o caminho de terra da fazenda e a vista de quem volta por ele ficam livres
  const livreDaFazenda = o => { const u = onde(o.x, o.z), V = VOLTA_DA_FAZENDA; return !(u && u.lado === V.lado && u.m > V.de && u.m < V.ate && u.fora < V.fora) && !e.fazenda?.perto(o.x, o.z, 8 + NOVAS[o.tipo].raio * o.tam) }
  // atras: manchas da mesma especie, no lugar das redondas de antes
  for (const o of velhas) { const u = onde(o.x, o.z); if (o.tipo === 'moita') { if (u.fora < 75 && longeDaSeca(o.x, o.z, 'aveleira') && cabe(o.x, o.z, .8)) poe('aveleira', o.x, o.z, u.p, mix(.5, .95, r())); continue } const c = cenaDe(u.m, u.lado) || CENAS.findLast(c => c.lado === u.lado && u.m >= c.de) || CENAS[1], K = Object.keys(c.fundo), n = ruidos(o.x * .02 + 9, o.z * .02 + 31), tipo = r() < .6 ? K[Math.min(K.length - 1, Math.floor(Math.max(0, n * 1.7 - .35) * K.length))] : sorteia(c.fundo), N = NOVAS[tipo], tam = mix(...N.tam, r()); if (!longeDaSeca(o.x, o.z, tipo) || !cabe(o.x, o.z, N.raio * tam * .42)) continue; poe(tipo, o.x, o.z, u.p, tam) }
  L.push(...postas.filter(livreDaFazenda))
}
// Ipes, araucarias, pinheiros, sequoias e coqueiros ficam. Cada lugar tem a sua mistura; porte = o tamanho ali (no alto e no penhasco o vento deixa tudo mais baixo). perto: ate 30 m da beira; fundo: o resto, em manchas
const MATAS = {
  ipes: { porte: .92, perto: { acacia: 5, carpino: 3 }, fundo: { nogueira: 3, platano: 3, carpino: 2 } },          // arvores finas e claras: quem manda ali e o ipe
  campo: { porte: .95, perto: { nogueira: 4, acacia: 3 }, fundo: { nogueira: 5, faia: 2, acacia: 2 } },             // pasto: copas largas, uma aqui outra ali
  altos: { porte: .8, perto: { carpino: 4, acacia: 3 }, fundo: { carpino: 4, faia: 3, acacia: 2 } },
  costa: { porte: .68, perto: { carpino: 4, acacia: 1 }, fundo: { carpino: 4, faia: 2 } },
  praia: { porte: .8, perto: { acacia: 3, carpino: 2 }, fundo: { nogueira: 3, carpino: 3, acacia: 2 } },
  mirante: { porte: .78, perto: { carpino: 3, faia: 2, acacia: 2 }, fundo: { faia: 4, carpino: 3 } },
  pinhal: { porte: .82, perto: { faia: 3, carpino: 3 }, fundo: { faia: 5, carpino: 2, platano: 1 } } }              // entre os pinheiros, a folhagem escura
// lugar(o) diz { zona, m, fora, baixo }: baixo = ali so cabe planta baixa, para nao tampar a vista
export function trocaRedondas(L, t, lugar, { dado, mix, ruidos }) {
  if (!LIGA.novas) return
  const r = dado(1443), grade = new Map(), chave = (a, b) => a * 8192 + b, sorteia = P => { let s = 0; for (const k in P) s += P[k]; s *= r(); for (const k in P) if ((s -= P[k]) <= 0) return k }
  const cabe = (x, z, raio) => { const cx = Math.floor(x / 12), cz = Math.floor(z / 12); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ox, oz, or] of grade.get(chave(cx + a, cz + b)) || []) if ((ox - x) ** 2 + (oz - z) ** 2 < (or + raio) ** 2) return false; const k = chave(cx, cz); grade.has(k) || grade.set(k, []); grade.get(k).push([x, z, raio]); return true }
  let k = 0; for (const o of L) { if (o.tipo !== 'mata' && o.tipo !== 'moita') { L[k++] = o; continue } const u = lugar(o); if (u.zona === 'descida') { L[k++] = o; continue } // a descida tem a planta dela, acima
    const Z = MATAS[u.zona] || MATAS.pinhal; let tipo = 'aveleira', tam = Math.min(mix(.4, .85, r()), u.baixo ? .55 : 1, Math.max(.36, (u.fora - .4) / 2.1))
    if (o.tipo === 'mata') { const P = u.fora < 30 ? Z.perto : Z.fundo, K = Object.keys(P), n = ruidos(o.x * .02 + 9, o.z * .02 + 31); tipo = r() < .6 ? K[Math.min(K.length - 1, Math.floor(Math.max(0, n * 1.7 - .35) * K.length))] : sorteia(P); tam = mix(...NOVAS[tipo].tam, r()) * Z.porte }
    if (!cabe(o.x, o.z, NOVAS[tipo].raio * tam * .4)) continue; L[k++] = { ...o, tipo, tam } }
  L.length = k
}
