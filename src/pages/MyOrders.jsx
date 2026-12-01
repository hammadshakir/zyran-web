import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDate, formatPrice } from '../lib/format'
import PageLoader from '../components/PageLoader'
import ProductMedia from '../components/ProductMedia'
import StatusBadge from '../components/StatusBadge'

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

export default function MyOrders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return
        setOrders(data || [])
        setLoading(false)
      })
    // live status updates (sent by useOrderStatusNotifications)
    const onUpdate = (e) => {
      const next = e.detail
      setOrders((list) => list.map((o) => (o.id === next.id ? { ...o, ...next, order_items: o.order_items } : o)))
    }
    window.addEventListener('order-updated', onUpdate)
    return () => {
      active = false
      window.removeEventListener('order-updated', onUpdate)
    }
  }, [user.id])

  return (
    <>
      <section className="page-head" style={{ paddingBottom: 40 }}>
        <span className="eyebrow">My account</span>
        <h1>My orders</h1>
        <p className="muted" style={{ marginTop: 12 }}>Status updates appear here live and are also sent to your email.</p>
      </section>

      <section className="container" style={{ maxWidth: 860, paddingBottom: 110 }}>
        {loading ? (
          <PageLoader />
        ) : orders.length === 0 ? (
          <div className="empty card">
            <h3>No orders yet</h3>
            <p>When you place an order, it will appear here.</p>
            <Link to="/shop" className="btn btn-gold" style={{ marginTop: 24 }}>Start shopping</Link>
          </div>
        ) : (
          orders.map((o, idx) => {
            const step = STEPS.indexOf(o.status)
            return (
              <motion.div
                className="card order-card"
                key={o.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx, 6) * 0.06, duration: 0.7 }}
              >
                <div className="order-card__head">
                  <div>
                    <div className="serif" style={{ fontSize: 24 }}>{o.order_number}</div>
                    <div className="hint">{formatDate(o.created_at, true)}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <StatusBadge status={o.status} />
                    <span className="price">{formatPrice(o.total)}</span>
                  </div>
                </div>
                {o.status !== 'cancelled' && (
                  <div className="timeline" aria-label={`Status: ${o.status}`}>
                    {STEPS.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}
                  </div>
                )}
                {o.order_items.map((it) => (
                  <div key={it.id} className="line-item" style={{ gridTemplateColumns: '56px 1fr auto' }}>
                    <ProductMedia product={it} className="thumb sm" label="" />
                    <div>
                      <div style={{ fontWeight: 600 }}>{it.product_name}</div>
                      <div className="hint">{it.size_ml}ml × {it.quantity}</div>
                    </div>
                    <div className="muted">{formatPrice(it.line_total)}</div>
                  </div>
                ))}
                <div className="hint" style={{ marginTop: 14 }}>
                  Delivering to {o.address}, {o.city} · Cash on delivery
                </div>
              </motion.div>
            )
          })
        )}
      </section>
    </>
  )
}
