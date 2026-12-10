import { useTranslation } from 'react-i18next'
import { usePageTitle } from '../lib/seo'
import { SectionHead, ProductCard, Spinner } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'

export default function Products() {
  const { t } = useTranslation()
  usePageTitle(t('products.all'))
  const { products, loading } = useCatalog()
  return (
    <section className="sec page">
      <div className="wrap">
        <SectionHead tag={t('products.tag')} title={t('products.all')} sub={t('products.sub')} />
        {loading ? <Spinner /> : (
          <div className="grid4">
            {products.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
          </div>
        )}
        <p className="muted small mt-lg">{t('products.gst_note')}</p>
      </div>
    </section>
  )
}
