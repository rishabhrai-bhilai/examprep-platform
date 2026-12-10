import React from 'react'

// Pareekshaa logo (brand kit concept B, "Pencil-P with Bubble"): the P's stem is
// a pencil (notes) and its bowl a speech bubble (discussion). Shapes are in a
// 120x120 box, shifted by (-6, -1) as in the kit's SVG.
export const MARK_SHAPES = {
  stem: 'M28 22 A10 10 0 0 1 38 12 H52 V84 H28 Z',
  band: 'M28 30 H52 V34 H28 Z',
  tip: 'M28 84 H52 L40 110 Z',
  lead: 'M34.5 98 H45.5 L40 110 Z',
  bowl: 'M52 12 H78 A26 26 0 0 1 78 64 H67 L52 80 Z',
  lines: 'M64 29 H88 M64 45 H80'
}

// Colours per surface: light pages, dark pages, and on the brand indigo
export const MARK_COLORS = {
  light: { stem: '#312E81', band: '#C7D2FE', tip: '#C7D2FE', lead: '#312E81', bowl: '#4F46E5', lines: '#FFFFFF' },
  dark: { stem: '#FFFFFF', band: '#C7D2FE', tip: '#C7D2FE', lead: '#312E81', bowl: '#A5B4FC', lines: '#312E81' }
}

function MarkPaths({ colors }) {
  return (
    <g transform="translate(-6 -1)">
      <path d={MARK_SHAPES.stem} fill={colors.stem} />
      <path d={MARK_SHAPES.band} fill={colors.band} />
      <path d={MARK_SHAPES.tip} fill={colors.tip} />
      <path d={MARK_SHAPES.lead} fill={colors.lead} />
      <path d={MARK_SHAPES.bowl} fill={colors.bowl} />
      <path d={MARK_SHAPES.lines} stroke={colors.lines} strokeWidth="5" strokeLinecap="round" fill="none" />
    </g>
  )
}

// The mark alone. `tone` picks the colours; 'auto' follows the site's light/dark theme.
export function BrandMark({ size = 28, tone = 'auto', className = '' }) {
  const svg = (colors, extra = '') => (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className={`shrink-0 ${extra} ${className}`}>
      <MarkPaths colors={colors} />
    </svg>
  )
  if (tone === 'light') return svg(MARK_COLORS.light)
  if (tone === 'dark') return svg(MARK_COLORS.dark)
  return (
    <>
      {svg(MARK_COLORS.light, 'dark:hidden')}
      {svg(MARK_COLORS.dark, 'hidden dark:block')}
    </>
  )
}

// Mark + "Pareekshaa" wordmark (Poppins Bold, Indigo 900 / white on dark),
// optionally with the Devanagari name underneath.
export default function BrandLogo({ size = 28, textClass = 'text-lg', hindi = false, tone = 'auto', className = '' }) {
  const text = tone === 'dark' ? 'text-white' : tone === 'light' ? 'text-[#312E81]' : 'text-[#312E81] dark:text-white'
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandMark size={size} tone={tone} />
      <span className="flex flex-col leading-none">
        <span className={`font-display font-bold tracking-tight ${textClass} ${text}`}>Pareekshaa</span>
        {hindi && <span className="text-[11px] font-semibold text-primary dark:text-indigo-300 mt-0.5">परीक्षा</span>}
      </span>
    </span>
  )
}
