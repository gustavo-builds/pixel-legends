// GERENTE DE CLIMA: um lugar so para dia, chuva e noite. Quem joga pede um clima pelo nome, e tudo caminha junto ate la: luz, ar, asfalto, brilho e acabamento da imagem.
// Uso: const clima = criaAmbiente(CLIMA); clima.setWeather('NIGHT_MOON', 3); e, a cada quadro, clima.update(dt)
// A luz do jogo nao e a pronta do Three.js (DirectionalLight, SpotLight, FogExp2): ela e calculada nos proprios desenhos (mundo.js, noite.js), a partir de tres canais: noite, chuva e lua.
// Por isso o gerente nao mistura "do clima A para o clima B": ele leva os tres canais, e a aparencia sai deles. Trocar de ideia no meio do caminho nunca da pulo.
const { min, max, abs, sign } = Math, mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => max(a, min(b, v))

// para onde vai cada canal. lua sem valor = fica como esta (de dia tanto faz)
export const PRESETS = {
  DAY_SUN: { noite: 0, chuva: 0, tarde: 0 }, DAY_RAIN: { noite: 0, chuva: 1, tarde: 0 }, DUSK_MOON: { noite: 0, chuva: 0, tarde: 1, lua: 1 }, DUSK_RAIN: { noite: 0, chuva: 1, tarde: 1, lua: 1 } /* fim de tarde (v82) */, NIGHT_MOON: { noite: 1, chuva: 0, lua: 1 }, NIGHT_DARK: { noite: 1, chuva: 0, lua: 0 },
  NIGHT_RAIN: { noite: 1, chuva: 1, lua: 1 }, NIGHT_DARK_RAIN: { noite: 1, chuva: 1, lua: 0 } } // no jogo a chuva tambem cai de noite

// a aparencia em cada ponta. exposicao: lataria | contraste, vivo, tinta (soma na sombra), banho (multiplica tudo), brilho [forca, corte]: acabamento do filtro de pixel | borda: fio de luz no contorno do carro (cor, forca)
const OLHAR = {
  DAY_SUN: { exposicao: 1.05, contraste: .40, vivo: 1.06, tinta: [0, .006, .030], banho: [1.01, 1, .99], brilho: [.25, .93], borda: [1, .92, .80, 0] },
  DAY_RAIN: { exposicao: 1.02, contraste: .58, vivo: 1.06, tinta: [0, .005, .015], banho: [.965, .98, .985], brilho: [.40, .90], borda: [.80, .92, 1, .10] },
  NIGHT_MOON: { exposicao: 1.08, contraste: .26, vivo: .97, tinta: [0, .005, .022], banho: [1.05, 1.05, 1.03], brilho: [.55, .80], borda: [.66, .80, 1, .30] },
  NIGHT_DARK: { exposicao: 1.12, contraste: .24, vivo: 1.02, tinta: [0, .003, .018], banho: [1.05, 1.05, 1.05], brilho: [.55, .80], borda: [.62, .76, 1, .42] },
  NIGHT_RAIN: { exposicao: 1.08, contraste: .30, vivo: 1.04, tinta: [0, .008, .020], banho: [1.02, 1.05, 1.05], brilho: [.55, .80], borda: [.64, .82, 1, .34] } }
OLHAR.DUSK = { exposicao: 1.02, contraste: .42, vivo: 1.12, tinta: [.010, 0, .030], banho: [1.03, .99, 1], brilho: [.42, .86], borda: [1, .66, .44, .20] }
const CAMPOS = Object.keys(OLHAR.DAY_SUN), mistura = (a, b, t, o) => { for (const k of CAMPOS) if (Array.isArray(a[k])) for (let i = 0; i < a[k].length; i++) o[k][i] = mix(a[k][i], b[k][i], t); else o[k] = mix(a[k], b[k], t); return o }
const vazio = () => structuredClone(OLHAR.DAY_SUN)

const RITMO = 2.4, ENCHE = 5, SECA = 28 // segundos: a troca do ar, a pista molhar, a pista secar (a pista seca devagar: isto tambem e aderencia)
export function criaAmbiente(C) {
  const alvo = { noite: C.noite.value, chuva: C.chuva.value, lua: C.luaB.value, tarde: C.tarde?.value || 0 }, T = { value: C.tarde?.value || 0 } /* o canal da tarde; o que os desenhos recebem ja vem sem a parte que a noite tomou */, entarde = vazio(), look = vazio(), dia = vazio(), noite = vazio(), semChuva = vazio(); let nome = 'DAY_SUN', dura = RITMO
  // anda firme e pousa macio; em "dura" segundos chega
  const leva = (u, a, dt) => { const d = a - u.value, p = min(abs(d), 1.33 * dt / dura * lim(abs(d) * 4, .15, 1.25)); u.value = abs(d) < .002 ? a : u.value + sign(d) * p }
  const G = {
    get preset() { return nome }, /* comeca ja neste clima, sem passagem */ comeca(presetName) { G.setWeather(presetName); C.noite.value = alvo.noite; C.luaB.value = alvo.lua; T.value = alvo.tarde; C.chuva.value = C.molhado.value = alvo.chuva }, get wetness() { return C.molhado.value }, set wetness(v) { C.molhado.value = lim(v, 0, 1) }, look,
    setWeather(presetName, transitionDuration = RITMO) { const P = PRESETS[presetName]; if (!P) throw Error('Clima desconhecido: ' + presetName); nome = presetName; dura = max(.001, transitionDuration); alvo.noite = P.noite; alvo.chuva = P.chuva; alvo.lua = P.lua ?? alvo.lua; alvo.tarde = P.tarde ?? alvo.tarde },
    // dt: relogio de quem olha | dm: relogio do jogo (para na pausa) | ja: corte de camera, a noite vale na hora
    update(dt, dm = dt, ja = false) {
      if (ja && dura < 4) { C.noite.value = alvo.noite; C.luaB.value = alvo.lua; T.value = alvo.tarde } /* na passagem comprida da corrida, trocar de camera nao adianta o relogio */ else { leva(C.noite, alvo.noite, dt); leva(C.luaB, alvo.lua, dt); leva(T, alvo.tarde, dt) } leva(C.chuva, alvo.chuva, dm)
      const r = RITMO / dura, ch = C.chuva.value; C.molhado.value = lim(C.molhado.value + (alvo.chuva ? dm * r * ch / ENCHE : -dm * r / SECA), 0, 1)
      C.aspereza.value = mix(.95, .15, C.molhado.value) // seco: fosco. Encharcado: espelho escuro
      const n = C.noite.value; mistura(OLHAR.DAY_SUN, OLHAR.DAY_RAIN, ch, dia); mistura(dia, OLHAR.DUSK, T.value * (1 - .6 * ch), entarde); mistura(mistura(OLHAR.NIGHT_DARK, OLHAR.NIGHT_MOON, C.luaB.value, semChuva), OLHAR.NIGHT_RAIN, ch, noite); mistura(entarde, noite, n, look); if (C.tarde) C.tarde.value = T.value * (1 - n); C.fioLuz.value.splice(0, 4, ...look.borda)
      // O CEU REFLETIDO NA LATARIA e uma foto pronta, e troca de uma vez quando a noite passa da metade. Medido: o da noite de lua reflete .32 do que o de dia; o da noite escura, .076; na chuva, .19. Entao o de dia desce, o da noite entra no mesmo brilho, e ninguem ve a troca
      { const L = C.luaB.value, t = (n > .5 ? 1 - n : n) * 2, s = t * t * (3 - 2 * t), b = mix(2.2, 1.6, L); C.ceuF.value = mix(1, n > .5 ? b : b * mix(mix(.076, .316, L), .19, ch), s) }
      return look } }
  return G
}
// as chaves do menu viram o nome do clima
export const nomeDoClima = o => o.noite ? (o.escura ? 'NIGHT_DARK' : 'NIGHT_MOON').replace('MOON', o.chuva ? 'RAIN' : 'MOON').replace(/DARK$/, o.chuva ? 'DARK_RAIN' : 'DARK') : o.tarde ? o.chuva ? 'DUSK_RAIN' : 'DUSK_MOON' : o.chuva ? 'DAY_RAIN' : 'DAY_SUN'
