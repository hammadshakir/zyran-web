import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, ImagePlus, Save, X } from 'lucide-react'
import { PRODUCT_BUCKET, supabase } from '../../lib/supabase'
import { CONCENTRATIONS, FAMILIES, GENDERS } from '../../lib/config'
import { errorMessage, slugify, toList } from '../../lib/format'
import BottleArt from '../../components/BottleArt'
import PageLoader from '../../components/PageLoader'
import { storagePathFromUrl } from './Products'

const EMPTY = {
  name: '',
  slug: '',
  tagline: '',
  description: '',
  category: FAMILIES[0].name,
  concentration: 'Eau de Parfum',
  gender: 'Unisex',
  size_ml: 50,
  price: '',
  compare_at_price: '',
  stock: 10,
  top_notes: '',
  heart_notes: '',
  base_notes: '',
  accent: '#c9a96e',
  image_url: '',
  is_active: true,
  is_featured: false,
}

const MAX_IMAGE_MB = 5

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [form, setForm] = useState(EMPTY)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [originalImage, setOriginalImage] = useState('')

  useEffect(() => {
    if (!isEdit) return
    supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) {
          toast.error('Product not found')
          navigate('/admin/products', { replace: true })
          return
        }
        setForm({
          ...EMPTY,
          ...data,
          tagline: data.tagline || '',
          description: data.description || '',
          compare_at_price: data.compare_at_price ?? '',
          image_url: data.image_url || '',
          top_notes: (data.top_notes || []).join(', '),
          heart_notes: (data.heart_notes || []).join(', '),
          base_notes: (data.base_notes || []).join(', '),
        })
        setOriginalImage(data.image_url || '')
        setLoading(false)
      })
  }, [id, isEdit, navigate])

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => {
      const next = { ...f, [key]: value }
      if (key === 'name' && !slugTouched) next.slug = slugify(value)
      return next
    })
  }

  const pickFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return toast.error('Please choose an image file')
    if (f.size > MAX_IMAGE_MB * 1024 * 1024) return toast.error(`Image must be under ${MAX_IMAGE_MB} MB`)
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const clearImage = (e) => {
    e.stopPropagation()
    setFile(null)
    setPreview('')
    setForm((f) => ({ ...f, image_url: '' }))
  }

  const uploadImage = async () => {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `products/${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage
      .from(PRODUCT_BUCKET)
      .upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type })
    if (error) throw error
    return supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl
  }

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return

    const price = Number(form.price)
    const compare = form.compare_at_price === '' ? null : Number(form.compare_at_price)
    const slug = slugify(form.slug || form.name)
    if (!form.name.trim()) return toast.error('Name is required')
    if (!slug) return toast.error('Please enter a valid URL slug')
    if (!(price >= 0)) return toast.error('Enter a valid price')
    if (compare !== null && !(compare >= 0)) return toast.error('Enter a valid compare-at price')

    setSaving(true)
    try {
      let image_url = form.image_url || null
      if (file) image_url = await uploadImage()

      const payload = {
        name: form.name.trim(),
        slug,
        tagline: form.tagline.trim() || null,
        description: form.description.trim() || null,
        category: form.category,
        concentration: form.concentration,
        gender: form.gender,
        size_ml: parseInt(form.size_ml, 10) || 50,
        price,
        compare_at_price: compare,
        stock: Math.max(0, parseInt(form.stock, 10) || 0),
        top_notes: toList(form.top_notes),
        heart_notes: toList(form.heart_notes),
        base_notes: toList(form.base_notes),
        accent: form.accent,
        image_url,
        is_active: form.is_active,
        is_featured: form.is_featured,
      }

      const { error } = isEdit
        ? await supabase.from('products').update(payload).eq('id', id)
        : await supabase.from('products').insert(payload)

      if (error) {
        if (error.code === '23505') throw new Error('Another product already uses this URL slug — change it.')
        throw error
      }

      // tidy up a replaced/removed image
      if (isEdit && originalImage && originalImage !== image_url) {
        const old = storagePathFromUrl(originalImage)
        if (old) supabase.storage.from(PRODUCT_BUCKET).remove([old]).then(() => {})
      }

      toast.success(isEdit ? 'Product updated' : 'Product added')
      navigate('/admin/products')
    } catch (err) {
      toast.error(errorMessage(err))
      setSaving(false)
    }
  }

  if (loading) return <PageLoader />

  const shownImage = preview || form.image_url

  return (
    <form onSubmit={submit}>
      <div className="admin-head">
        <div>
          <Link to="/admin/products" className="link" style={{ fontSize: 13, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <ArrowLeft size={14} /> Products
          </Link>
          <h1 style={{ marginTop: 10 }}>{isEdit ? 'Edit product' : 'New product'}</h1>
        </div>
        <button className="btn btn-gold" disabled={saving}>
          {saving ? <span className="spinner spinner-sm" /> : <Save size={16} />} {saving ? 'Saving…' : 'Save product'}
        </button>
      </div>

      <div className="pf">
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="card box">
            <div className="box__head"><h3>Details</h3></div>
            <div className="form-grid">
              <div className="field span-2">
                <label className="label" htmlFor="name">Name</label>
                <input id="name" className="input" required maxLength={120} value={form.name} onChange={set('name')} placeholder="e.g. Noir Oud" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="slug">URL slug</label>
                <input
                  id="slug"
                  className="input"
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    setForm((f) => ({ ...f, slug: e.target.value }))
                  }}
                  onBlur={() => setForm((f) => ({ ...f, slug: slugify(f.slug) }))}
                />
                <span className="hint">/product/{slugify(form.slug) || '…'}</span>
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="tagline">Tagline</label>
                <input id="tagline" className="input" maxLength={140} value={form.tagline} onChange={set('tagline')} placeholder="A short, evocative line" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="description">Description</label>
                <textarea id="description" className="textarea" rows={5} value={form.description} onChange={set('description')} />
              </div>
            </div>
          </div>

          <div className="card box">
            <div className="box__head"><h3>Fragrance</h3></div>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="category">Scent family</label>
                <select id="category" className="select" value={form.category} onChange={set('category')}>
                  {FAMILIES.map((f) => <option key={f.name}>{f.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="concentration">Concentration</label>
                <select id="concentration" className="select" value={form.concentration} onChange={set('concentration')}>
                  {CONCENTRATIONS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="gender">For</label>
                <select id="gender" className="select" value={form.gender} onChange={set('gender')}>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="size">Size (ml)</label>
                <input id="size" className="input" type="number" min={1} required value={form.size_ml} onChange={set('size_ml')} />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="top">Top notes</label>
                <input id="top" className="input" value={form.top_notes} onChange={set('top_notes')} placeholder="Saffron, Bergamot" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="heart">Heart notes</label>
                <input id="heart" className="input" value={form.heart_notes} onChange={set('heart_notes')} placeholder="Rose, Oud" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="base">Base notes</label>
                <input id="base" className="input" value={form.base_notes} onChange={set('base_notes')} placeholder="Amber, Musk" />
                <span className="hint">Separate notes with commas</span>
              </div>
            </div>
          </div>

          <div className="card box">
            <div className="box__head"><h3>Pricing & inventory</h3></div>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="price">Price (Rs.)</label>
                <input id="price" className="input" type="number" min={0} step="1" required value={form.price} onChange={set('price')} />
              </div>
              <div className="field">
                <label className="label" htmlFor="compare">Compare-at price <span className="hint">(optional)</span></label>
                <input id="compare" className="input" type="number" min={0} step="1" value={form.compare_at_price} onChange={set('compare_at_price')} placeholder="Shows as a sale" />
              </div>
              <div className="field">
                <label className="label" htmlFor="stock">Stock</label>
                <input id="stock" className="input" type="number" min={0} required value={form.stock} onChange={set('stock')} />
              </div>
            </div>
          </div>
        </div>

        <div className="pf__side">
          <div className="card box">
            <div className="box__head"><h3>Image</h3></div>
            <div className="uploader" style={{ '--tint': form.accent }} onClick={() => fileRef.current?.click()} role="button" tabIndex={0}>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={pickFile} />
              {shownImage ? (
                <>
                  <img src={shownImage} alt="Product preview" />
                  <button type="button" className="icon-btn" onClick={clearImage} aria-label="Remove image" style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,.6)' }}>
                    <X size={16} />
                  </button>
                  <div className="uploader__overlay">Click to replace</div>
                </>
              ) : (
                <div style={{ display: 'grid', placeItems: 'center', gap: 10, width: '100%' }}>
                  <BottleArt className="bottle" color={form.accent} label="" />
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                    <ImagePlus size={16} /> Upload photo
                  </span>
                  <span className="hint">JPG, PNG, WEBP · max {MAX_IMAGE_MB} MB</span>
                </div>
              )}
            </div>
            <div className="field" style={{ marginTop: 16 }}>
              <label className="label" htmlFor="accent">Bottle tint</label>
              <div className="color-input">
                <input id="accent" type="color" value={form.accent} onChange={set('accent')} />
                <span className="hint">Used for glow & when there's no photo</span>
              </div>
            </div>
          </div>

          <div className="card box" style={{ display: 'grid', gap: 14 }}>
            <label className="check">
              <input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Live in store
            </label>
            <label className="check">
              <input type="checkbox" checked={form.is_featured} onChange={set('is_featured')} /> Feature on home page
            </label>
          </div>
        </div>
      </div>
    </form>
  )
}
