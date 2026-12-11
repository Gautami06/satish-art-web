import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, Link } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { CartProvider } from './context/CartContext'
import { CatalogProvider } from './context/CatalogContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import { Spinner } from './components/ui'
import { BASE } from './lib/asset'

const Products = lazy(() => import('./pages/Products'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Gallery = lazy(() => import('./pages/Gallery'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Track = lazy(() => import('./pages/Track'))
const Contact = lazy(() => import('./pages/Contact'))
const Policy = lazy(() => import('./pages/Policy'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

function NotFound() {
  return (
    <section className="sec page wrap center">
      <h1 className="h1">404</h1>
      <p className="lead">Page not found.</p>
      <Link to="/" className="btn btn--primary mt">Home</Link>
    </section>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={BASE.replace(/\/$/, '') || undefined}>
      <CatalogProvider>
        <CartProvider>
          <Toaster position="bottom-center" toastOptions={{ style: { background: '#15171c', color: '#fff', border: '1px solid rgba(233,210,154,.25)' } }} />
          <Suspense fallback={<div className="page sec"><Spinner /></div>}>
            <Routes>
              <Route path="/admin/*" element={<AdminApp />} />
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="products" element={<Products />} />
                <Route path="products/:id" element={<ProductDetail />} />
                <Route path="gallery" element={<Gallery />} />
                <Route path="cart" element={<Cart />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="track" element={<Track />} />
                <Route path="contact" element={<Contact />} />
                <Route path="policy/:slug" element={<Policy />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </CartProvider>
      </CatalogProvider>
    </BrowserRouter>
  )
}
