import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { FREE_SHIPPING_THRESHOLD } from '../lib/config'
import { formatPrice } from '../lib/format'
import ProductMedia from './ProductMedia'

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, shipping, total } = useCart()
  const navigate = useNavigate()
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => e.key === 'Escape' && closeCart()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [isOpen, closeCart])

  const goCheckout = () => {
    closeCart()
    navigate('/checkout')
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div className="overlay" onClick={closeCart} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            className="drawer"
            role="dialog"
            aria-label="Shopping bag"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="drawer__head">
              <h3>Your bag</h3>
              <button className="icon-btn" onClick={closeCart} aria-label="Close bag">
                <X size={20} />
              </button>
            </div>

            <div className="drawer__body">
              {items.length === 0 ? (
                <div className="empty">
                  <h3>Your bag is empty</h3>
                  <p>Find a scent that feels like you.</p>
                  <Link to="/shop" onClick={closeCart} className="btn btn-gold" style={{ marginTop: 26 }}>
                    Explore the collection
                  </Link>
                </div>
              ) : (
                <>
                  <div style={{ padding: '14px 0 6px', fontSize: 13 }} className="muted">
                    {remaining > 0 ? (
                      <>Add <span className="gold">{formatPrice(remaining)}</span> more for free delivery</>
                    ) : (
                      <span className="gold">You've unlocked free delivery ✦</span>
                    )}
                    <div className="ship-bar">
                      <span style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} />
                    </div>
                  </div>
                  {items.map((item) => (
                    <motion.div layout key={item.id} className="line-item">
                      <ProductMedia product={item} label="" />
                      <div>
                        <Link to={`/product/${item.slug}`} onClick={closeCart}>
                          <h4>{item.name}</h4>
                        </Link>
                        <div className="muted" style={{ fontSize: 12 }}>{item.size_ml}ml · {formatPrice(item.price)}</div>
                        <div className="qty">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label="Decrease">
                            <Minus size={13} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            disabled={item.quantity >= Math.min(20, item.stock ?? 20)}
                            aria-label="Increase"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="price" style={{ fontSize: 18 }}>{formatPrice(item.price * item.quantity)}</div>
                        <button className="icon-btn" onClick={() => removeItem(item.id)} aria-label="Remove" style={{ marginTop: 6 }}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="drawer__foot">
                <div className="sum-row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                <div className="sum-row"><span>Delivery</span><span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
                <div className="sum-row total"><span>Total</span><span className="price">{formatPrice(total)}</span></div>
                <button className="btn btn-gold btn-block" onClick={goCheckout}>Checkout</button>
                <p className="hint center">Cash on delivery available nationwide</p>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
