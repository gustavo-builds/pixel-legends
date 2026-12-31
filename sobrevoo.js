//   rolar a bolinha = zoom na direcao do ponto debaixo do cursor, do mapa inteiro ate perto do chao
//   arrastar (botao esquerdo, a bolinha apertada, ou Espaco + arrastar) = move o mapa; o ponto agarrado acompanha o cursor
//   botao direito + arrastar = gira e inclina em volta do ponto olhado
// As teclas da primeira versao continuam como atalho escondido (W A S D movem, Q e E zoom, setas giram, 1 a 6 clima, PgUp e PgDn trecho, Home volta a vista de cima, Esc ou F2 sai).
// A corrida fica parada. Tudo o que este arquivo mexe no jogo passa pelas funcoes que o jogo.js entrega em fazSobrevoo().
import { THREE } from './estudio.js'
import { naPista } from './estrada.js'
const { sin, cos, max, min, atan2, round, floor, exp, tan, PI } = Math, lim = (v, a, b) => max(a, min(b, v))

// os trechos da Rodovia, em metros da volta (mesmos limites do diagnostico em pixel-legends/rodovia-diagnostico)
export const TRECHOS_DA_RODOVIA = [[0, 230, 'Largada'], [230, 745, 'Campo'], [745, 975, 'Túnel'], [975, 1420, 'Ipês'], [1420, 2440, 'Descida da mata'], [2440, 3190, 'Praia'], [3190, 3480, 'Penhasco'], [3480, 4180, 'Planalto das araucárias'], [4180, 5300, 'Pinheiral'], [5300, 1e9, 'Largada']]
export const TEMPOS = [['Dia', {}], ['Fim de tarde', { tarde: true }], ['Noite', { noite: true }], ['Dia com chuva', { chuva: true }], ['Fim de tarde com chuva', { tarde: true, chuva: true }], ['Noite com chuva', { noite: true, chuva: true }]]
const PERTO = 6, LONGE = 2000, FOV = 50, SOLTO = 1000

export function fazSobrevoo({ pode = () => true , cam, mundo, entra, sai, tempo, nomeDoTempo, limpo }) {
  const S = { ativo: false, T: new THREE.Vector3(), D: 1500, yaw: 0, pitch: 1.35, arrasta: null, espaco: false, teclas: new Set(), i: -1, far: 0 }
  const css = document.createElement('style'); css.textContent = `
body.sobrevoo > *:not(#palco):not(#sv) { visibility: hidden !important }
body.sobrevoo #palco { cursor: grab } body.sobrevoo.sv-agarra #palco { cursor: grabbing } body.sobrevoo.sv-gira #palco { cursor: move }
#sv { position: fixed; inset: 0; z-index: 50; display: none; pointer-events: none; color: #fff; font: 600 15px/1.35 system-ui, sans-serif; text-shadow: 0 1px 3px rgb(0 0 0 / .8) }
body.sobrevoo #sv { display: block }
#sv .alto { position: absolute; left: 0; right: 0; top: calc(14px + env(safe-area-inset-top)); text-align: center }
#sv .alto b { display: block; font-size: 30px }
#sv .dica { position: absolute; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: max-content; max-width: 92vw; padding: 6px 12px; border-radius: 6px; background: rgb(0 0 0 / .45); font-weight: 500; font-size: 14px }
#sv .botoes { position: absolute; right: calc(14px + env(safe-area-inset-right)); top: calc(14px + env(safe-area-inset-top)); display: flex; flex-direction: column; gap: 4px; pointer-events: auto; text-shadow: none }
#sv .botoes button { min-height: 34px; padding: 0 12px; border: 0; border-radius: 6px; background: rgb(14 22 28 / .72); color: #fff; font: 600 14px system-ui, sans-serif; text-align: left; cursor: pointer }
#sv .botoes button:hover { background: rgb(14 22 28 / .9) } #sv .botoes button[aria-pressed=true] { background: #f2c94c; color: #15303b }
#sv .botoes .sai { margin-bottom: 8px; background: #e05a33 } #sv .botoes .sai:hover { background: #c94b27 }`
  document.head.appendChild(css)
  const pn = document.createElement('div'); pn.id = 'sv'
  pn.innerHTML = '<div class="alto" aria-live="polite"><b></b><span class="onde"></span></div><div class="botoes" role="group" aria-label="Câmera livre"><button type="button" class="sai">Voltar ao jogo</button></div><div class="dica">Roda do mouse: zoom · Arrastar: mover · Botão direito: girar</div>'
  document.body.appendChild(pn)
  const nome = pn.querySelector('b'), onde = pn.querySelector('.onde'), caixa = pn.querySelector('.botoes')
  const marca = () => { const n = nomeDoTempo(); botoes.forEach((b, k) => b.setAttribute('aria-pressed', TEMPOS[k][0] === n)) }
  const botoes = TEMPOS.map(([n, o]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { tempo(o); marca(); escreve() }; caixa.appendChild(b); return b })
  caixa.querySelector('.sai').onclick = () => desliga()

  const via = () => mundo().e, ter = () => mundo().ter
  const chao = (x, z) => { try { const h = ter().altura(x, z); return Number.isFinite(h) ? h : 0 } catch { return 0 } }
  const trechoDe = m => /^rodovia/.test(mundo().id) /* tambem a Rodovia ao contrario */ ? (TRECHOS_DA_RODOVIA.find(([a, b]) => m >= a && m < b) || [0, 0, ''])[2] : ''
  const escreve = () => { const e = via(), p = naPista(e, S.T.x, S.T.z, -1, {}) /* procura na volta inteira: de longe o palpite errava o trecho */; S.i = p.i; const m = e.metro ? e.metro(p.i) : p.i * e.passo, fora = Math.abs(p.q) > 60
    nome.textContent = (fora ? 'Perto de: ' : '') + (trechoDe(m) || 'Estrada'); onde.textContent = `metro ${round(m)}` + (fora ? ` · ${round(Math.abs(p.q))} m da estrada` : '') }

  // a camera a partir do ponto olhado
  const R = new THREE.Raycaster(), N2 = new THREE.Vector2(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3()
  const palco = () => document.getElementById('palco')
  let meio = null; const prende = () => { const e = via(); if (!meio || meio.e !== e) { let x = 0, z = 0; for (let i = 0; i < e.N; i++) { x += e.x[i]; z += e.z[i] } meio = { e, x: x / e.N, z: z / e.N } } const dx = S.T.x - meio.x, dz = S.T.z - meio.z, d = Math.hypot(dx, dz); if (d > SOLTO) { S.T.x = meio.x + dx / d * SOLTO; S.T.z = meio.z + dz / d * SOLTO; S.T.y = chao(S.T.x, S.T.z) } }
  const poeCamera = () => { prende(); const cp = cos(S.pitch), x = S.T.x - cos(S.yaw) * cp * S.D, z = S.T.z - sin(S.yaw) * cp * S.D; let y = S.T.y + sin(S.pitch) * S.D; const h = chao(x, z) + 1.6; if (y < h) y = h /* nunca entra no chao */; cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.lookAt(S.T); cam.updateMatrixWorld() }
  const raio = (cx, cy) => { const r = palco().getBoundingClientRect(); N2.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); R.setFromCamera(N2, cam); return R.ray }
  // o raio do cursor ate o chao: anda pelo raio ate passar para baixo do terreno e acerta o ponto no meio do ultimo passo
  const noChao = (cx, cy, out) => { const ray = raio(cx, cy), o = ray.origin, d = ray.direction; let t = 0, passo = max(1, (o.y - chao(o.x, o.z)) / 60), ant = 0
    for (let k = 0; k < 400 && t < 30000; k++) { t += passo; if (o.y + d.y * t <= chao(o.x + d.x * t, o.z + d.z * t)) { let a = ant, b = t; for (let j = 0; j < 18; j++) { const m = (a + b) / 2; if (o.y + d.y * m <= chao(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m } return out.copy(d).multiplyScalar(b).add(o) } ant = t; passo *= 1.04 }
    return null }
  // o mesmo raio num plano na altura dada (para arrastar: o ponto agarrado fica sempre embaixo do cursor)
  const noPlano = (cx, cy, y, out) => { const ray = raio(cx, cy); if (Math.abs(ray.direction.y) < 1e-4) return null; const t = (y - ray.origin.y) / ray.direction.y; if (t < 0) return null; return out.copy(ray.direction).multiplyScalar(t).add(ray.origin) }

  function vistaDeCima() { const e = via(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < e.N; i += 4) { a = min(a, e.x[i]); b = max(b, e.x[i]); c = min(c, e.z[i]); d = max(d, e.z[i]) }
    S.T.set((a + b) / 2, 0, (c + d) / 2); S.T.y = chao(S.T.x, S.T.z); S.yaw = -PI / 2; S.pitch = 1.42; const r = max(b - a, (d - c) / max(cam.aspect, .5)) / 2; S.D = lim(r * .92 / tan(FOV * PI / 360), 400, LONGE); S.i = -1 }
  const vaiAoMetro = m => { const e = via(), L = e.N * e.passo, mm = ((m % L) + L) % L, i = floor(e.em ? e.em(mm) : mm / e.passo) % e.N, s = e.s || 1; S.i = i; S.T.set(e.x[i], e.y[i], e.z[i]); S.yaw = atan2(e.tz[i] * s, e.tx[i] * s); S.pitch = .5; S.D = 120 }
  const pula = n => { const e = via(), p = naPista(e, S.T.x, S.T.z, S.i, {}), m = e.metro ? e.metro(p.i) : p.i * e.passo, L = TRECHOS_DA_RODOVIA.slice(0, -1); if (!/^rodovia/.test(mundo().id)) return vaiAoMetro(m + n * 400); const k = L.findIndex(([a, b]) => m >= a && m < b); vaiAoMetro(L[((max(k, 0) + n) % L.length + L.length) % L.length][0] + 25) }

  function liga() { if (S.ativo) return; if (!entra()) return; S.ativo = true; S.teclas.clear(); S.arrasta = null; S.espaco = false; vistaDeCima(); S.far = cam.far; cam.far = 30000; cam.fov = FOV; cam.updateProjectionMatrix(); limpo(1); document.body.classList.add('sobrevoo'); poeCamera(); marca(); escreve() }
  function desliga() { if (!S.ativo) return; S.ativo = false; S.teclas.clear(); S.arrasta = null; document.body.classList.remove('sobrevoo', 'sv-agarra', 'sv-gira'); cam.far = S.far || 4000; cam.updateProjectionMatrix(); limpo(0); sai() }

  const zoom = (f, cx, cy) => { const P = cx === undefined ? null : noChao(cx, cy, P0), D = lim(S.D * f, PERTO, LONGE), k = D / S.D; if (P) { S.T.x = P.x + (S.T.x - P.x) * k; S.T.z = P.z + (S.T.z - P.z) * k } S.D = D; S.T.y = chao(S.T.x, S.T.z); poeCamera(); escreve() }
  const gira = (dx, dy) => { S.yaw += dx * .006; S.pitch = lim(S.pitch + dy * .005, .06, 1.5); poeCamera(); escreve() }

  // MOUSE, em captura: chega antes do jogo, e o navegador nao rola a pagina, nao abre o menu do botao direito, nao faz o rolar automatico do botao do meio nem o zoom do Ctrl
  const meu = ev => S.ativo && !ev.target.closest?.('#sv .botoes')
  addEventListener('pointerdown', ev => { if (!meu(ev)) return; ev.preventDefault(); ev.stopImmediatePropagation(); try { palco().setPointerCapture(ev.pointerId) } catch { }
    if (ev.button === 2 || (ev.button === 0 && (ev.altKey || ev.ctrlKey) && !S.espaco)) { S.arrasta = { gira: true, x: ev.clientX, y: ev.clientY }; document.body.classList.add('sv-gira'); return }
    const P = noPlano(ev.clientX, ev.clientY, S.T.y, P1); if (!P) return; S.arrasta = { gira: false, P: P.clone(), y: S.T.y }; document.body.classList.add('sv-agarra') }, true)
  addEventListener('pointermove', ev => { if (!S.ativo || !S.arrasta) return; ev.preventDefault(); ev.stopImmediatePropagation(); const A = S.arrasta
    if (A.gira) { gira(ev.clientX - A.x, ev.clientY - A.y); A.x = ev.clientX; A.y = ev.clientY; return }
    const P = noPlano(ev.clientX, ev.clientY, A.y, P1); if (!P) return; S.T.x -= P.x - A.P.x; S.T.z -= P.z - A.P.z; poeCamera() /* a camera andou junto: o ponto agarrado volta para debaixo do cursor */; escreve() }, true)
  for (const f of ['pointerup', 'pointercancel']) addEventListener(f, ev => { if (!S.ativo || !S.arrasta) return; ev.stopImmediatePropagation(); S.arrasta = null; S.T.y = chao(S.T.x, S.T.z); document.body.classList.remove('sv-agarra', 'sv-gira'); poeCamera() }, true)
  addEventListener('mousedown', ev => { if (meu(ev) && ev.button === 1) ev.preventDefault() /* sem o rolar automatico */ }, true)
  addEventListener('auxclick', ev => { if (meu(ev)) ev.preventDefault() }, true)
  addEventListener('contextmenu', ev => { if (S.ativo) ev.preventDefault() }, true)
  addEventListener('wheel', ev => { if (!S.ativo || ev.target.closest?.('#sv .botoes')) return; ev.preventDefault(); ev.stopImmediatePropagation(); const dy = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY; zoom(exp(lim(dy, -300, 300) * (ev.ctrlKey ? .01 : .0018)), ev.clientX, ev.clientY) }, { capture: true, passive: false })
  addEventListener('gesturestart', ev => { if (S.ativo) ev.preventDefault() }, true)

  // TECLAS: atalhos escondidos. Espaco segurado + arrastar = mover (como no Figma; o arrastar ja move, o Espaco so nao atrapalha)
  addEventListener('keydown', ev => { if (!S.ativo) { if (ev.code === 'F2' && !ev.repeat && pode()) { ev.preventDefault(); ev.stopImmediatePropagation(); liga() } return }
    if (ev.target.closest?.('#sv .botoes') && /^(Enter|NumpadEnter|Tab)$/.test(ev.code)) return
    ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.code === 'Space') { S.espaco = true; return } S.teclas.add(ev.code); if (ev.repeat) return
    if (ev.code === 'Escape' || ev.code === 'F2') desliga(); else if (ev.code === 'PageUp') { pula(1); poeCamera(); escreve() } else if (ev.code === 'PageDown') { pula(-1); poeCamera(); escreve() } else if (ev.code === 'Home') { vistaDeCima(); poeCamera(); escreve() }
    else if (/^(Digit|Numpad)[1-6]$/.test(ev.code)) { tempo(TEMPOS[+ev.code.slice(-1) - 1][1]); marca(); escreve() } }, true)
  addEventListener('keyup', ev => { if (!S.ativo) return; ev.stopImmediatePropagation(); if (ev.code === 'Space') S.espaco = false; S.teclas.delete(ev.code) }, true)
  addEventListener('blur', () => { S.teclas.clear(); S.espaco = false })

  return { S, liga, desliga, get ativo() { return S.ativo }, vaiAoMetro,
    get longe() { return S.ativo ? lim(S.D / 250, 1, 9) : 1 }, // para o jogo deixar as arvores visiveis de mais longe so neste modo
    // chamado pelo jogo.js a cada quadro, no lugar onde a camera da corrida e decidida
    anda(dt, olha) { if (!S.ativo) return false; const T = S.teclas, tem = c => T.has(c)
      const f = (tem('KeyW') ? 1 : 0) - (tem('KeyS') ? 1 : 0), l = (tem('KeyD') ? 1 : 0) - (tem('KeyA') ? 1 : 0), z = (tem('KeyQ') ? 1 : 0) - (tem('KeyE') ? 1 : 0), g = (tem('ArrowRight') ? 1 : 0) - (tem('ArrowLeft') ? 1 : 0), p = (tem('ArrowUp') ? 1 : 0) - (tem('ArrowDown') ? 1 : 0)
      if (f || l) { const v = S.D * 1.1 * dt * (tem('ShiftLeft') ? 3 : 1), cy = cos(S.yaw), sy = sin(S.yaw); S.T.x += (cy * f - sy * l) * v; S.T.z += (sy * f + cy * l) * v; S.T.y = chao(S.T.x, S.T.z) } // a velocidade acompanha o zoom
      if (z) S.D = lim(S.D * exp(z * 1.6 * dt), PERTO, LONGE); if (g || p) { S.yaw += g * 1.6 * dt; S.pitch = lim(S.pitch + p * 1.2 * dt, .06, 1.5) }
      if (f || l || z || g || p) escreve()
      poeCamera(); olha.copy(S.T); if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix() } return true } }
}
