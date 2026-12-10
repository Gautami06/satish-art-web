import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listProducts, saveProduct, deleteProduct, uploadImage, money } from '../lib/api'
import { asset } from '../lib/asset'

const MODELS = ['cap', 'flag', 'saree', 'tshirt', 'badge', 'banner', 'sticker', 'muffler']
const EMPTY = {
  id: '', model: 'cap', order: 99, featured: false, active: true, price: 0, minOrder: 1, unit: 'piece',
  colors: ['#FF6B00'], images: [], name: { en: '', mr: '', hi: '' }, desc: { en: '', mr: '', hi: '' },
  specs: { material: '', print: '', sizes: '', delivery: '' },
  tiers: [], gstRate: 18, hsn: '', stock: null, lowStockAt: 100,
}

function Editor({ initial, onClose, onSaved }) {
  const [p, setP] = useState(() => structuredClone({ ...EMPTY, ...initial, specs: { ...EMPTY.specs, ...initial?.specs } }))
  const [busy, setBusy] = useState(false)
  const isNew = !initial?.id
  const set = (path, v) => setP((x) => {
    const n = structuredClone(x)
    const keys = path.split('.')
    let o = n
    while (keys.length > 1) o = o[keys.shift()]
    o[keys[0]] = v
    return n
  })

  const upload = async (files) => {
    setBusy(true)
    try {
      const urls = []
      for (const f of files) urls.push(await uploadImage(f, 'products'))
      setP((x) => ({ ...x, images: [...x.images, ...urls] }))
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const save = async (e) => {
    e.preventDefault()
    if (!p.name.en.trim()) return toast.error('English name is required')
    setBusy(true)
    try {
      await saveProduct(p)
      toast.success('Saved')
      onSaved()
    } catch (err) { console.error(err); toast.error('Save failed: ' + err.message) } finally { setBusy(false) }
  }

  return (
    <div className="a-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="a-card a-modal__box" onSubmit={save}>
        <div className="a-row a-between"><h2>{isNew ? 'New product' : 'Edit product'}</h2><button type="button" className="a-x" onClick={onClose}>✕</button></div>

        <div className="a-grid3">
          {['en', 'mr', 'hi'].map((l) => (
            <label key={l}>Name ({l.toUpperCase()}){l === 'en' && ' *'}<input value={p.name[l]} onChange={(e) => set(`name.${l}`, e.target.value)} /></label>
          ))}
          {['en', 'mr', 'hi'].map((l) => (
            <label key={l}>Description ({l.toUpperCase()})<textarea rows="3" value={p.desc[l]} onChange={(e) => set(`desc.${l}`, e.target.value)} /></label>
          ))}
        </div>

        <div className="a-grid4">
          <label>Price (₹)<input type="number" min="0" step="0.5" value={p.price} onChange={(e) => set('price', e.target.value)} /></label>
          <label>Unit<select value={p.unit || 'piece'} onChange={(e) => set('unit', e.target.value)}><option value="piece">per piece</option><option value="sqft">per sq. ft</option></select></label>
          <label>Min. order<input type="number" min="1" value={p.minOrder} onChange={(e) => set('minOrder', e.target.value)} /></label>
          <label>Sort order<input type="number" value={p.order} onChange={(e) => set('order', e.target.value)} /></label>
          <label>3D model<select value={p.model} onChange={(e) => set('model', e.target.value)}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
          {['material', 'print', 'sizes', 'delivery'].map((k) => (
            <label key={k}>{k[0].toUpperCase() + k.slice(1)}<input value={p.specs[k]} onChange={(e) => set(`specs.${k}`, e.target.value)} /></label>
          ))}
        </div>

        <div className="a-grid4">
          <label>GST %<select value={p.gstRate ?? 18} onChange={(e) => set('gstRate', Number(e.target.value))}>{[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}</select></label>
          <label>HSN code<input value={p.hsn || ''} onChange={(e) => set('hsn', e.target.value)} /></label>
          <label>Stock <span className="a-muted">(empty = made to order)</span><input type="number" min="0" value={p.stock ?? ''} onChange={(e) => set('stock', e.target.value === '' ? null : Number(e.target.value))} /></label>
          <label>Low-stock alert below<input type="number" min="0" value={p.lowStockAt ?? 100} onChange={(e) => set('lowStockAt', Number(e.target.value))} /></label>
        </div>

        <label>Bulk price tiers <span className="a-muted">(lower price for larger quantities)</span></label>
        <div className="a-tiers">
          {(p.tiers || []).map((t, i) => (
            <span key={i} className="a-tierrow">
              <input type="number" min="1" value={t.min} onChange={(e) => { const n = [...p.tiers]; n[i] = { ...n[i], min: Number(e.target.value) }; set('tiers', n) }} aria-label="From quantity" />
              <span className="a-muted">+ pcs @ ₹</span>
              <input type="number" min="0" step="0.1" value={t.price} onChange={(e) => { const n = [...p.tiers]; n[i] = { ...n[i], price: Number(e.target.value) }; set('tiers', n) }} aria-label="Price" />
              <button type="button" onClick={() => set('tiers', p.tiers.filter((_, j) => j !== i))} aria-label="Remove tier">✕</button>
            </span>
          ))}
          <button type="button" className="a-btn a-btn--sm" onClick={() => set('tiers', [...(p.tiers || []), { min: (Number(p.minOrder) || 1) * 5, price: Math.round(Number(p.price) * 0.9 * 10) / 10 }])}>+ tier</button>
        </div>

        <label>Colours (3D preview swatches)</label>
        <div className="a-row a-wrap">
          {p.colors.map((c, i) => (
            <span key={i} className="a-swatch">
              <input type="color" value={c} onChange={(e) => { const n = [...p.colors]; n[i] = e.target.value; set('colors', n) }} />
              <button type="button" onClick={() => set('colors', p.colors.filter((_, j) => j !== i))}>✕</button>
            </span>
          ))}
          <button type="button" className="a-btn a-btn--sm" onClick={() => set('colors', [...p.colors, '#138808'])}>+ colour</button>
        </div>

        <label className="mt">Photos</label>
        <div className="a-row a-wrap">
          {p.images.map((u, i) => (
            <span key={u + i} className="a-thumb">
              <img src={asset(u)} alt="" />
              <button type="button" onClick={() => set('images', p.images.filter((_, j) => j !== i))}>✕</button>
              {i > 0 && <button type="button" className="a-thumb__first" title="Make main photo" onClick={() => set('images', [u, ...p.images.filter((_, j) => j !== i)])}>★</button>}
            </span>
          ))}
          <label className="a-upload">{busy ? '…' : '+ Upload'}<input type="file" accept="image/*" multiple hidden onChange={(e) => upload([...e.target.files])} /></label>
        </div>

        <div className="a-row mt">
          <label className="a-check"><input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} /> Visible on website</label>
          <label className="a-check"><input type="checkbox" checked={p.featured} onChange={(e) => set('featured', e.target.checked)} /> Featured on home page</label>
        </div>

        <div className="a-row a-end mt">
          <button type="button" className="a-btn" onClick={onClose}>Cancel</button>
          <button className="a-btn a-btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
        </div>
      </form>
    </div>
  )
}

export default function AdminProducts() {
  const [items, setItems] = useState(null)
  const [edit, setEdit] = useState(null)
  const load = () => listProducts({ includeInactive: true }).then(setItems).catch((e) => { console.error(e); toast.error('Could not load products') })
  useEffect(() => { load() }, [])

  const del = async (p) => {
    if (!confirm(`Delete "${p.name.en}"?`)) return
    await deleteProduct(p.id)
    toast.success('Deleted')
    load()
  }

  return (
    <>
      <div className="a-row a-between"><h1 className="a-h1">Products</h1><button className="a-btn a-btn--primary" onClick={() => setEdit({})}>+ New product</button></div>
      {!items ? <p>Loading…</p> : (
        <div className="a-table">
          <table>
            <thead><tr><th></th><th>Name</th><th>Price</th><th>Min</th><th>GST</th><th>Stock</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td><img className="a-tthumb" src={asset(p.images?.[0])} alt="" /></td>
                  <td><b>{p.name.en}</b><div className="a-muted">{p.name.mr} · {p.name.hi}</div></td>
                  <td>{money(p.price)}{p.unit === 'sqft' ? '/sqft' : ''}{p.tiers?.length > 0 && <div className="a-muted">{p.tiers.length} bulk tier{p.tiers.length > 1 ? 's' : ''}</div>}</td>
                  <td>{p.minOrder}</td>
                  <td>{p.gstRate ?? 18}%</td>
                  <td>{typeof p.stock === 'number' ? <span className={p.stock < (p.lowStockAt || 100) ? 'a-tag a-tag--warn' : ''}>{p.stock}</span> : <span className="a-muted">made to order</span>}</td>
                  <td>{p.active ? <span className="a-tag a-tag--ok">Live</span> : <span className="a-tag">Hidden</span>} {p.featured && <span className="a-tag a-tag--gold">★</span>}</td>
                  <td className="a-nowrap"><button className="a-btn a-btn--sm" onClick={() => setEdit(p)}>Edit</button> <button className="a-btn a-btn--sm a-btn--danger" onClick={() => del(p)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <Editor initial={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}
    </>
  )
}
