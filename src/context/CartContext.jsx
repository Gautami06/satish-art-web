import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartCtx = createContext(null)
const KEY = 'sa_cart_v2'

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
  })
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items))
    } catch {
      // Designs with large images can exceed browser storage; keep the cart in memory for this visit.
      console.warn('Cart too large to save in this browser')
    }
  }, [items])

  const api = useMemo(() => ({
    items,
    count: items.length,
    /** design: { text, sub, textColor, logo, photo, mockup } (data URLs) or null */
    add(product, qty, color, design = null) {
      setItems((prev) => {
        if (!design) {
          const key = `${product.id}|${color || ''}`
          const i = prev.findIndex((x) => x.key === key)
          if (i >= 0) {
            const next = [...prev]
            next[i] = { ...next[i], qty: next[i].qty + qty }
            return next
          }
          return [...prev, { key, id: product.id, qty, color: color || '' }]
        }
        // Custom designs are always their own line.
        const key = `${product.id}|${color || ''}|d${Date.now().toString(36)}`
        return [...prev, { key, id: product.id, qty, color: color || '', design }]
      })
    },
    setQty(key, qty) {
      setItems((prev) => prev.map((x) => (x.key === key ? { ...x, qty: Math.max(1, qty) } : x)))
    },
    remove(key) { setItems((prev) => prev.filter((x) => x.key !== key)) },
    clear() { setItems([]) },
  }), [items])

  return <CartCtx.Provider value={api}>{children}</CartCtx.Provider>
}

export const useCart = () => useContext(CartCtx)
