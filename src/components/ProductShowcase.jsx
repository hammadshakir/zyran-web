import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { formatPrice } from '../lib/format'

/** Bundled photos, used only when the database has no product photos to show. */
const FALLBACK = [
  { name: 'Crown', image_url: '/products/crown.jpg' },
  { name: 'Naz e Gul', image_url: '/products/naz-e-gul.jpg' },
  { name: 'White Mirage', image_url: '/products/white-mirage.jpg' },
  { name: '9 to 5', image_url: '/products/9-to-5.jpg' },
]

/**
 * Floating framed product photo that cross-fades through the collection.
 * Reads the live products, so photos and prices changed in the admin panel show up here.
 */
export default function ProductShowcase({ products, loading = false, start = 0, className = '', showTags = false }) {
  const [step, setStep] = useState(start)
  const [failed, setFailed] = useState([])

  const photos = useMemo(() => {
    const ok = (p) => p.image_url && !failed.includes(p.image_url)
    const live = (products || []).filter(ok)
    return live.length ? live : FALLBACK.filter(ok)
  }, [products, failed])

  useEffect(() => {
    if (photos.length < 2) return
    const t = setInterval(() => setStep((s) => s + 1), 4500)
    return () => clearInterval(t)
  }, [photos.length])

  const current = loading || !photos.length ? null : photos[step % photos.length]

  return (
    <>
      <div className={`showcase ${className}`}>
        <AnimatePresence initial={false}>
          {current && (
            <motion.img
              key={current.image_url}
              src={current.image_url}
              alt={current.name}
              onError={() => setFailed((f) => [...f, current.image_url])}
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            />
          )}
        </AnimatePresence>
      </div>
      {showTags && current && (
        <>
          <div className="hero__tag" style={{ top: '14%', left: 0 }}>
            <span className="muted">Fragrance</span>
            <b>{current.name}</b>
          </div>
          {current.price != null && (
            <div className="hero__tag" style={{ bottom: '12%', right: 0 }}>
              <span className="muted">Price</span>
              <b>{formatPrice(current.price)}</b>
            </div>
          )}
        </>
      )}
    </>
  )
}
