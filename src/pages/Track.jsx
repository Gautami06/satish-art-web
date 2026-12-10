import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '../lib/seo'
import { trackOrder, money } from '../lib/api'
import { tr } from '../i18n'
import { SectionHead, StatusPill } from '../components/ui'

const FLOW = ['placed', 'paid', 'confirmed', 'in_production', 'dispatched', 'delivered']

export default function Track() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('track.title'))
  const [sp] = useSearchParams()
  const [no, setNo] = useState(sp.get('o') || '')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(undefined)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try { setRes(await trackOrder({ orderNo: no, phone })) } catch { setRes(null) } finally { setBusy(false) }
  }

  const reached = res ? new Set(res.history?.map((h) => h.status)) : new Set()
  const fmt = (d) => (d ? new Date(d._seconds ? d._seconds * 1000 : d).toLocaleString(i18n.language === 'en' ? 'en-IN' : `${i18n.language}-IN`) : '')

  return (
    <section className="sec page">
      <div className="wrap narrow">
        <SectionHead title={t('track.title')} sub={t('track.sub')} />
        <form className="glass form row gap wrapflex" onSubmit={submit}>
          <input className="grow" required value={no} onChange={(e) => setNo(e.target.value)} placeholder={t('track.order_no')} aria-label={t('track.order_no')} />
          <input className="grow" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('track.phone')} aria-label={t('track.phone')} />
          <button className="btn btn--primary" disabled={busy}>{busy ? '…' : t('track.btn')}</button>
        </form>

        {res === null && <p className="warn mt">{t('track.not_found')}</p>}
        {res && (
          <div className="glass track mt">
            <div className="row between wrapflex">
              <div><span className="muted small">{t('checkout.order_no')}</span><h3 className="h4">{res.orderNo}</h3></div>
              <StatusPill status={res.status} />
            </div>
            {res.status === 'pending_payment' && res.utrSubmitted && <p className="ok small mt">✅ {t('track.utr_pending')}</p>}
            {res.status !== 'cancelled' && (
              <ol className="timeline">
                {FLOW.map((s) => (
                  <li key={s} className={reached.has(s) || FLOW.indexOf(s) <= FLOW.indexOf(res.status) ? 'on' : ''}>
                    <span className="timeline__dot" />{t(`status.${s}`)}
                  </li>
                ))}
              </ol>
            )}
            <div className="summary mt">
              {res.items?.map((l, i) => (
                <div key={i} className="summary__row"><span>{tr(l.name, i18n.language)} × {l.qty}</span><span>{money(l.amount)}</span></div>
              ))}
              <div className="summary__row summary__total"><span>{t('cart.total')}</span><span>{money(res.total)}</span></div>
            </div>
            <p className="muted small mt">{t('track.placed_on')}: {fmt(res.createdAt)}</p>
          </div>
        )}
      </div>
    </section>
  )
}
