/* Shared by every book page under /book-content/. Load it at the end of <body>,
   before the page's own figure script. It labels table cells for the phone layout,
   fills [data-bits] boxes, marks the chapter being read in the menu, and offers
   drawing helpers on window.BK for the page's own figures. */
(() => {
  'use strict'

  /* ---------- .stack tables: on phones each cell shows its column name ---------- */
  const label = () => {
    for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
      let i = 0, p = c
      while ((p = p.previousElementSibling)) i += p.colSpan
      c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''
    }
  }
  label()
  new MutationObserver(label).observe(document.body, { childList: true, subtree: true })

  /* ---------- small SVG helpers ---------- */
  const r1 = n => Math.round(n * 10) / 10
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const svg = (vb, lab, body, mw) => `<svg viewBox="${vb}" role="img" aria-label="${esc(lab)}"${mw ? ` style="max-width:${mw}px"` : ''}>${body}</svg>`
  const tx = (x, y, s, a = 'start', c = 'lab', st = '') => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" class="${c}"${st ? ` style="${st}"` : ''}>${s}</text>`
  const w = (...p) => `<polyline class="w" points="${p.map(q => q.map(r1).join(',')).join(' ')}"/>`
  const wc = (c, ...p) => `<polyline class="w" style="stroke:${c}" points="${p.map(q => q.map(r1).join(',')).join(' ')}"/>`
  const dot = (x, y) => `<circle class="dot" cx="${x}" cy="${y}" r="3"/>`
  const head = (x, y, ang, c = 'currentColor') => {
    const l = 10, s = 0.42
    return `<path d="M${r1(x)} ${r1(y)}L${r1(x - l * Math.cos(ang - s))} ${r1(y - l * Math.sin(ang - s))}L${r1(x - l * Math.cos(ang + s))} ${r1(y - l * Math.sin(ang + s))}Z" style="fill:${c}"/>`
  }
  const arrow = (x1, y1, x2, y2, c = 'currentColor') => {
    const a = Math.atan2(y2 - y1, x2 - x1)
    return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2 - Math.cos(a) * 6)}" y2="${r1(y2 - Math.sin(a) * 6)}" class="w" style="stroke:${c}"/>` + head(x2, y2, a, c)
  }
  const blk = (x, y, wd, h, t = '', sub = '', st = '') =>
    `<rect x="${x}" y="${y}" width="${wd}" height="${h}" rx="6" class="bl"${st ? ` style="${st}"` : ''}/>` +
    (t ? tx(x + wd / 2, y + h / 2 + (sub ? -2 : 5), t, 'middle') : '') + (sub ? tx(x + wd / 2, y + h / 2 + 15, sub, 'middle', 'sm') : '')

  /* ---------- logic gates (same shapes as the Boolean algebra book) ---------- */
  const OUT = { AND: 45, NAND: 53, OR: 48, NOR: 56, XOR: 48, XNOR: 56, NOT: 42, BUF: 34, BOR: 48, BAND: 45 }
  const INX = { AND: 0, NAND: 0, OR: 6, NOR: 6, XOR: 0, XNOR: 0, NOT: 0, BUF: 0, BOR: -2, BAND: -8 }
  const AP = 'M0 0H25A20 20 0 0 1 25 40H0Z', OP = 'M0 0Q14 20 0 40Q32 40 48 20Q32 0 0 0Z'
  const bub = (x, y = 20) => `<circle cx="${x}" cy="${y}" r="4"/>`
  const SH = {
    AND: `<path d="${AP}"/>`, NAND: `<path d="${AP}"/>${bub(49)}`, OR: `<path d="${OP}"/>`, NOR: `<path d="${OP}"/>${bub(52)}`,
    XOR: `<path class="c" d="M-6 0Q8 20 -6 40"/><path d="${OP}"/>`, XNOR: `<path class="c" d="M-6 0Q8 20 -6 40"/><path d="${OP}"/>${bub(52)}`,
    NOT: `<path d="M0 2L34 20L0 38Z"/>${bub(38)}`, BUF: `<path d="M0 2L34 20L0 38Z"/>`,
    BOR: `<path d="${OP}"/>${bub(2, 12)}${bub(2, 28)}`, BAND: `<path d="${AP}"/>${bub(-4, 12)}${bub(-4, 28)}`
  }
  const gt = (t, x, y) => `<g class="g" transform="translate(${x} ${y})">${SH[t]}</g>`
  // input pin i of a gate at (x, y); n = number of inputs (1, 2 or 3)
  const pin = (t, x, y, i = 0, n = 2) => [x + INX[t], y + (t === 'NOT' || t === 'BUF' || n === 1 ? 20 : n === 3 ? [8, 20, 32][i] : i ? 28 : 12)]
  const out = (t, x, y) => [x + OUT[t], y + 20]

  /* ---------- multiplexer: data inputs on the left, select lines below, output on the right ---------- */
  const mux = (x, y, o = {}) => {
    const n = o.n || 2, gap = o.gap || 26, h = n * gap + 16, wd = o.wd || 52, sl = 12
    let s = `<path class="bl" d="M${x} ${y}L${x + wd} ${y + sl}L${x + wd} ${y + h - sl}L${x} ${y + h}Z"/>`
    const ins = []
    for (let i = 0; i < n; i++) {
      const yy = y + 8 + gap / 2 + i * gap
      ins.push([x, yy])
      if (o.idx !== false) s += tx(x + 5, yy + 4, (o.pre ?? '') + i, 'start', 'ix', 'opacity:.75')
      if (o.ins) s += w([x - (o.il || 26), yy], [x, yy]) + tx(x - (o.il || 26) - 5, yy + 5, o.ins[i], 'end')
    }
    if (o.t) s += tx(x + wd / 2 + 6, y + h / 2 + 5, o.t, 'middle', 'sm', 'opacity:1')
    const k = (o.sel || []).length, sel = []
    ;(o.sel || []).forEach((t, j) => {
      const sx = x + wd * (j + 1) / (k + 1), sy = y + h - sl * (j + 1) / (k + 1)
      sel.push([sx, sy])
      if (t) s += w([sx, sy], [sx, y + h + 16]) + tx(sx, y + h + 30, t, 'middle', 'sm', 'opacity:1;font-weight:600')
    })
    const op = [x + wd, y + h / 2]
    if (o.out) s += w(op, [op[0] + 26, op[1]]) + tx(op[0] + 31, op[1] + 5, o.out)
    return { s, ins, sel, out: op, h }
  }

  /* ---------- flip-flop box: inputs on the left, clock with a triangle, Q and Q′ on the right ---------- */
  const ff = (x, y, o = {}) => {
    const W = 64, H = 84, ins = o.ins || ['D'], pins = []
    let s = `<rect class="bl" x="${x}" y="${y}" width="${W}" height="${H}" rx="4"/>`
    const ys = ins.length === 1 ? [y + 18] : [y + 18, y + 66]
    ins.forEach((l, i) => { s += tx(x + 7, ys[i] + 5, l, 'start', 'sm', 'opacity:1;font-weight:600'); pins.push([x, ys[i]]) })
    const cy = ins.length === 1 ? y + 58 : y + 42
    s += `<polyline points="${x},${cy - 7} ${x + 10},${cy} ${x},${cy + 7}" class="w"/>`
    if (o.neg) s += `<circle cx="${x - 5}" cy="${cy}" r="4.5" class="bl" style="stroke-width:1.6"/>`
    s += tx(x + W - 7, y + 23, 'Q', 'end', 'sm', 'opacity:1;font-weight:600')
    if (o.qn !== false) s += tx(x + W - 7, y + 71, 'Q′', 'end', 'sm', 'opacity:1;font-weight:600')
    if (o.name) s += tx(x + W / 2, y - 9, o.name, 'middle', 'lab')
    return { s, ins: pins, clk: [o.neg ? x - 10 : x, cy], q: [x + W, y + 18], qn: [x + W, y + 66] }
  }

  /* ---------- timing diagram: each character of d is one time step (0 or 1) ---------- */
  const wave = o => {
    const u = o.u || 26, hh = o.h || 24, g = o.gap || 20, L = o.lw || 60, len = Math.max(...o.sigs.map(s => s.d.length))
    const foot = o.foot ? 22 : 4, W = L + len * u + 12, H = 10 + o.sigs.length * (hh + g) - g + 10 + foot
    let s = ''
    if (o.grid) {
      // a dashed line at every rising edge of the first signal, or every falling edge with grid: 'fall'
      const d = o.sigs[0].d, rise = o.grid !== 'fall'
      for (let i = 1; i < d.length; i++) if (d[i] !== d[i - 1] && (d[i] === '1') === rise) s += `<line x1="${L + i * u}" y1="4" x2="${L + i * u}" y2="${H - foot}" class="wg"/>`
    }
    if (o.shade) o.shade.forEach(([a, b, c]) => { s += `<rect x="${L + a * u}" y="2" width="${(b - a) * u}" height="${H - foot - 2}" style="fill:${c || 'var(--gold)'};fill-opacity:.14"/>` })
    o.sigs.forEach((sg, k) => {
      const top = 10 + k * (hh + g), Y = v => (v === '1' ? top : top + hh)
      let p = `M${L} ${Y(sg.d[0])}`
      for (let i = 0; i < sg.d.length; i++) {
        if (i > 0 && sg.d[i] !== sg.d[i - 1]) p += `V${Y(sg.d[i])}`
        p += `H${L + (i + 1) * u}`
      }
      s += tx(L - 10, top + hh / 2 + 5, sg.n, 'end', 'lab') + `<path d="${p}" class="wv"${sg.c ? ` style="stroke:${sg.c}"` : ''}/>`
      if (sg.t) sg.t.forEach(([i, t, span = 1]) => { s += tx(L + (i + span / 2) * u, top + hh / 2 + 5, t, 'middle', 'sm', 'opacity:.9') })
    })
    if (o.foot) o.foot.forEach(([i, t]) => { s += tx(L + i * u, H - 5, t, 'middle', 'sm') })
    return svg(`0 0 ${W} ${H}`, o.label, s, o.mw || W)
  }

  /* ---------- bit boxes: "0 10000010 101…" → fields coloured, grouped, optional digit under each group ---------- */
  const bits = (str, o = {}) => {
    const parts = str.trim().split(/\s+/), cls = o.f || ['fs', 'fe', 'fm']
    const all = []
    parts.forEach((p, k) => [...p].forEach(b => all.push([b, parts.length > 1 ? (cls[k] || '') : (o.c || '')])))
    const g = o.g || 4, outp = []
    for (let i = 0; i < all.length; i += g) {
      const ch = all.slice(i, i + g)
      const dig = o.hex ? parseInt(ch.map(c => c[0]).join(''), 2).toString(16).toUpperCase() : ''
      outp.push(`<span class="nb"><span>${ch.map(([b, c]) => `<i${c ? ` class="${c}"` : ''}>${b}</i>`).join('')}</span>${o.hex ? `<small>${dig}</small>` : ''}</span>`)
    }
    return outp.join('')
  }
  for (const el of document.querySelectorAll('[data-bits]')) {
    el.innerHTML = bits(el.dataset.bits, { hex: 'hex' in el.dataset, f: el.dataset.f ? el.dataset.f.split(' ') : undefined, g: +el.dataset.g || 4, c: el.dataset.c })
  }

  /* ---------- state diagrams ---------- */
  const node = (x, y, t, o = {}) => {
    const r = o.r || 24
    return `<circle cx="${x}" cy="${y}" r="${r}" class="bl"${o.c ? ` style="stroke:${o.c}"` : ''}/>` +
      tx(x, y + (o.sub ? 1 : 6), t, 'middle', 'lab') + (o.sub ? tx(x, y + 16, o.sub, 'middle', 'sm') : '')
  }
  const toward = (x, y, X, Y, r) => { const d = Math.hypot(X - x, Y - y) || 1; return [x + (X - x) * r / d, y + (Y - y) * r / d] }
  const edge = (a, b, t, o = {}) => {
    const r = o.r || 24, bend = o.bend || 0, c = o.c || 'currentColor'
    const [x1, y1] = a, [x2, y2] = b, mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len
    const cx = mx + nx * bend * 2, cy = my + ny * bend * 2
    const s = toward(x1, y1, cx, cy, r), e = toward(x2, y2, cx, cy, r + 1)
    const ang = Math.atan2(e[1] - cy, e[0] - cx)
    // the label sits beside the middle of the curve; a bent edge bulges a little past its bend, so its label sits further out
    const lo = o.lo ?? (bend >= 0 ? 1 : -1) * (bend ? 19 : 13), lx = mx + nx * (bend + lo), ly = my + ny * (bend + lo)
    return `<path d="M${r1(s[0])} ${r1(s[1])}Q${r1(cx)} ${r1(cy)} ${r1(e[0] - Math.cos(ang) * 6)} ${r1(e[1] - Math.sin(ang) * 6)}" class="w" style="stroke:${c}"/>` +
      head(e[0], e[1], ang, c) + (t ? tx(lx, ly + 5, t, 'middle', 'sm', 'opacity:1;font-weight:600' + (o.c ? `;fill:${o.c}` : '')) : '')
  }
  const loop = (p, t, o = {}) => {
    const r = o.r || 24, a = (o.a ?? -90) * Math.PI / 180, sp = 0.55, k = r * 2.6, c = o.c || 'currentColor'
    const s = [p[0] + r * Math.cos(a - sp), p[1] + r * Math.sin(a - sp)], e = [p[0] + r * Math.cos(a + sp), p[1] + r * Math.sin(a + sp)]
    const c1 = [p[0] + k * Math.cos(a - sp * 1.5), p[1] + k * Math.sin(a - sp * 1.5)], c2 = [p[0] + k * Math.cos(a + sp * 1.5), p[1] + k * Math.sin(a + sp * 1.5)]
    // the loop reaches about 1.54 r from the centre; the label goes just beyond it
    const ang = Math.atan2(e[1] - c2[1], e[0] - c2[0]), lr = r * 1.54 + 11 + 7 * Math.abs(Math.cos(a))
    return `<path d="M${r1(s[0])} ${r1(s[1])}C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(e[0] - Math.cos(ang) * 6)} ${r1(e[1] - Math.sin(ang) * 6)}" class="w" style="stroke:${c}"/>` +
      head(e[0], e[1], ang, c) + (t ? tx(p[0] + lr * Math.cos(a), p[1] + lr * Math.sin(a) + 5, t, 'middle', 'sm', 'opacity:1;font-weight:600' + (o.c ? `;fill:${o.c}` : '')) : '')
  }

  /* ---------- Karnaugh maps ---------- */
  const S = 56, G = [0, 1, 3, 2], GL = ['00', '01', '11', '10']
  const kmap = o => {
    const n = o.n, R = n === 4 ? 4 : 2, C = n === 2 ? 2 : 4
    const rl = n === 4 ? GL : ['0', '1'], cl = n === 2 ? ['0', '1'] : GL
    const rv = o.rv || (n === 4 ? 'AB' : 'A'), cv = o.cv || (n === 2 ? 'B' : n === 3 ? 'BC' : 'CD')
    const L = 62, T = 50, W = L + C * S, H = T + R * S
    const gs = o.g || [], tw = gs.some(g => g.t) ? (o.tw || 110) : 0
    const id = (r, c) => n === 2 ? r * 2 + c : n === 3 ? r * 4 + G[c] : G[r] * 4 + G[c]
    const on = new Set(o.on || []), dc = new Set(o.dc || [])
    let s = `<svg viewBox="0 0 ${W + tw + 6} ${H + 6}" role="img" aria-label="${esc(o.label || 'Karnaugh map')}" style="max-width:${W + tw + 6}px;width:100%">`
    s += `<line x1="${L - 46}" y1="${T - 42}" x2="${L}" y2="${T}" class="gl"/>`
    s += `<text x="${L - 24}" y="${T - 4}" text-anchor="end" class="vl">${rv}</text><text x="${L - 14}" y="${T - 30}" class="vl">${cv}</text>`
    rl.forEach((t, r) => { s += `<text x="${L - 10}" y="${T + r * S + S / 2 + 5}" text-anchor="end" class="hl">${t}</text>` })
    cl.forEach((t, c) => { s += `<text x="${L + c * S + S / 2}" y="${T - 10}" text-anchor="middle" class="hl">${t}</text>` })
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) s += `<rect x="${L + c * S}" y="${T + r * S}" width="${S}" height="${S}" class="cell"/>`
    gs.forEach((g, k) => {
      const i = g.i ?? (6 + k * 4)
      g.r.forEach(([r, c, h, wd]) => { s += `<rect x="${L + c * S + i}" y="${T + r * S + i}" width="${wd * S - 2 * i}" height="${h * S - 2 * i}" rx="12" class="grp${g.d ? ' dash' : ''}" style="stroke:${g.c};fill:${g.c}"/>` })
    })
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const x = L + c * S, y = T + r * S, m = id(r, c)
      if (o.only) { s += `<text x="${x + S / 2}" y="${y + S / 2 + 7}" text-anchor="middle" class="big">${m}</text>`; continue }
      if (o.idx !== false) s += `<text x="${x + 5}" y="${y + 14}" class="ix">${m}</text>`
      const v = o.vals ? (o.vals[m] ?? '0') : on.has(m) ? '1' : dc.has(m) ? 'X' : '0'
      const cls = v === 'X' ? 'vx' : (o.pos ? (v === '0' ? 'v1' : 'v0') : (v === '0' ? 'v0' : 'v1'))
      s += `<text x="${x + S / 2}" y="${y + S / 2 + 8}" text-anchor="middle" class="${cls}"${v.length > 1 ? ' style="font-size:17px"' : ''}>${v}</text>`
    }
    gs.forEach(g => {
      if (!g.t) return
      const [r, , h] = g.r[0], ay = T + (r + h / 2) * S, ty = g.y != null ? T + g.y * S : ay
      s += `<polyline points="${W + 3},${ay} ${W + 14},${ty}" class="ld" style="stroke:${g.c}"/>`
      s += `<text x="${W + 18}" y="${ty + 5}" class="tag" style="fill:${g.c}">${g.t}</text>`
    })
    return s + '</svg>'
  }

  /* ---------- a bar of bit fields (an address or an instruction format) ----------
     fs = [{ t: name, b: width in bits, c: fill, s: note under the field }]. Bit numbers run from the
     left end (highest, o.top or total − 1) down to 0; o.nums = false hides them, o.bits = false hides "n bits". */
  const fields = (x, y, wd, fs, o = {}) => {
    const tot = fs.reduce((a, f) => a + f.b, 0), h = o.h || 44, nb = o.bits !== false
    let s = '', cx = x, hi = o.top ?? tot - 1
    for (const f of fs) {
      if (!f.b) continue
      const fw = wd * f.b / tot
      s += `<rect x="${r1(cx)}" y="${y}" width="${r1(fw)}" height="${h}" class="fd"${f.c ? ` style="fill:${f.c}"` : ''}/>`
      if (f.t) s += tx(cx + fw / 2, y + h / 2 + (nb ? -2 : 5), f.t, 'middle', 'lab')
      if (nb) s += tx(cx + fw / 2, y + h / 2 + 15, f.b + (f.b === 1 ? ' bit' : ' bits'), 'middle', 'sm')
      if (o.nums !== false) { s += tx(cx + 3, y - 6, hi, 'start', 'sm'); if (f.b > 1) s += tx(cx + fw - 3, y - 6, hi - f.b + 1, 'end', 'sm') }
      if (f.s) s += tx(cx + fw / 2, y + h + 18, f.s, 'middle', 'sm')
      cx += fw; hi -= f.b
    }
    return s
  }

  /* ---------- a table of cells drawn in SVG (cache lines, pipeline charts): rows of strings ----------
     o.cw: column width (a number, or one per column), o.rh: row height, o.fill(r, c, v): a fill colour or '',
     o.bold(r, c, v): true for bold text */
  const grid = (x, y, rows, o = {}) => {
    const rh = o.rh || 28, cw = c => (Array.isArray(o.cw) ? o.cw[c] : o.cw) || 40
    let s = ''
    rows.forEach((row, r) => {
      let cx = x
      row.forEach((v, c) => {
        const f = o.fill ? o.fill(r, c, v) : ''
        s += `<rect x="${r1(cx)}" y="${r1(y + r * rh)}" width="${cw(c)}" height="${rh}" class="cl"${f ? ` style="fill:${f}"` : ''}/>`
        if (v !== '' && v != null) s += tx(cx + cw(c) / 2, y + r * rh + rh / 2 + 5, v, 'middle', 'sm', 'opacity:1' + (o.bold && o.bold(r, c, v) ? ';font-weight:700' : ''))
        cx += cw(c)
      })
    })
    return s
  }

  window.BK = {
    esc, svg, tx, w, wc, dot, head, arrow, blk, gt, pin, out, mux, ff, wave, bits, node, edge, loop, kmap, fields, grid,
    red: 'var(--red)', blue: 'var(--blue)', gold: 'var(--gold)', green: 'var(--green)', vio: 'var(--vio)'
  }

  /* ---------- the chapter being read is marked in the menu, and its link kept in view ---------- */
  const links = [...document.querySelectorAll('nav a[href^="#"]')], bar = document.querySelector('nav .scroll')
  if (bar && links.length) {
    let cur = null
    const mark = id => {
      if (id === cur) return
      cur = id
      links.forEach(a => {
        if (a.getAttribute('href') === '#' + id) {
          a.setAttribute('aria-current', 'true')
          bar.scrollTo({ left: a.offsetLeft - bar.offsetLeft - bar.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' })
        } else a.removeAttribute('aria-current')
      })
    }
    const secs = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean)
    const pick = () => {
      const y = innerHeight * 0.3
      let id = null
      for (const s of secs) if (s.getBoundingClientRect().top <= y) id = s.id
      if (id) mark(id)
      else { cur = null; links.forEach(a => a.removeAttribute('aria-current')) }
    }
    addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true })
    pick()
  }
})()
