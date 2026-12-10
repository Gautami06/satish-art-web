import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { tr } from '../i18n'
import { money } from '../lib/api'
import { asset } from '../lib/asset'

export function Reveal({ children, delay = 0, y = 32, className, as = 'div' }) {
  const M = motion[as]
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </M>
  )
}

export function SectionHead({ tag, title, sub, center }) {
  return (
    <Reveal className={`shead ${center ? 'shead--c' : ''}`}>
      {tag && <span className="tag">{tag}</span>}
      <h2 className="h2">{title}</h2>
      <div className="rule" />
      {sub && <p className="lead">{sub}</p>}
    </Reveal>
  )
}

export function ProductCard({ p, i = 0 }) {
  const { t, i18n } = useTranslation()
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    e.currentTarget.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translateY(-6px)`
    e.currentTarget.style.setProperty('--gx', `${(x + 0.5) * 100}%`)
    e.currentTarget.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
  }
  const onLeave = (e) => { e.currentTarget.style.transform = '' }
  return (
    <Reveal delay={(i % 4) * 0.08}>
      <Link to={`/products/${p.id}`} className="pcard glass" onMouseMove={onMove} onMouseLeave={onLeave}>
        <div className="pcard__img">
          <img src={asset(p.images?.[0])} alt={tr(p.name, i18n.language)} loading="lazy" decoding="async" />
          <span className="pcard__badge">3D</span>
        </div>
        <div className="pcard__body">
          <h3>{tr(p.name, i18n.language)}</h3>
          <p>{tr(p.desc, i18n.language)}</p>
          <div className="pcard__foot">
            <span className="price">{money(p.price)}<small> {p.unit === 'sqft' ? t('products.per_sqft') : t('products.per_piece')}</small></span>
            <span className="muted small">{t('products.min')}: {p.minOrder}</span>
          </div>
        </div>
      </Link>
    </Reveal>
  )
}

export function Spinner() {
  return <div className="spinner" role="status" aria-label="loading" />
}

export function StatusPill({ status }) {
  const { t } = useTranslation()
  return <span className={`pill pill--${status}`}>{t(`status.${status}`)}</span>
}
