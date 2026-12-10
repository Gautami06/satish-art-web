// Satish Art – Cloud Functions (Firebase Functions v2, Node 22)
// - createOrder:      validates cart, recalculates prices (bulk tiers + GST per product), reserves stock,
//                     stores customer designs in Storage, creates Razorpay order
// - verifyPayment:    verifies Razorpay signature → marks order paid
// - razorpayWebhook:  backup confirmation from Razorpay (if the customer closes the tab)
// - trackOrder:       public order lookup by order number + phone
// - adminUpdateOrder: admin-only status changes (writes history, restores stock on cancel)
// - adminIssueInvoice: admin-only, assigns a sequential GST invoice number per financial year
// - notify*:          optional alerts by e-mail ("Trigger Email" extension) and WhatsApp (CallMeBot)
import crypto from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { onCall, onRequest, HttpsError } from 'firebase-functions/https'
import { onDocumentCreated } from 'firebase-functions/firestore'
import { setGlobalOptions } from 'firebase-functions/options'
import { defineSecret, defineString } from 'firebase-functions/params'
import { logger } from 'firebase-functions'
import Razorpay from 'razorpay'

initializeApp()
const db = getFirestore()

setGlobalOptions({ region: 'asia-south1', maxInstances: 10 })

const RAZORPAY_KEY_ID = defineString('RAZORPAY_KEY_ID', { default: '' })
const RAZORPAY_KEY_SECRET = defineSecret('RAZORPAY_KEY_SECRET')
const RAZORPAY_WEBHOOK_SECRET = defineSecret('RAZORPAY_WEBHOOK_SECRET')
const ADMIN_EMAIL = defineString('ADMIN_EMAIL', { default: '' })
// Free WhatsApp alerts to YOUR OWN number via CallMeBot (https://www.callmebot.com/blog/free-api-whatsapp-messages/)
const ALERT_WHATSAPP = defineString('ALERT_WHATSAPP', { default: '' }) // e.g. 919422063554
const CALLMEBOT_APIKEY = defineString('CALLMEBOT_APIKEY', { default: '' })

const DEFAULT_GST = 18 // % when a product has no gstRate (keep in sync with src/data/seed.js)
const STATUSES = ['pending_payment', 'placed', 'paid', 'confirmed', 'in_production', 'dispatched', 'delivered', 'cancelled']
const now = () => new Date().toISOString()
const r2 = (n) => Math.round(n * 100) / 100
const str = (v, max) => String(v ?? '').trim().slice(0, max)

function unitPrice(p, qty) {
  let price = Number(p.price) || 0
  for (const t of p.tiers || []) {
    if (qty >= Number(t.min) && Number(t.price) > 0 && Number(t.price) < price) price = Number(t.price)
  }
  return price
}

function newOrderNo() {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000) // IST date
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, '')
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 4)
  return `SA-${ymd}-${rnd}`
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

async function requireAdmin(req) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in required')
  const a = await db.doc(`admins/${req.auth.uid}`).get()
  if (!a.exists) throw new HttpsError('permission-denied', 'Admins only')
}

/** Saves a data:image/... URL to Storage and returns its path (null if empty/invalid). */
async function saveDataUrl(dataUrl, path) {
  if (!dataUrl) return null
  const m = /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl))
  if (!m) return null
  const buf = Buffer.from(m[3], 'base64')
  if (buf.length > 1.5 * 1024 * 1024) throw new HttpsError('invalid-argument', 'Design image too large')
  const ext = m[2] === 'jpeg' ? 'jpg' : m[2]
  const file = getStorage().bucket().file(`${path}.${ext}`)
  await file.save(buf, { contentType: m[1], resumable: false, metadata: { cacheControl: 'private, max-age=3600' } })
  return `${path}.${ext}`
}

async function markPaid(orderRef, paymentId, source) {
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef)
    if (!snap.exists) return
    const o = snap.data()
    if (o.paymentId) return // idempotent
    tx.update(orderRef, {
      status: 'paid',
      paymentId,
      paidAt: FieldValue.serverTimestamp(),
      history: FieldValue.arrayUnion({ status: 'paid', at: now(), note: source }),
      updatedAt: FieldValue.serverTimestamp(),
    })
  })
}

async function restoreStock(items) {
  const byId = {}
  for (const l of items || []) if (l.stockTracked) byId[l.id] = (byId[l.id] || 0) + l.qty
  await Promise.all(Object.entries(byId).map(([id, q]) => db.doc(`products/${id}`).update({ stock: FieldValue.increment(q) })))
}

/* ───────────── createOrder ───────────── */
export const createOrder = onCall({ secrets: [RAZORPAY_KEY_SECRET], memory: '512MiB' }, async (req) => {
  const { items, customer = {}, notes, payMode } = req.data || {}
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw new HttpsError('invalid-argument', 'Cart is empty or too large')
  if (!['online', 'later'].includes(payMode)) throw new HttpsError('invalid-argument', 'Invalid payment mode')

  const c = {
    name: str(customer.name, 80),
    phone: String(customer.phone || '').replace(/\D/g, '').slice(-10),
    email: str(customer.email, 120),
    address: str(customer.address, 400),
    city: str(customer.city, 80),
    pincode: str(customer.pincode, 6),
    gstin: str(customer.gstin, 15).toUpperCase(),
  }
  if (c.name.length < 2 || c.phone.length !== 10 || c.address.length < 5 || !/^\d{6}$/.test(c.pincode)) {
    throw new HttpsError('invalid-argument', 'Please fill name, mobile, address and PIN code')
  }

  const ref = db.collection('orders').doc()
  const orderNo = newOrderNo()
  const status = payMode === 'online' ? 'pending_payment' : 'placed'

  // 1) Price + stock check and reservation in one transaction (prices always from Firestore).
  const ids = [...new Set(items.map((i) => String(i.id)))]
  const order = await db.runTransaction(async (tx) => {
    const snaps = await tx.getAll(...ids.map((id) => db.doc(`products/${id}`)))
    const byId = Object.fromEntries(snaps.filter((s) => s.exists).map((s) => [s.id, s.data()]))
    const qtyById = {}
    const lines = items.map((it) => {
      const p = byId[String(it.id)]
      const qty = Math.floor(Number(it.qty))
      if (!p || !p.active) throw new HttpsError('failed-precondition', 'A product in your cart is no longer available')
      if (!Number.isFinite(qty) || qty < (p.minOrder || 1) || qty > 1_000_000) {
        throw new HttpsError('invalid-argument', `Minimum order for ${p.name?.en} is ${p.minOrder}`)
      }
      qtyById[it.id] = (qtyById[it.id] || 0) + qty
      const price = unitPrice(p, qty)
      const gstRate = p.gstRate != null && p.gstRate !== '' ? Number(p.gstRate) : DEFAULT_GST
      const amount = r2(price * qty)
      return {
        id: String(it.id), name: p.name, qty, color: str(it.color, 9), price, unit: p.unit || 'piece',
        hsn: str(p.hsn, 10), gstRate, amount, gst: r2((amount * gstRate) / 100), stockTracked: typeof p.stock === 'number',
      }
    })
    for (const [id, q] of Object.entries(qtyById)) {
      const p = byId[id]
      if (typeof p.stock === 'number') {
        if (p.stock < q) throw new HttpsError('failed-precondition', `Only ${p.stock} of ${p.name?.en} left in stock`)
        tx.update(db.doc(`products/${id}`), { stock: FieldValue.increment(-q) })
      }
    }
    const subtotal = r2(lines.reduce((s, l) => s + l.amount, 0))
    const gst = r2(lines.reduce((s, l) => s + l.gst, 0))
    const o = {
      orderNo, customer: c, notes: str(notes, 1500), payMode, lang: ['en', 'mr', 'hi'].includes(req.data?.lang) ? req.data.lang : 'en', items: lines, subtotal, gst, total: r2(subtotal + gst), status,
      history: [{ status, at: now() }], uid: req.auth?.uid || null,
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    }
    tx.set(ref, o)
    return o
  })

  try {
    // 2) Customer designs → Storage (private; admins read them in the panel).
    let changed = false
    for (let i = 0; i < items.length; i++) {
      const d = items[i].design
      if (!d || typeof d !== 'object') continue
      const base = `designs/${ref.id}/${i}`
      order.items[i].design = {
        text: str(d.text, 60), sub: str(d.sub, 80), textColor: str(d.textColor, 9),
        logoPath: await saveDataUrl(d.logo, `${base}-logo`),
        photoPath: await saveDataUrl(d.photo, `${base}-photo`),
        mockupPath: await saveDataUrl(d.mockup, `${base}-mockup`),
      }
      changed = true
    }

    // 3) Razorpay order for online payment.
    let razorpay = null
    const patch = changed ? { items: order.items } : {}
    if (payMode === 'online') {
      const keyId = RAZORPAY_KEY_ID.value()
      if (!keyId) throw new HttpsError('failed-precondition', 'Online payment is not configured yet. Please choose "pay later".')
      if (order.total < 1) throw new HttpsError('failed-precondition', 'Order total must be at least ₹1 for online payment')
      const rz = new Razorpay({ key_id: keyId, key_secret: RAZORPAY_KEY_SECRET.value() })
      const rzOrder = await rz.orders.create({
        amount: Math.round(order.total * 100), currency: 'INR', receipt: orderNo, notes: { orderId: ref.id, orderNo },
      })
      patch.rzpOrderId = rzOrder.id
      razorpay = { orderId: rzOrder.id, amount: rzOrder.amount, keyId }
    }
    if (Object.keys(patch).length) await ref.update(patch)
    logger.info('order created', { orderNo, total: order.total, payMode })
    return { orderId: ref.id, orderNo, total: order.total, razorpay }
  } catch (err) {
    // Roll back: cancel the order and release reserved stock.
    logger.error('createOrder failed after reservation', { orderNo, err: err.message })
    await ref.update({ status: 'cancelled', history: FieldValue.arrayUnion({ status: 'cancelled', at: now(), note: 'checkout error' }) })
    await restoreStock(order.items)
    throw err instanceof HttpsError ? err : new HttpsError('internal', 'Could not create the order. Please try again or WhatsApp us.')
  }
})

/* ───────────── verifyPayment ───────────── */
export const verifyPayment = onCall({ secrets: [RAZORPAY_KEY_SECRET] }, async (req) => {
  const { orderId, razorpay_order_id: rzOrderId, razorpay_payment_id: paymentId, razorpay_signature: sig } = req.data || {}
  if (!orderId || !rzOrderId || !paymentId || !sig) throw new HttpsError('invalid-argument', 'Missing payment details')
  const ref = db.doc(`orders/${orderId}`)
  const snap = await ref.get()
  if (!snap.exists || snap.data().rzpOrderId !== rzOrderId) throw new HttpsError('not-found', 'Order not found')

  const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET.value()).update(`${rzOrderId}|${paymentId}`).digest('hex')
  if (!safeEqual(expected, sig)) {
    logger.warn('bad signature', { orderId })
    throw new HttpsError('permission-denied', 'Payment verification failed')
  }
  await markPaid(ref, paymentId, 'checkout')
  return { ok: true }
})

/* ───────────── razorpayWebhook ─────────────
   Razorpay Dashboard → Webhooks → URL of this function, events: payment.captured, order.paid */
export const razorpayWebhook = onRequest({ secrets: [RAZORPAY_WEBHOOK_SECRET] }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed')
  const sig = req.get('x-razorpay-signature') || ''
  const expected = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET.value()).update(req.rawBody).digest('hex')
  if (!safeEqual(expected, sig)) return res.status(400).send('Invalid signature')

  const ev = req.body || {}
  const payment = ev.payload?.payment?.entity
  const rzOrderId = payment?.order_id || ev.payload?.order?.entity?.id
  if (['payment.captured', 'order.paid'].includes(ev.event) && rzOrderId) {
    const q = await db.collection('orders').where('rzpOrderId', '==', rzOrderId).limit(1).get()
    if (!q.empty) await markPaid(q.docs[0].ref, payment?.id || 'webhook', 'webhook')
  }
  res.status(200).send('ok')
})

/* ───────────── trackOrder ───────────── */
export const trackOrder = onCall(async (req) => {
  const orderNo = str(req.data?.orderNo, 20).toUpperCase()
  const phone = String(req.data?.phone || '').replace(/\D/g, '').slice(-10)
  if (!orderNo || phone.length !== 10) throw new HttpsError('invalid-argument', 'Order number and mobile are required')
  const q = await db.collection('orders').where('orderNo', '==', orderNo).limit(1).get()
  if (q.empty) return null
  const o = q.docs[0].data()
  if (o.customer?.phone !== phone) return null // don't reveal whether the order exists
  return {
    orderNo: o.orderNo, status: o.status, total: o.total,
    items: o.items.map(({ name, qty, amount }) => ({ name, qty, amount })),
    history: (o.history || []).map(({ status, at, note }) => ({ status, at, note: status === 'dispatched' ? note || '' : '' })),
    createdAt: o.createdAt?.toDate?.().toISOString() || null,
  }
})

/* ───────────── adminUpdateOrder ───────────── */
export const adminUpdateOrder = onCall(async (req) => {
  await requireAdmin(req)
  const { orderId, status, note } = req.data || {}
  if (!STATUSES.includes(status)) throw new HttpsError('invalid-argument', 'Invalid status')
  const ref = db.doc(`orders/${orderId}`)
  const prev = await db.runTransaction(async (tx) => {
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'Order not found')
    tx.update(ref, {
      status,
      history: FieldValue.arrayUnion({ status, at: now(), note: str(note, 200), by: req.auth.token.email || req.auth.uid }),
      updatedAt: FieldValue.serverTimestamp(),
    })
    return s.data()
  })
  if (status === 'cancelled' && prev.status !== 'cancelled') await restoreStock(prev.items)
  return { ok: true }
})

/* ───────────── adminIssueInvoice ─────────────
   Sequential numbers per Indian financial year (Apr–Mar): SA/2026-27/0001 */
export const adminIssueInvoice = onCall(async (req) => {
  await requireAdmin(req)
  const ref = db.doc(`orders/${req.data?.orderId}`)
  return db.runTransaction(async (tx) => {
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'Order not found')
    const o = s.data()
    if (o.invoiceNo) return { invoiceNo: o.invoiceNo, invoiceDate: o.invoiceDate }
    const d = new Date(Date.now() + 5.5 * 3600 * 1000)
    const y = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1
    const fy = `${y}-${String(y + 1).slice(2)}`
    const cRef = db.doc(`counters/invoice-${fy}`)
    const c = await tx.get(cRef)
    const n = (c.exists ? c.data().n : 0) + 1
    const settings = await tx.get(db.doc('settings/business'))
    const prefix = (settings.exists && settings.data().invoicePrefix) || 'SA'
    const invoiceNo = `${prefix}/${fy}/${String(n).padStart(4, '0')}`
    const invoiceDate = d.toISOString().slice(0, 10)
    tx.set(cRef, { n }, { merge: true })
    tx.update(ref, { invoiceNo, invoiceDate })
    return { invoiceNo, invoiceDate }
  })
})

/* ───────────── alerts ───────────── */
async function mail(subject, text) {
  const to = ADMIN_EMAIL.value()
  if (!to) return
  await db.collection('mail').add({ to, message: { subject, text } })
}
async function whatsapp(text) {
  const phone = ALERT_WHATSAPP.value()
  const key = CALLMEBOT_APIKEY.value()
  if (!phone || !key) return
  try {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(key)}`
    const r = await fetch(url)
    if (!r.ok) logger.warn('WhatsApp alert failed', { status: r.status })
  } catch (e) { logger.warn('WhatsApp alert error', { err: e.message }) }
}

export const notifyNewOrder = onDocumentCreated('orders/{id}', async (e) => {
  const o = e.data?.data()
  if (!o) return
  const lines = o.items.map((l) => `• ${l.name?.en} × ${l.qty} = ₹${l.amount}`).join('\n')
  const text = `🛒 New order ${o.orderNo}\n${o.customer.name} (${o.customer.phone}), ${o.customer.city}\n${lines}\nTotal: ₹${o.total} (${o.payMode === 'online' ? 'online' : 'pay later'})`
  await Promise.all([mail(`New order ${o.orderNo} – ₹${o.total}`, `${text}\nNotes: ${o.notes || '-'}`), whatsapp(text)])
})

export const notifyNewEnquiry = onDocumentCreated('enquiries/{id}', async (e) => {
  const q = e.data?.data()
  if (!q) return
  const text = `✉️ New enquiry: ${q.name} – ${q.phone}\nProduct: ${q.product || 'any'}  Qty: ${q.quantity || '-'}\n${q.message || ''}`
  await Promise.all([mail(`New enquiry from ${q.name}`, text), whatsapp(text)])
})
