import { THREE } from './estudio.js'
import { naPista, altoDaPista, solo, lim, mix, suave } from './estrada.js'
import { escolhe } from './mirante.js'
import { MEDIDAS } from './medidas.js'
const { sin, cos, abs, min, max, hypot, atan2, exp, PI } = Math
const DIREITA = ['r34', 's13', 'ae86', 'rx7'] // volante do lado direito
const ANDA = 1.75, CORRE = 5.2, MEIO = .55, RAIO = .3, PERTO = 1.7 // m/s andando e correndo; segundos para sair ou entrar; raio do corpo; a quantos metros da lataria aparece o Entrar
const volta = a => atan2(sin(a), cos(a))
export function novoApe({ e: qual, ter, obras }) {
  const o = { x: 0, z: 0, p: null, via: null, rota: null, eu_: true }, cam_ = { a: 0, e: .16, D: 3.5, d: 3.5, quieto: 0 }, foi = new THREE.Vector3(), foiO = new THREE.Vector3(); let c = null, id = '', dono = null
  const A = { fase: 'carro', x: 0, y: 0, z: 0, h: 0, v: 0, peso: 0, t: 0, lado: 1, pulo: null, get fora() { return A.fase !== 'carro' }, get solto() { return A.fase === 'solto' }, cam: cam_, o }
  let sx = 0, sz = 0, foge = 0, sorte = null
  const e_ = () => qual(), meia = () => (MEDIDAS[id]?.meia || .75) + .16, banco = () => MEDIDAS[id] ? (MEDIDAS[id].x[0] + MEDIDAS[id].x[1]) / 2 - .05 : 0
  // um ponto do carro (lx para a frente, lz para a direita) no mundo
  const noCarro = (lx, lz) => [c.x + cos(c.h) * lx - sin(c.h) * lz, c.z + sin(c.h) * lx + cos(c.h) * lz]
  const altura = () => abs(o.p.q) < (o.p.q > 0 ? o.p.dir : o.p.esq) + .5 ? altoDaPista(o.p, o.p.q) : solo(ter(), o.p, o.x, o.z)
  const acha = () => { const V = escolhe(e_(), o); o.p = naPista(V, o.x, o.z, o.p.i); const e2 = escolhe(e_(), o); if (e2 !== V) o.p = naPista(e2, o.x, o.z, o.p.i) }
  // para fora de uma caixa virada em h (meio tamanho a x b) com o corpo de raio r
  const tira = (x, z, h, a, b, r = RAIO) => { const dx = o.x - x, dz = o.z - z; if (abs(dx) + abs(dz) > a + b + 3) return false; const f = cos(h), g = sin(h), u = dx * f + dz * g, w = -dx * g + dz * f, pu = a + r - abs(u), pw = b + r - abs(w); if (pu <= 0 || pw <= 0) return false; const su = u < 0 ? -1 : 1, sw = w < 0 ? -1 : 1; const [du, dw] = pw < pu ? [0, pw * sw] : [pu * su, 0]; o.x += f * du - g * dw; o.z += g * du + f * dw; return true }
  const corpo = (b, folga = 0) => { const m = MEDIDAS[b.id]; if (!m) return [2.1, .9, 0]; return [(m.x[1] - m.x[0]) / 2 + folga, m.meia + .13 + folga, (m.x[1] + m.x[0]) / 2] }
  const cabe = carros => { acha(); const F = .38, p = o.p, q = lim(p.q, -p.esq + F, p.dir - F); if (q !== p.q) { o.x -= (q - p.q) * p.tz; o.z += (q - p.q) * p.tx; p.q = q }
    for (const b of carros) { const [a, w, m] = corpo(b), k = b.c; if (abs(k.x - o.x) + abs(k.z - o.z) < 9) tira(k.x + cos(k.h) * m, k.z + sin(k.h) * m, k.h, a, w) } obras()?.barra?.(o, RAIO) }
  // o lado do carro esta livre? (nem guard-rail, nem outro carro)
  const livre = (lado, carros) => { const [x, z] = noCarro(banco(), lado * (meia() + .5)), p = naPista(o.via || e_(), x, z, c.p.i); if (p.q > p.dir - .3 || p.q < -p.esq + .3) return false; return carros.every(b => { if (b.c === c) return true; const [a, w, m] = corpo(b), k = b.c, dx = x - k.x - cos(k.h) * m, dz = z - k.z - sin(k.h) * m; return abs(dx * cos(k.h) + dz * sin(k.h)) > a + .3 || abs(-dx * sin(k.h) + dz * cos(k.h)) > w + .3 }) }
  A.pode = k => !A.fora && abs(k.v) < 2.2 && abs(k.vy) < 1 && !k.voa
  A.sai = (carro, qualId, carros) => { if (!A.pode(carro)) return false; c = carro; id = qualId; Object.assign(o, { x: c.x, z: c.z, via: c.via || null, rota: null, p: { ...c.p } }); const m = DIREITA.includes(id) ? 1 : -1; const L = livre(m, carros) ? m : livre(-m, carros) ? -m : 0; if (!L) return false
    A.lado = L; A.fase = 'sai'; A.t = 0; A.v = sx = sz = foge = 0; A.pulo = null; A.h = c.h; cam_.a = c.h - L * .55; cam_.e = .17; cam_.d = cam_.D = 3.6; cam_.quieto = 0; A.passo(0, null, carros); return true }
  A.ja = () => { A.fase = 'carro'; A.peso = 0; A.v = 0; A.pulo = null } // de volta ao carro na hora (garagem, recomecar, trocar de carro)
  const porta = () => noCarro(banco(), A.lado * (meia() + .5))
  A.perto = () => { if (!A.solto) return false; const [a, w, m] = corpo({ id }), dx = o.x - c.x, dz = o.z - c.z, u = abs(dx * cos(c.h) + dz * sin(c.h) - m) - a, v = abs(-dx * sin(c.h) + dz * cos(c.h)) - w; return hypot(max(u, 0), max(v, 0)) < PERTO } // de qualquer lado do carro
  A.entra = carros => { if (!A.perto()) return false; const [x, z] = porta(), [x2, z2] = noCarro(banco(), -A.lado * (meia() + .5)), outro = hypot(o.x - x2, o.z - z2) < hypot(o.x - x, o.z - z); if (outro && livre(-A.lado, carros)) A.lado = -A.lado; A.fase = 'volta'; A.t = 0; return true }
  // UM QUADRO. m = { x: direita, y: frente (-1 a 1, como a camera ve), corre }
  A.passo = (dt, m, carros) => { if (!A.fora) return
    A.t += dt; const [px, pz] = porta()
    if (A.fase === 'sai' || A.fase === 'entra') { const k = lim(A.t / MEIO, 0, 1), s = A.fase === 'sai' ? k : 1 - k, sai = suave(.0, .75, s), lz = A.lado * mix(meia() - .62, meia() + .5, sai), [x, z] = noCarro(banco(), lz); o.x = x; o.z = z; acha(); A.x = x; A.z = z; A.senta = 1 - suave(.25, 1, s); A.y = altura() - .34 * A.senta; A.v = 0
      const fora_ = c.h + A.lado * PI / 2; A.h = c.h + volta(fora_ - c.h) * suave(.1, .7, s); if (k >= 1) { A.senta = 0; A.fase = A.fase === 'sai' ? 'solto' : 'carro'; A.t = 0 } return }
    let vx = 0, vz = 0, quer = 0
    if (A.fase === 'volta') { // sozinho ate a porta: se o carro esta no meio do caminho, contorna
      let ax = px, az = pz; const [u, w] = [(o.x - c.x) * cos(c.h) + (o.z - c.z) * sin(c.h), -(o.x - c.x) * sin(c.h) + (o.z - c.z) * cos(c.h)]; if (w * A.lado < meia() - .1) { const [a, , mm] = corpo({ id, c }), f = u > mm ? 1 : -1; [ax, az] = noCarro(mm + f * (a + .55), abs(u - mm) > a + .1 ? A.lado * (meia() + .55) : w) }
      const dx = ax - o.x, dz = az - o.z, d = hypot(dx, dz), dp = hypot(px - o.x, pz - o.z); if (dp < .16 || A.t > 5) { A.fase = 'entra'; A.t = 0; return } quer = min(2.6, max(.7, dp * 3)); vx = dx / max(d, .01) * quer; vz = dz / max(d, .01) * quer }
    else if (m) { const f = min(1, hypot(m.x, m.y)); if (f > .08) { const r = cam_.a + atan2(m.x, m.y); quer = m.corre ? CORRE : ANDA * mix(.55, 1, f); vx = cos(r) * quer; vz = sin(r) * quer } }
    // vem carro? pula para o lado antes de ele chegar
    if (foge <= 0) for (const b of carros) { const k = b.c, V = hypot(k.v, k.vy); if (k === c || V < 7) continue; const r = atan2(k.vy, k.v) + k.h, dx = o.x - k.x, dz = o.z - k.z, u = dx * cos(r) + dz * sin(r), w = -dx * sin(r) + dz * cos(r); if (u > 0 && u < V * .62 + 2.5 && abs(w) < 1.35) { const s = w < 0 ? -1 : 1, livre_ = l => { const q = o.p.q + (-sin(r) * l * 2.4 * -o.p.tz + cos(r) * l * 2.4 * o.p.tx); return q < o.p.dir - .3 && q > -o.p.esq + .3 }, l = livre_(s) ? s : -s; sorte = [-sin(r) * l, cos(r) * l]; foge = .5; break } }
    if (foge > 0) { foge -= dt; A.pulo = lim(1 - foge / .5, 0, 1) * .8 + .1; vx = sorte[0] * 5.4; vz = sorte[1] * 5.4; quer = 5.4; if (foge <= 0) A.pulo = null }
    const k = 1 - exp(-dt * (foge > 0 ? 22 : quer ? 9 : 13)); sx += (vx - sx) * k; sz += (vz - sz) * k; const x0 = o.x, z0 = o.z; o.x += sx * dt; o.z += sz * dt; cabe(carros)
    if (dt > 0) { const an = hypot(o.x - x0, o.z - z0) / dt; A.v += (min(an, hypot(sx, sz) + .2) - A.v) * (1 - exp(-dt * 14)) } if (hypot(sx, sz) > .25 && quer) A.h += volta(atan2(sz, sx) - A.h) * (1 - exp(-dt * 11)); A.senta = 0
    const y = altura(); A.y = abs(y - A.y) > 1 ? y : A.y + (y - A.y) * (1 - exp(-dt * 24)); A.x = o.x; A.z = o.z }
  A.gira = (dx, dy) => { cam_.a += dx; cam_.e = lim(cam_.e + dy, -.22, 1.1); cam_.quieto = 1.6 }
  A.aproxima = k => { cam_.D = lim(cam_.D * k, 1.9, 8) }
  // A CAMERA. Recebe a do carro ja pronta e passa de uma para a outra; dt e o tempo real (na pausa ela ainda gira)
  A.filma = (cam, olha, fov, dt, carros, alta, anda_, escuro) => {
    const quer = A.fora && (A.fase !== 'entra' || A.direto) ? 1 : 0; A.peso = lim(A.peso + (quer ? dt : -dt) / .75, 0, 1); if (!A.fora && A.peso <= 0) return fov
    cam_.quieto = max(0, cam_.quieto - dt); if (anda_ && A.v > .5 && !cam_.quieto && A.fase !== 'entra') { const d = volta(A.h - cam_.a); cam_.a += d * (1 - exp(-dt * 1.5 * suave(PI, 1.5, abs(d)) * min(1, A.v / 2))) }
    cam_.d += (cam_.D - cam_.d) * (1 - exp(-dt * 9)); const ex = A.x, ez = A.z, ey = A.y + 1.38 - .3 * (A.senta || 0), ombro = .22, ox = ex - sin(cam_.a) * ombro, oz = ez + cos(cam_.a) * ombro; let d = cam_.d * mix(1, 1.18, alta), bx, bz, by
    const bate = r => { bx = ox - cos(cam_.a) * cos(cam_.e) * r; bz = oz - sin(cam_.a) * cos(cam_.e) * r; by = ey + sin(cam_.e) * r + .12; return carros.some(b => { const k = b.c; if (abs(k.x - bx) + abs(k.z - bz) > 6) return false; const [a, w, m] = corpo(b, .28), u = (bx - k.x) * cos(k.h) + (bz - k.z) * sin(k.h) - m, v = -(bx - k.x) * sin(k.h) + (bz - k.z) * cos(k.h); return abs(u) < a && abs(v) < w && by < (b.y ?? A.y) + 1.55 }) }
    while (bate(d) && d > 1.3) d -= .15; A.curto = (A.curto ?? d) + (d - (A.curto ?? d)) * (d < A.curto ? 1 : 1 - exp(-dt * 5)); bate(A.curto)
    const V = o.via || e_(), p = naPista(V, bx, bz, o.p.i), F = escuro > .5 ? -.35 : 3, q = lim(p.q, -p.esq - F, p.dir + F); if (q !== p.q) { bx -= (q - p.q) * p.tz; bz += (q - p.q) * p.tx; p.q = q } by = max(by, (abs(p.q) < (p.q > 0 ? p.dir : p.esq) + .5 ? altoDaPista(p, p.q) : solo(ter(), p, bx, bz)) + .32)
    const w = suave(0, 1, A.peso); foi.set(bx, by, bz); foiO.set(ox + cos(cam_.a) * 2, ey - sin(cam_.e) * 2 + .05, oz + sin(cam_.a) * 2); cam.position.lerp(foi, w); olha.lerp(foiO, w); return mix(fov, 50 * mix(1, 1.22, alta), w) }
  return A
}
