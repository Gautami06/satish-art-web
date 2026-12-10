import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { getProduct, money } from '../lib/api'
import { useCart } from '../context/CartContext'
import { waLink } from '../lib/firebase'
import { tr } from '../i18n'
import { Reveal, Spinner } from '../components/ui'

const ProductViewer = lazy(() => import('../three/ProductViewer'))

export default function ProductDetail() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const cart = useCart()
  const [p, setP] = useState(undefined)
  const [color, setColor] = useState('')
  const [qty, setQty] = useState(0)
  const [view, setView] = useState('3d')
  const [img, setImg] = useState(0)

  useEffect(() => {
    getProduct(id).then((x) => {
      setP(x)
      if (x) { setColor(x.colors?.[0] || '#FF6B00'); setQty(x.minOrder || 1) }
    }).catch(() => setP(null))
  }, [id])

  if (p === undefined) return <section className="sec page"><Spinner /></section>
  if (!p) return <section className="sec page wrap"><p>{t('products.not_found')}</p><Link to="/products" className="btn btn--ghost mt">{t('products.all')}</Link></section>

  const name = tr(p.name, lng)
  const min = p.minOrder || 1
  const unitLabel = p.unit === 'sqft' ? t('products.per_sqft') : t('products.per_piece')
  const add = () => {
    if (qty < min) return toast.error(t('cart.min_warn', { n: min }))
    cart.add(p, qty, color)
    toast.success(t('products.added'))
  }

  return (
    <section className="sec page">
      <div className="wrap">
        <Link to="/products" className="back">← {t('products.all')}</Link>
        <div className="pd">
          <Reveal className="pd__media glass">
            <div className="seg">
              <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>{t('products.preview3d')}</button>
              <button className={view === 'photo' ? 'on' : ''} onClick={() => setView('photo')}>📷</button>
            </div>
            {view === '3d' ? (
              <div className="pd__canvas">
                <Suspense fallback={<Spinner />}><ProductViewer model={p.model} color={color} /></Suspense>
                <span className="hint">⟲ {t('products.drag')}</span>
              </div>
            ) : (
              <div className="pd__photos">
                <img src={p.images?.[img]} alt={name} />
                {p.images?.length > 1 && (
                  <div className="thumbs">
                    {p.images.map((u, i) => (
                      <button key={u} className={i === img ? 'on' : ''} onClick={() => setImg(i)}><img src={u} alt="" /></button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Reveal>

          <Reveal delay={0.1} className="pd__info">
            <h1 className="h2">{name}</h1>
            <div className="price price--lg">{money(p.price)} <small>{unitLabel}</small></div>
            <p className="lead">{tr(p.desc, lng)}</p>

            {p.colors?.length > 0 && (
              <div className="field">
                <label>{t('products.color')}</label>
                <div className="swatches">
                  {p.colors.map((c) => (
                    <button key={c} type="button" aria-label={c} className={c === color ? 'on' : ''} style={{ background: c }} onClick={() => setColor(c)} />
                  ))}
                </div>
              </div>
            )}

            <div className="field">
              <label htmlFor="qty">{t('products.qty')} <span className="muted small">({t('products.min')}: {min})</span></label>
              <div className="qty">
                <button type="button" onClick={() => setQty((q) => Math.max(min, q - (min >= 100 ? 50 : 1)))}>−</button>
                <input id="qty" type="number" inputMode="numeric" min={min} value={qty} onChange={(e) => setQty(Math.max(0, parseInt(e.target.value || '0', 10)))} />
                <button type="button" onClick={() => setQty((q) => q + (min >= 100 ? 50 : 1))}>+</button>
              </div>
              <div className="muted small mt-sm">= {money(p.price * qty)} + GST</div>
            </div>

            <div className="row gap">
              <button className="btn btn--primary btn--lg" onClick={add}>{t('products.add')}</button>
              <a className="btn btn--ghost btn--lg" target="_blank" rel="noopener" href={waLink(`Hello Satish Art! I am interested in ${p.name.en} — qty ${qty}. Please share details.`)}>💬 {t('products.ask')}</a>
            </div>

            <h3 className="h4 mt-lg">{t('products.specs')}</h3>
            <dl className="specs">
              {['material', 'print', 'sizes', 'delivery'].map((k) => p.specs?.[k] && (
                <div key={k}><dt>{t(`products.${k}`)}</dt><dd>{p.specs[k]}</dd></div>
              ))}
            </dl>
            <p className="muted small">{t('products.gst_note')}</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
