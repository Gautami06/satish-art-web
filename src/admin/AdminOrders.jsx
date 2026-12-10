import { Fragment, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listOrders, updateOrderStatus, ORDER_STATUSES, money } from '../lib/api'

const wa = (phone, msg) => `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`

export default function AdminOrders() {
  const [items, setItems] = useState(null)
  const [open, setOpen] = useState(null)
  const [filter, setFilter] = useState('active')
  const load = () => listOrders().then(setItems).catch((e) => { console.error(e); toast.error('Could not load orders') })
  useEffect(() => { load() }, [])

  const change = async (o, status) => {
    const note = status === 'dispatched' ? prompt('Courier / tracking note (optional):') || '' : ''
    try {
      await updateOrderStatus(o.id, status, note)
      toast.success('Status updated')
      load()
    } catch (e) { toast.error(e.message) }
  }

  const shown = (items || []).filter((o) =>
    filter === 'all' ? true : filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter)

  return (
    <>
      <div className="a-row a-between a-wrap">
        <h1 className="a-h1">Orders</h1>
        <div className="a-seg">{['active', 'all', ...ORDER_STATUSES].map((s) => <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s.replace('_', ' ')}</button>)}</div>
      </div>
      {!items ? <p>Loading…</p> : shown.length === 0 ? <p className="a-muted">No orders.</p> : (
        <div className="a-table">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {shown.map((o) => (
                <Fragment key={o.id}>
                  <tr>
                    <td><b>{o.orderNo}</b><div className="a-muted">{o.createdAt?.toLocaleString('en-IN')}</div></td>
                    <td>{o.customer?.name}<div className="a-muted">{o.customer?.phone} · {o.customer?.city}</div></td>
                    <td><b>{money(o.total)}</b></td>
                    <td>{o.payMode === 'online' ? (o.paymentId ? <span className="a-tag a-tag--ok">Paid online</span> : <span className="a-tag a-tag--warn">Online – unpaid</span>) : <span className="a-tag">Pay later</span>}</td>
                    <td>
                      <select value={o.status} onChange={(e) => change(o, e.target.value)}>
                        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </td>
                    <td><button className="a-btn a-btn--sm" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? 'Hide' : 'Details'}</button></td>
                  </tr>
                  {open === o.id && (
                    <tr className="a-detail"><td colSpan="6">
                      <div className="a-grid2">
                        <div>
                          <h4>Items</h4>
                          {o.items?.map((l, i) => (
                            <div key={i} className="a-row a-between"><span>{l.name?.en || l.id} × {l.qty} {l.color && <span className="a-dot" style={{ background: l.color }} title={l.color} />}</span><span>{money(l.amount)}</span></div>
                          ))}
                          <div className="a-row a-between a-muted"><span>Subtotal</span><span>{money(o.subtotal)}</span></div>
                          <div className="a-row a-between a-muted"><span>GST</span><span>{money(o.gst)}</span></div>
                          <div className="a-row a-between"><b>Total</b><b>{money(o.total)}</b></div>
                          {o.notes && <><h4>Design notes</h4><p className="a-msg">{o.notes}</p></>}
                        </div>
                        <div>
                          <h4>Delivery</h4>
                          <p>{o.customer?.name}<br />{o.customer?.address}<br />{o.customer?.city} – {o.customer?.pincode}</p>
                          {o.customer?.gstin && <p>GSTIN: {o.customer.gstin}</p>}
                          {o.customer?.email && <p>{o.customer.email}</p>}
                          {o.paymentId && <p className="a-muted">Razorpay payment: {o.paymentId}</p>}
                          <div className="a-row">
                            <a className="a-btn a-btn--sm" href={`tel:+91${o.customer?.phone}`}>📞 Call</a>
                            <a className="a-btn a-btn--sm a-btn--wa" target="_blank" rel="noopener" href={wa(o.customer?.phone, `Namaskar ${o.customer?.name}, this is Satish Art about your order ${o.orderNo}.`)}>💬 WhatsApp</a>
                          </div>
                          <h4>History</h4>
                          <ul className="a-hist">{o.history?.map((h, i) => <li key={i}>{h.status.replace('_', ' ')} — {new Date(h.at?._seconds ? h.at._seconds * 1000 : h.at?.seconds ? h.at.seconds * 1000 : h.at).toLocaleString('en-IN')} {h.note && `· ${h.note}`}</li>)}</ul>
                        </div>
                      </div>
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
