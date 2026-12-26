import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Droplets, Gem, Truck } from 'lucide-react'
import BottleArt from '../components/BottleArt'
import ProductCard, { ProductGridSkeleton } from '../components/ProductCard'
import { supabase } from '../lib/supabase'

const ease = [0.22, 1, 0.36, 1]
const NOTES = ['Oud', 'Taif Rose', 'Amber', 'Sandalwood', 'Saffron', 'Vanilla', 'Bergamot', 'Musk', 'Jasmine', 'Vetiver']
const MIST = Array.from({ length: 12 }, (_, i) => ({
  left: 46 + ((i * 7) % 10) - 5,
  delay: i * 0.5,
  dx: `${((i * 37) % 80) - 40}px`,
}))

const reveal = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 1, ease },
}

export default function Home() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let active = true
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(8)
      .then(({ data, error }) => {
        if (!active) return
        setLoadError(Boolean(error))
        setProducts(data || [])
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="hero">
        <div className="hero__bg">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
        </div>
        <div className="container hero__grid">
          <div>
            <motion.span className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.2 }}>
              Maison de parfum
            </motion.span>
            <h1 className="hero__title">
              {[
                <>Scent is the</>,
                <><em className="gold-text">memory</em> you</>,
                <>leave behind.</>,
              ].map((line, i) => (
                <span className="line" key={i}>
                  <motion.span
                    initial={{ y: '110%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 1.2, delay: 0.3 + i * 0.12, ease }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>
            <motion.p className="hero__lead" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.8, ease }}>
              Zyran Fragrances composes rich ouds, velvet florals and warm ambers for people who want to be remembered —
              long after they've left the room.
            </motion.p>
            <motion.div className="hero__cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1, ease }}>
              <Link to="/shop" className="btn btn-gold">
                Shop the collection <ArrowRight size={16} />
              </Link>
              <a href="#perfumes" className="btn btn-ghost">Find your scent</a>
            </motion.div>
          </div>

          <motion.div className="hero__visual" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, delay: 0.2, ease }}>
            <div className="hero__ring r1" />
            <div className="hero__ring r2" />
            {MIST.map((m, i) => (
              <span
                key={i}
                className="mist"
                style={{ left: `${m.left}%`, top: '32%', animationDelay: `${m.delay}s`, '--dx': m.dx }}
              />
            ))}
            <BottleArt className="hero__bottle" color="#a0703a" label="ZYRAN" />
            <div className="hero__tag" style={{ top: '18%', left: 0 }}>
              <span className="muted">Top</span>
              <b>Saffron · Bergamot</b>
            </div>
            <div className="hero__tag" style={{ bottom: '16%', right: 0 }}>
              <span className="muted">Base</span>
              <b>Oud · Amber</b>
            </div>
          </motion.div>
        </div>
        <div className="scroll-cue">SCROLL<span /></div>
      </section>

      {/* ---------- MARQUEE ---------- */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...NOTES, ...NOTES].map((n, i) => (
            <span className="marquee__item" key={i}>{n}</span>
          ))}
        </div>
      </div>

      {/* ---------- FEATURED ---------- */}
      <section className="section">
        <div className="container">
          <motion.div className="section-head" {...reveal}>
            <div>
              <span className="eyebrow">The collection</span>
              <h2 className="section-title">Signature <em>fragrances</em></h2>
            </div>
            <Link to="/shop" className="btn btn-ghost">View all <ArrowRight size={15} /></Link>
          </motion.div>

          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : products.length === 0 ? (
            <div className="empty card">
              <h3>{loadError ? 'We could not load the collection' : 'The collection is arriving soon'}</h3>
              <p>
                {loadError
                  ? 'Please refresh the page in a moment.'
                  : 'New fragrances are being bottled. Please check back shortly.'}
              </p>
            </div>
          ) : (
            <div className="grid-products">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- PERFUMES (one tile per live product) ---------- */}
      {products.length > 0 && (
        <section className="section" id="perfumes" style={{ paddingTop: 0 }}>
          <div className="container">
            <motion.div className="section-head" {...reveal}>
              <div>
                <span className="eyebrow">Our perfumes</span>
                <h2 className="section-title">Find the scent <em>that's you</em></h2>
              </div>
            </motion.div>
            <motion.div className="families families--perfumes" {...reveal}>
              {products.map((p, i) => (
                <Link key={p.id} to={`/product/${p.slug}`} className="family" style={{ '--tint': p.accent || '#c9a96e' }}>
                  <span className="num">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{p.name}</h3>
                    {p.tagline && <p>{p.tagline}</p>}
                  </div>
                  <span className="arrow">Explore <ArrowRight size={14} /></span>
                </Link>
              ))}
            </motion.div>
          </div>
        </section>
      )}

      {/* ---------- STORY ---------- */}
      <section className="section" style={{ background: 'var(--bg-2)', borderBlock: '1px solid var(--line)' }}>
        <div className="container story">
          <motion.div className="story__art" {...reveal}>
            <BottleArt color="#6b4a2b" label="ZYRAN" />
          </motion.div>
          <motion.div {...reveal}>
            <span className="eyebrow">Our craft</span>
            <h2 className="section-title">Made slowly, <em>worn</em> for hours.</h2>
            <p className="muted" style={{ marginTop: 20, maxWidth: 480 }}>
              Every Zyran fragrance starts with a single feeling — a late evening, a garden after rain, a warm embrace —
              and is layered note by note until it tells that story on your skin.
            </p>
            <div className="pillars">
              {[
                { icon: Droplets, title: 'Composed to linger', text: 'Rich concentrations built to develop and stay with you through the day.' },
                { icon: Gem, title: 'Curated ingredients', text: 'Oud, rose, amber and woods chosen for depth, character and balance.' },
                { icon: Truck, title: 'Delivered with care', text: 'Carefully packed and shipped nationwide — pay in cash when it arrives.' },
              ].map(({ icon: Icon, title, text }) => (
                <div className="pillar" key={title}>
                  <div className="pillar__icon"><Icon size={20} /></div>
                  <div>
                    <h4>{title}</h4>
                    <p className="muted">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="cta-band">
        <motion.div {...reveal}>
          <span className="eyebrow">Zyran Fragrances</span>
          <h2>Wear something <em className="gold-text">unforgettable.</em></h2>
          <Link to="/shop" className="btn btn-gold">Discover your signature <ArrowRight size={16} /></Link>
        </motion.div>
      </section>
    </>
  )
}
