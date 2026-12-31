const { hypot, min, max, abs } = Math
export const TRILHO = { viaduto: false , de: 1860, ate: 3720, longe: 36, pontas: 9, y: 7.7, passo: 4, bitola: 1.5, largo: 2.6 }
export function fazTrilho(e) {
  if (e.id !== 'rodovia') return null; const F = TRILHO, n0 = (F.ate - F.de) / F.passo; let P = []
  for (let k = 0; k <= n0; k++) { const m = F.de + k * F.passo, i = e.em(m), p = min(1, max(0, abs(m - 2800) - 620) / 260), q = -e.s * (F.longe + F.pontas * p); P.push([e.x[i] - e.tz[i] * q, e.z[i] + e.tx[i] * q]) }
  for (let v = 0; v < 3; v++) { const A = [[0, 0]]; for (const p of P) A.push([A.at(-1)[0] + p[0], A.at(-1)[1] + p[1]]); P = P.map((_, k) => { const w = min(12, k, P.length - 1 - k), a = A[k - w], b = A[k + w + 1]; return [(b[0] - a[0]) / (2 * w + 1), (b[1] - a[1]) / (2 * w + 1)] }) } // media dos vizinhos: trem nao faz curva fechada
  const x = [P[0][0]], z = [P[0][1]]; let sobra = 0; for (let k = 1; k < P.length; k++) { const [ax, az] = P[k - 1], [bx, bz] = P[k], l = hypot(bx - ax, bz - az); let d = F.passo - sobra; for (; d <= l; d += F.passo) { x.push(ax + (bx - ax) * d / l); z.push(az + (bz - az) * d / l) } sobra = l - (d - F.passo) }
  const n = x.length, em = d => { const u = min(n - 1.001, max(0, d / F.passo)), i = u | 0, t = u - i; return [x[i] + (x[i + 1] - x[i]) * t, z[i] + (z[i + 1] - z[i]) * t] }
  return { x, z, n, L: (n - 1) * F.passo, y: F.y, em, perto(px, pz) { let b = 1e9, i = 0; for (let k = 0; k < n; k += 3) { const d = (x[k] - px) ** 2 + (z[k] - pz) ** 2; if (d < b) { b = d; i = k } } return [Math.sqrt(b), i] } }
}
