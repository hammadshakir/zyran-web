import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="success">
      <div>
        <span className="eyebrow">404</span>
        <h1 style={{ fontSize: 'clamp(50px, 8vw, 96px)', margin: '16px 0' }}>Lost in the mist</h1>
        <p className="muted" style={{ marginBottom: 30 }}>The page you're looking for has evaporated.</p>
        <Link to="/" className="btn btn-gold">Return home</Link>
      </div>
    </div>
  )
}
