import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { computeTotals, placeOrder, verifyPayment, money } from '../lib/api'
import { isDemo } from '../lib/firebase'
import { tr } from '../i18n'
import { SectionHead, Spinner } from '../components/ui'
import { Summary } from './Cart'
import { usePageTitle } from '../lib/seo'
import { siteUrl } from '../lib/asset'

async function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const { default: confetti } = await import('canvas-confetti')
  const colors = ['#FF6B00', '#F2BF3C', '#FFFFFF', '#138808']
  confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors })
  setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 }, colors }), 250)
  setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 }, colors }), 400)
}

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

export default function Checkout() {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const cart = useCart()
  const { byId, loading } = useCatalog()
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '', city: '', pincode: '', gstin: '', notes: '' })
  const [payMode, setPayMode] = useState('online')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null) // { orderNo, paid, failed }
  usePageTitle(t('checkout.title'))
  useEffect(() => { if (done && !done.failed) celebrate() }, [done])

  if (loading) return <section className="sec page"><Spinner /></section>
  const items = cart.items.filter((it) => byId[it.id])
  if (!done && items.length === 0) return <Navigate to="/cart" replace />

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
      const customer = { ...f, phone, name: f.name.trim(), pincode: f.pincode.trim() }
      const notes = customer.notes
      delete customer.notes
      const res = await placeOrder({
        items: items.map(({ id, qty, color, design }) => ({ id, qty, color, design: design || null })),
        customer, notes, payMode, lang: i18n.language,
      })

      if (payMode !== 'online') {
        cart.clear()
        setDone({ orderNo: res.orderNo, paid: false })
        return
      }

      if (res.razorpay?.demo || isDemo) {
        toast(t('checkout.demo_pay'), { icon: 'ℹ️' })
        await verifyPayment({ orderId: res.orderId })
        cart.clear()
        setDone({ orderNo: res.orderNo, paid: true })
        return
      }

      if (!(await loadRazorpay())) throw new Error('Could not load payment gateway. Check your connection.')
      await new Promise((resolve) => {
        const rzp = new window.Razorpay({
          key: res.razorpay.keyId,
          amount: res.razorpay.amount,
          currency: 'INR',
          order_id: res.razorpay.orderId,
          name: 'Satish Art',
          description: `Order ${res.orderNo}`,
          image: siteUrl('img/logo.jpg'),
          prefill: { name: customer.name, contact: '+91' + phone, email: customer.email || undefined },
          notes: { orderNo: res.orderNo },
          theme: { color: '#FF6B00' },
          handler: async (r) => {
            try {
              await verifyPayment({
                orderId: res.orderId,
                razorpay_order_id: r.razorpay_order_id,
                razorpay_payment_id: r.razorpay_payment_id,
                razorpay_signature: r.razorpay_signature,
              })
              cart.clear()
              setDone({ orderNo: res.orderNo, paid: true })
            } catch {
              setDone({ orderNo: res.orderNo, failed: true })
            }
            resolve()
          },
          modal: { ondismiss: () => { cart.clear(); setDone({ orderNo: res.orderNo, failed: true }); resolve() } },
        })
        rzp.on('payment.failed', () => { /* user can retry inside the modal */ })
        rzp.open()
      })
    } catch (err) {
      console.error(err)
      toast.error(err?.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <section className="sec page">
        <div className="wrap narrow">
          <div className="done glass">
            <div className="done__ic">{done.failed ? '⏳' : '✅'}</div>
            <h1 className="h2">{t('checkout.success_title')}</h1>
            <p className="lead">{done.failed ? t('checkout.pay_failed') : done.paid ? t('checkout.success_paid') : t('checkout.success_placed')}</p>
            <div className="orderno"><span>{t('checkout.order_no')}</span><b>{done.orderNo}</b></div>
            <Link to={`/track?o=${done.orderNo}`} className="btn btn--primary mt">{t('checkout.track_it')} →</Link>
          </div>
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
              {[['online', '💳'], ['later', '📞']].map(([m, ic]) => (
                <label key={m} className={`paymode ${payMode === m ? 'on' : ''}`}>
                  <input type="radio" name="pm" value={m} checked={payMode === m} onChange={() => setPayMode(m)} />
                  <span className="paymode__ic">{ic}</span>
                  <span><b>{t(m === 'online' ? 'checkout.pay_online' : 'checkout.pay_later')}</b><small>{t(m === 'online' ? 'checkout.pay_online_d' : 'checkout.pay_later_d')}</small></span>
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
