import React from 'react'

interface VedicSectionHeaderProps {
  kicker: string
  title: string
  description?: string
  theme: 'gold' | 'violet' | 'teal' | 'rose' | 'bronze'
  align?: 'center' | 'left'
}

export function VedicSectionHeader({
  kicker,
  title,
  description,
  theme,
  align = 'center',
}: VedicSectionHeaderProps) {
  return (
    <div className={`landing-section-header landing-section-header--${theme} ${align === 'left' ? 'align-left' : ''}`}>
      <div className="themed-kicker">{kicker}</div>
      <h2 className="themed-title">{title}</h2>
      
      {/* Lotus mark between two hairlines — the one ornament each section carries */}
      <div className="themed-filigree-wrapper" aria-hidden="true">
        <svg
          className="themed-filigree-svg"
          viewBox="120 0 120 32"
          width="120"
          height="32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        >
          <path d="M 124 16 H 158" opacity="0.45" />
          <path d="M 202 16 H 236" opacity="0.45" />
          <path d="M 180 5 C 176 11, 176 19, 180 27 C 184 19, 184 11, 180 5 Z" fill="currentColor" stroke="none" opacity="0.85" />
          <path d="M 180 16 C 171 11, 167 19, 162 16 C 167 13, 171 21, 180 16 Z" fill="currentColor" stroke="none" opacity="0.6" />
          <path d="M 180 16 C 189 11, 193 19, 198 16 C 193 13, 189 21, 180 16 Z" fill="currentColor" stroke="none" opacity="0.6" />
          <path d="M 172 21 Q 180 25, 188 21 Q 180 28, 172 21 Z" fill="currentColor" stroke="none" />
        </svg>
      </div>

      {description && <p className="themed-description">{description}</p>}
    </div>
  )
}
