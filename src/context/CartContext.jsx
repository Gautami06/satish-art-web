import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartCtx = createContext(null)
const KEY = 'sa_cart_v1'

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
  })
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ }
  }, [items])

  const api = useMemo(() => ({
    items,
    count: items.length,
    add(product, qty, color) {
      setItems((prev) => {
        const key = `${product.id}|${color || ''}`
        const i = prev.findIndex((x) => x.key === key)
        if (i >= 0) {
          const next = [...prev]
          next[i] = { ...next[i], qty: next[i].qty + qty }
          return next
        }
        return [...prev, { key, id: product.id, qty, color: color || '' }]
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
