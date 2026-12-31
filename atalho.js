// Uns 400 m antes da boca cada um decide, uma vez por volta, se vai pela terra: depende do humor, de estar atras de alguem e da chuva. Nunca mais que dois por vez, e nunca um colado no outro na porta.
// Dali ate voltar para a Rodovia quem dirige e este arquivo: o caminho e o meio da estrada de terra (com um lado preferido de cada um) e a velocidade e a que a terra segura.
import { lim, mix, suave, naPista } from './estrada.js'
import { FAZENDA } from './fazenda-pista.js'
import { piloto, usaCarro } from './direcao.js'
const { abs, min, max, sqrt, floor, sign, hypot, exp } = Math, G = 9.81
export const ATALHO = { liga: true, chance: { frio: .20, brecha: .38, show: .30, tudo: .55 } /* por humor (parceiros.js) */, atras: .15 /* a mais, com alguem logo na frente */, chuva: .55 /* quanto a chuva tira */, juntos: 2, folga: 32 /* metros entre dois que entram */, olha: [350, 440] /* metros antes da boca em que decide */, pega: 330 /* metros antes da boca em que comeca a sair do tracado */, curva: [1.18, 1.06], freia: .9 /* quanto do pneu da terra ele usa para virar e para frear */, dentro: 1.3, entra: [47, 31] /* m/s, o maximo na boca. [sentido normal, contramao]: na volta contraria a terra sai para o outro lado da curva */, beira: [6.8, 5.4] /* ate onde ele encosta antes de o acostamento alargar */ }
export const separados = (a, b) => (a.via?.fazenda === true) !== (b.via?.fazenda === true) && (c => { const F = c.via, j = c.p.i; return j > F.bico[0].j + 5 && j < F.bico[1].j - 5 })(a.via?.fazenda ? a : b) // um na terra e o outro na Rodovia, com a cerca no meio: um nao desvia do outro
const val = (v, i) => { const N = v.length, f = floor(i), o = i - f, n = ((f % N) + N) % N; return mix(v[n], v[(n + 1) % N], o) }
export function novoAtalho(e, T) {
  const F = e.fazenda; if (!F?.aberta) return null; const A = F.bico[0], Z = F.bico[1], N = e.N, P = e.passo, IDA = e.s > 0 ? 0 : 1, faltaBoca = c => { let d = A.i - c.p.i; d = ((d % N) + N) % N; return d * P }, tabelas = {}
  // o meio da terra visto da Rodovia, dos dois lados do bico: por aqui ele sai do tracado e volta a ele
  const Q = new Float32Array(F.N); { let g = F.iA; for (let j = 0; j <= A.j + 6; j++) { const p = naPista(e, F.x[j], F.z[j], g); g = p.i; Q[j] = p.q } }
  // a velocidade que a terra segura, metro a metro. No asfalto da boca, a freada ja conta
  const folha = m => { const k = Math.round(m * 6); if (tabelas[k]) return tabelas[k]; const mu = mix(FAZENDA.mu[0], FAZENDA.mu[1], k / 6) * G * 1.16, V = new Float32Array(F.N).fill(80); for (let j = 0; j < F.N; j++) if (j > A.j - 6 && j < Z.j + 6) { let c = 0; for (let d = -4; d <= 4; d++) c += F.k[(j + d + F.N) % F.N] / 9; V[j] = min(IDA && F.emCeleiro(j) < 34 ? 31 - 9 * m : 80 /* na contramao ele chega ao celeiro ainda saindo da curva */, j < A.j + 20 ? ATALHO.entra[IDA] * (1 - (IDA ? .24 : .1) * m) : 80, sqrt(ATALHO.curva[IDA] * (1 - (IDA ? .16 : .06) * k / 6) * mu / max(abs(c), .0012)) * (1 - (IDA ? .06 + .10 * m : .06) * suave(IDA ? 40 : 14, IDA ? 16 : 8, F.emCeleiro(j)))) }
    for (let j = Z.j + 6; j-- > 0;) { const a = (j < A.j ? 7.5 - 3 * m : ATALHO.freia * (1 - .4 * m) * mu); V[j] = min(V[j], sqrt(V[j + 1] ** 2 + 2 * a * P)) } return tabelas[k] = V }
  const S = { F, usou: 0 }
  const vaga = b => { let n = 0; for (const o of T.todos) { if (o === b) continue; const vai = o.roca?.vai || o.c.via === F; if (!vai) continue; n++; const d = (o.c.via === F ? o.c.p.i - A.j : -faltaBoca(o.c) / P) * P + faltaBoca(b.c); if (abs(d) < ATALHO.folga) return false } return n < ATALHO.juntos }
  // devolve true quando este carro e do atalho neste quadro (e entao ja dirigiu)
  S.anda = (b, dt, outros, molhado, eu) => { const c = b.c, na = c.via === F; if (!ATALHO.liga && !na) return false
    if (!na) { const d = faltaBoca(c); if (b.roca?.fora) { if (d > 600 && d < N * P - 400) b.roca = null; return false } if (c.via) return false
      if (!b.roca) { if (b === eu || !T.erram || b.chegou || d > ATALHO.olha[1] || d < ATALHO.olha[0] || c.v < 15) return false; const L = T.todos.some(o => { if (o === b) return false; const f = T.frente(o, b); return f > 4 && f < 60 }), x = ((ATALHO.chance[b.humor] ?? .3) + (L ? ATALHO.atras : 0)) * (1 - ATALHO.chuva * molhado)
        b.roca = T.sorte() < x && !b.erro && T.falta(b) > 1600 && vaga(b) ? { vai: true, lado: (T.sorte() - .5) * 1.6, parado: 0 } : { fora: true }; if (!b.roca.vai) return false; S.usou++ }
      if (d > ATALHO.pega && d < N * P - 100) return false
      if (d > N * P - 100 || c.voa && d < 60) { b.roca = { fora: true }; return false } }
    else if (!b.roca?.vai) b.roca = { vai: true, lado: 0, parado: 0 } // entrou empurrado, ou o piloto automatico pegou o seu carro la dentro
    const R = b.roca, j = na ? c.p.i : A.j - faltaBoca(c) / P /* antes do bico as duas contas andam juntas: pode dar negativo */
    if (na && j > Z.j) R.saiu = true
    b.plano = b.erro = b.vem = b.lance = b.tr = null; b.cede = 0; b.pediu = null; b.sai_ = b.lado_ = undefined; b.ajuda = 0; b.forca = .6; b.ataque = b.fecha = 0
    const V = folha(molhado), v0 = max(c.v, 6), lado = R.lado * suave(10, 24, na ? F.emCeleiro(j) : 99); let q, teto = 120, cruza = 0
    if (na) { const kc = val(F.k, j + v0 * .35 / P); q = lado + sign(kc) * ATALHO.dentro * suave(.003, .0065, abs(kc)) /* na curva a terra escorrega para fora: mira um pouco para dentro */ } else { R.q0 ??= c.p.q; const rumo = x => mix(R.q0, max(val(Q, lim(x, 0, A.j + 4)) * F.lado + 1.6, ATALHO.beira[IDA]) * F.lado, suave(ATALHO.pega, 60, (A.j - x) * P)), x = j + v0 * .12 / P; q = rumo(x); cruza = (rumo(x + 3) - rumo(x)) / (3 * P); if (faltaBoca(c) < 45 && (c.p.q * F.lado < 5.5)) { b.roca = { fora: true }; b.sai_ = b.lado_ = c.p.q - val(e.linha, c.p.i); return false } /* nao deu para encostar na boca a tempo: desiste e segue pela estrada */ }
    // quem esta na frente, no mesmo caminho: chega perto e segura. Na porta do celeiro cabem dois, mas ele nao forca
    const s0 = na ? c.p.i : 0; for (const o of outros) { if (o === b) continue; const oc = o.c; let d, dq; if (na && oc.via === F) { d = (oc.p.i - s0) * P; dq = abs(oc.p.q - c.p.q) } else if (!na && !oc.via) { d = oc.p.i - c.p.i; if (d > N / 2) d -= N; if (d < -N / 2) d += N; d *= P; dq = min(abs(oc.p.q - q), abs(oc.p.q - c.p.q)) } else if (!na && oc.via === F) { d = (oc.p.i - j) * P; dq = 0 } else continue
      const vo = max(0, oc.v * (Math.cos(oc.h) * oc.p.tx + Math.sin(oc.h) * oc.p.tz)); if (d > 0 && d < 14 + max(0, c.v - vo) * 2.4 && dq < 2.5 + (o.extra || 0)) teto = min(teto, vo + max(-3, (d - 8 - (o.meio ? o.meio - 1.8 : 0)) * .8)); if (na && d > -6 && d < 9 && dq < 3.4) q = lim(q + (c.p.q >= oc.p.q ? 1 : -1) * .9, -2.6, 2.6) } // lado a lado: cada um no seu trilho
    const S_ = na ? F : e, le_ = na ? F.k : e.k, passo = m => (na ? c.p.i : j) + m / P, quer = m => { const x = passo(m); return min(teto, (x < 0 ? sqrt(V[0] ** 2 - 2 * (7.5 - 3 * molhado) * P * x) : val(V, x)) * (b.garra ?? 1) ** .5) }
    usaCarro(b.id); const m = b.manda = piloto(S_, c, undefined, { q, v: quer, w: na ? 1.5 : 1.7, angulo: () => 0, curva: s => val(le_, c.p.i + s / P), cruza }), k = 1 - exp(-dt * 10); m.mao = 0; b.q = q; b.teto = teto; b.quer = quer(6); b.limite = 0
    if (na && c.deriva) { m.gas = min(m.gas, .4) }
    if (b === eu) return true
    const u = b.u; u.gas += (m.gas - u.gas) * k; u.freio += (m.freio - u.freio) * k; u.volante += (m.volante - u.volante) * (1 - exp(-dt * 13)); u.mao = 0; if (b.nit) b.nit.quer = false
    // travou: volta para a Rodovia, no metro ao lado
    const favor = Math.cos(c.h) * c.p.tx + Math.sin(c.h) * c.p.tz; R.parado = b.quer > 5 && teto > 5 && abs(c.v) < 1.2 || favor < .1 ? R.parado + dt : 0; if (R.parado > 2.2) { S.presos = (S.presos || 0) + 1; const i = na ? F.paraE(j) : c.p.i, t = c.percorrido; if (na) c.via = null; T.poe(b, i, 0, 8); c.percorrido = t; b.roca = { fora: true } }
    return true }
  return S
}
