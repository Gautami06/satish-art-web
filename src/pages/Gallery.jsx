import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '../lib/seo'
import { AnimatePresence, motion } from 'framer-motion'
import { listGallery } from '../lib/api'
import { tr } from '../i18n'
import { Reveal, SectionHead, Spinner } from '../components/ui'
import { asset } from '../lib/asset'

export default function Gallery() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('gallery.title'))
  const [items, setItems] = useState(null)
  const [open, setOpen] = useState(-1)
  useEffect(() => { listGallery().then(setItems).catch(() => setItems([])) }, [])
  useEffect(() => {
    if (open < 0) return
    const k = (e) => {
      if (e.key === 'Escape') setOpen(-1)
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % items.length)
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + items.length) % items.length)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open, items])

  return (
    <section className="sec page">
      <div className="wrap">
        <SectionHead tag={t('gallery.tag')} title={t('gallery.title')} sub={t('gallery.sub')} />
        {!items ? <Spinner /> : items.length === 0 ? <p className="muted">{t('gallery.empty')}</p> : (
          <div className="masonry">
            {items.map((g, i) => (
              <Reveal key={g.id} delay={(i % 3) * 0.08}>
                <button className="mitem glass" onClick={() => setOpen(i)}>
                  <img src={asset(g.url)} alt={tr(g.caption, i18n.language)} loading="lazy" />
                  <span>{tr(g.caption, i18n.language)}</span>
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </div>
      <AnimatePresence>
        {open >= 0 && items?.[open] && (
          <motion.div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(-1)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.img key={open} src={asset(items[open].url)} alt={tr(items[open].caption, i18n.language)}
              initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 22 }} />
            <p>{tr(items[open].caption, i18n.language)}</p>
            <button className="lightbox__x" aria-label="Close">✕</button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
