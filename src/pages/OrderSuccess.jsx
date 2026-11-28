import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { formatPrice } from '../lib/format'

export default function OrderSuccess() {
  const { state } = useLocation()

  return (
    <div className="success">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}>
        <motion.div className="success__icon" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }}>
          <Check size={42} />
        </motion.div>
        <span className="eyebrow">Thank you</span>
        <h1 style={{ fontSize: 'clamp(44px, 7vw, 76px)', margin: '16px 0' }}>Your order is placed</h1>
        {state?.order_number ? (
          <p className="muted" style={{ maxWidth: 460, margin: '0 auto 34px' }}>
            Order <b className="gold">{state.order_number}</b> for <b className="gold">{formatPrice(state.total)}</b> has been received.
            We'll call to confirm and then dispatch it — pay in cash on delivery.
          </p>
        ) : (
          <p className="muted" style={{ margin: '0 auto 34px' }}>We've received your order.</p>
        )}
        <div className="hero__cta" style={{ justifyContent: 'center' }}>
          <Link to="/account/orders" className="btn btn-gold">Track my orders</Link>
          <Link to="/shop" className="btn btn-ghost">Continue shopping</Link>
        </div>
      </motion.div>
    </div>
  )
}
