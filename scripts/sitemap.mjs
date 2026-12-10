// Writes dist/sitemap.xml and dist/robots.txt after the build.
// Set SITE_URL (or VITE_SITE_URL in .env) to your live domain, e.g. https://satishart.in
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

let site = process.env.SITE_URL || process.env.VITE_SITE_URL || ''
if (!site && existsSync('.env')) {
  const m = /^VITE_SITE_URL=(.*)$/m.exec(readFileSync('.env', 'utf8'))
  if (m) site = m[1].trim()
}
site = (site || 'https://satishart.web.app').replace(/\/$/, '')
const base = (process.env.VITE_BASE || '/').replace(/\/$/, '')

const seed = readFileSync('src/data/seed.js', 'utf8')
const products = [...seed.matchAll(/id: '([a-z0-9-]+)', model:/g)].map((m) => m[1])
const pages = ['/', '/products', '/gallery', '/contact', '/track', '/policy/privacy', '/policy/terms', '/policy/refund', '/policy/shipping', ...products.map((p) => `/products/${p}`)]
const today = new Date().toISOString().slice(0, 10)

const root = site + base
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${root}${p}</loc><lastmod>${today}</lastmod><priority>${p === '/' ? '1.0' : p.startsWith('/products') ? '0.8' : '0.5'}</priority></url>`).join('\n')}
</urlset>
`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: ${base}/admin\nDisallow: ${base}/checkout\nDisallow: ${base}/cart\n\nSitemap: ${root}/sitemap.xml\n`)
console.log(`sitemap: ${pages.length} URLs for ${root}`)
