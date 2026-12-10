import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listEnquiries, updateEnquiry, ENQUIRY_STATUSES } from '../lib/api'

const wa = (phone, msg) => `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`

export default function AdminEnquiries() {
  const [items, setItems] = useState(null)
  const [filter, setFilter] = useState('all')
  useEffect(() => { listEnquiries().then(setItems).catch((e) => { console.error(e); toast.error('Could not load enquiries') }) }, [])

  const setStatus = async (e, status) => {
    await updateEnquiry(e.id, { status })
    setItems((xs) => xs.map((x) => (x.id === e.id ? { ...x, status } : x)))
  }
  const shown = (items || []).filter((e) => filter === 'all' || e.status === filter)

  return (
    <>
      <div className="a-row a-between a-wrap">
        <h1 className="a-h1">Enquiries</h1>
        <div className="a-seg">{['all', ...ENQUIRY_STATUSES].map((s) => <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s}</button>)}</div>
      </div>
      {!items ? <p>Loading…</p> : shown.length === 0 ? <p className="a-muted">No enquiries.</p> : (
        <div className="a-cards">
          {shown.map((e) => (
            <div key={e.id} className="a-card">
              <div className="a-row a-between">
                <div><b>{e.name}</b> <span className="a-muted">· {e.createdAt ? e.createdAt.toLocaleString('en-IN') : ''} · {e.lang}</span></div>
                <select value={e.status} onChange={(ev) => setStatus(e, ev.target.value)}>{ENQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              </div>
              <div className="a-muted">{e.product || 'Any product'} {e.quantity && `· Qty: ${e.quantity}`} {e.email && `· ${e.email}`}</div>
              {e.message && <p className="a-msg">{e.message}</p>}
              <div className="a-row">
                <a className="a-btn a-btn--sm" href={`tel:+91${e.phone}`}>📞 {e.phone}</a>
                <a className="a-btn a-btn--sm a-btn--wa" target="_blank" rel="noopener" href={wa(e.phone, `Namaskar ${e.name}, this is Satish Art regarding your enquiry${e.product ? ' for ' + e.product : ''}.`)}>💬 WhatsApp</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
