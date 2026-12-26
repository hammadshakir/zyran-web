import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard'
import { supabase } from '../lib/supabase'
import { FAMILIES, GENDERS } from '../lib/config'

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')

  const category = params.get('category') || 'All'
  const gender = params.get('gender') || 'All'
  const sort = params.get('sort') || 'featured'

  useEffect(() => {
    let active = true
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (!active) return
        if (err) setError('We could not load the collection. Please refresh the page in a moment.')
        setProducts(data || [])
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'All' || (key === 'sort' && value === 'featured')) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = products.filter((p) => {
      if (category !== 'All' && p.category !== category) return false
      // unisex scents belong in both For Him and For Her
      if (gender !== 'All' && p.gender !== gender && p.gender !== 'Unisex') return false
      if (!q) return true
      const hay = [p.name, p.tagline, p.category, ...(p.top_notes || []), ...(p.heart_notes || []), ...(p.base_notes || [])]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    const byPrice = (a, b) => Number(a.price) - Number(b.price)
    if (sort === 'price-asc') list = [...list].sort(byPrice)
    else if (sort === 'price-desc') list = [...list].sort((a, b) => byPrice(b, a))
    else if (sort === 'newest') list = [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    else list = [...list].sort((a, b) => Number(b.is_featured) - Number(a.is_featured))
    // keep in-stock items first
    return list.sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0))
  }, [products, category, gender, sort, query])

  const title = gender === 'Men' ? 'For him' : gender === 'Women' ? 'For her' : category !== 'All' ? category : 'The collection'

  return (
    <>
      <section className="page-head">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}>
          <span className="eyebrow">Shop</span>
          <h1>{title}</h1>
          <p className="muted" style={{ marginTop: 14 }}>
            {loading ? 'Loading fragrances…' : `${filtered.length} fragrance${filtered.length === 1 ? '' : 's'}`}
          </p>
        </motion.div>
      </section>

      <section className="container" style={{ paddingBottom: 110 }}>
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Scent family">
            {['All', ...FAMILIES.map((f) => f.name)].map((c) => (
              <button key={c} className={`chip ${category === c ? 'active' : ''}`} onClick={() => setParam('category', c)}>
                {c}
              </button>
            ))}
          </div>
          <div className="toolbar__right">
            <label className="search">
              <Search size={16} />
              <input className="input" placeholder="Search notes, names…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
            </label>
            <select className="select" style={{ width: 'auto' }} value={gender} onChange={(e) => setParam('gender', e.target.value)} aria-label="For">
              <option value="All">Everyone</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <select className="select" style={{ width: 'auto' }} value={sort} onChange={(e) => setParam('sort', e.target.value)} aria-label="Sort">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
        </div>

        {error && <p className="center" style={{ color: 'var(--danger)' }}>{error}</p>}

        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : filtered.length === 0 ? (
          <div className="empty">
            <h3>No fragrances match</h3>
            <p>Try another family or clear your search.</p>
            <button
              className="btn btn-ghost"
              style={{ marginTop: 24 }}
              onClick={() => {
                setQuery('')
                setParams({}, { replace: true })
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid-products">
            {filtered.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
