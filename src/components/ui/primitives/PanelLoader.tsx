import React from 'react'
import { VedaanshLoader } from './VedaanshLoader'

export interface PanelLoaderProps {
  /** Space reserved while the panel's chunk loads, so the layout doesn't jump. */
  minHeight?: number | string
}

/**
 * Fallback for `next/dynamic` panels. Without one a lazy panel renders nothing
 * until its chunk arrives, leaving a blank page on slow connections.
 * Spinner already carries role="status", so this wrapper is layout only.
 */
export function PanelLoader({ minHeight = 280 }: PanelLoaderProps) {
  return (
    <div
      aria-busy="true"
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        minHeight,
        padding: '2rem 1rem',
        boxSizing: 'border-box',
      }}
    >
      <VedaanshLoader size={40} />
    </div>
  )
}
