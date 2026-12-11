import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import Lenis from 'lenis'
import { LANGS } from '../i18n'
import Intro from './Intro'
import { useCart } from '../context/CartContext'
import { BUSINESS, waLink, isDemo } from '../lib/firebase'
import { asset } from '../lib/asset'

const BackgroundScene = lazy(() => import('../three/BackgroundScene'))

function webglOK() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch { return false }
}

export default function Layout() {
  const { t, i18n } = useTranslation()
  const { count } = useCart()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [pastHero, setPastHero] = useState(false)
  const [gl] = useState(webglOK)
  const [installEvt, setInstallEvt] = useState(null)
  useEffect(() => {
    const on = (e) => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])
  const install = async () => { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); setInstallEvt(null) }

  // Smooth scrolling (disabled for reduced-motion users)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
    let id
    const raf = (time) => { lenis.raf(time); id = requestAnimationFrame(raf) }
    id = requestAnimationFrame(raf)
    window.__lenis = lenis
    return () => { cancelAnimationFrame(id); lenis.destroy(); window.__lenis = null }
  }, [])

  useEffect(() => {
    setOpen(false)
    if (loc.hash) {
      const el = document.querySelector(loc.hash)
      if (el) { setTimeout(() => (window.__lenis ? window.__lenis.scrollTo(el, { offset: -80 }) : el.scrollIntoView()), 50); return }
    }
    window.__lenis ? window.__lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)
  }, [loc.pathname, loc.hash])

  useEffect(() => {
    const on = () => { setScrolled(scrollY > 40); setPastHero(scrollY > innerHeight * 0.75) }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])

  const links = [
    ['/', t('nav.home')], ['/products', t('nav.products')], ['/gallery', t('nav.gallery')],
    ['/track', t('nav.track')], ['/contact', t('nav.contact')],
  ]

  return (
    <>
      {gl ? (
        <Suspense fallback={null}><BackgroundScene dim={loc.pathname !== '/' ? 'strong' : pastHero ? 'soft' : ''} /></Suspense>
      ) : (
        <div className="bg3d bg3d--fallback" aria-hidden="true" style={{ backgroundImage: `url(${asset('/img/hero-bg.webp')})` }} />
      )}
      <div className="grain" aria-hidden="true" />
      <Intro />

      {isDemo && <div className="demo-bar">{t('common.demo')}</div>}

      <header className={`nav ${scrolled ? 'nav--solid' : ''} ${isDemo ? 'nav--demo' : ''}`}>
        <Link to="/" className="brand" aria-label="Satish Art home">
          <img src={asset('/img/logo.webp')} alt="" width="44" height="44" />
          <span><b>Satish Art</b><small>Since {BUSINESS.since}</small></span>
        </Link>
        <nav id="mainnav" className={`nav__links ${open ? 'open' : ''}`} aria-label="Main">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
          ))}
          <Link to="/admin" className="nav__staff">🔐 {t('common.staff_login')}</Link>
          <div className="lang" role="group" aria-label={t('common.lang')}>
            {LANGS.map((l) => (
              <button key={l.code} type="button" className={i18n.language === l.code ? 'on' : ''} onClick={() => i18n.changeLanguage(l.code)}>{l.label}</button>
            ))}
          </div>
        </nav>
        <div className="nav__right">
          <Link to="/cart" className="cartbtn" aria-label={t('nav.cart')}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6h15l-1.5 9h-12z" /><path d="M6 6 5 2H2" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /></svg>
            {count > 0 && <span className="cartbtn__n">{count}</span>}
          </Link>
          <Link to="/admin" className="cartbtn" aria-label={t('common.staff_login')} title={t('common.staff_login')}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
          </Link>
          <Link to="/contact" className="btn btn--sm btn--primary hide-sm">{t('nav.quote')}</Link>
          <button className="burger" type="button" aria-label="Menu" aria-expanded={open} aria-controls="mainnav" onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
        </div>
      </header>

      <motion.main
        key={loc.pathname}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense fallback={<div className="sec page"><div className="spinner" /></div>}><Outlet /></Suspense>
      </motion.main>

      <footer className="footer">
        <div className="wrap footer__grid">
          <div>
            <div className="brand brand--lg"><img src={asset('/img/logo.webp')} alt="" width="52" height="52" /><span><b>Satish <em>Art</em></b></span></div>
            <p className="muted">{t('footer.desc')}</p>
          </div>
          <div>
            <h5>{t('footer.quick')}</h5>
            {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            <Link to="/cart">{t('nav.cart')}</Link>
          </div>
          <div>
            <h5>{t('footer.contact')}</h5>
            <a href={`tel:+${BUSINESS.phone}`}>📞 {BUSINESS.phoneDisplay}</a>
            <a href={`mailto:${BUSINESS.email}`}>✉️ {BUSINESS.email}</a>
            <a href={waLink('Hello Satish Art!')} target="_blank" rel="noopener">💬 WhatsApp</a>
            <a href={BUSINESS.mapsUrl} target="_blank" rel="noopener">📍 {t('contact.visit')}</a>
          </div>
        </div>
        <div className="wrap footer__btm">
          <nav className="footer__legal">
            {['privacy', 'terms', 'refund', 'shipping'].map((k) => <Link key={k} to={`/policy/${k}`}>{t(`policy.${k}`)}</Link>)}
            {installEvt && <button type="button" onClick={install}>⬇ {t('common.install')}</button>}
            <Link to="/admin">{t('common.staff_login')}</Link>
          </nav>
          <span>© {new Date().getFullYear()} Satish Art. {t('footer.rights')}</span>
        </div>
      </footer>

      <a className="wa-fab" href={waLink('Hello Satish Art! I want to enquire about election materials.')} target="_blank" rel="noopener" aria-label={t('common.whatsapp_us')}>
        <svg viewBox="0 0 32 32" width="28" height="28" fill="#fff"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3c.2.2 2.3 3.5 5.5 4.9 2 .9 2.8.9 3.8.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z" /></svg>
      </a>
    </>
  )
}
