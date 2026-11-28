export default function PageLoader({ full = false }) {
  return (
    <div className={`page-loader ${full ? 'full' : ''}`} role="status" aria-label="Loading">
      <div className="spinner" />
    </div>
  )
}
