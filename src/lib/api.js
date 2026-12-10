// Single data layer. Real Firebase when configured, otherwise a localStorage "demo" backend
// with the same behaviour so every page works before Firebase is set up.
import { isDemo, db, auth, storage, functions } from './firebase'
import { SEED_PRODUCTS, SEED_GALLERY, GST_RATE } from '../data/seed'
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, writeBatch, getCountFromServer,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { httpsCallable } from 'firebase/functions'
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail,
} from 'firebase/auth'

export const ORDER_STATUSES = [
  'pending_payment', 'placed', 'paid', 'confirmed', 'in_production', 'dispatched', 'delivered', 'cancelled',
]
export const ENQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost']

/* ───────────────────────── pricing (mirrored in functions/index.js) ───────────────────────── */
/** Unit price for a quantity, using bulk tiers [{ min, price }] when present. */
export function unitPrice(p, qty) {
  let price = Number(p?.price) || 0
  for (const t of p?.tiers || []) {
    if (qty >= Number(t.min) && Number(t.price) > 0 && Number(t.price) < price) price = Number(t.price)
  }
  return price
}

export function computeTotals(items, productsById) {
  const r2 = (n) => Math.round(n * 100) / 100
  const lines = items.map((it) => {
    const p = productsById[it.id]
    const price = p ? unitPrice(p, it.qty) : 0
    const gstRate = p && p.gstRate != null && p.gstRate !== '' ? Number(p.gstRate) : GST_RATE * 100
    const amount = r2(price * it.qty)
    return { ...it, price, amount, gstRate, gst: r2((amount * gstRate) / 100), hsn: p?.hsn || '' }
  })
  const subtotal = r2(lines.reduce((s, l) => s + l.amount, 0))
  const gst = r2(lines.reduce((s, l) => s + l.gst, 0))
  return { lines, subtotal, gst, total: r2(subtotal + gst) }
}

export const money = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

/* ───────────────────────── demo store ───────────────────────── */
const KEY = 'satishart_demo_v2'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
function demoLoad() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s && s.products) return s
  } catch { /* ignore */ }
  return { products: SEED_PRODUCTS, gallery: SEED_GALLERY, enquiries: [], orders: [] }
}
function demoSave(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage full/blocked */ }
}
const uid = () => Math.random().toString(36).slice(2, 10)
const orderNo = () => {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `SA-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}
const tsToDate = (t) => (t?.toDate ? t.toDate() : t ? new Date(t) : null)
const normalize = (d) => ({ ...d, createdAt: tsToDate(d.createdAt), updatedAt: tsToDate(d.updatedAt) })

/* ───────────────────────── public: catalogue ───────────────────────── */
export async function listProducts({ includeInactive = false } = {}) {
  if (isDemo) {
    await sleep(150)
    return demoLoad().products.filter((p) => includeInactive || p.active).sort((a, b) => a.order - b.order)
  }
  const q = includeInactive
    ? query(collection(db, 'products'), orderBy('order'))
    : query(collection(db, 'products'), where('active', '==', true), orderBy('order'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function getProduct(id) {
  if (isDemo) return demoLoad().products.find((p) => p.id === id) || null
  const s = await getDoc(doc(db, 'products', id))
  return s.exists() ? { id: s.id, ...s.data() } : null
}

export async function listGallery() {
  if (isDemo) return [...demoLoad().gallery].sort((a, b) => a.order - b.order)
  const snap = await getDocs(query(collection(db, 'gallery'), orderBy('order')))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

/* ───────────────────────── public: enquiries & orders ───────────────────────── */
export async function submitEnquiry(data) {
  const clean = {
    name: String(data.name || '').trim().slice(0, 80),
    phone: String(data.phone || '').replace(/\D/g, '').slice(-10),
    email: String(data.email || '').trim().slice(0, 120),
    product: String(data.product || '').slice(0, 80),
    quantity: String(data.quantity || '').slice(0, 40),
    message: String(data.message || '').trim().slice(0, 1500),
    lang: data.lang || 'en',
    status: 'new',
  }
  if (clean.name.length < 2 || clean.phone.length !== 10) throw new Error('invalid')
  if (isDemo) {
    await sleep(400)
    const s = demoLoad()
    s.enquiries.unshift({ id: uid(), ...clean, createdAt: new Date().toISOString() })
    demoSave(s)
    return
  }
  await addDoc(collection(db, 'enquiries'), { ...clean, createdAt: serverTimestamp() })
}

/** Creates the order on the server (prices are recalculated there — never trusted from the browser). */
export async function placeOrder({ items, customer, notes, payMode, lang = 'en' }) {
  if (isDemo) {
    await sleep(600)
    const s = demoLoad()
    const byId = Object.fromEntries(s.products.map((p) => [p.id, p]))
    const need = {}
    for (const it of items) {
      const p = byId[it.id]
      if (!p || !p.active) throw new Error('Product unavailable')
      if (it.qty < (p.minOrder || 1)) throw new Error(`Minimum order for ${p.name.en} is ${p.minOrder}`)
      need[it.id] = (need[it.id] || 0) + it.qty
    }
    for (const [id, q] of Object.entries(need)) {
      const p = byId[id]
      if (typeof p.stock === 'number') {
        if (p.stock < q) throw new Error(`Only ${p.stock} of ${p.name.en} left in stock`)
        p.stock -= q
      }
    }
    const t = computeTotals(items, byId)
    const o = {
      id: uid(), orderNo: orderNo(), customer, notes, payMode, lang,
      items: t.lines.map((l) => ({ ...l, name: byId[l.id].name, unit: byId[l.id].unit || 'piece', stockTracked: typeof byId[l.id].stock === 'number' })),
      subtotal: t.subtotal, gst: t.gst, total: t.total,
      status: payMode === 'online' ? 'pending_payment' : 'placed',
      history: [{ status: payMode === 'online' ? 'pending_payment' : 'placed', at: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
    }
    s.orders.unshift(o)
    demoSave(s)
    return { orderId: o.id, orderNo: o.orderNo, total: o.total, razorpay: payMode === 'online' ? { demo: true } : null }
  }
  const fn = httpsCallable(functions, 'createOrder')
  const res = await fn({ items, customer, notes, payMode, lang })
  return res.data
}

export async function verifyPayment(payload) {
  if (isDemo) {
    await sleep(500)
    const s = demoLoad()
    const o = s.orders.find((x) => x.id === payload.orderId)
    if (o) {
      o.status = 'paid'
      o.paymentId = 'demo_' + uid()
      o.history.push({ status: 'paid', at: new Date().toISOString() })
      demoSave(s)
    }
    return { ok: true }
  }
  const fn = httpsCallable(functions, 'verifyPayment')
  return (await fn(payload)).data
}

export async function trackOrder({ orderNo: no, phone }) {
  const p = String(phone).replace(/\D/g, '').slice(-10)
  if (isDemo) {
    await sleep(300)
    const o = demoLoad().orders.find((x) => x.orderNo === no.trim().toUpperCase() && x.customer.phone === p)
    if (!o) return null
    return { orderNo: o.orderNo, status: o.status, items: o.items, total: o.total, history: o.history, createdAt: o.createdAt }
  }
  const fn = httpsCallable(functions, 'trackOrder')
  return (await fn({ orderNo: no.trim().toUpperCase(), phone: p })).data
}

/* ───────────────────────── admin: auth ───────────────────────── */
export function watchAdmin(cb) {
  if (isDemo) {
    const u = sessionStorage.getItem('sa_demo_admin')
    cb(u ? { user: { email: u }, isAdmin: true } : { user: null, isAdmin: false })
    return () => {}
  }
  return onAuthStateChanged(auth, async (user) => {
    if (!user) return cb({ user: null, isAdmin: false })
    let ok = false
    try { ok = (await getDoc(doc(db, 'admins', user.uid))).exists() } catch { ok = false }
    cb({ user, isAdmin: ok })
  })
}
export async function adminLogin(email, password) {
  if (isDemo) {
    sessionStorage.setItem('sa_demo_admin', email || 'demo@admin')
    location.reload()
    return
  }
  await signInWithEmailAndPassword(auth, email, password)
}
export async function adminLogout() {
  if (isDemo) { sessionStorage.removeItem('sa_demo_admin'); location.reload(); return }
  await signOut(auth)
}
export async function resetPassword(email) {
  if (isDemo) return
  await sendPasswordResetEmail(auth, email)
}

/* ───────────────────────── admin: data ───────────────────────── */
export async function uploadImage(file, folder) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Image must be under 5 MB')
  if (isDemo) {
    return await new Promise((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(r.result)
      r.onerror = rej
      r.readAsDataURL(file)
    })
  }
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-')
  const r = ref(storage, `${folder}/${Date.now()}-${safe}`)
  await uploadBytes(r, file, { contentType: file.type, cacheControl: 'public,max-age=31536000' })
  return getDownloadURL(r)
}

export async function saveProduct(p) {
  const id = p.id || p.name.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || uid()
  const data = {
    ...p, id, price: Number(p.price) || 0, minOrder: Number(p.minOrder) || 1, order: Number(p.order) || 99,
    gstRate: p.gstRate == null || p.gstRate === '' ? 18 : Number(p.gstRate),
    stock: p.stock === '' || p.stock == null ? null : Math.max(0, Number(p.stock)),
    lowStockAt: Number(p.lowStockAt) || 0,
    tiers: (p.tiers || []).filter((t) => Number(t.min) > 0 && Number(t.price) > 0).map((t) => ({ min: Number(t.min), price: Number(t.price) })).sort((a, b) => a.min - b.min),
  }
  if (isDemo) {
    const s = demoLoad()
    const i = s.products.findIndex((x) => x.id === id)
    if (i >= 0) s.products[i] = data
    else s.products.push(data)
    demoSave(s)
    return id
  }
  const { id: _omit, ...rest } = data
  await setDoc(doc(db, 'products', id), { ...rest, updatedAt: serverTimestamp() }, { merge: true })
  return id
}
export async function deleteProduct(id) {
  if (isDemo) { const s = demoLoad(); s.products = s.products.filter((p) => p.id !== id); demoSave(s); return }
  await deleteDoc(doc(db, 'products', id))
}

export async function saveGalleryItem(g) {
  if (isDemo) {
    const s = demoLoad()
    const item = { ...g, id: g.id || uid(), order: Number(g.order) || 99 }
    const i = s.gallery.findIndex((x) => x.id === item.id)
    if (i >= 0) s.gallery[i] = item
    else s.gallery.push(item)
    demoSave(s)
    return
  }
  const { id, ...rest } = g
  const data = { ...rest, order: Number(g.order) || 99, updatedAt: serverTimestamp() }
  if (id) await setDoc(doc(db, 'gallery', id), data, { merge: true })
  else await addDoc(collection(db, 'gallery'), { ...data, createdAt: serverTimestamp() })
}
export async function deleteGalleryItem(id) {
  if (isDemo) { const s = demoLoad(); s.gallery = s.gallery.filter((g) => g.id !== id); demoSave(s); return }
  await deleteDoc(doc(db, 'gallery', id))
}

export async function listEnquiries() {
  if (isDemo) return demoLoad().enquiries.map(normalize)
  const snap = await getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc')))
  return snap.docs.map((d) => normalize({ id: d.id, ...d.data() }))
}
export async function updateEnquiry(id, patch) {
  if (isDemo) {
    const s = demoLoad(); const e = s.enquiries.find((x) => x.id === id); Object.assign(e, patch); demoSave(s); return
  }
  await updateDoc(doc(db, 'enquiries', id), { ...patch, updatedAt: serverTimestamp() })
}

export async function listOrders() {
  if (isDemo) return demoLoad().orders.map(normalize)
  const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc')))
  return snap.docs.map((d) => normalize({ id: d.id, ...d.data() }))
}
export async function updateOrderStatus(id, status, note = '') {
  if (isDemo) {
    const s = demoLoad(); const o = s.orders.find((x) => x.id === id)
    if (status === 'cancelled' && o.status !== 'cancelled') {
      for (const l of o.items) { const p = s.products.find((x) => x.id === l.id); if (p && l.stockTracked && typeof p.stock === 'number') p.stock += l.qty }
    }
    o.status = status; o.history.push({ status, note, at: new Date().toISOString() }); demoSave(s); return
  }
  const fn = httpsCallable(functions, 'adminUpdateOrder')
  await fn({ orderId: id, status, note })
}

export async function getStats() {
  if (isDemo) {
    const s = demoLoad()
    return {
      products: s.products.length,
      gallery: s.gallery.length,
      newEnquiries: s.enquiries.filter((e) => e.status === 'new').length,
      openOrders: s.orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length,
      revenue: s.orders.filter((o) => ['paid', 'confirmed', 'in_production', 'dispatched', 'delivered'].includes(o.status)).reduce((a, o) => a + o.total, 0),
    }
  }
  const c = async (q) => (await getCountFromServer(q)).data().count
  const [products, gallery, newEnquiries, openOrders] = await Promise.all([
    c(collection(db, 'products')),
    c(collection(db, 'gallery')),
    c(query(collection(db, 'enquiries'), where('status', '==', 'new'))),
    c(query(collection(db, 'orders'), where('status', 'in', ['pending_payment', 'placed', 'paid', 'confirmed', 'in_production', 'dispatched']))),
  ])
  return { products, gallery, newEnquiries, openOrders, revenue: null }
}

export async function seedSampleData() {
  if (isDemo) { localStorage.removeItem(KEY); return }
  const b = writeBatch(db)
  for (const p of SEED_PRODUCTS) {
    const { id, ...rest } = p
    b.set(doc(db, 'products', id), { ...rest, updatedAt: serverTimestamp() }, { merge: true })
  }
  for (const g of SEED_GALLERY) {
    const { id, ...rest } = g
    b.set(doc(db, 'gallery', id), { ...rest, createdAt: serverTimestamp() }, { merge: true })
  }
  await b.commit()
}

/* ───────────────────────── admin: invoices, settings, designs ───────────────────────── */
export const DEFAULT_SETTINGS = {
  legalName: 'Satish Art', gstin: '', address: 'Swami Samarth Road, Kedgaon Station, Tal. Daund, Dist. Pune – 412203',
  state: 'Maharashtra', stateCode: '27', phone: '+91 94220 63554', email: 'satishart123@gmail.com',
  bank: '', upi: '', invoicePrefix: 'SA', terms: 'Goods once printed cannot be returned. Subject to Pune jurisdiction.',
}

export async function getSettings() {
  if (isDemo) {
    try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('sa_demo_settings') || '{}') } } catch { return DEFAULT_SETTINGS }
  }
  const s = await getDoc(doc(db, 'settings', 'business'))
  return { ...DEFAULT_SETTINGS, ...(s.exists() ? s.data() : {}) }
}
export async function saveSettings(data) {
  if (isDemo) { localStorage.setItem('sa_demo_settings', JSON.stringify(data)); return }
  await setDoc(doc(db, 'settings', 'business'), { ...data, updatedAt: serverTimestamp() }, { merge: true })
}

/** Assigns (once) a sequential GST invoice number for the financial year. */
export async function issueInvoice(orderId) {
  if (isDemo) {
    const s = demoLoad(); const o = s.orders.find((x) => x.id === orderId)
    if (!o.invoiceNo) {
      const d = new Date(); const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1
      const fy = `${y}-${String(y + 1).slice(2)}`
      s.counters = s.counters || {}
      s.counters[fy] = (s.counters[fy] || 0) + 1
      const prefix = (await getSettings()).invoicePrefix || 'SA'
      o.invoiceNo = `${prefix}/${fy}/${String(s.counters[fy]).padStart(4, '0')}`
      o.invoiceDate = d.toISOString().slice(0, 10)
      demoSave(s)
    }
    return { invoiceNo: o.invoiceNo, invoiceDate: o.invoiceDate }
  }
  const fn = httpsCallable(functions, 'adminIssueInvoice')
  return (await fn({ orderId })).data
}

/** Resolves a stored design (data URLs in demo, Storage paths when live) to viewable URLs. */
export async function designUrls(design) {
  if (!design) return null
  if (isDemo || design.logo || design.mockup || design.photo) {
    return { logo: design.logo || null, photo: design.photo || null, mockup: design.mockup || null }
  }
  const get = async (p) => (p ? getDownloadURL(ref(storage, p)).catch(() => null) : null)
  const [logo, photo, mockup] = await Promise.all([get(design.logoPath), get(design.photoPath), get(design.mockupPath)])
  return { logo, photo, mockup }
}
