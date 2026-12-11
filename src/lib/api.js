// Single data layer. Real Firebase (FREE Spark plan: Firestore + Auth only) when configured,
// otherwise a localStorage "demo" backend with the same behaviour so every page works before setup.
import { isDemo, db, auth, BUSINESS } from './firebase'
import { SEED_PRODUCTS, SEED_GALLERY, GST_RATE } from '../data/seed'
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, writeBatch, getCountFromServer, runTransaction, arrayUnion, increment, onSnapshot,
} from 'firebase/firestore'
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail,
} from 'firebase/auth'

export const ORDER_STATUSES = [
  'pending_payment', 'placed', 'paid', 'confirmed', 'in_production', 'dispatched', 'delivered', 'cancelled',
]
export const ENQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost']

/* ───────────────────────── pricing ───────────────────────── */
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
const KEY = 'satishart_demo_v3'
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
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const rnd = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => chars[n % chars.length]).join('')
  return `SA-${ymd}-${rnd}`
}
const tsToDate = (t) => (t?.toDate ? t.toDate() : t ? new Date(t) : null)
const normalize = (d) => ({ ...d, createdAt: tsToDate(d.createdAt), updatedAt: tsToDate(d.updatedAt) })

/* ───────────────────────── public: catalogue ───────────────────────── */
export async function listProducts({ includeInactive = false } = {}) {
  if (isDemo) {
    await sleep(150)
    return demoLoad().products.filter((p) => includeInactive || p.active).sort((a, b) => a.order - b.order)
  }
  // Single-field ordering only, so no composite index has to be created in the Firebase console.
  const snap = await getDocs(query(collection(db, 'products'), orderBy('order')))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => includeInactive || p.active)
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

/**
 * Places an order. Prices are always recalculated from the catalogue here, and the admin panel
 * re-checks every order against current prices (free plan = no server code).
 * payMode: 'upi' (pay by UPI QR / app, 0% fees) | 'later' (we call to confirm, then collect payment)
 */
export async function placeOrder({ items, customer, notes, payMode, lang = 'en' }) {
  const products = isDemo ? demoLoad().products : await Promise.all(
    [...new Set(items.map((i) => i.id))].map(async (id) => ({ id, ...(await getDoc(doc(db, 'products', id))).data() })),
  )
  const byId = Object.fromEntries(products.map((p) => [p.id, p]))
  for (const it of items) {
    const p = byId[it.id]
    if (!p || !p.active) throw new Error('A product in your cart is no longer available')
    if (it.qty < (p.minOrder || 1)) throw new Error(`Minimum order for ${p.name.en} is ${p.minOrder}`)
    if (typeof p.stock === 'number' && it.qty > p.stock) throw new Error(`Only ${p.stock} of ${p.name.en} left in stock`)
  }
  const t = computeTotals(items, byId)
  const no = orderNo()
  const status = payMode === 'upi' ? 'pending_payment' : 'placed'
  const now = new Date().toISOString()
  const lines = t.lines.map(({ design, key, ...l }, i) => ({
    ...l, name: byId[l.id].name, unit: byId[l.id].unit || 'piece',
    design: design ? { text: design.text || '', sub: design.sub || '', textColor: design.textColor || '', ref: `${no}-${i}` } : null,
  }))
  const order = {
    orderNo: no, customer, notes: notes || '', payMode, lang, items: lines,
    subtotal: t.subtotal, gst: t.gst, total: t.total, status, history: [{ status, at: now }],
  }
  const track = { orderNo: no, status, total: t.total, history: [{ status, at: now }], items: lines.map(({ name, qty, amount }) => ({ name, qty, amount })) }
  const designs = items.map((it, i) => it.design && ({
    orderNo: no, index: i, text: it.design.text || '', sub: it.design.sub || '', textColor: it.design.textColor || '',
    logo: it.design.logo || null, photo: it.design.photo || null, mockup: it.design.mockup || null,
  })).filter(Boolean)

  if (isDemo) {
    await sleep(500)
    const s = demoLoad()
    s.orders.unshift({ id: no, ...order, items: lines.map((l, i) => ({ ...l, design: l.design && { ...l.design, ...items[i].design } })), createdAt: now })
    demoSave(s)
    return { orderId: no, orderNo: no, total: t.total }
  }
  // Designs first (separate small documents), then the order + its public tracking card in one batch.
  for (const d of designs) await setDoc(doc(db, 'designs', `${no}-${d.index}`), { ...d, createdAt: serverTimestamp() })
  const b = writeBatch(db)
  b.set(doc(db, 'orders', no), { ...order, createdAt: serverTimestamp() })
  b.set(doc(db, 'tracking', `${no}-${customer.phone}`), { ...track, createdAt: serverTimestamp() })
  await b.commit()
  return { orderId: no, orderNo: no, total: t.total }
}

/** Customer submits the UPI transaction ID (UTR / reference no.) after paying. Admin verifies it in the bank app. */
export async function submitUtr({ orderNo: no, phone, utr }) {
  const clean = String(utr).replace(/\s/g, '')
  if (!/^[A-Za-z0-9]{6,30}$/.test(clean)) throw new Error('invalid')
  if (isDemo) {
    await sleep(300)
    const s = demoLoad(); const o = s.orders.find((x) => x.orderNo === no)
    if (o && !o.utr) { o.utr = clean; o.utrAt = new Date().toISOString(); demoSave(s) }
    return
  }
  await updateDoc(doc(db, 'orders', no), { utr: clean, utrAt: serverTimestamp() })
  await updateDoc(doc(db, 'tracking', `${no}-${phone}`), { utrSubmitted: true }).catch(() => {})
}

export async function trackOrder({ orderNo: no, phone }) {
  const p = String(phone).replace(/\D/g, '').slice(-10)
  const n = no.trim().toUpperCase()
  if (isDemo) {
    await sleep(300)
    const o = demoLoad().orders.find((x) => x.orderNo === n && x.customer.phone === p)
    if (!o) return null
    return { orderNo: o.orderNo, status: o.status, items: o.items, total: o.total, history: o.history, createdAt: o.createdAt, utrSubmitted: !!o.utr }
  }
  const snap = await getDoc(doc(db, 'tracking', `${n}-${p}`)).catch(() => null)
  if (!snap || !snap.exists()) return null
  const t = snap.data()
  return { ...t, createdAt: tsToDate(t.createdAt)?.toISOString() }
}

/** UPI ID and payee name shown at checkout (admin sets them in Settings). */
export async function getPublicSettings() {
  const fallback = { upiId: import.meta.env.VITE_UPI_ID || '', payeeName: 'Satish Art', whatsapp: BUSINESS.phone }
  if (isDemo) {
    const demo = { ...fallback, upiId: fallback.upiId || 'satishart@demo' } // sample UPI ID so the flow can be tried
    try { return { ...demo, ...JSON.parse(localStorage.getItem('sa_demo_public') || '{}') } } catch { return demo }
  }
  const s = await getDoc(doc(db, 'settings', 'public')).catch(() => null)
  return { ...fallback, ...(s?.exists() ? s.data() : {}) }
}

/* ───────────────────────── admin: auth ───────────────────────── */
/* Roles: "owner" = full access (one shop owner, created in the Firebase console);
   "staff" = orders + enquiries only (the owner adds staff from Admin → Staff). Stored in admins/{uid}. */
const DEMO_STAFF_KEY = 'sa_demo_staff'
const demoStaff = () => { try { return JSON.parse(localStorage.getItem(DEMO_STAFF_KEY)) || [] } catch { return [] } }

export function watchAdmin(cb) {
  if (isDemo) {
    const raw = sessionStorage.getItem('sa_demo_admin')
    if (!raw) { cb({ user: null, isAdmin: false }); return () => {} }
    const email = raw.toLowerCase()
    const owner = JSON.parse(localStorage.getItem('sa_demo_owner') || 'null')
    const st = demoStaff().find((x) => x.email === email && x.active !== false)
    if (owner && owner.email === email) cb({ user: { email, uid: 'demo-owner' }, isAdmin: true, role: 'owner', name: owner.name || 'Owner' })
    else if (st) cb({ user: { email, uid: st.uid }, isAdmin: true, role: 'staff', name: st.name })
    else cb({ user: { email, uid: 'demo-x' }, isAdmin: false, role: null })
    return () => {}
  }
  return onAuthStateChanged(auth, async (user) => {
    if (!user) return cb({ user: null, isAdmin: false })
    let rec = null
    try { const s = await getDoc(doc(db, 'admins', user.uid)); rec = s.exists() ? s.data() : null } catch { rec = null }
    const active = rec && rec.active !== false
    cb({ user, isAdmin: !!active, role: active ? (rec.role === 'staff' ? 'staff' : 'owner') : null, name: rec?.name || user.email })
  })
}
export async function adminLogin(email, password) {
  if (isDemo) {
    sessionStorage.setItem('sa_demo_admin', (email || '').trim().toLowerCase())
    location.reload()
    return
  }
  await signInWithEmailAndPassword(auth, email.trim(), password)
}

/** Has the shop owner account been created yet? (meta/owner is written exactly once.) */
export async function ownerExists() {
  if (isDemo) return !!localStorage.getItem('sa_demo_owner')
  const s = await getDoc(doc(db, 'meta', 'owner'))
  return s.exists()
}

/**
 * First-time setup: the FIRST person to create an account here becomes the permanent owner.
 * Database rules allow this only while no owner exists, and the owner record can never be changed.
 */
export async function claimOwner({ name, email, password }) {
  const em = email.trim().toLowerCase()
  if (isDemo) {
    if (localStorage.getItem('sa_demo_owner')) throw new Error('Owner already exists')
    localStorage.setItem('sa_demo_owner', JSON.stringify({ email: em, name: name.trim() }))
    sessionStorage.setItem('sa_demo_admin', em)
    location.reload()
    return
  }
  const { createUserWithEmailAndPassword } = await import('firebase/auth')
  let cred
  try {
    cred = await createUserWithEmailAndPassword(auth, em, password)
  } catch (e) {
    if (e.code === 'auth/email-already-in-use') cred = await signInWithEmailAndPassword(auth, em, password)
    else if (e.code === 'auth/weak-password') throw new Error('Password must be at least 6 characters')
    else throw e
  }
  const b = writeBatch(db)
  b.set(doc(db, 'meta', 'owner'), { uid: cred.user.uid, claimedAt: serverTimestamp() })
  b.set(doc(db, 'admins', cred.user.uid), { role: 'owner', name: name.trim(), email: em, active: true, createdAt: serverTimestamp() })
  try {
    await b.commit()
  } catch {
    await signOut(auth)
    throw new Error('The owner account already exists. Please sign in.')
  }
  location.reload()
}
export async function adminLogout() {
  if (isDemo) { sessionStorage.removeItem('sa_demo_admin'); location.reload(); return }
  await signOut(auth)
}
export async function resetPassword(email) {
  if (isDemo) return
  await sendPasswordResetEmail(auth, email.trim())
}

/** Owner: list staff accounts. */
export async function listStaff() {
  if (isDemo) return demoStaff()
  const snap = await getDocs(query(collection(db, 'admins'), where('role', '==', 'staff')))
  return snap.docs.map((d) => normalize({ uid: d.id, ...d.data() }))
}

/**
 * Owner: create a staff login (email + password) without signing the owner out.
 * Uses a second, temporary Firebase app instance — works on the free plan, no server code.
 */
export async function addStaff({ name, email, password, phone }) {
  const em = email.trim().toLowerCase()
  if (isDemo) {
    const list = demoStaff()
    if (list.some((x) => x.email === em)) throw new Error('This email is already staff')
    list.push({ uid: 'demo-' + uid(), name, email: em, phone, role: 'staff', active: true, createdAt: new Date().toISOString() })
    localStorage.setItem(DEMO_STAFF_KEY, JSON.stringify(list))
    return
  }
  const { initializeApp, deleteApp } = await import('firebase/app')
  const { getAuth: getAuth2, createUserWithEmailAndPassword, signOut: signOut2 } = await import('firebase/auth')
  const { config } = await import('./firebase')
  const tmp = initializeApp(config, 'staff-' + Date.now())
  try {
    const cred = await createUserWithEmailAndPassword(getAuth2(tmp), em, password)
    await setDoc(doc(db, 'admins', cred.user.uid), {
      role: 'staff', name: name.trim(), email: em, phone: phone || '', active: true,
      createdAt: serverTimestamp(), createdBy: auth.currentUser?.email || '',
    })
    await signOut2(getAuth2(tmp))
  } catch (e) {
    if (e.code === 'auth/email-already-in-use') throw new Error('This email already has a login. Use another email, or re-enable the old staff entry.')
    if (e.code === 'auth/weak-password') throw new Error('Password must be at least 6 characters')
    throw e
  } finally {
    await deleteApp(tmp).catch(() => {})
  }
}

/** Owner: turn a staff login on/off (off = can no longer open the admin panel). */
export async function setStaffActive(staffUid, active) {
  if (isDemo) {
    const list = demoStaff().map((x) => (x.uid === staffUid ? { ...x, active } : x))
    localStorage.setItem(DEMO_STAFF_KEY, JSON.stringify(list))
    return
  }
  await updateDoc(doc(db, 'admins', staffUid), { active, updatedAt: serverTimestamp() })
}

export function currentAdminEmail() {
  if (isDemo) return sessionStorage.getItem('sa_demo_admin') || ''
  return auth?.currentUser?.email || ''
}

/* ───────────────────────── admin: data ───────────────────────── */
/** Shrinks an image in the browser → WebP/JPEG data URL (fits inside a Firestore document). */
export function compressImage(file, max = 1000, quality = 0.8) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file'))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s)
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      URL.revokeObjectURL(url)
      let out = cv.toDataURL('image/webp', quality)
      if (!out.startsWith('data:image/webp')) out = cv.toDataURL('image/jpeg', quality)
      resolve(out)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')) }
    img.src = url
  })
}

/**
 * Product & gallery photos. FREE options:
 *  1) Cloudinary free plan (set VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET) → fast CDN links
 *  2) Otherwise the photo is compressed and stored inside the Firestore document itself.
 */
export async function uploadImage(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error('Image must be under 15 MB')
  const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
  if (cloud && preset && !isDemo) {
    const fd = new FormData()
    fd.append('file', await compressImage(file, 1600, 0.85))
    fd.append('upload_preset', preset)
    fd.append('folder', 'satish-art')
    const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd })
    if (!r.ok) throw new Error('Upload failed')
    const j = await r.json()
    return j.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_1000/')
  }
  return compressImage(file, 900, 0.78)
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

/** Calls cb(order) for every order created after this moment (admin panel live alerts). */
export function watchNewOrders(cb) {
  if (isDemo) return () => {}
  const since = new Date()
  return onSnapshot(query(collection(db, 'orders'), where('createdAt', '>', since), orderBy('createdAt', 'desc')), (snap) => {
    snap.docChanges().forEach((c) => { if (c.type === 'added' && !c.doc.metadata.hasPendingWrites) cb({ id: c.doc.id, ...c.doc.data() }) })
  }, () => {})
}

export async function listOrders() {
  if (isDemo) return demoLoad().orders.map(normalize)
  const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc')))
  return snap.docs.map((d) => normalize({ id: d.id, ...d.data() }))
}
/**
 * Admin changes an order's status. Also updates the customer's tracking card.
 * Stock (for products with a stock number) is taken when the order is first confirmed/paid,
 * and given back if that order is cancelled later.
 */
export async function updateOrderStatus(id, status, note = '') {
  const at = new Date().toISOString()
  const TAKE = ['paid', 'confirmed', 'in_production', 'dispatched', 'delivered']
  if (isDemo) {
    const s = demoLoad(); const o = s.orders.find((x) => x.id === id)
    const adjust = (sign) => { for (const l of o.items) { const p = s.products.find((x) => x.id === l.id); if (p && typeof p.stock === 'number') p.stock = Math.max(0, p.stock + sign * l.qty) } }
    if (TAKE.includes(status) && !o.stockTaken) { adjust(-1); o.stockTaken = true }
    if (status === 'cancelled' && o.stockTaken) { adjust(+1); o.stockTaken = false }
    o.status = status; o.history.push({ status, note, at, by: currentAdminEmail() }); demoSave(s); return
  }
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'orders', id)
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Order not found')
    const o = snap.data()
    const prodRefs = [...new Set(o.items.map((l) => l.id))].map((pid) => doc(db, 'products', pid))
    const prods = await Promise.all(prodRefs.map((r) => tx.get(r)))
    const tracked = new Set(prods.filter((p) => p.exists() && typeof p.data().stock === 'number').map((p) => p.id))
    let stockTaken = !!o.stockTaken
    const sign = TAKE.includes(status) && !stockTaken ? -1 : status === 'cancelled' && stockTaken ? 1 : 0
    if (sign) {
      for (const l of o.items) if (tracked.has(l.id)) tx.update(doc(db, 'products', l.id), { stock: increment(sign * l.qty) })
      stockTaken = sign === -1
    }
    const h = { status, at, note: String(note).slice(0, 200), by: currentAdminEmail() }
    tx.update(ref, { status, stockTaken, history: arrayUnion(h), updatedAt: serverTimestamp() })
    tx.update(doc(db, 'tracking', `${id}-${o.customer.phone}`), { status, history: arrayUnion(status === 'dispatched' ? { status, at, note: h.note } : { status, at }) })
  })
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
  const pub = { upiId: (data.upi || '').trim(), payeeName: data.legalName || 'Satish Art' }
  if (isDemo) {
    localStorage.setItem('sa_demo_settings', JSON.stringify(data))
    localStorage.setItem('sa_demo_public', JSON.stringify(pub))
    return
  }
  const b = writeBatch(db)
  b.set(doc(db, 'settings', 'business'), { ...data, updatedAt: serverTimestamp() }, { merge: true })
  b.set(doc(db, 'settings', 'public'), pub, { merge: true })
  await b.commit()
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
  return runTransaction(db, async (tx) => {
    const ref = doc(db, 'orders', orderId)
    const o = (await tx.get(ref)).data()
    if (o.invoiceNo) return { invoiceNo: o.invoiceNo, invoiceDate: o.invoiceDate }
    const d = new Date()
    const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1
    const fy = `${y}-${String(y + 1).slice(2)}`
    const cRef = doc(db, 'counters', `invoice-${fy}`)
    const c = await tx.get(cRef)
    const st = await tx.get(doc(db, 'settings', 'business'))
    const n = (c.exists() ? c.data().n : 0) + 1
    const prefix = (st.exists() && st.data().invoicePrefix) || 'SA'
    const invoiceNo = `${prefix}/${fy}/${String(n).padStart(4, '0')}`
    const invoiceDate = d.toISOString().slice(0, 10)
    tx.set(cRef, { n }, { merge: true })
    tx.update(ref, { invoiceNo, invoiceDate })
    return { invoiceNo, invoiceDate }
  })
}

/** Loads a customer's design images (logo / photo / 3D mockup) for the admin panel. */
export async function designUrls(design) {
  if (!design) return null
  if (design.logo || design.mockup || design.photo) return { logo: design.logo || null, photo: design.photo || null, mockup: design.mockup || null }
  if (!design.ref || isDemo) return null
  const s = await getDoc(doc(db, 'designs', design.ref)).catch(() => null)
  if (!s?.exists()) return null
  const d = s.data()
  return { logo: d.logo, photo: d.photo, mockup: d.mockup }
}
