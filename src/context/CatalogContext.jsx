import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { listProducts } from '../lib/api'

const Ctx = createContext({ products: [], byId: {}, loading: true, reload: () => {} })

/** Loads the active catalogue once and shares it across pages. */
export function CatalogProvider({ children }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setProducts(await listProducts())
      setError(null)
    } catch (e) {
      console.error(e)
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { reload() }, [reload])

  const byId = Object.fromEntries(products.map((p) => [p.id, p]))
  return <Ctx.Provider value={{ products, byId, loading, error, reload }}>{children}</Ctx.Provider>
}

export const useCatalog = () => useContext(Ctx)
