import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, Mail, MessageCircle, Phone, Send, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../lib/config'
import { errorMessage, formatDate, formatPrice } from '../../lib/format'
import { sendStatusEmail, statusWhatsAppText } from '../../lib/notify'
import PageLoader from '../../components/PageLoader'
import ProductMedia from '../../components/ProductMedia'
import StatusBadge from '../../components/StatusBadge'

const NEXT_STEP = {
  pending: 'confirmed',
  confirmed: 'processing',
  processing: 'shipped',
  shipped: 'delivered',
}

const waNumber = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '')
  return digits.startsWith('0') ? `92${digits.slice(1)}` : digits
}

export default function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [emailing, setEmailing] = useState(false)

  useEffect(() => {
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) {
          toast.error('Order not found')
          navigate('/admin/orders', { replace: true })
          return
        }
        setOrder(data)
        setLoading(false)
      })
  }, [id, navigate])

  const update = async (changes, message) => {
    if (changes.status === 'cancelled' && !window.confirm('Cancel this order? Its items will be returned to stock.')) return
    setSaving(true)
    const { data, error } = await supabase.from('orders').update(changes).eq('id', id).select('*, order_items(*)').single()
    setSaving(false)
    if (error) return toast.error(errorMessage(error))
    const statusChanged = changes.status && changes.status !== order.status
    setOrder(data)
    toast.success(message || 'Order updated')
    if (statusChanged) notifyCustomer(data)
  }

  const notifyCustomer = async (target = order) => {
    if (!target.email) {
      toast('No customer email on this order. Use the WhatsApp update button instead.', { icon: 'ℹ️' })
      return
    }
    setEmailing(true)
    const result = await sendStatusEmail(target.id)
    setEmailing(false)
    if (result.sent) toast.success(`Status email sent to ${result.to}`)
    else if (result.skipped) toast(result.reason || 'Email skipped', { icon: 'ℹ️' })
    else toast.error(`Status saved, but the email was not sent: ${result.error}`, { duration: 7000 })
  }

  const remove = async () => {
    if (!window.confirm(`Delete order ${order.order_number} permanently? This cannot be undone.\n\n(Stock is not restored — cancel the order first if you want that.)`)) return
    const { error } = await supabase.from('orders').delete().eq('id', id)
    if (error) return toast.error(errorMessage(error))
    toast.success('Order deleted')
    navigate('/admin/orders', { replace: true })
  }

  if (loading) return <PageLoader />

  const next = NEXT_STEP[order.status]

  return (
    <>
      <div className="admin-head">
        <div>
          <Link to="/admin/orders" className="link" style={{ fontSize: 13, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <ArrowLeft size={14} /> Orders
          </Link>
          <h1 style={{ marginTop: 10 }}>{order.order_number}</h1>
          <p>Placed {formatDate(order.created_at, true)} · <StatusBadge status={order.status} /></p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {next && (
            <button className="btn btn-gold btn-sm" disabled={saving} onClick={() => update({ status: next }, `Marked as ${next}`)}>
              Mark as {next}
            </button>
          )}
          {order.status === 'delivered' && order.payment_status === 'unpaid' && (
            <button className="btn btn-gold btn-sm" disabled={saving} onClick={() => update({ payment_status: 'paid' }, 'Marked as paid')}>
              Mark as paid
            </button>
          )}
        </div>
      </div>

      <div className="two-col">
        <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
          <div className="card box">
            <div className="box__head"><h3>Items</h3></div>
            {order.order_items.map((it) => (
              <div key={it.id} className="line-item" style={{ gridTemplateColumns: '56px 1fr auto' }}>
                <ProductMedia product={it} className="thumb sm" label="" />
                <div>
                  <b>{it.product_name}</b>
                  <div className="hint">{it.size_ml}ml · {formatPrice(it.unit_price)} × {it.quantity}</div>
                </div>
                <div>{formatPrice(it.line_total)}</div>
              </div>
            ))}
            <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
              <div className="sum-row"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
              <div className="sum-row"><span>Delivery</span><span>{Number(order.shipping_fee) === 0 ? 'Free' : formatPrice(order.shipping_fee)}</span></div>
              <div className="sum-row total"><span>Total</span><span className="price">{formatPrice(order.total)}</span></div>
            </div>
          </div>

          {order.notes && (
            <div className="card box">
              <div className="box__head"><h3>Customer note</h3></div>
              <p className="muted" style={{ whiteSpace: 'pre-line' }}>{order.notes}</p>
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
          <div className="card box">
            <div className="box__head"><h3>Manage</h3></div>
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="field">
                <label className="label" htmlFor="status">Order status</label>
                <select id="status" className="select" value={order.status} disabled={saving} onChange={(e) => update({ status: e.target.value })}>
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="payment">Payment status</label>
                <select id="payment" className="select" value={order.payment_status} disabled={saving} onChange={(e) => update({ payment_status: e.target.value })}>
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
                <span className="hint">Payment method: Cash on delivery</span>
              </div>
            </div>
          </div>

          <div className="card box">
            <div className="box__head"><h3>Customer</h3></div>
            <dl className="kv">
              <dt>Name</dt><dd>{order.customer_name}</dd>
              <dt>Phone</dt><dd>{order.phone}</dd>
              <dt>Email</dt><dd>{order.email || '—'}</dd>
              <dt>Address</dt><dd>{order.address}</dd>
              <dt>City</dt><dd>{order.city}{order.postal_code ? ` ${order.postal_code}` : ''}</dd>
            </dl>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 20 }}>
              <a className="btn btn-ghost btn-sm" href={`tel:${order.phone}`}><Phone size={14} /> Call</a>
              <a className="btn btn-ghost btn-sm" href={`https://wa.me/${waNumber(order.phone)}`} target="_blank" rel="noreferrer"><MessageCircle size={14} /> WhatsApp</a>
              <a
                className="btn btn-ghost btn-sm"
                href={`https://wa.me/${waNumber(order.phone)}?text=${encodeURIComponent(statusWhatsAppText(order))}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={14} /> WhatsApp status update
              </a>
              {order.email && (
                <button className="btn btn-ghost btn-sm" disabled={emailing} onClick={() => notifyCustomer()}>
                  <Send size={14} /> {emailing ? 'Sending…' : 'Resend status email'}
                </button>
              )}
              {order.email && <a className="btn btn-ghost btn-sm" href={`mailto:${order.email}?subject=Your Zyran Fragrances order ${order.order_number}`}><Mail size={14} /> Email</a>}
            </div>
          </div>

          <button className="btn btn-danger btn-sm" onClick={remove}><Trash2 size={14} /> Delete order</button>
        </div>
      </div>
    </>
  )
}
