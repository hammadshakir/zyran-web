import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShoppingBag } from 'lucide-react'
import BottleArt from './BottleArt'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../lib/format'

export default function ProductCard({ product, index = 0 }) {
  const { addItem } = useCart()
  const [imgFailed, setImgFailed] = useState(false)
  const soldOut = product.stock <= 0
  const onSale = product.compare_at_price && Number(product.compare_at_price) > Number(product.price)

  return (
    <motion.article
      className="pcard"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay: (index % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="pcard__media" style={{ '--tint': product.accent || '#c9a96e' }}>
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          {product.image_url && !imgFailed ? (
            <img src={product.image_url} alt={product.name} loading="lazy" onError={() => setImgFailed(true)} />
          ) : (
            <div className="bottle-wrap">
              <BottleArt color={product.accent} label={product.name.split(' ')[0].toUpperCase().slice(0, 9)} />
            </div>
          )}
        </Link>
        <div className="pcard__badges">
          {soldOut && <span className="badge badge-cancelled">Sold out</span>}
          {!soldOut && onSale && <span className="badge badge-gold">Sale</span>}
        </div>
        {!soldOut && (
          <div className="pcard__quick">
            <button className="btn btn-gold btn-sm btn-block" onClick={() => addItem(product)}>
              <ShoppingBag size={15} /> Add to bag
            </button>
          </div>
        )}
      </div>
      <div className="pcard__body">
        <div>
          <Link to={`/product/${product.slug}`}>
            <h3 className="pcard__name">{product.name}</h3>
          </Link>
          <div className="pcard__meta">
            {product.category} · {product.size_ml}ml
          </div>
        </div>
        <div className="price">
          {onSale && <s>{formatPrice(product.compare_at_price)}</s>}
          {formatPrice(product.price)}
        </div>
      </div>
    </motion.article>
  )
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="grid-products">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="skeleton" style={{ aspectRatio: '4 / 5' }} />
          <div className="skeleton" style={{ height: 22, marginTop: 18, width: '60%' }} />
        </div>
      ))}
    </div>
  )
}
