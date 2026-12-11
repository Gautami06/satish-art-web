import { Fragment, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listOrders, listProducts, computeTotals, updateOrderStatus, ORDER_STATUSES, money, issueInvoice, getSettings, designUrls } from '../lib/api'
import { downloadInvoice, ordersToCsv } from './invoice'
import { asset, siteUrl } from '../lib/asset'

const wa = (phone, msg) => `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`

// Ready-made customer updates per status, in the language the customer ordered in.
const TEMPLATES = {
  en: {
    placed: (o) => `Namaste ${o.customer.name}, thank you for your order ${o.orderNo} with Satish Art (₹${o.total}). We will share the design proof shortly.`,
    paid: (o) => `Namaste ${o.customer.name}, we have received your payment of ₹${o.total} for order ${o.orderNo}. Thank you!`,
    confirmed: (o) => `Namaste ${o.customer.name}, your order ${o.orderNo} is confirmed. Printing starts soon.`,
    in_production: (o) => `Namaste ${o.customer.name}, your order ${o.orderNo} is now being printed.`,
    dispatched: (o, note) => `Namaste ${o.customer.name}, your order ${o.orderNo} has been dispatched.${note ? ' ' + note : ''} Track: ${siteUrl('track')}?o=${o.orderNo}`,
    delivered: (o) => `Namaste ${o.customer.name}, your order ${o.orderNo} has been delivered. Thank you for choosing Satish Art! 🙏`,
    cancelled: (o) => `Namaste ${o.customer.name}, your order ${o.orderNo} has been cancelled. Please call us if you have any questions.`,
    pending_payment: (o) => `Namaste ${o.customer.name}, your order ${o.orderNo} (₹${o.total}) is waiting for payment. Reply here and we will send you a payment link.`,
  },
  mr: {
    placed: (o) => `नमस्कार ${o.customer.name}, सतीश आर्टकडे ऑर्डर ${o.orderNo} (₹${o.total}) दिल्याबद्दल धन्यवाद. डिझाइन प्रूफ लवकरच पाठवू.`,
    paid: (o) => `नमस्कार ${o.customer.name}, ऑर्डर ${o.orderNo} साठी ₹${o.total} पेमेंट मिळाले. धन्यवाद!`,
    confirmed: (o) => `नमस्कार ${o.customer.name}, तुमची ऑर्डर ${o.orderNo} निश्चित झाली आहे. छपाई लवकरच सुरू होईल.`,
    in_production: (o) => `नमस्कार ${o.customer.name}, तुमच्या ऑर्डर ${o.orderNo} ची छपाई सुरू आहे.`,
    dispatched: (o, note) => `नमस्कार ${o.customer.name}, तुमची ऑर्डर ${o.orderNo} पाठवली आहे.${note ? ' ' + note : ''} ट्रॅक: ${siteUrl('track')}?o=${o.orderNo}`,
    delivered: (o) => `नमस्कार ${o.customer.name}, तुमची ऑर्डर ${o.orderNo} पोहोचली आहे. सतीश आर्ट निवडल्याबद्दल धन्यवाद! 🙏`,
    cancelled: (o) => `नमस्कार ${o.customer.name}, तुमची ऑर्डर ${o.orderNo} रद्द झाली आहे. काही प्रश्न असल्यास कृपया फोन करा.`,
    pending_payment: (o) => `नमस्कार ${o.customer.name}, ऑर्डर ${o.orderNo} (₹${o.total}) चे पेमेंट बाकी आहे. येथे उत्तर द्या, आम्ही पेमेंट लिंक पाठवू.`,
  },
  hi: {
    placed: (o) => `नमस्ते ${o.customer.name}, सतीश आर्ट से ऑर्डर ${o.orderNo} (₹${o.total}) के लिए धन्यवाद। डिज़ाइन प्रूफ जल्द भेजेंगे।`,
    paid: (o) => `नमस्ते ${o.customer.name}, ऑर्डर ${o.orderNo} के लिए ₹${o.total} का भुगतान मिल गया। धन्यवाद!`,
    confirmed: (o) => `नमस्ते ${o.customer.name}, आपका ऑर्डर ${o.orderNo} कन्फर्म हो गया है। प्रिंटिंग जल्द शुरू होगी।`,
    in_production: (o) => `नमस्ते ${o.customer.name}, आपके ऑर्डर ${o.orderNo} की प्रिंटिंग चल रही है।`,
    dispatched: (o, note) => `नमस्ते ${o.customer.name}, आपका ऑर्डर ${o.orderNo} भेज दिया गया है।${note ? ' ' + note : ''} ट्रैक: ${siteUrl('track')}?o=${o.orderNo}`,
    delivered: (o) => `नमस्ते ${o.customer.name}, आपका ऑर्डर ${o.orderNo} पहुँच गया है। सतीश आर्ट चुनने के लिए धन्यवाद! 🙏`,
    cancelled: (o) => `नमस्ते ${o.customer.name}, आपका ऑर्डर ${o.orderNo} रद्द कर दिया गया है। कोई सवाल हो तो कॉल करें।`,
    pending_payment: (o) => `नमस्ते ${o.customer.name}, ऑर्डर ${o.orderNo} (₹${o.total}) का भुगतान बाकी है। यहाँ जवाब दें, हम भुगतान लिंक भेजेंगे।`,
  },
}
const statusMsg = (o) => {
  const last = [...(o.history || [])].reverse().find((h) => h.status === o.status)
  return (TEMPLATES[o.lang] || TEMPLATES.en)[o.status]?.(o, last?.note) || `Satish Art – order ${o.orderNo}`
}

function DesignThumbs({ design }) {
  const [u, setU] = useState(null)
  useEffect(() => { designUrls(design).then(setU).catch(() => setU(null)) }, [design])
  if (!design) return null
  return (
    <div className="a-design">
      <span className="a-tag a-tag--gold">🎨 Custom design</span>
      {design.text && <span>“{design.text}”</span>}
      {design.sub && <span className="a-muted">{design.sub}</span>}
      {design.textColor && <span className="a-dot" style={{ background: design.textColor }} title={`Text ${design.textColor}`} />}
      <div className="a-row a-wrap">
        {u && ['mockup', 'logo', 'photo'].map((k) => u[k] && (
          <a key={k} href={asset(u[k])} target="_blank" rel="noopener" download={`${k}.png`} className="a-dthumb" title={`Open ${k}`}>
            <img src={asset(u[k])} alt={k} /><small>{k}</small>
          </a>
        ))}
      </div>
    </div>
  )
}

export default function AdminOrders({ role = 'owner' }) {
  const [items, setItems] = useState(null)
  const [open, setOpen] = useState(null)
  const [filter, setFilter] = useState('active')
  const [q, setQ] = useState('')
  const [byId, setById] = useState({})
  const load = () => listOrders().then(setItems).catch((e) => { console.error(e); toast.error('Could not load orders') })
  useEffect(() => {
    load()
    listProducts({ includeInactive: true }).then((ps) => setById(Object.fromEntries(ps.map((p) => [p.id, p])))).catch(() => {})
  }, [])
  // Orders are written by the customer's browser (free plan), so re-check every total against today's prices.
  const priceCheck = (o) => {
    if (!Object.keys(byId).length || !o.items?.every((l) => byId[l.id])) return null
    const t = computeTotals(o.items.map((l) => ({ id: l.id, qty: l.qty })), byId)
    return Math.abs(t.total - o.total) > 1 ? t.total : null
  }

  const change = async (o, status) => {
    const note = status === 'dispatched' ? prompt('Courier / tracking note (optional):') || '' : ''
    try {
      await updateOrderStatus(o.id, status, note)
      toast.success('Status updated. Tap WhatsApp to send the customer an update.')
      setOpen(o.id)
      load()
    } catch (e) { toast.error(e.message) }
  }

  const invoice = async (o) => {
    const t = toast.loading('Preparing invoice…')
    try {
      const [inv, settings] = await Promise.all([issueInvoice(o.id), getSettings()])
      if (!settings.gstin) toast('Add your GSTIN in Settings', { icon: '⚠️' })
      await downloadInvoice({ ...o, ...inv }, settings)
      toast.success(`Invoice ${inv.invoiceNo}`, { id: t })
      load()
    } catch (e) { console.error(e); toast.error(e.message || 'Invoice failed', { id: t }) }
  }

  const needle = q.trim().toLowerCase()
  const shown = (items || [])
    .filter((o) => (filter === 'all' ? true : filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter))
    .filter((o) => !needle || [o.orderNo, o.customer?.name, o.customer?.phone, o.customer?.city].some((v) => String(v || '').toLowerCase().includes(needle)))

  return (
    <>
      <div className="a-row a-between a-wrap">
        <h1 className="a-h1">Orders</h1>
        <div className="a-row a-wrap">
          <input className="a-search" placeholder="Search order no, name, phone, city…" value={q} onChange={(e) => setQ(e.target.value)} />
          {role === 'owner' && <button className="a-btn a-btn--sm" onClick={() => ordersToCsv(shown)} disabled={!shown.length}>⬇ Export CSV</button>}
        </div>
      </div>
      <div className="a-seg mb">{['active', 'all', ...ORDER_STATUSES].map((s) => <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s.replace('_', ' ')}</button>)}</div>
      {!items ? <p>Loading…</p> : shown.length === 0 ? <p className="a-muted">No orders.</p> : (
        <div className="a-table">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {shown.map((o) => (
                <Fragment key={o.id}>
                  <tr>
                    <td><b>{o.orderNo}</b>{o.items?.some((l) => l.design) && <span title="Custom design"> 🎨</span>}<div className="a-muted">{o.createdAt?.toLocaleString('en-IN')}</div></td>
                    <td>{o.customer?.name}<div className="a-muted">{o.customer?.phone} · {o.customer?.city}</div></td>
                    <td><b>{money(o.total)}</b></td>
                    <td>
                      {['paid', 'confirmed', 'in_production', 'dispatched', 'delivered'].includes(o.status) && (o.utr || o.payMode === 'upi')
                        ? <span className="a-tag a-tag--ok">Paid (UPI)</span>
                        : o.payMode === 'upi'
                          ? (o.utr ? <span className="a-tag a-tag--warn">UTR received – verify</span> : <span className="a-tag">UPI – not paid yet</span>)
                          : <span className="a-tag">Pay later</span>}
                      {priceCheck(o) != null && <div><span className="a-tag a-tag--bad" title="Total does not match current prices">⚠ check price</span></div>}
                    </td>
                    <td>
                      <select value={o.status} onChange={(e) => change(o, e.target.value)} aria-label="Status">
                        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </td>
                    <td><button className="a-btn a-btn--sm" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? 'Hide' : 'Details'}</button></td>
                  </tr>
                  {open === o.id && (
                    <tr className="a-detail"><td colSpan="6">
                      <div className="a-row a-wrap mb">
                        <a className="a-btn a-btn--sm a-btn--wa" target="_blank" rel="noopener" href={wa(o.customer?.phone, statusMsg(o))}>💬 Send “{o.status.replace('_', ' ')}” update</a>
                        <a className="a-btn a-btn--sm" href={`tel:+91${o.customer?.phone}`}>📞 Call</a>
                        <button className="a-btn a-btn--sm a-btn--primary" onClick={() => invoice(o)}>🧾 {o.invoiceNo ? `Invoice ${o.invoiceNo}` : 'Generate GST invoice'}</button>
                      </div>
                      <div className="a-grid2">
                        <div>
                          <h4>Items</h4>
                          {o.items?.map((l, i) => (
                            <div key={i} className="a-line">
                              <div className="a-row a-between">
                                <span>{l.name?.en || l.id} × {l.qty} @ {money(l.price)} {l.color && <span className="a-dot" style={{ background: l.color }} title={l.color} />} <span className="a-muted">GST {l.gstRate ?? 18}%</span></span>
                                <span>{money(l.amount)}</span>
                              </div>
                              <DesignThumbs design={l.design} />
                            </div>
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
                          {o.utr && (
                            <div className="a-note">
                              <b>UPI transaction ID (UTR): {o.utr}</b><br />
                              Check that {money(o.total)} with this UTR reached your bank / UPI app, then set the status to <b>paid</b>.
                            </div>
                          )}
                          {priceCheck(o) != null && (
                            <div className="a-note a-note--bad">⚠ Order total {money(o.total)} does not match today's prices ({money(priceCheck(o))}). Confirm the amount with the customer.</div>
                          )}
                          <h4>History</h4>
                          <ul className="a-hist">{o.history?.map((h, i) => <li key={i}>{h.status.replace('_', ' ')}: {new Date(h.at?._seconds ? h.at._seconds * 1000 : h.at?.seconds ? h.at.seconds * 1000 : h.at).toLocaleString('en-IN')} {h.note && `· ${h.note}`} {h.by && <span className="a-muted">· by {h.by}</span>}</li>)}</ul>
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
