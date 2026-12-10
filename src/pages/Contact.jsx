import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '../lib/seo'
import toast from 'react-hot-toast'
import { submitEnquiry } from '../lib/api'
import { useCatalog } from '../context/CatalogContext'
import { BUSINESS, waLink } from '../lib/firebase'
import { tr } from '../i18n'
import { Reveal, SectionHead } from '../components/ui'

export default function Contact() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('contact.tag'))
  const { products } = useCatalog()
  const [f, setF] = useState({ name: '', phone: '', email: '', product: '', quantity: '', message: '' })
  const [state, setState] = useState('idle')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) return // honeypot
    setState('sending')
    try {
      await submitEnquiry({ ...f, lang: i18n.language })
      setState('sent')
      setF({ name: '', phone: '', email: '', product: '', quantity: '', message: '' })
      toast.success(t('contact.sent'))
    } catch (err) {
      setState('idle')
      toast.error(err.message === 'invalid' ? t('contact.error') : 'Error — please WhatsApp us.')
    }
  }

  return (
    <section className="sec page">
      <div className="wrap">
        <SectionHead tag={t('contact.tag')} title={t('contact.title')} />
        <div className="split">
          <div>
            <div className="ccards">
              {[
                ['📞', t('contact.call'), BUSINESS.phoneDisplay, `tel:+${BUSINESS.phone}`],
                ['✉️', t('contact.email'), BUSINESS.email, `mailto:${BUSINESS.email}`],
                ['📍', t('contact.visit'), t('contact.address'), BUSINESS.mapsUrl],
                ['💬', t('contact.whatsapp'), t('contact.whatsapp_d'), waLink('Hello Satish Art! I want to enquire about election materials.')],
              ].map(([ic, h, s, href], i) => (
                <Reveal key={h} delay={i * 0.06}>
                  <a className={`ccard glass ${ic === '💬' ? 'ccard--wa' : ''}`} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener">
                    <span className="ccard__ic">{ic}</span>
                    <span><small>{h}</small><b>{s}</b></span>
                  </a>
                </Reveal>
              ))}
            </div>
            <Reveal className="map glass mt">
              <iframe title="Satish Art location" src={BUSINESS.mapsEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <form className="glass form" onSubmit={submit} noValidate>
              <h3 className="h4">{t('contact.form_title')}</h3>
              <label className="fl"><span>{t('contact.name')} *</span><input required autoComplete="name" value={f.name} onChange={set('name')} /></label>
              <label className="fl"><span>{t('contact.phone')} *</span><input required inputMode="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} /></label>
              <label className="fl"><span>{t('contact.emailf')}</span><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></label>
              <div className="grid2">
                <label className="fl"><span>{t('contact.product')}</span>
                  <select value={f.product} onChange={set('product')}>
                    <option value="">{t('contact.any')}</option>
                    {products.map((p) => <option key={p.id} value={p.name.en}>{tr(p.name, i18n.language)}</option>)}
                  </select>
                </label>
                <label className="fl"><span>{t('contact.qty')}</span><input value={f.quantity} onChange={set('quantity')} /></label>
              </div>
              <label className="fl"><span>{t('contact.message')}</span><textarea rows="4" value={f.message} onChange={set('message')} /></label>
              <input className="hp" tabIndex={-1} autoComplete="off" value={f.website || ''} onChange={set('website')} aria-hidden="true" />
              <button className="btn btn--primary btn--lg btn--block" disabled={state === 'sending'}>
                {state === 'sending' ? t('contact.sending') : t('contact.send')}
              </button>
              {state === 'sent' && <p className="ok mt">{t('contact.sent')}</p>}
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
