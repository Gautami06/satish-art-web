import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { watchAdmin, adminLogin, adminLogout, resetPassword, watchNewOrders } from '../lib/api'
import { isDemo } from '../lib/firebase'
import Dashboard from './Dashboard'
import AdminProducts from './AdminProducts'
import AdminGallery from './AdminGallery'
import AdminEnquiries from './AdminEnquiries'
import AdminOrders from './AdminOrders'
import AdminSettings from './AdminSettings'
import '../admin.css'
import { asset } from '../lib/asset'

function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try { await adminLogin(email, pw) } catch { toast.error('Wrong email or password') } finally { setBusy(false) }
  }
  return (
    <div className="a-login">
      <form className="a-card" onSubmit={submit}>
        <img src={asset('/img/logo.webp')} alt="" width="56" height="56" />
        <h1>Satish Art Admin</h1>
        {isDemo && <p className="a-note">Demo mode: any email/password works.</p>}
        <label>Email<input type="email" required={!isDemo} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
        <label>Password<input type="password" required={!isDemo} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
        <button className="a-btn a-btn--primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {!isDemo && (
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
          <h2>Not an admin</h2>
          <p>Signed in as {s.user.email}, but this account is not in the <code>admins</code> collection.</p>
          <p className="a-note">Firestore → create document <code>admins/{s.user.uid}</code> (any field, e.g. role: "owner").</p>
          <button className="a-btn" onClick={adminLogout}>Sign out</button>
        </div>
      </div>
    )
  }

  const links = [['', 'Dashboard', '📊'], ['orders', 'Orders', '📦'], ['enquiries', 'Enquiries', '✉️'], ['products', 'Products', '🧢'], ['gallery', 'Gallery', '🖼️'], ['settings', 'Settings', '⚙️']]
  return (
    <div className="a-shell">
      <aside className={`a-side ${menu ? 'open' : ''}`}>
        <div className="a-brand"><img src={asset('/img/logo.webp')} alt="" width="36" height="36" /><b>Satish Art</b></div>
        <nav onClick={() => setMenu(false)}>
          {links.map(([to, l, ic]) => <NavLink key={to} to={`/admin/${to}`} end={to === ''}>{ic} {l}</NavLink>)}
        </nav>
        <div className="a-side__foot">
          <a href={asset('/')} target="_blank" rel="noopener">↗ View website</a>
          <span className="a-muted">{s.user.email}</span>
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
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="enquiries" element={<AdminEnquiries />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="settings" element={<AdminSettings />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
