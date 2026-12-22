import React from 'react'

/** Drapeau d'un pays (code ISO à deux lettres), servi par le site : public/flags. */
const CountryFlag: React.FC<{ code?: string; size?: number; className?: string }> = ({ code, size = 28, className = '' }) => {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return null
  return (
    <img
      src={`/flags/${code.toLowerCase()}.svg`}
      alt={`Drapeau ${code.toUpperCase()}`}
      width={size}
      height={Math.round((size * 2) / 3)}
      loading="lazy"
      className={`rounded-1 border ${className}`}
      style={{ objectFit: 'cover' }}
    />
  )
}

export default CountryFlag
