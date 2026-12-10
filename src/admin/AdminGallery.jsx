import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { listGallery, saveGalleryItem, deleteGalleryItem, uploadImage } from '../lib/api'
import { asset } from '../lib/asset'

export default function AdminGallery() {
  const [items, setItems] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = () => listGallery().then(setItems).catch(() => toast.error('Could not load gallery'))
  useEffect(() => { load() }, [])

  const upload = async (files) => {
    setBusy(true)
    try {
      let order = (items?.length || 0) + 1
      for (const f of files) {
        const url = await uploadImage(f, 'gallery')
        const cap = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
        await saveGalleryItem({ url, caption: { en: cap, mr: '', hi: '' }, order: order++ })
      }
      toast.success('Uploaded')
      load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const update = async (g, patch) => {
    await saveGalleryItem({ ...g, ...patch })
    setItems((xs) => xs.map((x) => (x.id === g.id ? { ...x, ...patch } : x)))
  }

  return (
    <>
      <div className="a-row a-between">
        <h1 className="a-h1">Gallery</h1>
        <label className="a-btn a-btn--primary">{busy ? 'Uploading…' : '+ Upload photos'}<input type="file" accept="image/*" multiple hidden onChange={(e) => upload([...e.target.files])} /></label>
      </div>
      <p className="a-muted">Tip: upload real photos of past campaign work (max 5 MB each). Captions can be edited below — changes save when you leave the field.</p>
      {!items ? <p>Loading…</p> : (
        <div className="a-gal">
          {items.map((g) => (
            <div key={g.id} className="a-card a-gal__item">
              <img src={asset(g.url)} alt="" />
              {['en', 'mr', 'hi'].map((l) => (
                <input key={l} placeholder={`Caption (${l})`} defaultValue={g.caption?.[l] || ''}
                  onBlur={(e) => e.target.value !== (g.caption?.[l] || '') && update(g, { caption: { ...g.caption, [l]: e.target.value } })} />
              ))}
              <div className="a-row a-between">
                <input type="number" className="a-w80" defaultValue={g.order} title="Sort order" onBlur={(e) => update(g, { order: Number(e.target.value) })} />
                <button className="a-btn a-btn--sm a-btn--danger" onClick={async () => { if (confirm('Delete photo?')) { await deleteGalleryItem(g.id); load() } }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
