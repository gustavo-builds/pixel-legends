// Nada aqui passa pela fisica: cada carro anda por uma conta de lugar (onde esta, para onde aponta, quanto a roda gira) e, no fim, volta EXATAMENTE ao que era. A corrida comeca igual com cena ou sem cena.
import { naPista, altoDaPista, lim, mix, suave } from './estrada.js'
import { CARROS } from './garagem.js'
const { sin, cos, exp, abs, hypot, atan2, sqrt, max, min, tan, atan, PI, sign } = Math
export const TOMADAS = { paisagem: 3.2, corredor: 3.4, roda: 2.5, zerinho: 3.6, seu: 3.3 }, CONTA = 2.7
const GUARDA = ['x', 'z', 'h', 'p', 'v', 'vy', 'r', 'd', 'ax', 'ay', 'rpm', 'turbo', 'marcha', 'lado', 'angulo', 'deriva', 'queima'], LISTAS = ['om', 'gira', 'desliza', 'carga']
const liso = k => { k = lim(k, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10) }

export function novaFesta(e, eu, lista, i0, corte_de, comCena, corredor = false ) {
  const T = { t: 0, cena: '', corte: false, seuGas: 0 }, n = lista.length, frente = n ? i0 - 1 : i0, todos = [eu, ...lista], antes = todos.map(b => ({ b, v: Object.fromEntries(GUARDA.map(k => [k, b.c[k]])), l: Object.fromEntries(LISTAS.map(k => [k, [...b.c[k]]])) }))
  const deZero = new Map(antes.map(a => [a.b, a])), volta = a => { Object.assign(a.b.c, a.v, { queima: false, deriva: false }); for (const k of LISTAS) a.b.c[k] = [...a.l[k]]; Object.assign(a.b.u, { gas: 0, freio: 0, mao: 0, volante: 0 }) }
  // quem faz o que: os da frente do grid vao para o meio da pista rodar (dois, se a turma for grande); os outros ficam no lugar queimando pneu
  const rodam = corredor ? [] : lista.slice(n < 3 ? max(0, n - 1) : n - 2).reverse(), queimam = lista.filter(b => !rodam.includes(b)), perto = queimam.at(-1)
  const ponto = (m, q, h) => { const i = ((frente + m / e.passo) % e.N + e.N) % e.N, a = Math.floor(i), p = naPista(e, e.x[a], e.z[a], a), x = p.px - p.tz * q + p.tx * (i - a) * e.passo, z = p.pz + p.tx * q + p.tz * (i - a) * e.passo; return [x, altoDaPista(naPista(e, x, z, a), q) + h, z] }
  const meio = rodam.map((b, j) => ({ m: j ? 15 : 27, q: j ? 1 : -.4, lado: j ? -1 : 1, fase: j ? 2.1 : 0 }))
  const roteiro = comCena ? corredor ? ['corredor', 'seu'] : e.id === 'sertao' ? ['paisagem', ...(perto ? ['roda'] : []), 'seu']  : [...(perto ? ['roda'] : []), ...(rodam.length ? ['zerinho'] : []), 'seu'] : []; let vez = -1, k = 0, pulou = false
  const F = b => b.K?.F || { eixo: 1.25, meia: .75 }, corte = b => corte_de[b.id] || 7000, az = b => lista.indexOf(b) * 1.9 + .4

  // QUEIMANDO NO LUGAR: a frente presa, a traseira solta. O giro sobe e desce como quem brinca com o pe, e a traseira passeia de leve de um lado para o outro
  function queima(b, dt, forca) { const c = b.c, a = deZero.get(b), t = T.relogio + az(b), pe = .78 + .22 * sin(t * 3.1) * sin(t * 1.3 + 1), ei = F(b).eixo, h = a.v.h + forca * (.040 * sin(t * 1.55) + .018 * sin(t * 3.4))
    c.queima = forca > .02; c.h = h; c.x = a.v.x + (cos(a.v.h) - cos(h)) * ei; c.z = a.v.z + (sin(a.v.h) - sin(h)) * ei; c.v = c.vy = c.r = 0; c.p = naPista(e, c.x, c.z, a.v.p.i)
    const o = 74 * pe * forca; for (let w = 0; w < 4; w++) { c.om[w] = w < 2 ? o : 0; c.gira[w] = (c.gira[w] + c.om[w] * dt) % (2 * PI); c.desliza[w] = w < 2 ? 5 * forca : 0; c.carga[w] = 3200 }
    c.rpm += (mix(a.v.rpm, corte(b) * (.60 + .28 * pe), forca) - c.rpm) * (1 - exp(-dt * 8)); c.turbo = .8 * forca; c.ax = 2.2 * pe * forca; c.ay = 0; c.marcha = 0; c.d = 0; b.u.gas = .9 * forca; b.u.freio = forca > .1 ? .3 : 0 }
  // ZERINHO: o carro gira em volta de um ponto ao lado da roda da frente. O bico quase nao sai do lugar e a traseira varre o circulo. A velocidade de cada roda sai da mesma conta, por isso a marca no chao e a fumaca caem no lugar certo
  function zerinho(b, j, dt) { const c = b.c, a = deZero.get(b), M = meio[j], s = M.lado, t = T.relogio, W = s * (2.55 + .35 * sin(t * .9 + M.fase)), lx = F(b).eixo + .25, lz = s * (1.25 + .22 * sin(t * .7 + 1 + M.fase)), C = ponto(M.m, M.q, 0)
    M.h = (M.h ?? a.v.h + M.fase) + W * dt; const h = M.h, fx = cos(h), fz = sin(h); c.h = atan2(sin(h), cos(h)); c.x = C[0] - fx * lx + fz * lz; c.z = C[2] - fz * lx - fx * lz; c.p = naPista(e, c.x, c.z, ((frente + M.m / e.passo) % e.N + e.N) % e.N)
    c.v = lz * W; c.vy = -lx * W; c.r = W; c.deriva = true; c.queima = true; c.lado = -s; c.d = s * -.34; const R = 82 + 10 * sin(t * 2.3 + M.fase)
    for (let w = 0; w < 4; w++) { c.om[w] = w < 2 ? R : c.v / .32; c.gira[w] = (c.gira[w] + c.om[w] * dt) % (2 * PI); c.desliza[w] = w < 2 ? 6 : .9; c.carga[w] = 3200 }
    c.rpm += (corte(b) * (.80 + .12 * sin(t * 2.3 + M.fase)) - c.rpm) * (1 - exp(-dt * 8)); c.turbo = .9; c.ay = W * c.v * .8; c.ax = 1.5; c.marcha = 0; b.u.gas = 1; b.u.freio = 0 }

  T.relogio = 0; T.rola = () => vez < roteiro.length; T.dura = roteiro.reduce((s, r) => s + TOMADAS[r], 0)
  const troca = () => { vez++; k = 0; T.corte = true; T.cena = roteiro[vez] || ''; if (T.cena === 'seu' || !T.cena) for (const b of rodam) { volta(deZero.get(b)); b.mola = null } }
  T.pula = () => { if (vez < roteiro.length) { vez = roteiro.length - 1; troca(); pulou = true } }
  T.desfaz = () => antes.forEach(volta)
  // conta = quanto falta para a largada; apertou = voce esta com o pe no acelerador
  T.anda = (dt, conta, apertou, sozinho) => { T.corte = pulou; pulou = false; T.relogio += dt; if (vez < 0) troca(); if (vez < roteiro.length && (k += dt) >= TOMADAS[roteiro[vez]]) { const seguido = roteiro[vez] === 'seu'; troca(); if (seguido) T.corte = false /* a volta pelo seu carro termina na camera do jogo: ali nao ha corte */ }
    const cena = T.cena, fim = corredor ? cena ? 0 : suave(CONTA, CONTA - .5, conta) * suave(.35, .95, conta) /* parados na cena; a fumaca so vem com o 3, 2, 1 */ : cena ? 1 : suave(.35, .95, conta)
    for (const b of queimam) queima(b, dt, fim); rodam.forEach((b, j) => cena && cena !== 'seu' ? zerinho(b, j, dt) : queima(b, dt, cena ? 1 : fim))
    const quer = cena === 'seu' ? 1 - suave(.38, .62, k / TOMADAS.seu) : cena ? .9 : suave(.12, .3, conta) * (apertou || sozinho && conta < 1.9 ? 1 : 0); T.seuGas += lim(quer - T.seuGas, -dt * 5, dt * 6); queima(eu, dt, T.seuGas) }
  // a camera das tomadas. Recebe a do jogo ja pronta (cam, olha, lente) e devolve a lente; na ultima ela da a volta e chega justo nela
  T.filma = (cam, olha, lente, dentro) => { if (!T.cena) return lente; const abre = (h, v) => min(80, max(v, 2 * atan(tan(h * PI / 360) / cam.aspect) * 180 / PI)), q = k / TOMADAS[T.cena]
    if (T.cena === 'paisagem') { const g = mix(q, liso(q), .5), linha = ((e.N - frente) % e.N) * e.passo, pe = suave(1, .55, cam.aspect); cam.position.set(...ponto(linha + mix(40, 32, g), mix(-8.6, -8.1, g) * (1 - .45 * pe), mix(.40, .58, g))); olha.set(...ponto(linha - 14, 1.5 + 1.5 * pe, mix(1.9, 1.4, g))); return abre(mix(44, 38, g), 32) } /* dentro do guard-rail, na terra da beira: o grid de frente, com os farois */
    if (T.cena === 'corredor' && e.recuo) { const R = e.recuo, L = R.lado, g = mix(q, liso(q), .5), em = m => ((R.a - frente + 1.5 * e.N) % e.N - e.N / 2) * e.passo + m, pe = suave(1, .55, cam.aspect); cam.position.set(...ponto(em(mix(24, 60, g)), L * mix(mix(13.2, 13.8, g), 11.2, pe), mix(.75, 1.15, g))); olha.set(...ponto(em(mix(36, 71, g) + 2 * pe), L * mix(19.6, 19.0, g), mix(.85, 2.3, pe))); return abre(mix(40, 30, pe), 30) /* em pe a tela e estreita: lente mais fechada, para os carros nao virarem pontinhos */ }
    if (T.cena === 'corredor') { const g = mix(q, liso(q), .5), linha = ((e.N - frente) % e.N) * e.passo, L = -sign(e.linha?.[0] || 1), pe = suave(1, .55, cam.aspect) /* celular em pe: so cabe um lado, entao olha para o da espinha */, m = linha + mix(-17, -9.5, g); cam.position.set(...ponto(m, -L * 2.2 * pe * g, mix(1.0, 2.1, g))); olha.set(...ponto(m + 13, L * mix(mix(1.6, -.6, g), mix(4.2, 5.2, g), pe), mix(1.2, .9, g))); return abre(74, 44) }
    if (T.cena === 'roda') { const a = deZero.get(perto), p = a.v.p, s = p.q > 0 ? -1 : 1, fx = cos(a.v.h), fz = sin(a.v.h), em = (x, z, h) => [a.v.x + fx * x - fz * z, altoDaPista(p, p.q) + p.rampa * x + h, a.v.z + fz * x + fx * z], g = liso(q * .5 + .25) * 2 - .5
      cam.position.set(...em(mix(2.3, .7, g), s * mix(2.75, 2.45, g), mix(.38, .52, g))); olha.set(...em(mix(-.95, -1.25, g), s * .5, .46)); return abre(50, 40) } // pela frente, olhando para tras: a fumaca sai para longe da camera
    if (T.cena === 'zerinho') { const M = meio[0], g = mix(q, liso(q), .35), longe = 4.6 * suave(1, .55, cam.aspect) /* celular em pe: a roda inteira tem de caber na largura */; cam.position.set(...ponto(M.m + mix(9.6, 8.6, g) + longe, mix(5.2, 1.2, g), mix(.75, 1.5, g))); olha.set(...ponto(M.m - 1.5, M.q, .55)); return abre(58, 40) }
    // a volta no seu carro: comeca na frente, de lado para o meio da pista, e gira ate a camera do jogo
    const c = eu.c, a = deZero.get(eu), p = a.v.p, s = p.q > 0 ? -1 : 1, y = altoDaPista(p, p.q), g = liso((q - .10) / .90), dx = cam.position.x - c.x, dz = cam.position.z - c.z, cr = cos(a.v.h), sr = sin(a.v.h); let d1 = hypot(dx, dz), y1 = cam.position.y - y, a1 = atan2(dz * cr - dx * sr, dx * cr + dz * sr); if (dentro) { d1 = 5.6; y1 = 1.9; a1 = PI }
    if (s > 0 ? a1 < 0 : a1 > 0) a1 += s * 2 * PI; const an = mix(s * (.50 + .10 * q), a1, g), d = mix(4.9, d1, g) + 1.1 * sin(g * PI) * 0, al = mix(.62, y1, g), ab = a.v.h + an; cam.position.set(c.x + cos(ab) * d, y + al, c.z + sin(ab) * d); if (dentro) olha.set(c.x, y + .8, c.z); else olha.set(mix(c.x, olha.x, g), mix(y + .55, olha.y, g), mix(c.z, olha.z, g)); return mix(abre(50, 38), lente, g) }
  return T
}

