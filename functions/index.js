// Satish Art – Cloud Functions (Firebase Functions v2, Node 22)
// - createOrder:      validates cart, recalculates prices from Firestore, creates Razorpay order
// - verifyPayment:    verifies Razorpay signature → marks order paid
// - razorpayWebhook:  backup confirmation from Razorpay (if the customer closes the tab)
// - trackOrder:       public order lookup by order number + phone
// - adminUpdateOrder: admin-only status changes (writes history)
// - notify*:          optional admin e-mail via the "Trigger Email" extension
import crypto from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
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

const GST_RATE = 0.18 // keep in sync with src/data/seed.js
const STATUSES = ['pending_payment', 'placed', 'paid', 'confirmed', 'in_production', 'dispatched', 'delivered', 'cancelled']
const now = () => new Date().toISOString()
const round2 = (n) => Math.round(n * 100) / 100
const str = (v, max) => String(v ?? '').trim().slice(0, max)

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

/* ───────────── createOrder ───────────── */
export const createOrder = onCall({ secrets: [RAZORPAY_KEY_SECRET] }, async (req) => {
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

  // Prices always come from Firestore, never from the browser.
  const ids = [...new Set(items.map((i) => String(i.id)))]
  const snaps = await db.getAll(...ids.map((id) => db.doc(`products/${id}`)))
  const byId = Object.fromEntries(snaps.filter((s) => s.exists).map((s) => [s.id, s.data()]))

  const lines = items.map((it) => {
    const p = byId[String(it.id)]
    const qty = Math.floor(Number(it.qty))
    if (!p || !p.active) throw new HttpsError('failed-precondition', 'A product in your cart is no longer available')
    if (!Number.isFinite(qty) || qty < (p.minOrder || 1) || qty > 1_000_000) {
      throw new HttpsError('invalid-argument', `Minimum order for ${p.name?.en} is ${p.minOrder}`)
    }
    const price = Number(p.price) || 0
    return { id: String(it.id), name: p.name, qty, color: str(it.color, 9), price, unit: p.unit || 'piece', amount: round2(price * qty) }
  })
  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0))
  const gst = round2(subtotal * GST_RATE)
  const total = round2(subtotal + gst)
  if (payMode === 'online' && total < 1) throw new HttpsError('failed-precondition', 'Order total must be at least ₹1 for online payment')

  const status = payMode === 'online' ? 'pending_payment' : 'placed'
  const ref = db.collection('orders').doc()
  const orderNo = newOrderNo()
  const order = {
    orderNo, customer: c, notes: str(notes, 1500), payMode, items: lines, subtotal, gst, total, status,
    history: [{ status, at: now() }],
    uid: req.auth?.uid || null,
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  }

  let razorpay = null
  if (payMode === 'online') {
    const keyId = RAZORPAY_KEY_ID.value()
    if (!keyId) throw new HttpsError('failed-precondition', 'Online payment is not configured yet. Please choose "pay later".')
    const rz = new Razorpay({ key_id: keyId, key_secret: RAZORPAY_KEY_SECRET.value() })
    const rzOrder = await rz.orders.create({
      amount: Math.round(total * 100), currency: 'INR', receipt: orderNo,
      notes: { orderId: ref.id, orderNo },
    })
    order.rzpOrderId = rzOrder.id
    razorpay = { orderId: rzOrder.id, amount: rzOrder.amount, keyId }
  }

  await ref.set(order)
  logger.info('order created', { orderNo, total, payMode })
  return { orderId: ref.id, orderNo, total, razorpay }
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
    history: o.history || [],
    createdAt: o.createdAt?.toDate?.().toISOString() || null,
  }
})

/* ───────────── adminUpdateOrder ───────────── */
export const adminUpdateOrder = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in required')
  const admin = await db.doc(`admins/${req.auth.uid}`).get()
  if (!admin.exists) throw new HttpsError('permission-denied', 'Admins only')
  const { orderId, status, note } = req.data || {}
  if (!STATUSES.includes(status)) throw new HttpsError('invalid-argument', 'Invalid status')
  await db.doc(`orders/${orderId}`).update({
    status,
    history: FieldValue.arrayUnion({ status, at: now(), note: str(note, 200), by: req.auth.token.email || req.auth.uid }),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return { ok: true }
})

/* ───────────── optional e-mail alerts ─────────────
   Install the "Trigger Email from Firestore" extension (collection: mail) and set ADMIN_EMAIL. */
async function mail(subject, text) {
  const to = ADMIN_EMAIL.value()
  if (!to) return
  await db.collection('mail').add({ to, message: { subject, text } })
}

export const notifyNewOrder = onDocumentCreated('orders/{id}', async (e) => {
  const o = e.data?.data()
  if (!o) return
  await mail(`New order ${o.orderNo} – ₹${o.total}`,
    `${o.customer.name} (${o.customer.phone}), ${o.customer.city}\n` +
    o.items.map((l) => `• ${l.name?.en} × ${l.qty} = ₹${l.amount}`).join('\n') +
    `\nTotal: ₹${o.total} (${o.payMode})\nNotes: ${o.notes || '-'}`)
})

export const notifyNewEnquiry = onDocumentCreated('enquiries/{id}', async (e) => {
  const q = e.data?.data()
  if (!q) return
  await mail(`New enquiry from ${q.name}`, `${q.name} – ${q.phone} – ${q.email || ''}\nProduct: ${q.product || 'any'}  Qty: ${q.quantity || '-'}\n\n${q.message || ''}`)
})
