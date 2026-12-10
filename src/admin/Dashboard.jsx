import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getStats, seedSampleData, money } from '../lib/api'

export default function Dashboard() {
  const [s, setS] = useState(null)
  const load = () => getStats().then(setS).catch((e) => { console.error(e); toast.error('Could not load stats') })
  useEffect(() => { load() }, [])

  const seed = async () => {
    if (!confirm('Load the 8 sample products and gallery photos? Existing items with the same IDs will be overwritten.')) return
    await seedSampleData()
    toast.success('Sample data loaded')
    load()
  }

  return (
    <>
      <h1 className="a-h1">Dashboard</h1>
      <div className="a-stats">
        <Link to="/admin/orders" className="a-stat"><span>Open orders</span><b>{s?.openOrders ?? '–'}</b></Link>
        <Link to="/admin/enquiries" className="a-stat"><span>New enquiries</span><b>{s?.newEnquiries ?? '–'}</b></Link>
        <Link to="/admin/products" className="a-stat"><span>Products</span><b>{s?.products ?? '–'}</b></Link>
        <Link to="/admin/gallery" className="a-stat"><span>Gallery photos</span><b>{s?.gallery ?? '–'}</b></Link>
        {s?.revenue != null && <div className="a-stat"><span>Paid order value</span><b>{money(s.revenue)}</b></div>}
      </div>
      <div className="a-card mt">
        <h3>Getting started</h3>
        <ol className="a-list">
          <li>Add or edit products (names in English, मराठी, हिंदी), prices, minimum order and photos.</li>
          <li>Upload photos of real past work to the Gallery.</li>
          <li>New enquiries and orders appear here — call or WhatsApp the customer directly from the list.</li>
          <li>Update order status (Confirmed → In production → Dispatched → Delivered). Customers see it on “Track Order”.</li>
        </ol>
        {s?.products === 0 && <button className="a-btn a-btn--primary mt" onClick={seed}>Load sample products</button>}
        {s?.products > 0 && <button className="a-btn a-btn--sm mt" onClick={seed}>Re-load sample products</button>}
      </div>
    </>
  )
}
