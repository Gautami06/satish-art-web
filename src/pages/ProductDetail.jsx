import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { getProduct, money, unitPrice } from '../lib/api'
import { useCart } from '../context/CartContext'
import { waLink } from '../lib/firebase'
import { tr } from '../i18n'
import { Reveal, Spinner } from '../components/ui'
import { loadDesignImage } from '../three/textures'
import { usePageTitle } from '../lib/seo'
import { asset } from '../lib/asset'

const ProductViewer = lazy(() => import('../three/ProductViewer'))
const TEXT_COLORS = ['#FFFFFF', '#0A1A0F', '#F2BF3C', '#FF6B00', '#138808', '#1E40AF']

function Customizer({ model, value, onChange }) {
  const { t } = useTranslation()
  const pick = (field) => async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const { img, dataUrl } = await loadDesignImage(f, field === 'logo' ? 640 : 720)
      onChange({ ...value, [field]: img, [`${field}Data`]: dataUrl })
    } catch (err) { toast.error(err.message) }
  }
  const clear = (field) => onChange({ ...value, [field]: null, [`${field}Data`]: null })
  const wantsPhoto = ['banner', 'badge'].includes(model)

  return (
    <div className="custom glass">
      <div className="custom__head">
        <b>🎨 {t('custom.title')}</b>
        <span className="muted small">{t('custom.hint')}</span>
      </div>
      <div className="custom__grid">
        <div className="upl">
          {value.logoData ? (
            <div className="upl__prev"><img src={value.logoData} alt="" /><button type="button" onClick={() => clear('logo')} aria-label={t('custom.remove')}>✕</button></div>
          ) : (
            <label className="upl__btn">＋<span>{t('custom.logo')}</span><input type="file" accept="image/*" hidden onChange={pick('logo')} /></label>
          )}
        </div>
        {wantsPhoto && (
          <div className="upl">
            {value.photoData ? (
              <div className="upl__prev"><img src={value.photoData} alt="" /><button type="button" onClick={() => clear('photo')} aria-label={t('custom.remove')}>✕</button></div>
            ) : (
              <label className="upl__btn">＋<span>{t('custom.photo')}</span><input type="file" accept="image/*" hidden onChange={pick('photo')} /></label>
            )}
          </div>
        )}
        <div className="custom__fields">
          <input maxLength={40} value={value.text} onChange={(e) => onChange({ ...value, text: e.target.value })} placeholder={model === 'banner' ? t('custom.name') : t('custom.slogan')} aria-label={t('custom.slogan')} />
          {model === 'banner' && (
            <input maxLength={50} value={value.sub} onChange={(e) => onChange({ ...value, sub: e.target.value })} placeholder={t('custom.tagline')} aria-label={t('custom.tagline')} />
          )}
          <div className="row gap">
            <span className="muted small">{t('custom.text_color')}</span>
            <div className="swatches swatches--sm">
              {TEXT_COLORS.map((c) => (
                <button key={c} type="button" aria-label={c} className={value.textColor === c ? 'on' : ''} style={{ background: c }} onClick={() => onChange({ ...value, textColor: value.textColor === c ? '' : c })} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const EMPTY_DESIGN = { logo: null, logoData: null, photo: null, photoData: null, text: '', sub: '', textColor: '' }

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
  const [design, setDesign] = useState(EMPTY_DESIGN)
  const [ver, setVer] = useState(0)
  const capture = useRef(null)

  useEffect(() => {
    getProduct(id).then((x) => {
      setP(x)
      if (x) { setColor(x.colors?.[0] || '#FF6B00'); setQty(x.minOrder || 1) }
    }).catch(() => setP(null))
  }, [id])
  usePageTitle(p ? tr(p.name, lng) : null)

  const deferred = useDeferredValue(design)
  useEffect(() => { setVer((v) => v + 1) }, [deferred])
  const hasDesign = !!(design.logoData || design.photoData || design.text.trim() || design.sub.trim())
  // A new object (with a fresh cache key) whenever the design changes → textures regenerate.
  const design3d = useMemo(() => (hasDesign ? { ...deferred, key: `d${ver}` } : null), [deferred, ver, hasDesign])

  if (p === undefined) return <section className="sec page"><Spinner /></section>
  if (!p) return <section className="sec page wrap"><p>{t('products.not_found')}</p><Link to="/products" className="btn btn--ghost mt">{t('products.all')}</Link></section>

  const name = tr(p.name, lng)
  const min = p.minOrder || 1
  const unitLabel = p.unit === 'sqft' ? t('products.per_sqft') : t('products.per_piece')
  const price = unitPrice(p, qty)
  const tiers = [{ min, price: Number(p.price) }, ...(p.tiers || []).filter((x) => x.min > min).sort((a, b) => a.min - b.min)]
  const outOfStock = typeof p.stock === 'number' && p.stock < min

  const add = () => {
    if (qty < min) return toast.error(t('cart.min_warn', { n: min }))
    if (typeof p.stock === 'number' && qty > p.stock) return toast.error(t('products.stock_left', { n: p.stock }))
    let saved = null
    if (hasDesign) {
      if (view !== '3d') setView('3d')
      saved = {
        text: design.text.trim(), sub: design.sub.trim(), textColor: design.textColor,
        logo: design.logoData, photo: design.photoData,
        mockup: view === '3d' && capture.current ? capture.current() : null,
      }
    }
    cart.add(p, qty, color, saved)
    toast.success(hasDesign ? t('custom.saved') : t('products.added'))
  }

  return (
    <section className="sec page">
      <div className="wrap">
        <Link to="/products" className="back">← {t('products.all')}</Link>
        <div className="pd">
          <div className="pd__left">
            <Reveal className="pd__media glass">
              <div className="seg">
                <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>{t('products.preview3d')}</button>
                <button className={view === 'photo' ? 'on' : ''} onClick={() => setView('photo')} aria-label="Photos">📷</button>
              </div>
              {view === '3d' ? (
                <div className="pd__canvas">
                  <Suspense fallback={<Spinner />}><ProductViewer model={p.model} color={color} design={design3d} captureRef={capture} /></Suspense>
                  <span className="hint">⟲ {t('products.drag')}</span>
                </div>
              ) : (
                <div className="pd__photos">
                  <img src={asset(p.images?.[img])} alt={name} />
                  {p.images?.length > 1 && (
                    <div className="thumbs">
                      {p.images.map((u, i) => (
                        <button key={u} className={i === img ? 'on' : ''} onClick={() => setImg(i)}><img src={asset(u)} alt="" /></button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Reveal>
            <Reveal delay={0.05}><Customizer model={p.model} value={design} onChange={(d) => { setDesign(d); setView('3d') }} /></Reveal>
          </div>

          <Reveal delay={0.1} className="pd__info">
            <h1 className="h2">{name}</h1>
            <div className="price price--lg">{money(price)} <small>{unitLabel}</small></div>
            <p className="lead">{tr(p.desc, lng)}</p>

            {tiers.length > 1 && (
              <div className="tiers">
                <span className="muted small">{t('products.bulk')}</span>
                <div className="tiers__row">
                  {tiers.map((x) => (
                    <button type="button" key={x.min} className={`tier ${price === x.price && qty >= x.min ? 'on' : ''}`} onClick={() => setQty(Math.max(qty, x.min))}>
                      <b>{money(x.price)}</b><span>{x.min.toLocaleString('en-IN')}+</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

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
                <button type="button" aria-label="−" onClick={() => setQty((q) => Math.max(min, q - (min >= 100 ? 50 : 1)))}>−</button>
                <input id="qty" type="number" inputMode="numeric" min={min} value={qty} onChange={(e) => setQty(Math.max(0, parseInt(e.target.value || '0', 10)))} />
                <button type="button" aria-label="+" onClick={() => setQty((q) => q + (min >= 100 ? 50 : 1))}>+</button>
              </div>
              <div className="muted small mt-sm">= {money(price * qty)} + GST {p.gstRate != null && `(${p.gstRate}%)`}</div>
              {typeof p.stock === 'number' && p.stock < (p.lowStockAt || 100) && p.stock > 0 && <div className="warn small mt-sm">{t('products.stock_left', { n: p.stock })}</div>}
            </div>

            <div className="row gap wrapflex">
              <button className="btn btn--primary btn--lg" onClick={add} disabled={outOfStock}>{outOfStock ? t('products.out') : hasDesign ? t('custom.add') : t('products.add')}</button>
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
