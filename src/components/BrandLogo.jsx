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

// The wordmark (brand kit, Dec 2026): the mark is the P of "Pareekshaa", followed
// by "areekshaa" in Poppins Bold as outlines, so it looks the same everywhere,
// fonts loaded or not. Its letters stand on the pencil's line (y 84) and rise to
// the mark's top (y 12); the pencil tip hangs below like a descender. The view
// box is trimmed to the artwork (x 28-644, y 12-110) plus one unit.
export const WORDMARK = {
  viewBox: '27 11 618 100',
  ratio: 6.18,
  textTransform: 'translate(110.28 84) scale(0.09730)',
  text: 'M274 -566Q333 -566 378 -542Q422 -518 446 -479V-558H617V0H446V-79Q421 -40 376 -16Q332 8 273 8Q205 8 149 -28Q93 -63 60 -128Q28 -194 28 -280Q28 -366 60 -431Q93 -496 149 -531Q205 -566 274 -566ZM324 -417Q273 -417 238 -380Q202 -344 202 -280Q202 -216 238 -178Q273 -141 324 -141Q375 -141 410 -178Q446 -215 446 -279Q446 -343 410 -380Q375 -417 324 -417ZM1087 -564V-383H1040Q976 -383 944 -356Q912 -328 912 -259V0H741V-558H912V-465Q942 -511 987 -538Q1032 -564 1087 -564ZM1692 -238H1305Q1309 -186 1338 -158Q1368 -131 1411 -131Q1475 -131 1500 -185H1682Q1668 -130 1632 -86Q1595 -42 1540 -17Q1485 8 1417 8Q1335 8 1271 -27Q1207 -62 1171 -127Q1135 -192 1135 -279Q1135 -366 1170 -431Q1206 -496 1270 -531Q1334 -566 1417 -566Q1498 -566 1561 -532Q1624 -498 1660 -435Q1695 -372 1695 -288Q1695 -264 1692 -238ZM1520 -333Q1520 -377 1490 -403Q1460 -429 1415 -429Q1372 -429 1342 -404Q1313 -379 1306 -333ZM2308 -238H1921Q1925 -186 1954 -158Q1984 -131 2027 -131Q2091 -131 2116 -185H2298Q2284 -130 2248 -86Q2211 -42 2156 -17Q2101 8 2033 8Q1951 8 1887 -27Q1823 -62 1787 -127Q1751 -192 1751 -279Q1751 -366 1786 -431Q1822 -496 1886 -531Q1950 -566 2033 -566Q2114 -566 2177 -532Q2240 -498 2276 -435Q2311 -372 2311 -288Q2311 -264 2308 -238ZM2136 -333Q2136 -377 2106 -403Q2076 -429 2031 -429Q1988 -429 1958 -404Q1929 -379 1922 -333ZM2742 0 2572 -234V0H2401V-740H2572V-331L2741 -558H2952L2720 -278L2954 0ZM2989 -183H3158Q3161 -154 3185 -136Q3209 -118 3244 -118Q3276 -118 3294 -130Q3311 -143 3311 -163Q3311 -187 3286 -198Q3261 -210 3205 -224Q3145 -238 3105 -254Q3065 -269 3036 -302Q3007 -336 3007 -393Q3007 -441 3034 -480Q3060 -520 3112 -543Q3163 -566 3234 -566Q3339 -566 3400 -514Q3460 -462 3469 -376H3311Q3307 -405 3286 -422Q3264 -439 3229 -439Q3199 -439 3183 -428Q3167 -416 3167 -396Q3167 -372 3192 -360Q3218 -348 3272 -336Q3334 -320 3373 -304Q3412 -289 3442 -254Q3471 -220 3472 -162Q3472 -113 3444 -74Q3417 -36 3366 -14Q3314 8 3246 8Q3173 8 3116 -17Q3059 -42 3026 -86Q2993 -129 2989 -183ZM4132 -326V0H3962V-303Q3962 -359 3933 -390Q3904 -421 3855 -421Q3806 -421 3777 -390Q3748 -359 3748 -303V0H3577V-740H3748V-483Q3774 -520 3819 -542Q3864 -564 3920 -564Q4016 -564 4074 -500Q4132 -437 4132 -326ZM4463 -566Q4522 -566 4566 -542Q4611 -518 4635 -479V-558H4806V0H4635V-79Q4610 -40 4566 -16Q4521 8 4462 8Q4394 8 4338 -28Q4282 -63 4250 -128Q4217 -194 4217 -280Q4217 -366 4250 -431Q4282 -496 4338 -531Q4394 -566 4463 -566ZM4513 -417Q4462 -417 4426 -380Q4391 -344 4391 -280Q4391 -216 4426 -178Q4462 -141 4513 -141Q4564 -141 4600 -178Q4635 -215 4635 -279Q4635 -343 4600 -380Q4564 -417 4513 -417ZM5142 -566Q5201 -566 5246 -542Q5290 -518 5314 -479V-558H5485V0H5314V-79Q5289 -40 5244 -16Q5200 8 5141 8Q5073 8 5017 -28Q4961 -63 4928 -128Q4896 -194 4896 -280Q4896 -366 4928 -431Q4961 -496 5017 -531Q5073 -566 5142 -566ZM5192 -417Q5141 -417 5106 -380Q5070 -344 5070 -280Q5070 -216 5106 -178Q5141 -141 5192 -141Q5243 -141 5278 -178Q5314 -215 5314 -279Q5314 -343 5278 -380Q5243 -417 5192 -417Z'
}
export const WORDMARK_TEXT = { light: '#312E81', dark: '#FFFFFF' }

function WordmarkSvg({ colors, text, className, label }) {
  return (
    <svg
      viewBox={WORDMARK.viewBox}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : 'true'}
      style={{ aspectRatio: `${WORDMARK.ratio}` }}
      className={`shrink-0 w-auto ${className}`}
    >
      <path d={MARK_SHAPES.stem} fill={colors.stem} />
      <path d={MARK_SHAPES.band} fill={colors.band} />
      <path d={MARK_SHAPES.tip} fill={colors.tip} />
      <path d={MARK_SHAPES.lead} fill={colors.lead} />
      <path d={MARK_SHAPES.bowl} fill={colors.bowl} />
      <path d={MARK_SHAPES.lines} stroke={colors.lines} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path transform={WORDMARK.textTransform} d={WORDMARK.text} fill={text} />
    </svg>
  )
}

// The Pareekshaa wordmark. Size it by height (e.g. className="h-8"); the width
// follows. `tone` picks the colours; 'auto' follows the site's light/dark theme.
// Pass label={null} where something next to it already names it.
export default function BrandLogo({ tone = 'auto', className = 'h-8', label = 'Pareekshaa', hindi = false }) {
  const svg = (t, extra = '') => (
    <WordmarkSvg colors={MARK_COLORS[t]} text={WORDMARK_TEXT[t]} label={label} className={`${className} ${extra}`} />
  )
  const mark = tone === 'auto'
    ? <>{svg('light', 'dark:hidden')}{svg('dark', 'hidden dark:block')}</>
    : svg(tone)
  if (!hindi) return mark
  return (
    <span className="inline-flex flex-col items-start">
      {mark}
      <span className="text-[11px] font-semibold text-primary dark:text-indigo-300 mt-1">परीक्षा</span>
    </span>
  )
}
