import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Reveal, SectionHead, ProductCard, Spinner } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { listGallery } from '../lib/api'
import { BUSINESS, waLink } from '../lib/firebase'
import { tr } from '../i18n'
import { usePageTitle } from '../lib/seo'

function Counter({ to, suffix = '' }) {
  const ref = useRef()
  const [n, setN] = useState(0)
  useEffect(() => {
    const el = ref.current
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const step = (now) => {
        const p = Math.min(1, (now - start) / 1600)
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [to])
  return <span ref={ref}>{n}{suffix}</span>
}

const word = {
  hidden: { opacity: 0, y: '0.6em', rotateX: -60 },
  show: (i) => ({ opacity: 1, y: 0, rotateX: 0, transition: { delay: 0.25 + i * 0.07, duration: 0.9, ease: [0.22, 1, 0.36, 1] } }),
}

export default function Home() {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  usePageTitle(null)
  const { products, loading } = useCatalog()
  const [gallery, setGallery] = useState([])
  useEffect(() => { listGallery().then(setGallery).catch(() => {}) }, [])
  const years = new Date().getFullYear() - BUSINESS.since

  const heroRef = useRef()
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 160])
  const heroO = useTransform(scrollYProgress, [0, 0.8], [1, 0])

  const featured = products.filter((p) => p.featured).slice(0, 4)
  const showcase = featured.length ? featured : products.slice(0, 4)

  return (
    <>
      {/* HERO */}
      <section className="hero" ref={heroRef}>
        <motion.div className="wrap hero__inner" style={{ y: heroY, opacity: heroO }}>
          <motion.span className="tag tag--live" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            {t('hero.badge')}
          </motion.span>
          <h1 className="h1" aria-label={`${t('hero.title1')} ${t('hero.title2')}`}>
            {t('hero.title1').split(' ').map((w, i) => (
              <motion.span key={`a${i}`} className="w" custom={i} variants={word} initial="hidden" animate="show">{w}&nbsp;</motion.span>
            ))}
            <br />
            {t('hero.title2').split(' ').map((w, i) => (
              <motion.span key={`b${i}`} className="w accent" custom={i + 3} variants={word} initial="hidden" animate="show">{w}&nbsp;</motion.span>
            ))}
          </h1>
          <motion.p className="lead hero__sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.8 }}>
            {t('hero.sub')}
          </motion.p>
          <motion.div className="row gap" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}>
            <Link to="/products" className="btn btn--primary btn--lg">{t('hero.cta_products')} →</Link>
            <a className="btn btn--ghost btn--lg" href={waLink('Hello Satish Art! I want a quote for election materials.')} target="_blank" rel="noopener">💬 {t('hero.cta_quote')}</a>
          </motion.div>
        </motion.div>
        <div className="scrollcue"><span>{t('hero.scroll')}</span><i /></div>
      </section>

      {/* STATS */}
      <section className="wrap stats">
        {[
          [<Counter key="y" to={years} suffix="+" />, t('stats.years')],
          [<Counter key="p" to={Math.max(8, products.length)} suffix="+" />, t('stats.products')],
          ['Pan-MH', t('stats.delivery')],
          ['24×7', t('stats.support')],
        ].map(([n, l], i) => (
          <Reveal key={i} delay={i * 0.08} className="stat glass">
            <b>{n}</b><span>{l}</span>
          </Reveal>
        ))}
      </section>

      {/* ABOUT */}
      <section className="sec">
        <div className="wrap split">
          <div>
            <SectionHead tag={t('about.tag')} title={t('about.title')} />
            <Reveal><p className="lead">{t('about.p1')}</p></Reveal>
            <Reveal delay={0.1}><p className="muted mt">{t('about.p2')}</p></Reveal>
            <div className="feats">
              {[['🏆', 'f1'], ['🚚', 'f2'], ['🎨', 'f3']].map(([ic, k], i) => (
                <Reveal key={k} delay={0.1 * i} className="feat glass">
                  <span className="feat__ic">{ic}</span>
                  <div><h4>{t(`about.${k}t`)}</h4><p>{t(`about.${k}d`)}</p></div>
                </Reveal>
              ))}
            </div>
          </div>
          <Reveal delay={0.15} className="videocard glass">
            <video controls playsInline preload="none" poster="/img/video-poster.jpg" aria-label={t('about.video')}>
              <source src="/video/showcase.mp4" type="video/mp4" />
            </video>
            <div className="videocard__cap"><span className="dot" /> {t('about.video')} · Est. {BUSINESS.since}</div>
          </Reveal>
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="sec">
        <div className="wrap">
          <SectionHead center tag={t('products.tag')} title={t('products.title')} sub={t('products.sub')} />
          {loading ? <Spinner /> : (
            <div className="grid4">
              {showcase.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
            </div>
          )}
          <Reveal className="center mt-lg"><Link to="/products" className="btn btn--ghost">{t('products.view_all')} →</Link></Reveal>
        </div>
      </section>

      {/* PROCESS */}
      <section className="sec">
        <div className="wrap">
          <SectionHead center tag={t('process.tag')} title={t('process.title')} />
          <div className="steps">
            {[1, 2, 3, 4].map((n, i) => (
              <Reveal key={n} delay={i * 0.12} className="step glass">
                <span className="step__n">0{n}</span>
                <h4>{t(`process.s${n}t`)}</h4>
                <p>{t(`process.s${n}d`)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="sec">
        <div className="wrap">
          <SectionHead center tag={t('why.tag')} title={t('why.title')} />
          <div className="grid3">
            {['⚡', '✨', '💰', '🎨', '🤝', '📦'].map((ic, i) => (
              <Reveal key={i} delay={(i % 3) * 0.1} className="why glass">
                <span className="why__ic">{ic}</span>
                <h3>{t(`why.i${i + 1}t`)}</h3>
                <p>{t(`why.i${i + 1}d`)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* GALLERY STRIP */}
      {gallery.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <SectionHead center tag={t('gallery.tag')} title={t('gallery.title')} sub={t('gallery.sub')} />
          </div>
          <div className="marquee" aria-label={t('gallery.title')}>
            <div className="marquee__track">
              {[...gallery, ...gallery].map((g, i) => (
                <figure key={i} className="marquee__item"><img src={g.url} alt={tr(g.caption, lng)} loading="lazy" /></figure>
              ))}
            </div>
          </div>
          <Reveal className="center mt-lg"><Link to="/gallery" className="btn btn--ghost">{t('gallery.title')} →</Link></Reveal>
        </section>
      )}

      {/* CTA */}
      <section className="sec">
        <Reveal className="wrap cta">
          <h2 className="h2">{t('cta.title')}</h2>
          <p>{t('cta.sub')}</p>
          <div className="row gap center-x">
            <a className="btn btn--white btn--lg" href={waLink('Hello Satish Art! I want a free consultation for election materials.')} target="_blank" rel="noopener">💬 {t('cta.btn')}</a>
            <a className="btn btn--ghost-w btn--lg" href={`tel:+${BUSINESS.phone}`}>📞 {t('common.call_now')}</a>
          </div>
        </Reveal>
      </section>
      <section className="rally-space" aria-hidden="true">
        <Reveal><p>{t('cta.rally')}</p></Reveal>
      </section>
    </>
  )
}
