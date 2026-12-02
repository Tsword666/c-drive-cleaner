// Squarified treemap layout: pure JS, no React, no DOM.
// Given items sorted by size (largest first) and a container rect,
// returns rectangles whose AREA is strictly proportional to value,
// with no overlap and no gaps: they exactly fill the container.
// Classic squarified algorithm: each "row" is laid along the shorter
// side of the remaining rectangle, adding items while the worst
// aspect ratio of the row keeps improving, so tiles stay as square
// as possible instead of long thin strips.

export function squarifyLayout(items, width, height) {
  const total = items.reduce((a, it) => a + it.value, 0)
  if (!total || width <= 0 || height <= 0) return []
  const areaScale = (width * height) / total
  const rects = []
  let remaining = items
    .filter((it) => it.value > 0)
    .map((it) => ({ id: it.id, area: it.value * areaScale }))
  let x = 0
  let y = 0
  let w = width
  let h = height

  // Worst aspect ratio of a row of given total area laid along `side`.
  const worstRatio = (rowItems, rowTotal, side) => {
    if (rowTotal <= 0) return Infinity
    const thickness = rowTotal / side
    let worst = 0
    for (const it of rowItems) {
      const other = it.area / thickness
      const ratio = Math.max(thickness, other) / Math.min(thickness, other)
      if (ratio > worst) worst = ratio
    }
    return worst
  }

  while (remaining.length > 0) {
    const horizontal = w >= h
    const side = horizontal ? w : h
    let row = []
    let rowTotal = 0
    while (remaining.length > 0) {
      const next = remaining[0]
      const newRow = [...row, next]
      const newTotal = rowTotal + next.area
      if (row.length === 0 || worstRatio(newRow, newTotal, side) <= worstRatio(row, rowTotal, side)) {
        row = newRow
        rowTotal = newTotal
        remaining = remaining.slice(1)
      } else {
        break
      }
    }
    // Lay this row out as one band along the shorter side.
    const thickness = rowTotal / side
    let offset = 0
    for (const it of row) {
      const other = it.area / thickness
      if (horizontal) {
        rects.push({ id: it.id, x: x + offset, y, w: other, h: thickness })
        offset += other
      } else {
        rects.push({ id: it.id, x, y: y + offset, w: thickness, h: other })
        offset += other
      }
    }
    if (horizontal) {
      y += thickness
      h -= thickness
    } else {
      x += thickness
      w -= thickness
    }
  }
  return rects
}
