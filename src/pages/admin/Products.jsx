import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { PRODUCT_BUCKET, supabase } from '../../lib/supabase'
import { errorMessage, formatPrice } from '../../lib/format'
import PageLoader from '../../components/PageLoader'
import ProductMedia from '../../components/ProductMedia'

export const storagePathFromUrl = (url) => {
  const marker = `/storage/v1/object/public/${PRODUCT_BUCKET}/`
  const i = url?.indexOf(marker) ?? -1
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null
}

export default function Products() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(errorMessage(error))
        setProducts(data || [])
        setLoading(false)
      })
  }, [])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return products.filter((p) => {
      if (filter === 'active' && !p.is_active) return false
      if (filter === 'hidden' && p.is_active) return false
      if (filter === 'low' && p.stock > 5) return false
      return !s || p.name.toLowerCase().includes(s) || p.category.toLowerCase().includes(s)
    })
  }, [products, q, filter])

  const patch = async (product, changes) => {
    const prev = products
    setProducts((ps) => ps.map((p) => (p.id === product.id ? { ...p, ...changes } : p)))
    const { error } = await supabase.from('products').update(changes).eq('id', product.id)
    if (error) {
      setProducts(prev)
      toast.error(errorMessage(error))
    }
  }

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?\n\nPast orders keep their record. Tip: you can hide a product instead.`)) return
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) return toast.error(errorMessage(error))
    const path = storagePathFromUrl(product.image_url)
    if (path) supabase.storage.from(PRODUCT_BUCKET).remove([path]).then(() => {})
    setProducts((ps) => ps.filter((p) => p.id !== product.id))
    toast.success('Product deleted')
  }

  if (loading) return <PageLoader />

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Catalogue</span>
          <h1>Products</h1>
          <p>{products.length} total · {products.filter((p) => p.is_active).length} live in store</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-gold"><Plus size={16} /> Add product</Link>
      </div>

      <div className="card box">
        <div className="toolbar" style={{ marginBottom: 10, paddingBottom: 18 }}>
          <div className="tabs">
            {[['all', 'All'], ['active', 'Live'], ['hidden', 'Hidden'], ['low', 'Low stock']].map(([k, l]) => (
              <button key={k} className={`chip ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
          <label className="search">
            <Search size={16} />
            <input className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>

        {list.length === 0 ? (
          <div className="empty">
            <h3>{products.length ? 'No matches' : 'No products yet'}</h3>
            {!products.length && <Link to="/admin/products/new" className="btn btn-gold" style={{ marginTop: 20 }}>Add your first fragrance</Link>}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th><th>Price</th><th>Stock</th><th>Live</th><th>Featured</th><th />
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="cell-product">
                        <ProductMedia product={p} className="thumb sm" label="" />
                        <div>
                          <b>{p.name}</b>
                          <small>{p.category} · {p.size_ml}ml · {p.gender}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {formatPrice(p.price)}
                      {p.compare_at_price && <div className="hint"><s>{formatPrice(p.compare_at_price)}</s></div>}
                    </td>
                    <td className={p.stock === 0 ? 'zero' : p.stock <= 5 ? 'low' : ''}>{p.stock}</td>
                    <td>
                      <button className={`toggle ${p.is_active ? 'on' : ''}`} onClick={() => patch(p, { is_active: !p.is_active })} aria-label="Toggle live" />
                    </td>
                    <td>
                      <button className={`toggle ${p.is_featured ? 'on' : ''}`} onClick={() => patch(p, { is_featured: !p.is_featured })} aria-label="Toggle featured" />
                    </td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" onClick={() => navigate(`/admin/products/${p.id}/edit`)} aria-label="Edit"><Pencil size={16} /></button>
                        <button className="icon-btn" onClick={() => remove(p)} aria-label="Delete" style={{ color: 'var(--danger)' }}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
