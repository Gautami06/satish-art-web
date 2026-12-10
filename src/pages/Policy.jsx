import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BUSINESS } from '../lib/firebase'
import { usePageTitle } from '../lib/seo'

// ⚠️ Template text — have it reviewed by your CA/lawyer before going live.
const UPDATED = '10 December 2026'
const B = {
  name: 'Satish Art',
  address: 'Swami Samarth Road, Kedgaon Station, Tal. Daund, Dist. Pune, Maharashtra – 412203, India',
}

const POLICIES = {
  privacy: {
    key: 'privacy',
    body: (
      <>
        <p>{B.name} (“we”, “us”) runs this website. This policy explains what personal information we collect and how we use it.</p>
        <h3>Information we collect</h3>
        <ul>
          <li><b>Orders and enquiries:</b> name, mobile number, e-mail (optional), delivery address, PIN code, GSTIN (optional) and any design notes.</li>
          <li><b>Custom designs:</b> logos, photos and text you upload to personalise products.</li>
          <li><b>Payments:</b> handled by Razorpay. We never see or store your card, UPI PIN or bank login. We receive only a payment reference and status.</li>
          <li><b>Technical data:</b> basic information your browser sends (device type, pages visited) for security and performance. Your cart and language choice are kept in your own browser.</li>
        </ul>
        <h3>How we use it</h3>
        <ul>
          <li>To process, print and deliver your order and to issue GST invoices.</li>
          <li>To contact you by phone or WhatsApp about your order, design proofs and delivery.</li>
          <li>To meet legal, tax and accounting requirements.</li>
        </ul>
        <p>We do not sell or rent your personal information. We share it only with service providers we need to run the business: Google Firebase (hosting and database, India region), Razorpay (payments) and courier partners (delivery). We also share it where the law requires.</p>
        <h3>Your designs</h3>
        <p>Logos and photos you upload are used only to produce your order. By uploading, you confirm you have the right to use them, including any party symbols, names and photographs. Design files are kept for up to 12 months for reprints, then deleted on request.</p>
        <h3>Retention and your rights</h3>
        <p>Order and invoice records are kept as long as tax law requires. You may ask us to correct or delete your personal information that we do not need to keep by law. Write to <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> or call {BUSINESS.phoneDisplay}.</p>
        <h3>Security</h3>
        <p>Data is sent over HTTPS and stored with access controls. Only authorised staff can see orders.</p>
      </>
    ),
  },
  terms: {
    key: 'terms',
    body: (
      <>
        <p>By using this website or placing an order with {B.name}, you agree to these terms.</p>
        <h3>Orders and pricing</h3>
        <ul>
          <li>Prices are shown in Indian Rupees and exclude GST unless stated. GST is added at checkout as applicable.</li>
          <li>Minimum order quantities and bulk prices apply as shown on each product.</li>
          <li>An order is confirmed only after we approve the artwork with you and receive payment or confirm “pay later” terms.</li>
          <li>We may refuse or cancel an order if pricing or product information was wrong, if the content is unlawful, or if we cannot supply it. Any amount paid is then refunded in full.</li>
        </ul>
        <h3>Artwork and content</h3>
        <ul>
          <li>You are responsible for the text, logos, symbols and photographs you supply. You must have the right to use them, and the content must follow the law and the Model Code of Conduct of the Election Commission of India where it applies.</li>
          <li>As required for election material, printed items may carry the printer's and publisher's name and address.</li>
          <li>Colours may differ slightly between screen previews (including 3D previews) and the printed product.</li>
        </ul>
        <h3>Liability</h3>
        <p>Our total liability for any order is limited to the amount paid for that order. We are not responsible for delays caused by events beyond our control, such as strikes, weather, courier delays or Election Commission restrictions.</p>
        <h3>Law</h3>
        <p>These terms are governed by the laws of India. Courts in Pune, Maharashtra have exclusive jurisdiction.</p>
      </>
    ),
  },
  refund: {
    key: 'refund',
    body: (
      <>
        <h3>Cancellation</h3>
        <ul>
          <li><b>Before artwork approval:</b> you may cancel for a full refund.</li>
          <li><b>After artwork approval, before printing:</b> you may cancel; up to 10% may be deducted for design work.</li>
          <li><b>After printing has started:</b> we cannot cancel or refund the order, because the products are personalised.</li>
        </ul>
        <h3>Returns and replacements</h3>
        <ul>
          <li>Personalised products cannot be returned for change of mind.</li>
          <li>If items arrive damaged, misprinted (different from the approved proof) or short in quantity, tell us within <b>48 hours of delivery</b> with photos. We will reprint, replace or refund the affected items.</li>
        </ul>
        <h3>Refund process</h3>
        <p>Approved refunds go back to the original payment method through Razorpay within <b>5–7 working days</b>. Your bank may take a little longer to show the credit.</p>
        <p>To request a cancellation or refund, call or WhatsApp {BUSINESS.phoneDisplay} or e-mail <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> with your order number.</p>
      </>
    ),
  },
  shipping: {
    key: 'shipping',
    body: (
      <>
        <ul>
          <li><b>Where we deliver:</b> everywhere in Maharashtra. Other states are possible on request.</li>
          <li><b>Production time:</b> shown on each product (usually 1–10 working days after you approve the artwork). Rush orders depend on availability.</li>
          <li><b>Delivery:</b> by our own vehicle, a transport service or a courier, depending on location and quantity. Delivery charges, if any, are confirmed with you before dispatch.</li>
          <li><b>Pickup:</b> free from our shop in Kedgaon.</li>
          <li><b>Tracking:</b> enter your order number on the <Link to="/track">Track Order</Link> page. We also send updates on WhatsApp.</li>
          <li><b>Delays:</b> during election season, deadlines can be tight. Order early. We are not responsible for courier or transport delays beyond our control.</li>
        </ul>
      </>
    ),
  },
}

export const POLICY_SLUGS = Object.keys(POLICIES)

export default function Policy() {
  const { slug } = useParams()
  const { t, i18n } = useTranslation()
  const p = POLICIES[slug]
  usePageTitle(p ? t(`policy.${p.key}`) : null)
  if (!p) return <section className="sec page wrap"><p>Not found.</p></section>
  return (
    <section className="sec page">
      <div className="wrap narrow">
        <span className="tag">{B.name}</span>
        <h1 className="h2">{t(`policy.${p.key}`)}</h1>
        <div className="rule" />
        <p className="muted small">{t('policy.updated')}: {UPDATED}{i18n.language !== 'en' && ' · English version applies'}</p>
        <article className="policy glass">
          {p.body}
          <h3>Contact</h3>
          <p>{B.name}, {B.address}<br />Phone/WhatsApp: {BUSINESS.phoneDisplay} · E-mail: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></p>
        </article>
        <nav className="policy-nav">
          {POLICY_SLUGS.filter((s) => s !== slug).map((s) => <Link key={s} to={`/policy/${s}`}>{t(`policy.${s}`)} →</Link>)}
        </nav>
      </div>
    </section>
  )
}
