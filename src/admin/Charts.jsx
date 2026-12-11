import { useMemo, useState } from 'react'
import { money } from '../lib/api'

const INK = '#9a7b2f' // validated: contrast ≥ 3:1 on white, inside lightness/chroma band (brand gold)
const GRID = '#ece8e1'
const TEXT = '#6b7280'

const compact = (n) => (n >= 100000 ? `${Math.round(n / 1000)}K` : n >= 10000 ? `${Math.round(n / 1000)}K` : Math.round(n).toLocaleString('en-IN'))
function niceMax(v) {
  if (v <= 0) return 1000
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p
  return 10 * p
}
/** Column path with 4px rounded top and square base. */
function colPath(x, y, w, h) {
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}
/** Bar path with 4px rounded end on the right. */
function barPath(x, y, w, h) {
  const r = Math.min(4, h / 2, w)
  return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`
}

/** Paid order value per day, last N days. Single series → no legend; tooltip + table view. */
export function RevenueByDay({ orders, days = 30 }) {
  const [hover, setHover] = useState(null)
  const [table, setTable] = useState(false)
  const data = useMemo(() => {
    const paid = new Set(['paid', 'confirmed', 'in_production', 'dispatched', 'delivered'])
    const out = []
    const today = new Date(); today.setHours(0, 0, 0, 0)
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i)
      out.push({ d, key: d.toDateString(), v: 0, n: 0 })
    }
    const idx = Object.fromEntries(out.map((x, i) => [x.key, i]))
    for (const o of orders) {
      if (!paid.has(o.status) || !o.createdAt) continue
      const k = new Date(o.createdAt).toDateString()
      if (k in idx) { out[idx[k]].v += o.total; out[idx[k]].n += 1 }
    }
    return out
  }, [orders, days])

  const W = 640, H = 220, L = 48, R = 8, T = 16, B = 26
  const max = niceMax(Math.max(...data.map((d) => d.v)))
  const band = (W - L - R) / data.length
  const bw = Math.min(24, band - 2)
  const y = (v) => T + (H - T - B) * (1 - v / max)
  const ticks = [0, max / 2, max]
  const fmtD = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  const total = data.reduce((s, d) => s + d.v, 0)
  const peak = data.reduce((a, b) => (b.v > a.v ? b : a), data[0])

  return (
    <div className="a-card a-chart">
      <div className="a-row a-between">
        <div>
          <h3>Paid order value per day — last {days} days</h3>
          <span className="a-muted">Total {money(total)} · GST included</span>
        </div>
        <button className="a-btn a-btn--sm" onClick={() => setTable(!table)}>{table ? 'Chart' : 'Table'}</button>
      </div>
      {table ? (
        <div className="a-table a-table--flat"><table><thead><tr><th>Date</th><th>Orders</th><th>Value</th></tr></thead>
          <tbody>{data.filter((d) => d.n).reverse().map((d) => <tr key={d.key}><td>{fmtD(d.d)}</td><td>{d.n}</td><td>{money(d.v)}</td></tr>)}</tbody></table>
          {total === 0 && <p className="a-muted">No paid orders in this period.</p>}
        </div>
      ) : (
        <div className="a-chart__wrap">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Paid order value per day, last ${days} days`} onMouseLeave={() => setHover(null)}>
            {ticks.map((tk) => (
              <g key={tk}>
                <line x1={L} x2={W - R} y1={y(tk)} y2={y(tk)} stroke={GRID} strokeWidth="1" />
                <text x={L - 8} y={y(tk)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill={TEXT}>₹{compact(tk)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = L + i * band + (band - bw) / 2
              const h = Math.max(0, H - B - y(d.v))
              return (
                <g key={d.key} onMouseEnter={() => setHover(i)}>
                  <rect x={L + i * band} y={T} width={band} height={H - T - B} fill="transparent" />
                  {d.v > 0 && <path d={colPath(x, y(d.v), bw, h)} fill={INK} opacity={hover === null || hover === i ? 1 : 0.45} />}
                </g>
              )
            })}
            {peak.v > 0 && (() => {
              const i = data.indexOf(peak)
              return <text x={L + i * band + band / 2} y={y(peak.v) - 6} textAnchor="middle" fontSize="11" fill="#374151" fontWeight="600">{money(peak.v)}</text>
            })()}
            {[0, Math.floor(days / 2), days - 1].map((i) => (
              <text key={i} x={L + i * band + band / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={TEXT}>{fmtD(data[i].d)}</text>
            ))}
          </svg>
          {hover !== null && (
            <div className="a-tip" style={{ left: `${((L + hover * band + band / 2) / W) * 100}%` }}>
              <b>{fmtD(data[hover].d)}</b><span>{money(data[hover].v)} · {data[hover].n} order{data[hover].n === 1 ? '' : 's'}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Revenue by product (all non-cancelled orders). Value labelled at each bar tip. */
export function TopProducts({ orders }) {
  const [hover, setHover] = useState(null)
  const data = useMemo(() => {
    const m = {}
    for (const o of orders) {
      if (o.status === 'cancelled') continue
      for (const l of o.items || []) {
        const k = l.name?.en || l.id
        m[k] = m[k] || { name: k, v: 0, q: 0 }
        m[k].v += l.amount; m[k].q += l.qty
      }
    }
    return Object.values(m).sort((a, b) => b.v - a.v).slice(0, 8)
  }, [orders])
  if (!data.length) return <div className="a-card a-chart"><h3>Order value by product</h3><p className="a-muted">No orders yet.</p></div>

  const W = 640, row = 30, L = 170, R = 90, H = data.length * row + 8
  const max = Math.max(...data.map((d) => d.v))
  return (
    <div className="a-card a-chart">
      <h3>Order value by product (excl. GST, cancelled orders excluded)</h3>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Order value by product" onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => {
          const w = Math.max(2, ((W - L - R) * d.v) / max)
          const yy = i * row + 4
          return (
            <g key={d.name} onMouseEnter={() => setHover(i)}>
              <rect x="0" y={yy - 3} width={W} height={row} fill={hover === i ? '#faf6f0' : 'transparent'} />
              <text x={L - 10} y={yy + 11} textAnchor="end" dominantBaseline="middle" fontSize="12" fill="#374151">{d.name}</text>
              <path d={barPath(L, yy, w, 22)} fill={INK} />
              <text x={L + w + 8} y={yy + 11} dominantBaseline="middle" fontSize="12" fill="#111827" fontWeight="600">{money(d.v)}</text>
              {hover === i && <title>{`${d.name}: ${money(d.v)} · ${d.q.toLocaleString('en-IN')} units`}</title>}
            </g>
          )
        })}
      </svg>
      {hover !== null && <p className="a-muted">{data[hover].name}: {data[hover].q.toLocaleString('en-IN')} units · {money(data[hover].v)}</p>}
    </div>
  )
}
