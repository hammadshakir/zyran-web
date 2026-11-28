import { useState } from 'react'
import BottleArt from './BottleArt'

/** Shows the product photo, or a tinted SVG bottle if there is none / it fails to load. */
export default function ProductMedia({ product, className = 'thumb', label }) {
  const [failed, setFailed] = useState(false)
  const showImage = product?.image_url && !failed
  return (
    <div className={className} style={{ '--tint': product?.accent || '#c9a96e' }}>
      {showImage ? (
        <img src={product.image_url} alt={product.name || product.product_name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <BottleArt color={product?.accent || '#c9a96e'} label={label ?? 'IZAURA'} />
      )}
    </div>
  )
}
