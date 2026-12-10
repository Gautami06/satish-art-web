// Makes "/img/x.webp"-style paths work when the site is served from a sub-folder
// (e.g. GitHub Pages: https://user.github.io/satish-art-web/). Full URLs and data: URLs pass through.
export const BASE = import.meta.env.BASE_URL || '/'
export const asset = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') ? BASE + p.slice(1) : p)
export const siteUrl = (path = '') => `${location.origin}${BASE}${path.replace(/^\//, '')}`
