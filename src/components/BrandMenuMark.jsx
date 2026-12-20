import { motion, useReducedMotion } from 'framer-motion'
import { MARK_SHAPES, MARK_COLORS } from './BrandLogo'

// The Pareekshaa mark as the phone menu button. Closed, it is the logo: the two
// lines in the speech bubble read as "menu". Opening, the P opens up (the pencil
// tilts away from its bubble) and the two lines swing into a ×; closing, they
// settle back into the logo. The lines write themselves in once, on first show.
const LINES = {
  closed: ['M64 29 L88 29', 'M64 45 L80 45'],
  open: ['M67 28 L85 46', 'M67 46 L85 28'] // a × in the middle of the bubble
}

export default function BrandMenuMark({ open = false, size = 36, dark = false }) {
  const still = useReducedMotion()
  const c = dark ? MARK_COLORS.dark : MARK_COLORS.light
  const spring = still ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 24, mass: 0.7 }
  const state = open ? 'open' : 'closed'

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className="shrink-0 overflow-visible">
      <g transform="translate(-6 -1)">
        {/* The pencil (the P's stem) tilts on its tip */}
        <motion.g
          initial={false}
          animate={{ rotate: open ? -11 : 0, x: open ? -2 : 0 }}
          transition={spring}
          style={{ originX: 0.5, originY: 1, transformBox: 'fill-box' }}
        >
          <path d={MARK_SHAPES.stem} fill={c.stem} />
          <path d={MARK_SHAPES.band} fill={c.band} />
          <path d={MARK_SHAPES.tip} fill={c.tip} />
          <path d={MARK_SHAPES.lead} fill={c.lead} />
        </motion.g>
        {/* The speech bubble (the P's bowl) leans the other way, from its tail */}
        <motion.g
          initial={false}
          animate={{ rotate: open ? 7 : 0, x: open ? 3 : 0, scale: open ? 1.04 : 1 }}
          transition={spring}
          style={{ originX: 0, originY: 1, transformBox: 'fill-box' }}
        >
          <path d={MARK_SHAPES.bowl} fill={c.bowl} />
          {LINES.closed.map((d, i) => (
            <motion.path
              key={i}
              d={d}
              initial={still ? false : { pathLength: 0, d: LINES[state][i] }}
              animate={{ d: LINES[state][i], pathLength: 1 }}
              transition={{ d: spring, pathLength: { duration: 0.45, delay: 0.25 + i * 0.18, ease: 'easeOut' } }}
              stroke={c.lines}
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </motion.g>
      </g>
    </svg>
  )
}
