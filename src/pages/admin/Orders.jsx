import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { ORDER_STATUSES } from '../../lib/config'
import { errorMessage, formatDate, formatPrice } from '../../lib/format'
import PageLoader from '../../components/PageLoader'
import StatusBadge from '../../components/StatusBadge'

const PAGE_SIZE = 20

export default function Orders() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'all'
  const page = Math.max(0, parseInt(params.get('page') || '0', 10))
  const [search, setSearch] = useState(params.get('q') || '')
  const [orders, setOrders] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const q = params.get('q') || ''

  // debounce search into the URL
  useEffect(() => {
    const t = setTimeout(() => {
      if (search === q) return
      const next = new URLSearchParams(params)
      search ? next.set('q', search) : next.delete('q')
      next.delete('page')
      setParams(next, { replace: true })
    }, 350)
    return () => clearTimeout(t)
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true
    setLoading(true)
    let query = supabase
      .from('orders')
      .select('id, order_number, customer_name, phone, city, total, status, payment_status, created_at, order_items(quantity)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
    if (status !== 'all') query = query.eq('status', status)
    const term = q.replace(/[,()%*]/g, ' ').trim()
    if (term) query = query.or(`order_number.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%,city.ilike.%${term}%`)

    query.then(({ data, count: c, error }) => {
      if (!active) return
      if (error) toast.error(errorMessage(error))
      setOrders(data || [])
      setCount(c || 0)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [status, page, q])

  const setStatus = (s) => {
    const next = new URLSearchParams(params)
    s === 'all' ? next.delete('status') : next.set('status', s)
    next.delete('page')
    setParams(next)
  }
  const goPage = (p) => {
    const next = new URLSearchParams(params)
    p ? next.set('page', String(p)) : next.delete('page')
    setParams(next)
  }

  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE))

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Sales</span>
          <h1>Orders</h1>
          <p>{count} order{count === 1 ? '' : 's'}{status !== 'all' ? ` · ${status}` : ''}</p>
        </div>
      </div>

      <div className="card box">
        <div className="toolbar" style={{ marginBottom: 10, paddingBottom: 18 }}>
          <div className="tabs">
            {['all', ...ORDER_STATUSES].map((s) => (
              <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s}</button>
            ))}
          </div>
          <label className="search">
            <Search size={16} />
            <input className="input" placeholder="Order #, name, phone, city" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>

        {loading ? (
          <PageLoader />
        ) : orders.length === 0 ? (
          <div className="empty"><h3>No orders found</h3></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th><th>Customer</th><th>Items</th><th>Status</th><th>Payment</th><th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="clickable" onClick={() => navigate(`/admin/orders/${o.id}`)}>
                    <td>
                      <b>{o.order_number}</b>
                      <div className="hint">{formatDate(o.created_at, true)}</div>
                    </td>
                    <td>
                      {o.customer_name}
                      <div className="hint">{o.phone} · {o.city}</div>
                    </td>
                    <td>{o.order_items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td><StatusBadge status={o.payment_status} /></td>
                    <td style={{ textAlign: 'right' }}>{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="pager">
            <span>Page {page + 1} of {pages}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => goPage(page - 1)}><ChevronLeft size={14} /> Prev</button>
              <button className="btn btn-ghost btn-sm" disabled={page + 1 >= pages} onClick={() => goPage(page + 1)}>Next <ChevronRight size={14} /></button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
