import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { computeTotals, money, unitPrice } from '../lib/api'
import { usePageTitle } from '../lib/seo'
import { tr } from '../i18n'
import { SectionHead, Spinner } from '../components/ui'
import { asset } from '../lib/asset'

export function Summary({ lines, totals, lng }) {
  const { t } = useTranslation()
  return (
    <div className="summary glass">
      {lines && lines.map((l) => (
        <div key={l.key} className="summary__row"><span>{l.name} × {l.qty}</span><span>{money(l.amount)}</span></div>
      ))}
      <div className="summary__row"><span>{t('cart.subtotal')}</span><span>{money(totals.subtotal)}</span></div>
      <div className="summary__row"><span>{t('cart.gst')}</span><span>{money(totals.gst)}</span></div>
      <div className="summary__row summary__total"><span>{t('cart.total')}</span><span>{money(totals.total)}</span></div>
    </div>
  )
}

export default function Cart() {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const cart = useCart()
  const { byId, loading } = useCatalog()
  const nav = useNavigate()
  usePageTitle(t('cart.title'))

  if (loading) return <section className="sec page"><Spinner /></section>
  const items = cart.items.filter((it) => byId[it.id])
  const totals = computeTotals(items, byId)
  const invalid = items.some((it) => it.qty < (byId[it.id].minOrder || 1))

  return (
    <section className="sec page">
      <div className="wrap">
        <SectionHead title={t('cart.title')} />
        {items.length === 0 ? (
          <div className="empty glass">
            <p>{t('cart.empty')}</p>
            <Link to="/products" className="btn btn--primary mt">{t('cart.browse')}</Link>
          </div>
        ) : (
          <div className="split split--cart">
            <div className="cartlist">
              {items.map((it) => {
                const p = byId[it.id]
                const min = p.minOrder || 1
                return (
                  <div key={it.key} className="citem glass">
                    <img src={it.design?.mockup || asset(p.images?.[0])} alt="" />
                    <div className="citem__info">
                      <Link to={`/products/${p.id}`}><b>{tr(p.name, lng)}</b></Link>
                      <div className="muted small">
                        {money(unitPrice(p, it.qty))} {p.unit === 'sqft' ? t('products.per_sqft') : t('products.per_piece')}
                        {it.color && <> · <span className="dotc" style={{ background: it.color }} /></>}
                      </div>
                      {it.design && <div className="ctag">🎨 {t('custom.custom')}{it.design.text && `: “${it.design.text}”`}</div>}
                      {it.qty < min && <div className="warn small">{t('cart.min_warn', { n: min })}</div>}
                    </div>
                    <input className="citem__qty" type="number" min={min} value={it.qty} aria-label={t('products.qty')}
                      onChange={(e) => cart.setQty(it.key, parseInt(e.target.value || '1', 10))} />
                    <b className="citem__amt">{money(unitPrice(p, it.qty) * it.qty)}</b>
                    <button className="iconbtn" aria-label={t('cart.remove')} onClick={() => cart.remove(it.key)}>✕</button>
                  </div>
                )
              })}
            </div>
            <div>
              <Summary totals={totals} lng={lng} />
              <button className="btn btn--primary btn--lg btn--block mt" disabled={invalid} onClick={() => nav('/checkout')}>{t('cart.checkout')} →</button>
              <p className="muted small mt">{t('products.gst_note')}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
