import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getSettings, saveSettings } from '../lib/api'

const FIELDS = [
  ['legalName', 'Business / legal name'], ['gstin', 'GSTIN'], ['address', 'Address (printed on invoices)', 'textarea'],
  ['state', 'State'], ['stateCode', 'State code (Maharashtra = 27)'], ['phone', 'Phone'], ['email', 'Email'],
  ['upi', 'UPI ID — customers pay to this at checkout (e.g. satishart@okaxis)'], ['bank', 'Bank details (A/c no, IFSC, bank)', 'textarea'], ['invoicePrefix', 'Invoice number prefix'],
  ['terms', 'Invoice terms & conditions', 'textarea'],
]

export default function AdminSettings() {
  const [s, setS] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { getSettings().then(setS).catch(() => toast.error('Could not load settings')) }, [])
  if (!s) return <p>Loading…</p>

  const save = async (e) => {
    e.preventDefault()
    if (s.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(s.gstin.toUpperCase())) return toast.error('GSTIN format looks wrong (15 characters)')
    setBusy(true)
    try { await saveSettings({ ...s, gstin: (s.gstin || '').toUpperCase() }); toast.success('Settings saved') } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <h1 className="a-h1">Settings</h1>
      <form className="a-card a-form" onSubmit={save}>
        <p className="a-muted">Used on GST invoices. Invoice numbers run in sequence for each financial year (April to March), e.g. {s.invoicePrefix || 'SA'}/2026-27/0001.</p>
        <div className="a-grid2">
          {FIELDS.map(([k, label, type]) => (
            <label key={k}>{label}
              {type === 'textarea'
                ? <textarea rows="2" value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
                : <input value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} />}
            </label>
          ))}
        </div>
        <div className="a-row a-end mt"><button className="a-btn a-btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
      </form>
      <div className="a-card mt">
        <h3>New order alerts (free)</h3>
        <ul className="a-list">
          <li>Keep this admin panel open on your phone or laptop. Each new order shows a pop-up and a notification. Allow notifications when your browser asks.</li>
          <li>After ordering, customers also get a <b>“Send order on WhatsApp”</b> button, so the order details reach your WhatsApp as well.</li>
          <li>To message a customer, open the order, choose the new status, and tap the WhatsApp button. The message is already written in the customer's language.</li>
        </ul>
      </div>
    </>
  )
}
