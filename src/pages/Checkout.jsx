import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { computeTotals, placeOrder, submitUtr, getPublicSettings, money } from '../lib/api'
import { waLink } from '../lib/firebase'
import { tr } from '../i18n'
import { SectionHead, Spinner } from '../components/ui'
import { Summary } from './Cart'
import { usePageTitle } from '../lib/seo'

async function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const { default: confetti } = await import('canvas-confetti')
  const colors = ['#C9A24A', '#E9D29A', '#FFFFFF', '#7A1F30']
  confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors })
  setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 }, colors }), 250)
  setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 }, colors }), 400)
}

const isMobile = () => /Android|iPhone|iPad/i.test(navigator.userAgent)

/** Direct UPI payment: QR code + "open UPI app" link. 0% fees — money goes straight to the shop's UPI ID. */
function UpiPay({ order, upi }) {
  const { t } = useTranslation()
  const [qr, setQr] = useState('')
  const [utr, setUtr] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const link = `upi://pay?pa=${encodeURIComponent(upi.upiId)}&pn=${encodeURIComponent(upi.payeeName || 'Satish Art')}&am=${order.total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(order.orderNo)}`

  useEffect(() => {
    import('qrcode').then(({ default: QR }) => QR.toDataURL(link, { width: 280, margin: 1, color: { dark: '#111318', light: '#ffffff' } })).then(setQr).catch(() => {})
  }, [link])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await submitUtr({ orderNo: order.orderNo, phone: order.phone, utr })
      setSent(true)
      toast.success(t('checkout.utr_done'))
    } catch (err) {
      toast.error(err.message === 'invalid' ? t('checkout.utr_hint') : t('checkout.utr_error'))
    } finally { setBusy(false) }
  }

  return (
    <div className="upi glass">
      <h3 className="h4">💳 {t('checkout.upi_title')}</h3>
      <div className="upi__amt">{money(order.total)}</div>
      <div className="upi__grid">
        {qr && <img className="upi__qr" src={qr} alt="UPI QR code" width="220" height="220" />}
        <div className="upi__side">
          <p className="muted small">{t('checkout.upi_scan')}</p>
          {isMobile() && <a className="btn btn--primary btn--block" href={link}>📱 {t('checkout.upi_open')}</a>}
          <div className="upi__id">
            <span className="muted small">{t('checkout.upi_id')}</span>
            <b>{upi.upiId}</b>
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => navigator.clipboard?.writeText(upi.upiId).then(() => toast.success('✓'))}>Copy</button>
          </div>
        </div>
      </div>
      {sent ? (
        <p className="ok mt">✅ {t('checkout.utr_done')}</p>
      ) : (
        <form className="upi__utr" onSubmit={submit}>
          <label className="fl"><span>{t('checkout.utr_label')}</span>
            <input value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 434512345678" inputMode="text" autoComplete="off" />
          </label>
          <button className="btn btn--primary" disabled={busy || utr.trim().length < 6}>{busy ? '…' : t('checkout.utr_submit')}</button>
          <p className="muted small">{t('checkout.utr_hint')}</p>
        </form>
      )}
    </div>
  )
}

export default function Checkout() {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const cart = useCart()
  const { byId, loading } = useCatalog()
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '', city: '', pincode: '', gstin: '', notes: '' })
  const [payMode, setPayMode] = useState('upi')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null) // { orderNo, total, phone, payMode, summary }
  const [upi, setUpi] = useState(null)
  usePageTitle(t('checkout.title'))
  useEffect(() => { getPublicSettings().then(setUpi).catch(() => setUpi({ upiId: '' })) }, [])
  useEffect(() => { if (done) celebrate() }, [done])

  if (loading || !upi) return <section className="sec page"><Spinner /></section>
  const items = cart.items.filter((it) => byId[it.id])
  if (!done && items.length === 0) return <Navigate to="/cart" replace />

  const upiReady = !!upi.upiId
  const mode = upiReady ? payMode : 'later'
  const totals = computeTotals(items, byId)
  const lines = totals.lines.map((l, i) => ({ ...l, key: items[i].key, name: tr(byId[l.id].name, lng) }))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const phone = f.phone.replace(/\D/g, '').slice(-10)
    if (f.name.trim().length < 2 || phone.length !== 10 || f.address.trim().length < 5 || !/^\d{6}$/.test(f.pincode.trim())) {
      return toast.error(t('checkout.invalid'))
    }
    setBusy(true)
    try {
      const customer = {
        name: f.name.trim().slice(0, 80), phone, email: f.email.trim().slice(0, 120), address: f.address.trim().slice(0, 400),
        city: f.city.trim().slice(0, 80), pincode: f.pincode.trim(), gstin: f.gstin.trim().toUpperCase().slice(0, 15),
      }
      const res = await placeOrder({
        items: items.map(({ id, qty, color, design }) => ({ id, qty, color, design: design || null })),
        customer, notes: f.notes.trim().slice(0, 1500), payMode: mode, lang: i18n.language,
      })
      const summary = lines.map((l) => `• ${l.name} × ${l.qty} = ${money(l.amount)}`).join('\n')
      cart.clear()
      setDone({ orderNo: res.orderNo, total: res.total, phone, payMode: mode, summary, name: customer.name })
    } catch (err) {
      console.error(err)
      toast.error(err?.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    const waMsg = `Namaskar Satish Art! I placed order ${done.orderNo}\n${done.summary}\nTotal: ${money(done.total)}\nName: ${done.name}, ${done.phone}`
    return (
      <section className="sec page">
        <div className="wrap narrow">
          <div className="done glass">
            <div className="done__ic">✅</div>
            <h1 className="h2">{t('checkout.success_title')}</h1>
            <p className="lead">{done.payMode === 'upi' ? t('checkout.success_upi') : t('checkout.success_placed')}</p>
            <div className="orderno"><span>{t('checkout.order_no')}</span><b>{done.orderNo}</b></div>
            <div className="row gap center-x wrapflex mt">
              <a className="btn btn--ghost" href={waLink(waMsg)} target="_blank" rel="noopener">💬 {t('checkout.wa_send')}</a>
              <Link to={`/track?o=${done.orderNo}`} className="btn btn--primary">{t('checkout.track_it')} →</Link>
            </div>
          </div>
          {done.payMode === 'upi' && <UpiPay order={done} upi={upi} />}
        </div>
      </section>
    )
  }

  return (
    <section className="sec page">
      <div className="wrap">
        <SectionHead title={t('checkout.title')} />
        <form className="split split--cart" onSubmit={submit} noValidate>
          <div className="glass form">
            <h3 className="h4">{t('checkout.details')}</h3>
            <div className="grid2">
              <label className="fl"><span>{t('checkout.name')} *</span><input required autoComplete="name" value={f.name} onChange={set('name')} /></label>
              <label className="fl"><span>{t('checkout.phone')} *</span><input required inputMode="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} placeholder="98XXXXXXXX" /></label>
              <label className="fl"><span>{t('checkout.email')}</span><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></label>
              <label className="fl"><span>{t('checkout.gstin')}</span><input value={f.gstin} onChange={set('gstin')} maxLength={15} /></label>
            </div>
            <label className="fl"><span>{t('checkout.address')} *</span><textarea rows="2" required autoComplete="street-address" value={f.address} onChange={set('address')} /></label>
            <div className="grid2">
              <label className="fl"><span>{t('checkout.city')}</span><input autoComplete="address-level2" value={f.city} onChange={set('city')} /></label>
              <label className="fl"><span>{t('checkout.pincode')} *</span><input required inputMode="numeric" maxLength={6} autoComplete="postal-code" value={f.pincode} onChange={set('pincode')} /></label>
            </div>
            <label className="fl"><span>{t('checkout.notes')}</span><textarea rows="3" value={f.notes} onChange={set('notes')} /></label>

            <h3 className="h4 mt">{t('checkout.pay_mode')}</h3>
            <div className="paymodes">
              {[['upi', '📱'], ['later', '📞']].filter(([m]) => m !== 'upi' || upiReady).map(([m, ic]) => (
                <label key={m} className={`paymode ${mode === m ? 'on' : ''}`}>
                  <input type="radio" name="pm" value={m} checked={mode === m} onChange={() => setPayMode(m)} />
                  <span className="paymode__ic">{ic}</span>
                  <span><b>{t(m === 'upi' ? 'checkout.pay_upi' : 'checkout.pay_later')}</b><small>{t(m === 'upi' ? 'checkout.pay_upi_d' : 'checkout.pay_later_d')}</small></span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <h3 className="h4">{t('checkout.summary')}</h3>
            <Summary lines={lines} totals={totals} lng={lng} />
            <button className="btn btn--primary btn--lg btn--block mt" disabled={busy}>
              {busy ? t('checkout.placing') : `${t('checkout.place')} · ${money(totals.total)}`}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
