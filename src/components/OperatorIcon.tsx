import React from 'react'

/** Marques reconnues dans le nom de l'opérateur ; même liste dans l'application Android (OperatorIcon.kt). */
const BRANDS: { match: RegExp; label: string; background: string; color: string }[] = [
  { match: /\bmtn\b|\bmomo\b/i, label: 'MTN', background: '#FFCB05', color: '#000000' },
  { match: /\borange\b/i, label: 'OM', background: '#FF7900', color: '#000000' },
  { match: /\bairtel\b/i, label: 'AM', background: '#D50000', color: '#FFFFFF' },
  { match: /\bmoov\b|\bflooz\b/i, label: 'MV', background: '#0057A8', color: '#FFFFFF' },
  { match: /\bwave\b/i, label: 'WV', background: '#1DC8F2', color: '#000000' },
  { match: /\btogocel\b|\bt-?money\b/i, label: 'TG', background: '#FFD600', color: '#000000' },
  { match: /\bwizall\b/i, label: 'WZ', background: '#5B2D8E', color: '#FFFFFF' },
  { match: /\bali ?pay\b/i, label: 'AP', background: '#0B63D1', color: '#FFFFFF' },
]

const initials = (name: string) =>
  name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'

/** Pastille d'un opérateur mobile, à ses couleurs ; ses initiales s'il n'est pas reconnu. */
const OperatorIcon: React.FC<{ name: string; size?: number }> = ({ name, size = 34 }) => {
  const brand = BRANDS.find((b) => b.match.test(name))
  return (
    <span
      aria-hidden
      className="d-inline-flex align-items-center justify-content-center rounded-circle fw-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.34, background: brand?.background ?? '#4C5F8F', color: brand?.color ?? '#FFFFFF' }}
    >
      {brand?.label ?? initials(name)}
    </span>
  )
}

export default OperatorIcon
