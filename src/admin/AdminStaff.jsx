import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listStaff, addStaff, setStaffActive } from '../lib/api'
import { isDemo } from '../lib/firebase'
import { siteUrl } from '../lib/asset'

const genPassword = () => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => chars[n % chars.length]).join('')
}

export default function AdminStaff() {
  const [list, setList] = useState(null)
  const [f, setF] = useState({ name: '', email: '', phone: '', password: genPassword() })
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState(null)
  const load = () => listStaff().then(setList).catch((e) => { console.error(e); toast.error('Could not load staff') })
  useEffect(() => { load() }, [])

  const add = async (e) => {
    e.preventDefault()
    if (f.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(f.email) || f.password.length < 6) return toast.error('Enter name, a valid email and a password of 6+ characters')
    setBusy(true)
    try {
      await addStaff(f)
      setCreated({ ...f })
      setF({ name: '', email: '', phone: '', password: genPassword() })
      toast.success('Staff login created')
      load()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }

  const shareText = (c) => `Namaskar ${c.name}, your Satish Art staff login:\nLink: ${siteUrl('admin')}\nEmail: ${c.email}\nPassword: ${c.password}\nPlease change the password after the first login ("Forgot password?" on the login page).`
  const waShare = (c) => `https://wa.me/${c.phone ? '91' + c.phone.replace(/\D/g, '').slice(-10) : ''}?text=${encodeURIComponent(shareText(c))}`

  return (
    <>
      <h1 className="a-h1">Staff</h1>
      <div className="a-grid2">
        <form className="a-card a-form" onSubmit={add}>
          <h3>Add a staff member</h3>
          <p className="a-muted">Staff can see and update <b>orders</b> and <b>enquiries</b>, send WhatsApp updates and print invoices. They <b>cannot</b> change products, prices, gallery, settings or staff.</p>
          <label>Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Email (their login ID)<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="off" /></label>
          <label>Mobile (to share login on WhatsApp)<input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
          <label>Password
            <div className="a-row">
              <input value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" />
              <button type="button" className="a-btn a-btn--sm" onClick={() => setF({ ...f, password: genPassword() })}>New</button>
            </div>
          </label>
          <button className="a-btn a-btn--primary mt" disabled={busy}>{busy ? 'Creating…' : 'Create staff login'}</button>
          {isDemo && <p className="a-note mt">Demo: log out and sign in with this staff email to see the staff view.</p>}
        </form>

        {created && (
          <div className="a-card a-share">
            <h3>✅ Share these details with {created.name}</h3>
            <pre>{shareText(created)}</pre>
            <div className="a-row a-wrap">
              <a className="a-btn a-btn--wa" href={waShare(created)} target="_blank" rel="noopener">💬 Send on WhatsApp</a>
              <button className="a-btn" onClick={() => navigator.clipboard.writeText(shareText(created)).then(() => toast.success('Copied'))}>Copy</button>
            </div>
            <p className="a-muted">This password is shown only now. If it is lost, the staff member can use “Forgot password?” on the login page.</p>
          </div>
        )}
      </div>

      <div className="a-table mt">
        <table>
          <thead><tr><th>Name</th><th>Login email</th><th>Mobile</th><th>Added</th><th>Access</th><th></th></tr></thead>
          <tbody>
            {!list ? <tr><td colSpan="6">Loading…</td></tr> : list.length === 0 ? <tr><td colSpan="6" className="a-muted">No staff yet.</td></tr> : list.map((m) => (
              <tr key={m.uid}>
                <td><b>{m.name}</b></td>
                <td>{m.email}</td>
                <td>{m.phone || '–'}</td>
                <td className="a-muted">{m.createdAt ? new Date(m.createdAt).toLocaleDateString('en-IN') : ''}</td>
                <td>{m.active !== false ? <span className="a-tag a-tag--ok">Active</span> : <span className="a-tag a-tag--bad">Blocked</span>}</td>
                <td>
                  <button className={`a-btn a-btn--sm ${m.active !== false ? 'a-btn--danger' : ''}`} onClick={async () => {
                    if (m.active !== false && !confirm(`Block ${m.name}? They will no longer be able to open the admin panel.`)) return
                    await setStaffActive(m.uid, m.active === false)
                    toast.success(m.active === false ? 'Access restored' : 'Blocked')
                    load()
                  }}>{m.active !== false ? 'Block' : 'Allow again'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
