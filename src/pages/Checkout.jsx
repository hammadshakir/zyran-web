import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { supabase } from '../lib/supabase'
import { errorMessage, formatPrice } from '../lib/format'
import ProductMedia from '../components/ProductMedia'

export default function Checkout() {
  const { user, profile } = useAuth()
  const { items, subtotal, shipping, total, clearCart, refreshCart } = useCart()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    refreshCart()
  }, [refreshCart])

  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    address: '',
    city: '',
    postal_code: '',
    notes: '',
  })

  useEffect(() => {
    setForm((f) => ({
      ...f,
      customer_name: f.customer_name || profile?.full_name || user?.user_metadata?.full_name || '',
      phone: f.phone || profile?.phone || '',
    }))
  }, [profile, user])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())) {
      toast.error('Please enter a valid phone number')
      return
    }
    setBusy(true)
    const { data, error } = await supabase.rpc('place_order', {
      p_items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
      p_customer: form,
    })
    if (error) {
      setBusy(false)
      toast.error(errorMessage(error))
      return
    }
    // remember phone for next time (non-blocking)
    if (form.phone && form.phone !== profile?.phone) {
      supabase.from('profiles').update({ phone: form.phone.trim() }).eq('id', user.id).then(() => {})
    }
    clearCart()
    navigate('/order-success', { replace: true, state: data })
  }

  if (items.length === 0) {
    return (
      <div className="success">
        <div>
          <h1 style={{ fontSize: 56 }}>Your bag is empty</h1>
          <p className="muted" style={{ margin: '14px 0 28px' }}>Add a fragrance before checking out.</p>
          <Link to="/shop" className="btn btn-gold">Explore the collection</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <section className="page-head" style={{ paddingBottom: 40 }}>
        <span className="eyebrow">Secure checkout</span>
        <h1>Checkout</h1>
      </section>

      <form className="container checkout" onSubmit={submit}>
        <motion.div className="card panel" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <h3>Delivery details</h3>
          <div className="form-grid">
            <div className="field span-2">
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="input" required maxLength={120} value={form.customer_name} onChange={set('customer_name')} autoComplete="name" />
            </div>
            <div className="field">
              <label className="label" htmlFor="phone">Phone</label>
              <input id="phone" className="input" required type="tel" placeholder="03XX XXXXXXX" value={form.phone} onChange={set('phone')} autoComplete="tel" />
            </div>
            <div className="field">
              <label className="label" htmlFor="email">Email</label>
              <input id="email" className="input" value={user?.email || ''} disabled />
            </div>
            <div className="field span-2">
              <label className="label" htmlFor="address">Address</label>
              <input id="address" className="input" required maxLength={500} placeholder="House, street, area" value={form.address} onChange={set('address')} autoComplete="street-address" />
            </div>
            <div className="field">
              <label className="label" htmlFor="city">City</label>
              <input id="city" className="input" required maxLength={80} value={form.city} onChange={set('city')} autoComplete="address-level2" />
            </div>
            <div className="field">
              <label className="label" htmlFor="postal">Postal code <span className="hint">(optional)</span></label>
              <input id="postal" className="input" maxLength={20} value={form.postal_code} onChange={set('postal_code')} autoComplete="postal-code" />
            </div>
            <div className="field span-2">
              <label className="label" htmlFor="notes">Order notes <span className="hint">(optional)</span></label>
              <textarea id="notes" className="textarea" maxLength={500} placeholder="Gift wrapping, landmark, delivery time…" value={form.notes} onChange={set('notes')} />
            </div>
          </div>

          <div className="divider" />
          <h3 style={{ fontSize: 24, marginBottom: 14 }}>Payment</h3>
          <div className="pay-opt">
            <span className="radio" />
            <div>
              <b>Cash on delivery</b>
              <div className="hint">Pay in cash when your order arrives.</div>
            </div>
          </div>
        </motion.div>

        <motion.aside className="card panel summary" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }}>
          <h3>Order summary</h3>
          {items.map((i) => (
            <div key={i.id} className="line-item" style={{ gridTemplateColumns: '56px 1fr auto' }}>
              <ProductMedia product={i} className="thumb sm" label="" />
              <div>
                <div style={{ fontWeight: 600 }}>{i.name}</div>
                <div className="hint">{i.size_ml}ml × {i.quantity}</div>
              </div>
              <div className="price" style={{ fontSize: 17 }}>{formatPrice(i.price * i.quantity)}</div>
            </div>
          ))}
          <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
            <div className="sum-row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <div className="sum-row"><span>Delivery</span><span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
            <div className="divider" style={{ margin: '6px 0' }} />
            <div className="sum-row total"><span>Total</span><span className="price">{formatPrice(total)}</span></div>
          </div>
          <button type="submit" className="btn btn-gold btn-block" style={{ marginTop: 26 }} disabled={busy}>
            {busy ? <span className="spinner spinner-sm" /> : <Lock size={15} />} {busy ? 'Placing order…' : 'Place order'}
          </button>
          <p className="hint center" style={{ marginTop: 12 }}>Final prices and stock are confirmed when you place the order.</p>
        </motion.aside>
      </form>
    </>
  )
}
