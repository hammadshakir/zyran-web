import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, Minus, Plus, Package, ShieldCheck, ShoppingBag, Truck } from 'lucide-react'
import BottleArt from '../components/BottleArt'
import ProductCard from '../components/ProductCard'
import PageLoader from '../components/PageLoader'
import { supabase } from '../lib/supabase'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../lib/format'
import { FREE_SHIPPING_THRESHOLD } from '../lib/config'

const ease = [0.22, 1, 0.36, 1]

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addItem } = useCart()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(1)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setQty(1)
    setImgFailed(false)
    ;(async () => {
      const { data } = await supabase.from('products').select('*').eq('slug', slug).eq('is_active', true).maybeSingle()
      if (!active) return
      setProduct(data)
      setLoading(false)
      if (data) {
        document.title = `${data.name} — Zyran Fragrances`
        const { data: rel } = await supabase
          .from('products')
          .select('*')
          .eq('is_active', true)
          .eq('category', data.category)
          .neq('id', data.id)
          .limit(4)
        if (active) setRelated(rel || [])
      }
    })()
    return () => {
      active = false
      document.title = 'Zyran Fragrances — Luxury Perfumes'
    }
  }, [slug])

  if (loading) return <PageLoader full />

  if (!product) {
    return (
      <div className="success">
        <div>
          <h1 style={{ fontSize: 56 }}>Fragrance not found</h1>
          <p className="muted" style={{ margin: '14px 0 28px' }}>It may have been retired from the collection.</p>
          <Link to="/shop" className="btn btn-gold">Back to shop</Link>
        </div>
      </div>
    )
  }

  const soldOut = product.stock <= 0
  const low = !soldOut && product.stock <= 5
  const maxQty = Math.min(20, product.stock)
  const onSale = product.compare_at_price && Number(product.compare_at_price) > Number(product.price)

  const pyramid = [
    ['Top', product.top_notes],
    ['Heart', product.heart_notes],
    ['Base', product.base_notes],
  ].filter(([, notes]) => notes?.length)

  return (
    <>
      <div className="container pd">
        <motion.div className="pd__media" style={{ '--tint': product.accent }} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease }}>
          {product.image_url && !imgFailed ? (
            <img src={product.image_url} alt={product.name} onError={() => setImgFailed(true)} />
          ) : (
            <BottleArt color={product.accent} label={product.name.split(' ')[0].toUpperCase().slice(0, 9)} />
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.15, ease }}>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link><ChevronRight size={12} />
            <Link to="/shop">Shop</Link><ChevronRight size={12} />
            <Link to={`/shop?category=${product.category}`}>{product.category}</Link>
          </nav>

          <h1>{product.name}</h1>
          {product.tagline && <p className="pd__tagline">{product.tagline}</p>}

          <div className="pd__price">
            <span className="price">{formatPrice(product.price)}</span>
            {onSale && <s className="muted serif" style={{ fontSize: 22 }}>{formatPrice(product.compare_at_price)}</s>}
            {onSale && <span className="badge badge-gold">Save {Math.round((1 - product.price / product.compare_at_price) * 100)}%</span>}
          </div>

          <div className="specs">
            <div><small>Size</small>{product.size_ml} ml</div>
            <div><small>Type</small>{product.concentration}</div>
            <div><small>For</small>{product.gender}</div>
          </div>

          {product.description && (
            <p className="muted" style={{ marginBottom: 30, fontSize: 15.5, whiteSpace: 'pre-line' }}>{product.description}</p>
          )}

          <div className="buy-row">
            <div className="qty lg">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={soldOut || qty <= 1} aria-label="Decrease">
                <Minus size={15} />
              </button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={soldOut || qty >= maxQty} aria-label="Increase">
                <Plus size={15} />
              </button>
            </div>
            <button className="btn btn-ghost" disabled={soldOut} onClick={() => addItem(product, qty)}>
              <ShoppingBag size={16} /> Add to bag
            </button>
            <button
              className="btn btn-gold"
              disabled={soldOut}
              onClick={() => {
                addItem(product, qty, { silent: true })
                navigate('/checkout')
              }}
            >
              {soldOut ? 'Sold out' : 'Buy now'}
            </button>
          </div>

          <div className="stock-note">
            <span className={`dot ${soldOut ? 'out' : low ? 'low' : ''}`} />
            {soldOut ? 'Currently out of stock' : low ? `Only ${product.stock} left — order soon` : 'In stock, ready to ship'}
          </div>

          {pyramid.length > 0 && (
            <div className="pyramid">
              {pyramid.map(([label, notes], i) => (
                <motion.div
                  className="pyramid__row"
                  key={label}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.8, ease }}
                >
                  <h5>{label} notes</h5>
                  <div className="notes">
                    {notes.map((n) => <span className="note" key={n}>{n}</span>)}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          <div className="perks">
            <div className="perk"><Truck size={18} />Free delivery over {formatPrice(FREE_SHIPPING_THRESHOLD)}</div>
            <div className="perk"><ShieldCheck size={18} />Cash on delivery</div>
            <div className="perk"><Package size={18} />Sealed & carefully packed</div>
          </div>
        </motion.div>
      </div>

      {related.length > 0 && (
        <section className="section" style={{ paddingTop: 40 }}>
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">You may also love</span>
                <h2 className="section-title">More <em>{product.category}</em></h2>
              </div>
            </div>
            <div className="grid-products">
              {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
