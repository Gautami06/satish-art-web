import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listProducts, saveProduct, deleteProduct, uploadImage, money } from '../lib/api'

const MODELS = ['cap', 'flag', 'saree', 'tshirt', 'badge', 'banner', 'sticker', 'muffler']
const EMPTY = {
  id: '', model: 'cap', order: 99, featured: false, active: true, price: 0, minOrder: 1, unit: 'piece',
  colors: ['#FF6B00'], images: [], name: { en: '', mr: '', hi: '' }, desc: { en: '', mr: '', hi: '' },
  specs: { material: '', print: '', sizes: '', delivery: '' },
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
              <img src={u} alt="" />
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
            <thead><tr><th></th><th>Name</th><th>Price</th><th>Min</th><th>Model</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td><img className="a-tthumb" src={p.images?.[0]} alt="" /></td>
                  <td><b>{p.name.en}</b><div className="a-muted">{p.name.mr} · {p.name.hi}</div></td>
                  <td>{money(p.price)}{p.unit === 'sqft' ? '/sqft' : ''}</td>
                  <td>{p.minOrder}</td>
                  <td>{p.model}</td>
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
