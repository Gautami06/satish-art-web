import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getStats, seedSampleData, listOrders, listProducts, money } from '../lib/api'
import { RevenueByDay, TopProducts } from './Charts'

export default function Dashboard({ role = 'owner' }) {
  const owner = role === 'owner'
  const [s, setS] = useState(null)
  const [orders, setOrders] = useState([])
  const [low, setLow] = useState([])
  const load = () => {
    getStats().then(setS).catch((e) => { console.error(e); toast.error('Could not load stats') })
    listOrders().then(setOrders).catch(() => {})
    listProducts({ includeInactive: true })
      .then((ps) => setLow(ps.filter((p) => typeof p.stock === 'number' && p.stock < (p.lowStockAt || 100))))
      .catch(() => {})
  }
  useEffect(() => { load() }, [])

  const seed = async () => {
    if (!confirm('Load the 8 sample products and gallery photos? Existing items with the same IDs will be overwritten.')) return
    await seedSampleData()
    toast.success('Sample data loaded')
    load()
  }

  const paidStatuses = new Set(['paid', 'confirmed', 'in_production', 'dispatched', 'delivered'])
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
  const thisMonth = orders.filter((o) => paidStatuses.has(o.status) && o.createdAt && new Date(o.createdAt) >= monthStart)
  const monthValue = thisMonth.reduce((a, o) => a + o.total, 0)
  const avg = thisMonth.length ? monthValue / thisMonth.length : 0

  return (
    <>
      <h1 className="a-h1">Dashboard</h1>
      <div className="a-stats">
        <Link to="/admin/orders" className="a-stat"><span>Open orders</span><b>{s?.openOrders ?? '–'}</b></Link>
        <Link to="/admin/enquiries" className="a-stat"><span>New enquiries</span><b>{s?.newEnquiries ?? '–'}</b></Link>
        {owner && <div className="a-stat"><span>Paid this month</span><b>{money(monthValue)}</b><small className="a-muted">{thisMonth.length} orders · avg {money(avg)}</small></div>}
        {owner && <Link to="/admin/products" className="a-stat"><span>Products</span><b>{s?.products ?? '–'}</b></Link>}
      </div>

      {low.length > 0 && (
        <div className="a-card a-alert mt">
          <b>⚠️ Low stock</b>
          <ul>{low.map((p) => <li key={p.id}>{p.name.en}: <b>{p.stock}</b> left (alert below {p.lowStockAt || 100})</li>)}</ul>
          <Link to="/admin/products" className="a-btn a-btn--sm">Update stock</Link>
        </div>
      )}

      {owner && (
        <div className="a-charts mt">
          <RevenueByDay orders={orders} />
          <TopProducts orders={orders} />
        </div>
      )}

      {!owner && (
        <div className="a-card mt">
          <h3>Your work</h3>
          <ol className="a-list">
            <li><Link to="/admin/orders">Orders</Link>: check new orders, verify UPI payments (UTR), update the status and send the customer a WhatsApp update.</li>
            <li><Link to="/admin/enquiries">Enquiries</Link>: call or WhatsApp each new enquiry and mark it contacted, quoted, won or lost.</li>
          </ol>
        </div>
      )}

      {owner && <div className="a-card mt">
        <h3>Getting started</h3>
        <ol className="a-list">
          <li><Link to="/admin/settings">Settings</Link>: enter your UPI ID, GSTIN, address and bank details.</li>
          <li><Link to="/admin/staff">Staff</Link>: add staff logins and share them on WhatsApp. Staff see only orders and enquiries.</li>
          <li>Products: set prices, bulk price tiers, GST % and HSN codes, and stock (leave stock empty for made-to-order items).</li>
          <li>Upload real photos of past work to the Gallery.</li>
          <li>Orders: update the status, send the customer a WhatsApp update, and download the GST invoice PDF.</li>
        </ol>
        {s?.products === 0 && <button className="a-btn a-btn--primary mt" onClick={seed}>Load sample products</button>}
        {s?.products > 0 && <button className="a-btn a-btn--sm mt" onClick={seed}>Re-load sample products</button>}
      </div>}
    </>
  )
}
