import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, Banknote, Clock, Package, Plus, RefreshCw, ShoppingCart, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { ORDER_STATUSES } from '../../lib/config'
import { errorMessage, formatDate, formatPrice } from '../../lib/format'
import PageLoader from '../../components/PageLoader'
import ProductMedia from '../../components/ProductMedia'
import StatusBadge from '../../components/StatusBadge'

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [s, r, l] = await Promise.all([
      supabase.rpc('admin_dashboard_stats'),
      supabase.from('orders').select('id, order_number, customer_name, city, total, status, created_at').order('created_at', { ascending: false }).limit(8),
      supabase.from('products').select('id, name, slug, stock, image_url, accent').eq('is_active', true).lte('stock', 5).order('stock').limit(6),
    ])
    if (s.error) setError(errorMessage(s.error))
    setStats(s.data)
    setRecent(r.data || [])
    setLowStock(l.data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    // live-refresh when a new order comes in
    const channel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [load])

  if (loading && !stats) return <PageLoader />

  const by = stats?.by_status || {}
  const maxStatus = Math.max(1, ...ORDER_STATUSES.map((s) => by[s] || 0))

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Dashboard</h1>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
          <Link to="/admin/products/new" className="btn btn-gold btn-sm"><Plus size={15} /> Add product</Link>
        </div>
      </div>

      {error && (
        <div className="card box" style={{ marginBottom: 20, borderColor: 'rgba(224,122,107,.4)' }}>
          <b style={{ color: 'var(--danger)' }}>Could not load stats:</b> {error}
          <div className="hint" style={{ marginTop: 6 }}>Make sure you ran <code>supabase/schema.sql</code> and are signed in as the admin.</div>
        </div>
      )}

      <div className="stats">
        <div className="card stat">
          <div className="stat__label"><ShoppingCart size={15} /> Total orders</div>
          <div className="stat__value">{stats?.total_orders ?? 0}</div>
          <div className="stat__sub">{stats?.today_orders ?? 0} today</div>
        </div>
        <div className="card stat">
          <div className="stat__label"><Banknote size={15} /> Revenue</div>
          <div className="stat__value" style={{ fontSize: 32 }}>{formatPrice(stats?.revenue)}</div>
          <div className="stat__sub">{formatPrice(stats?.paid_revenue)} collected · excl. cancelled</div>
        </div>
        <div className="card stat">
          <div className="stat__label"><Clock size={15} /> Pending</div>
          <div className="stat__value">{by.pending || 0}</div>
          <div className="stat__sub">Need confirmation</div>
        </div>
        <div className="card stat">
          <div className="stat__label"><Package size={15} /> Products</div>
          <div className="stat__value">{stats?.active_products ?? 0}</div>
          <div className="stat__sub">
            <Users size={11} style={{ verticalAlign: -1 }} /> {stats?.customers ?? 0} customers · {stats?.low_stock ?? 0} low stock
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card box">
          <div className="box__head">
            <h3>Recent orders</h3>
            <Link to="/admin/orders" className="link" style={{ fontSize: 13 }}>View all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Order</th><th>Customer</th><th>Status</th><th style={{ textAlign: 'right' }}>Total</th></tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="clickable" onClick={() => navigate(`/admin/orders/${o.id}`)}>
                      <td>
                        <b>{o.order_number}</b>
                        <div className="hint">{formatDate(o.created_at, true)}</div>
                      </td>
                      <td>{o.customer_name}<div className="hint">{o.city}</div></td>
                      <td><StatusBadge status={o.status} /></td>
                      <td style={{ textAlign: 'right' }}>{formatPrice(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
          <div className="card box">
            <div className="box__head"><h3>Orders by status</h3></div>
            <div className="bars">
              {ORDER_STATUSES.map((s) => (
                <Link to={`/admin/orders?status=${s}`} className="bar-row" key={s}>
                  <span>{s}</span>
                  <div className="track"><div className="fill" style={{ width: `${((by[s] || 0) / maxStatus) * 100}%` }} /></div>
                  <b>{by[s] || 0}</b>
                </Link>
              ))}
            </div>
          </div>

          <div className="card box">
            <div className="box__head">
              <h3>Low stock</h3>
              <AlertTriangle size={18} color="var(--warn)" />
            </div>
            {lowStock.length === 0 ? (
              <p className="muted" style={{ fontSize: 14 }}>All products are well stocked.</p>
            ) : (
              lowStock.map((p) => (
                <Link key={p.id} to={`/admin/products/${p.id}/edit`} className="cell-product" style={{ padding: '8px 0' }}>
                  <ProductMedia product={p} className="thumb sm" label="" />
                  <div style={{ flex: 1 }}>
                    <b>{p.name}</b>
                  </div>
                  <span className={p.stock === 0 ? 'zero' : 'low'}>{p.stock} left</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  )
}
