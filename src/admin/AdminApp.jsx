import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, Link, Navigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { watchAdmin, adminLogin, adminLogout, resetPassword, watchNewOrders, ownerExists, claimOwner } from '../lib/api'
import { isDemo } from '../lib/firebase'
import Dashboard from './Dashboard'
import AdminProducts from './AdminProducts'
import AdminGallery from './AdminGallery'
import AdminEnquiries from './AdminEnquiries'
import AdminOrders from './AdminOrders'
import AdminSettings from './AdminSettings'
import AdminStaff from './AdminStaff'
import '../admin.css'
import { asset } from '../lib/asset'

function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [hasOwner, setHasOwner] = useState(null)
  useEffect(() => { ownerExists().then(setHasOwner).catch(() => setHasOwner(true)) }, [])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (hasOwner === false) {
        if (name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email) || (!isDemo && pw.length < 6)) throw new Error('Enter your name, a valid email and a password of 6+ characters')
        await claimOwner({ name, email, password: pw })
      } else {
        await adminLogin(email, pw)
      }
    } catch (err) {
      toast.error(hasOwner === false ? err.message : 'Wrong email or password')
    } finally { setBusy(false) }
  }

  if (hasOwner === null) return <div className="a-center">Loading…</div>
  const setup = hasOwner === false
  return (
    <div className="a-login">
      <form className="a-card" onSubmit={submit}>
        <img src={asset('/img/logo.webp')} alt="" width="56" height="56" />
        <h1>{setup ? 'Create owner account' : 'Owner / Staff login'}</h1>
        {setup ? (
          <p className="a-note"><b>First-time setup.</b> The first account created here becomes the shop <b>owner</b>, with full control. This cannot be changed later. Staff accounts are added by the owner.</p>
        ) : (
          <p className="a-muted a-center-text">For the owner and staff of Satish Art. Customers don't need to log in.</p>
        )}
        {isDemo && !setup && <p className="a-note">Demo: sign in with the owner email you created, or with a staff email the owner added.</p>}
        {setup && <label>Your name<input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>}
        <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
        <label>Password<input type="password" required={!isDemo} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={setup ? 'new-password' : 'current-password'} /></label>
        <button className="a-btn a-btn--primary" disabled={busy}>{busy ? 'Please wait…' : setup ? 'Create owner account' : 'Sign in'}</button>
        {!isDemo && !setup && (
          <button type="button" className="a-link" onClick={async () => {
            if (!email) return toast.error('Enter your email first')
            await resetPassword(email).catch(() => {})
            toast.success('If the account exists, a reset email was sent.')
          }}>Forgot password?</button>
        )}
        <Link to="/" className="a-link">← Back to website</Link>
      </form>
    </div>
  )
}

export default function AdminApp() {
  const [s, setS] = useState({ loading: true })
  const [menu, setMenu] = useState(false)
  useEffect(() => watchAdmin((x) => setS({ ...x, loading: false })), [])
  // Free live alerts: while the panel is open, new orders pop up (and show a browser notification).
  useEffect(() => {
    if (!s.isAdmin) return
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {})
    return watchNewOrders((o) => {
      toast.success(`New order ${o.orderNo} — ₹${o.total} from ${o.customer?.name}`, { duration: 8000 })
      try { if (Notification.permission === 'granted') new Notification('Satish Art — new order', { body: `${o.orderNo} · ₹${o.total} · ${o.customer?.name}`, icon: asset('/icons/icon-192.png') }) } catch { /* ignore */ }
    })
  }, [s.isAdmin])

  if (s.loading) return <div className="a-center">Loading…</div>
  if (!s.user) return <Login />
  if (!s.isAdmin) {
    return (
      <div className="a-center">
        <div className="a-card">
          <h2>No access</h2>
          <p>Signed in as {s.user.email}, but this account has no access (not added, or blocked by the owner).</p>
          <p className="a-note">Staff: ask the owner to add you (Admin → Staff), then sign in again.</p>
          <button className="a-btn" onClick={adminLogout}>Sign out</button>
        </div>
      </div>
    )
  }

  const owner = s.role === 'owner'
  const links = [
    ['', 'Dashboard', '📊', true], ['orders', 'Orders', '📦', true], ['enquiries', 'Enquiries', '✉️', true],
    ['products', 'Products', '🧢', owner], ['gallery', 'Gallery', '🖼️', owner], ['staff', 'Staff', '👥', owner], ['settings', 'Settings', '⚙️', owner],
  ].filter((l) => l[3])
  const ownerOnly = (el) => (owner ? el : <Navigate to="/admin" replace />)
  return (
    <div className="a-shell">
      <aside className={`a-side ${menu ? 'open' : ''}`}>
        <div className="a-brand"><img src={asset('/img/logo.webp')} alt="" width="36" height="36" /><b>Satish Art</b></div>
        <nav onClick={() => setMenu(false)}>
          {links.map(([to, l, ic]) => <NavLink key={to} to={`/admin/${to}`} end={to === ''}>{ic} {l}</NavLink>)}
        </nav>
        <div className="a-side__foot">
          <a href={asset('/')} target="_blank" rel="noopener">↗ View website</a>
          <span className="a-who"><b>{s.name}</b><span className={`a-role a-role--${s.role}`}>{owner ? 'Owner' : 'Staff'}</span></span>
          <span className="a-muted">{s.user.email}</span>
          {!isDemo && <button className="a-link a-link--left" onClick={async () => { await resetPassword(s.user.email); toast.success('Password-change email sent to ' + s.user.email) }}>Change my password</button>}
          <button className="a-btn a-btn--sm" onClick={adminLogout}>Sign out</button>
        </div>
      </aside>
      <div className="a-main">
        <header className="a-top">
          <button className="a-burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
          {isDemo && <span className="a-pill">DEMO MODE — data stays in this browser</span>}
        </header>
        <div className="a-content">
          <Routes>
            <Route index element={<Dashboard role={s.role} />} />
            <Route path="orders" element={<AdminOrders role={s.role} />} />
            <Route path="enquiries" element={<AdminEnquiries />} />
            <Route path="products" element={ownerOnly(<AdminProducts />)} />
            <Route path="gallery" element={ownerOnly(<AdminGallery />)} />
            <Route path="staff" element={ownerOnly(<AdminStaff />)} />
            <Route path="settings" element={ownerOnly(<AdminSettings />)} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
