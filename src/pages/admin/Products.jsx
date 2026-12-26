import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Camera, Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { errorMessage, formatPrice } from '../../lib/format'
import { IMAGE_ACCEPT, imageProblem, removeProductImage, uploadProductImage } from '../../lib/productImages'
import PageLoader from '../../components/PageLoader'
import ProductMedia from '../../components/ProductMedia'

/** Price shown in the table; click it to change it in place. */
function PriceCell({ product, onSave }) {
  const [value, setValue] = useState(null) // null = not editing

  const save = async (e) => {
    e.preventDefault()
    const price = Number(value)
    if (value.trim() === '' || !(price > 0)) return toast.error('Enter a valid price')
    if (price === Number(product.price) || (await onSave(price))) setValue(null)
  }

  if (value === null) {
    return (
      <button className="link" onClick={() => setValue(String(Number(product.price)))} aria-label={`Change price of ${product.name}`} title="Change price">
        {formatPrice(product.price)} <Pencil size={12} />
      </button>
    )
  }
  return (
    <form className="price-edit" onSubmit={save} onKeyDown={(e) => e.key === 'Escape' && setValue(null)}>
      <input className="input" type="number" min={1} step="1" autoFocus value={value} onChange={(e) => setValue(e.target.value)} aria-label={`New price for ${product.name}`} />
      <button className="icon-btn" aria-label="Save price"><Check size={16} /></button>
      <button type="button" className="icon-btn" onClick={() => setValue(null)} aria-label="Cancel"><X size={16} /></button>
    </form>
  )
}

/** Product photo; click it to upload a replacement. */
function PhotoCell({ product, onPick }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    await onPick(file)
    setBusy(false)
  }

  return (
    <>
      <button className="photo-btn" onClick={() => inputRef.current?.click()} disabled={busy} aria-label={`Change photo of ${product.name}`} title="Change photo">
        <ProductMedia key={product.image_url} product={product} className="thumb sm" label="" />
        <span className="photo-btn__icon">{busy ? <span className="spinner spinner-sm" /> : <Camera size={12} />}</span>
      </button>
      <input ref={inputRef} type="file" hidden accept={IMAGE_ACCEPT} onChange={pick} />
    </>
  )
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
    setProducts((ps) => ps.map((p) => (p.id === product.id ? { ...p, ...changes } : p)))
    const { error } = await supabase.from('products').update(changes).eq('id', product.id)
    if (error) {
      setProducts((ps) => ps.map((p) => (p.id === product.id ? product : p)))
      toast.error(errorMessage(error))
    }
    return !error
  }

  const savePrice = async (product, price) => {
    const ok = await patch(product, { price })
    if (ok) toast.success(`${product.name} is now ${formatPrice(price)}`)
    return ok
  }

  const changePhoto = async (product, file) => {
    const problem = imageProblem(file)
    if (problem) return toast.error(problem)
    try {
      const image_url = await uploadProductImage(file)
      if (await patch(product, { image_url })) {
        removeProductImage(product.image_url)
        toast.success(`${product.name} photo updated`)
      } else {
        removeProductImage(image_url)
      }
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?\n\nPast orders keep their record. Tip: you can hide a product instead.`)) return
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) return toast.error(errorMessage(error))
    removeProductImage(product.image_url)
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
                        <PhotoCell product={p} onPick={(file) => changePhoto(p, file)} />
                        <div>
                          <b>{p.name}</b>
                          <small>{p.category} · {p.size_ml}ml · {p.gender}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <PriceCell product={p} onSave={(price) => savePrice(p, price)} />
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
