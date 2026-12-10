import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { asset } from '../lib/asset'

const LETTERS = 'SATISH ART'.split('')

/** Cinematic first-visit intro: logo, letter reveal, progress, then a split-curtain exit. Once per session. */
export default function Intro() {
  const { t } = useTranslation()
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem('sa_intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch { return false }
  })
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!show) return
    const start = performance.now()
    let readyAt = 0
    let raf
    const onReady = () => { if (!readyAt) readyAt = performance.now() }
    window.addEventListener('sa:scene-ready', onReady)
    const tick = (now) => {
      const el = now - start
      if (!readyAt && el > 4500) readyAt = now // never block on slow devices
      // time-based: glide to 90% over ~1.8s, then finish quickly once the 3D scene has rendered
      const p = readyAt && el > 1400 ? Math.min(100, 90 + ((now - Math.max(readyAt, start + 1400)) / 350) * 10) : Math.min(90, (el / 1800) * 90)
      setProgress(p)
      if (p < 100) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('sa:scene-ready', onReady) }
  }, [show])

  useEffect(() => {
    if (progress >= 100 && show) {
      const id = setTimeout(() => { setShow(false); try { sessionStorage.setItem('sa_intro', '1') } catch { /* ignore */ } }, 350)
      return () => clearTimeout(id)
    }
  }, [progress, show])

  useEffect(() => {
    document.documentElement.style.overflow = show ? 'hidden' : ''
  }, [show])

  return (
    <AnimatePresence>
      {show && (
        <motion.div className="intro" key="intro" exit={{ opacity: 0 }} transition={{ duration: 0.2, delay: 0.9 }}>
          <motion.div className="intro__half intro__half--top" exit={{ y: '-100%' }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} />
          <motion.div className="intro__half intro__half--bot" exit={{ y: '100%' }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} />
          <motion.div className="intro__center" exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.4 }}>
            <motion.img src={asset('/img/logo.webp')} alt="" width="88" height="88" className="intro__logo"
              initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', damping: 12, stiffness: 120 }} />
            <div className="intro__word" aria-label="Satish Art">
              {LETTERS.map((c, i) => (
                <motion.span key={i} initial={{ y: '110%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                  {c === ' ' ? ' ' : c}
                </motion.span>
              ))}
            </div>
            <motion.p className="intro__tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>{t('intro.tag')}</motion.p>
            <div className="intro__bar"><i style={{ width: `${progress}%` }} /></div>
            <span className="intro__pct">{Math.round(progress)}%</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
