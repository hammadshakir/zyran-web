import { useId } from 'react'

/** Original SVG perfume bottle — used whenever a product has no photo. */
export default function BottleArt({ color = '#c9a96e', label = 'IZAURA', className = '' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const glass = `glass-${uid}`
  const cap = `cap-${uid}`
  const shine = `shine-${uid}`
  const liquid = `liquid-${uid}`

  return (
    <svg viewBox="0 0 200 300" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={glass} x1="0" x2="1">
          <stop offset="0" stopColor={color} stopOpacity=".35" />
          <stop offset=".5" stopColor={color} stopOpacity=".7" />
          <stop offset="1" stopColor={color} stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={liquid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".55" />
          <stop offset="1" stopColor={color} stopOpacity=".95" />
        </linearGradient>
        <linearGradient id={cap} x1="0" x2="1">
          <stop offset="0" stopColor="#3a2f22" />
          <stop offset=".45" stopColor="#f0dcae" />
          <stop offset=".6" stopColor="#c9a96e" />
          <stop offset="1" stopColor="#4a3a28" />
        </linearGradient>
        <linearGradient id={shine} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* cap */}
      <rect x="74" y="14" width="52" height="58" rx="5" fill={`url(#${cap})`} />
      <rect x="74" y="62" width="52" height="4" fill="rgba(0,0,0,.25)" />
      {/* neck */}
      <rect x="88" y="72" width="24" height="16" fill="#2a241c" />
      <rect x="84" y="84" width="32" height="6" rx="2" fill={`url(#${cap})`} />
      {/* body */}
      <rect x="34" y="90" width="132" height="196" rx="16" fill={`url(#${glass})`} stroke="rgba(255,255,255,.28)" strokeWidth="1.2" />
      <rect x="42" y="128" width="116" height="150" rx="11" fill={`url(#${liquid})`} />
      <rect x="46" y="100" width="16" height="170" rx="8" fill={`url(#${shine})`} />
      <rect x="150" y="104" width="5" height="160" rx="2.5" fill="rgba(255,255,255,.12)" />
      {/* label */}
      <rect x="62" y="166" width="76" height="56" rx="2" fill="rgba(10,9,8,.62)" stroke="rgba(230,207,159,.7)" strokeWidth=".8" />
      <rect x="66" y="170" width="68" height="48" rx="1" fill="none" stroke="rgba(230,207,159,.25)" strokeWidth=".5" />
      <text x="100" y="194" textAnchor="middle" fill="#e6cf9f" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="13" letterSpacing="3">
        {label}
      </text>
      <text x="100" y="208" textAnchor="middle" fill="#c9a96e" fontFamily="Manrope, sans-serif" fontSize="5.5" letterSpacing="2">
        EAU DE PARFUM
      </text>
    </svg>
  )
}
