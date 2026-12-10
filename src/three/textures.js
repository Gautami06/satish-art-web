import * as THREE from 'three'

// Procedural canvas textures — no external assets, party-neutral designs.
const cache = new Map()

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
  cache.set(key, tex)
  return tex
}

function emblem(ctx, cx, cy, r, fg, bg) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = bg
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = fg
  ctx.lineWidth = r * 0.08
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke()
  // 24-spoke sunburst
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

function brandText(ctx, x, y, size, color, text = 'SATISH ART') {
  ctx.fillStyle = color
  ctx.font = `800 ${size}px "Cormorant Garamond", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}

export function flagTexture(color = '#FF6B00') {
  return make('flag' + color, 1024, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, shade(color, 0.08)); g.addColorStop(1, shade(color, -0.08))
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(242,191,60,.95)'
    ctx.fillRect(0, h * 0.06, w, h * 0.035); ctx.fillRect(0, h * 0.905, w, h * 0.035)
    const fg = isLight(color) ? '#0A1A0F' : '#FFFFFF'
    emblem(ctx, w * 0.5, h * 0.42, h * 0.22, '#F2BF3C', isLight(color) ? '#0A1A0F' : 'rgba(0,0,0,.18)')
    brandText(ctx, w * 0.5, h * 0.78, 92, fg)
  })
}

export function sareeTexture(color = '#FF6B00') {
  return make('saree' + color, 512, 1024, (ctx, w, h) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h)
    // body motifs
    ctx.fillStyle = 'rgba(242,191,60,.55)'
    for (let y = 40; y < h * 0.78; y += 70) {
      for (let x = (y / 70) % 2 ? 35 : 70; x < w * 0.8; x += 70) {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill()
      }
    }
    // zari border (right edge + pallu at bottom)
    const gold = ctx.createLinearGradient(0, 0, 0, 40)
    gold.addColorStop(0, '#F7D774'); gold.addColorStop(1, '#C99A1E')
    ctx.fillStyle = gold
    ctx.fillRect(w * 0.84, 0, w * 0.16, h)
    ctx.fillRect(0, h * 0.8, w, h * 0.2)
    ctx.fillStyle = shade(color, -0.15)
    for (let y = 10; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(w * 0.92, y); ctx.lineTo(w * 0.96, y + 14); ctx.lineTo(w * 0.92, y + 28); ctx.lineTo(w * 0.88, y + 14); ctx.fill() }
    emblem(ctx, w * 0.42, h * 0.9, 60, shade(color, -0.2), 'rgba(255,255,255,.25)')
  })
}

export function mufflerTexture(color = '#FF6B00') {
  return make('muffler' + color, 256, 1024, (ctx, w, h) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = isLight(color) ? '#FF6B00' : '#FFFFFF'
    ctx.fillRect(0, h * 0.06, w, 22); ctx.fillRect(0, h * 0.94 - 22, w, 22)
    ctx.fillStyle = '#138808'
    ctx.fillRect(0, h * 0.06 + 30, w, 14); ctx.fillRect(0, h * 0.94 - 52, w, 14)
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 2)
    brandText(ctx, 0, 0, 74, isLight(color) ? '#0A1A0F' : '#FFFFFF')
    ctx.restore()
    // fringe
    ctx.fillStyle = shade(color, -0.2)
    for (let x = 0; x < w; x += 10) { ctx.fillRect(x, 0, 4, 24); ctx.fillRect(x, h - 24, 4, 24) }
  })
}

export function bannerTexture(color = '#FF6B00') {
  return make('banner' + color, 1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, shade(color, -0.12)); g.addColorStop(1, shade(color, 0.12))
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,.12)'
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(w * 0.65 + i * 40, 0); ctx.lineTo(w * 0.55 + i * 40, h); ctx.lineTo(w * 0.57 + i * 40, h); ctx.lineTo(w * 0.67 + i * 40, 0); ctx.fill() }
    // portrait placeholder
    ctx.fillStyle = 'rgba(255,255,255,.9)'
    ctx.beginPath(); ctx.arc(w * 0.17, h * 0.42, h * 0.22, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = shade(color, -0.25)
    ctx.beginPath(); ctx.arc(w * 0.17, h * 0.36, h * 0.08, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(w * 0.17, h * 0.58, h * 0.14, h * 0.09, 0, Math.PI, 0); ctx.fill()
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 86px "Cormorant Garamond", Georgia, serif'
    ctx.fillText('YOUR NAME', w * 0.33, h * 0.36)
    ctx.fillStyle = '#F2BF3C'
    ctx.font = '700 44px "DM Sans", Arial, sans-serif'
    ctx.fillText('Vote for Development', w * 0.33, h * 0.55)
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, h * 0.82, w, h * 0.18)
    ctx.fillStyle = '#fff'; ctx.font = '600 30px "DM Sans", Arial, sans-serif'
    ctx.fillText('Printed by SATISH ART • Kedgaon', w * 0.33, h * 0.91)
  })
}

export function stickerTexture(color = '#FF6B00') {
  return make('sticker' + color, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = color; ctx.fillRect(16, 16, w - 32, h - 32)
    emblem(ctx, w / 2, h * 0.42, 130, '#F2BF3C', isLight(color) ? '#0A1A0F' : 'rgba(0,0,0,.2)')
    brandText(ctx, w / 2, h * 0.82, 64, isLight(color) ? '#0A1A0F' : '#fff', 'VOTE')
  })
}

export function printTexture(color = '#FF6B00', label = 'SATISH ART') {
  return make('print' + color + label, 512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    const fg = isLight(color) ? '#FF6B00' : '#FFFFFF'
    emblem(ctx, w / 2, h * 0.4, 150, '#F2BF3C', isLight(color) ? 'rgba(255,107,0,.15)' : 'rgba(0,0,0,.18)')
    brandText(ctx, w / 2, h * 0.84, 70, fg, label)
  })
}
