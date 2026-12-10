import * as THREE from 'three'

// Procedural canvas textures — no external assets, party-neutral by default.
// Every texture can be personalised with a `design`:
//   { key, logo: HTMLImageElement|null, photo: HTMLImageElement|null, text, sub, textColor }
const cache = new Map()
const MAX_CACHE = 60

function shade(hex, amt) {
  const c = new THREE.Color(hex)
  const hsl = {}
  c.getHSL(hsl)
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)))
  return '#' + c.getHexString()
}
const isLight = (hex) => {
  const c = new THREE.Color(hex)
  return c.r * 0.299 + c.g * 0.587 + c.b * 0.114 > 0.6
}

function make(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key)
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  if (cache.size > MAX_CACHE) {
    const first = cache.keys().next().value
    cache.get(first).dispose()
    cache.delete(first)
  }
  cache.set(key, tex)
  return tex
}
const dkey = (d) => (d ? d.key || '' : '')

function emblem(ctx, cx, cy, r, fg, bg) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = bg
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = fg
  ctx.lineWidth = r * 0.08
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke()
  ctx.lineWidth = r * 0.03
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2)
    ctx.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7)
    ctx.stroke()
  }
  ctx.fillStyle = fg
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

/** Draws the customer's logo (contained in a box) or the default emblem. */
function mark(ctx, cx, cy, r, design, fg, bg) {
  const img = design?.logo
  if (img && img.width) {
    const s = Math.min((r * 2) / img.width, (r * 2) / img.height)
    const w = img.width * s, h = img.height * s
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h)
  } else {
    emblem(ctx, cx, cy, r, fg, bg)
  }
}

/** Text that shrinks to fit a max width. */
function fitText(ctx, text, x, y, maxW, size, color, weight = 800, family = '"Cormorant Garamond", "Noto Sans Devanagari", Georgia, serif') {
  let s = size
  ctx.font = `${weight} ${s}px ${family}`
  while (ctx.measureText(text).width > maxW && s > 12) {
    s -= 2
    ctx.font = `${weight} ${s}px ${family}`
  }
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

function centerText(ctx, text, x, y, maxW, size, color, weight, family) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  fitText(ctx, text, x, y, maxW, size, color, weight, family)
}

const label = (design, fallback) => (design?.text?.trim() ? design.text.trim() : fallback)
const ink = (design, bgColor) => design?.textColor || (isLight(bgColor) ? '#0A1A0F' : '#FFFFFF')

export function flagTexture(color = '#FF6B00', design) {
  return make('flag' + color + dkey(design), 1024, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, shade(color, 0.08)); g.addColorStop(1, shade(color, -0.08))
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(242,191,60,.95)'
    ctx.fillRect(0, h * 0.06, w, h * 0.035); ctx.fillRect(0, h * 0.905, w, h * 0.035)
    mark(ctx, w * 0.5, h * 0.42, h * 0.22, design, '#F2BF3C', isLight(color) ? '#0A1A0F' : 'rgba(0,0,0,.18)')
    centerText(ctx, label(design, 'SATISH ART'), w * 0.5, h * 0.78, w * 0.9, 92, ink(design, color))
  })
}

export function sareeTexture(color = '#FF6B00', design) {
  return make('saree' + color + dkey(design), 512, 1024, (ctx, w, h) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(242,191,60,.55)'
    for (let y = 40; y < h * 0.78; y += 70) {
      for (let x = (y / 70) % 2 ? 35 : 70; x < w * 0.8; x += 70) {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill()
      }
    }
    const gold = ctx.createLinearGradient(0, 0, 0, 40)
    gold.addColorStop(0, '#F7D774'); gold.addColorStop(1, '#C99A1E')
    ctx.fillStyle = gold
    ctx.fillRect(w * 0.84, 0, w * 0.16, h)
    ctx.fillRect(0, h * 0.8, w, h * 0.2)
    ctx.fillStyle = shade(color, -0.15)
    for (let y = 10; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(w * 0.92, y); ctx.lineTo(w * 0.96, y + 14); ctx.lineTo(w * 0.92, y + 28); ctx.lineTo(w * 0.88, y + 14); ctx.fill() }
    mark(ctx, w * 0.42, h * 0.9, 60, design, shade(color, -0.2), 'rgba(255,255,255,.25)')
    if (design?.text) {
      ctx.save(); ctx.translate(w * 0.42, h * 0.42); ctx.rotate(-Math.PI / 2)
      centerText(ctx, design.text, 0, 0, h * 0.6, 64, design.textColor || '#F2BF3C')
      ctx.restore()
    }
  })
}

export function mufflerTexture(color = '#FF6B00', design) {
  return make('muffler' + color + dkey(design), 256, 1024, (ctx, w, h) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = isLight(color) ? '#FF6B00' : '#FFFFFF'
    ctx.fillRect(0, h * 0.06, w, 22); ctx.fillRect(0, h * 0.94 - 22, w, 22)
    ctx.fillStyle = '#138808'
    ctx.fillRect(0, h * 0.06 + 30, w, 14); ctx.fillRect(0, h * 0.94 - 52, w, 14)
    if (design?.logo) { mark(ctx, w / 2, h * 0.22, 80, design); mark(ctx, w / 2, h * 0.78, 80, design) }
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 2)
    centerText(ctx, label(design, 'SATISH ART'), 0, 0, design?.logo ? h * 0.32 : h * 0.7, 74, ink(design, color))
    ctx.restore()
    ctx.fillStyle = shade(color, -0.2)
    for (let x = 0; x < w; x += 10) { ctx.fillRect(x, 0, 4, 24); ctx.fillRect(x, h - 24, 4, 24) }
  })
}

export function bannerTexture(color = '#FF6B00', design) {
  return make('banner' + color + dkey(design), 1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, shade(color, -0.12)); g.addColorStop(1, shade(color, 0.12))
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,.12)'
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(w * 0.65 + i * 40, 0); ctx.lineTo(w * 0.55 + i * 40, h); ctx.lineTo(w * 0.57 + i * 40, h); ctx.lineTo(w * 0.67 + i * 40, 0); ctx.fill() }
    // candidate photo (circle) or placeholder
    const cx = w * 0.17, cy = h * 0.42, r = h * 0.22
    ctx.save()
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath()
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill()
    ctx.clip()
    if (design?.photo?.width) {
      const p = design.photo
      const s = Math.max((r * 2) / p.width, (r * 2) / p.height)
      ctx.drawImage(p, cx - (p.width * s) / 2, cy - (p.height * s) / 2, p.width * s, p.height * s)
    } else {
      ctx.fillStyle = shade(color, -0.25)
      ctx.beginPath(); ctx.arc(cx, h * 0.36, h * 0.08, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(cx, h * 0.58, h * 0.14, h * 0.09, 0, Math.PI, 0); ctx.fill()
    }
    ctx.restore()
    ctx.strokeStyle = '#F2BF3C'; ctx.lineWidth = 8
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
    if (design?.logo) mark(ctx, w * 0.9, h * 0.18, 60, design)
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    fitText(ctx, label(design, 'YOUR NAME'), w * 0.33, h * 0.36, w * 0.6, 86, design?.textColor || '#FFFFFF')
    fitText(ctx, design?.sub?.trim() || 'Vote for Development', w * 0.33, h * 0.55, w * 0.6, 44, '#F2BF3C', 700, '"DM Sans", "Noto Sans Devanagari", Arial, sans-serif')
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, h * 0.82, w, h * 0.18)
    ctx.fillStyle = '#fff'; ctx.font = '600 30px "DM Sans", Arial, sans-serif'
    ctx.fillText('Printed by SATISH ART • Kedgaon', w * 0.33, h * 0.91)
  })
}

export function stickerTexture(color = '#FF6B00', design) {
  return make('sticker' + color + dkey(design), 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = color; ctx.fillRect(16, 16, w - 32, h - 32)
    mark(ctx, w / 2, h * 0.42, 130, design, '#F2BF3C', isLight(color) ? '#0A1A0F' : 'rgba(0,0,0,.2)')
    centerText(ctx, label(design, 'VOTE'), w / 2, h * 0.82, w * 0.85, 64, ink(design, color))
  })
}

export function printTexture(color = '#FF6B00', design) {
  return make('print' + color + dkey(design), 512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    const fg = design?.textColor || (isLight(color) ? '#8A6A22' : '#E9CF85')
    mark(ctx, w / 2, h * 0.4, 150, design, '#C9A24A', isLight(color) ? 'rgba(154,123,47,.10)' : 'rgba(0,0,0,.18)')
    centerText(ctx, label(design, 'SATISH ART'), w / 2, h * 0.84, w * 0.95, 70, fg)
  })
}

export function badgeTexture(design) {
  return make('badge' + dkey(design), 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
    if (design?.photo?.width) {
      const p = design.photo
      const s = Math.max(w / p.width, h / p.height)
      ctx.drawImage(p, (w - p.width * s) / 2, (h - p.height * s) / 2, p.width * s, p.height * s)
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, h * 0.72, w, h * 0.28)
      centerText(ctx, label(design, ''), w / 2, h * 0.84, w * 0.7, 56, design.textColor || '#fff')
    } else {
      mark(ctx, w / 2, h * 0.42, 150, design, '#FF6B00', '#0A1A0F')
      centerText(ctx, label(design, 'SATISH ART'), w / 2, h * 0.82, w * 0.7, 56, design?.textColor || '#FF6B00')
    }
  })
}

/** Load a File into a downscaled image + small JPEG/PNG data URL (for saving with the order). */
export function loadDesignImage(file, max = 560) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file'))
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Image must be under 8 MB'))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.round(img.width * s)
      cv.height = Math.round(img.height * s)
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      URL.revokeObjectURL(url)
      // WebP keeps logo transparency and stays small (designs are saved in the free database, max ~700 KB each)
      let dataUrl = cv.toDataURL('image/webp', 0.85)
      if (!dataUrl.startsWith('data:image/webp')) {
        const png = file.type === 'image/png' || file.type === 'image/svg+xml'
        dataUrl = cv.toDataURL(png ? 'image/png' : 'image/jpeg', 0.85)
      }
      const out = new Image()
      out.onload = () => resolve({ img: out, dataUrl })
      out.src = dataUrl
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')) }
    img.src = url
  })
}

/** Rebuild an image element from a saved data URL. */
export function imageFromDataUrl(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => resolve(i)
    i.onerror = () => resolve(null)
    i.src = src
  })
}

/* ── Premium brand flags for the 3D scene (no party colours) ──
   variant: 'ivory' | 'onyx' | 'champagne' */
const LUXE = {
  ivory: { a: '#F7F1E6', b: '#E9DFCB', ink: '#9A7B2F', sub: '#8A7A5C' },
  onyx: { a: '#1E1E21', b: '#0E0E10', ink: '#D9B866', sub: '#A89A7A' },
  champagne: { a: '#E6CF9A', b: '#C9A65A', ink: '#2A2218', sub: '#4A3D28' },
}
export function luxeFlagTexture(variant = 'onyx') {
  const c = LUXE[variant] || LUXE.onyx
  return make('luxe' + variant, 1024, 640, (ctx, w, h) => {
    // silk base with soft diagonal sheen
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, c.a); g.addColorStop(1, c.b)
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    const sheen = ctx.createLinearGradient(0, 0, w, 0)
    sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0.10)'); sheen.addColorStop(0.55, 'rgba(255,255,255,0)')
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, w, h)
    // fine double gold border
    const gold = ctx.createLinearGradient(0, 0, w, h)
    gold.addColorStop(0, '#F3DE9A'); gold.addColorStop(0.5, '#B8903A'); gold.addColorStop(1, '#E9CF85')
    ctx.strokeStyle = gold
    ctx.lineWidth = 6; ctx.strokeRect(34, 34, w - 68, h - 68)
    ctx.lineWidth = 2; ctx.strokeRect(50, 50, w - 100, h - 100)
    // monogram roundel
    ctx.save(); ctx.translate(w / 2, h * 0.38)
    ctx.lineWidth = 4; ctx.strokeStyle = gold
    ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke()
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = gold
    ctx.font = '700 96px "Cormorant Garamond", Georgia, serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('SA', 0, 6)
    ctx.restore()
    // wordmark
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = c.ink
    ctx.font = '700 84px "Cormorant Garamond", Georgia, serif'
    ctx.letterSpacing = '12px'
    ctx.fillText('SATISH ART', w / 2, h * 0.72)
    ctx.fillStyle = c.sub
    ctx.font = '600 26px "DM Sans", Arial, sans-serif'
    ctx.letterSpacing = '10px'
    ctx.fillText('EST. 1991 · KEDGAON', w / 2, h * 0.83)
    ctx.letterSpacing = '0px'
  })
}
