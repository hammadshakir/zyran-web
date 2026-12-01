import { Link } from 'react-router-dom'
import { Mail, MessageCircle } from 'lucide-react'
import { CONTACT_EMAIL, FAMILIES, STORE_NAME, WHATSAPP_DISPLAY, whatsappLink } from '../lib/config'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Link to="/" className="brand" style={{ alignItems: 'flex-start' }}>
              <span className="brand__mark" style={{ paddingLeft: 0 }}>ZYRAN</span>
              <span className="brand__sub" style={{ paddingLeft: 0 }}>Fragrances</span>
            </Link>
            <p className="muted" style={{ marginTop: 22, maxWidth: 320, fontSize: 14 }}>
              Fragrances composed to linger — from smoked oud to soft musk. Delivered to your door, paid on arrival.
            </p>
          </div>
          <div>
            <h5>Shop</h5>
            <ul>
              <li><Link to="/shop">All fragrances</Link></li>
              <li><Link to="/shop?gender=Men">For him</Link></li>
              <li><Link to="/shop?gender=Women">For her</Link></li>
              <li><Link to="/shop?gender=Unisex">Unisex</Link></li>
            </ul>
          </div>
          <div>
            <h5>Families</h5>
            <ul>
              {FAMILIES.slice(0, 4).map((f) => (
                <li key={f.name}><Link to={`/shop?category=${f.name}`}>{f.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h5>Help</h5>
            <ul>
              <li><Link to="/account/orders">Track my order</Link></li>
              <li><Link to="/login">My account</Link></li>
              <li>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                  <MessageCircle size={14} /> WhatsApp {WHATSAPP_DISPLAY}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                  <Mail size={14} /> {CONTACT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {STORE_NAME}. All rights reserved.</span>
          <span>Cash on delivery · Nationwide shipping</span>
        </div>
      </div>
    </footer>
  )
}
