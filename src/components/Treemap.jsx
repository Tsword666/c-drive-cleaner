import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { folders as demoFolders, formatGB } from '../data/fakeData.js'
import { squarifyLayout } from '../lib/treemapLayout.js'

// 右侧方块图：深色底 + 霓虹描边，从中心一块块点亮展开
// 悬停：发光放大 + 弹出 HUD 信息框（由父组件渲染 HudTooltip）
// 布局是真正的 squarified treemap：每块面积严格正比于文件夹大小，
// 按大小从大到小排，铺满整个区域，不重叠、不裁切、不留空。
// 以前是写死的格子跨度（MuMu 占 12 格、总共 31 格塞进 18 格的网格），
// 格子溢出到网格外面，MuMu 被顶出顶部、Windows 反而显得最大。
// 现在不再用任何写死的 span，面积由数据算出来。
const MAX_TILES = 8
const GAP = 4

export default function Treemap({ folders, visible, selectedId, hoveredId, onHover, onSelect }) {
  const list = folders || demoFolders
  const containerRef = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // 只显示最大的 8 个，剩下的小文件夹合并成一块“其他”，布局永远铺得满
  const display = useMemo(() => {
    const sorted = [...list].filter((f) => f.sizeGB > 0).sort((a, b) => b.sizeGB - a.sizeGB)
    if (sorted.length === 0) return []
    const top = sorted.slice(0, MAX_TILES)
    const rest = sorted.slice(MAX_TILES)
    const out = [...top]
    if (rest.length > 0) {
      const restSize = rest.reduce((a, f) => a + f.sizeGB, 0)
      const restShare = rest.reduce((a, f) => a + f.share, 0)
      out.push({
        id: '__other__',
        name: 'Other',
        cn: '其他小文件夹',
        path: '',
        sizeGB: restSize,
        share: restShare,
        color: '#8b9bb4',
        desc: `其余 ${rest.length} 个小文件夹加起来 ${formatGB(restSize)}。`
      })
    }
    return out
  }, [list])

  const maxShare = Math.max(1, ...display.map((f) => f.share))
  const rects = useMemo(() => {
    const w = size.w || 760
    const h = size.h || 340
    return squarifyLayout(
      display.map((f) => ({ id: f.id, value: f.sizeGB })),
      w,
      h
    )
  }, [display, size])
  const byId = new Map(display.map((f) => [f.id, f]))
  const rectById = new Map(rects.map((r) => [r.id, r]))
  const biggest = display[0]

  return (
    <section className="hud-card flex min-h-0 flex-1 flex-col p-4">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="font-orbitron text-sm font-bold tracking-[0.25em] text-hud-purple glow-purple">
          TREEMAP · 方块图
        </h2>
        <span className="font-mono text-xs text-hud-dim">面积 ≈ 大小 · 悬停查看详情</span>
      </header>
      <div ref={containerRef} className="relative min-h-0 flex-1">
        {display.map((f, i) => {
          const r = rectById.get(f.id)
          if (!r) return null
          const isActive = hoveredId === f.id || selectedId === f.id
          const w = r.w - GAP
          const h = r.h - GAP
          if (w < 10 || h < 10) return null
          const showName = w > 70 && h > 44
          const showCn = w > 110 && h > 62
          const showSize = h > 30
          const showShare = w > 90 && h > 78
          return (
            <motion.button
              key={f.id}
              type="button"
              onMouseEnter={() => onHover(f.id)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onSelect(f.id)}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={
                visible
                  ? { opacity: 1, scale: isActive ? 1.06 : 1 }
                  : { opacity: 0, scale: 0.4 }
              }
              transition={{ delay: i * 0.08, duration: 0.45, ease: 'easeOut' }}
              whileHover={{ scale: 1.06 }}
              className="absolute overflow-hidden rounded-sm border p-2 text-left"
              style={{
                left: r.x + GAP / 2,
                top: r.y + GAP / 2,
                width: w,
                height: h,
                borderColor: isActive ? f.color : `${f.color}66`,
                background: `linear-gradient(135deg, ${f.color}22, rgba(5,7,13,0.9))`,
                boxShadow: isActive ? `0 0 24px ${f.color}aa, inset 0 0 24px ${f.color}33` : `inset 0 0 18px ${f.color}22`,
                willChange: 'transform, opacity',
                zIndex: isActive ? 5 : 1
              }}
            >
              {showName && <div className="font-mono text-xs font-bold text-white truncate">{f.name}</div>}
              {showCn && <div className="font-yahei text-[11px] text-white/70 truncate">{f.cn}</div>}
              {showSize && (
                <div className="mt-1 font-mono text-sm font-bold tabular-nums" style={{ color: f.color }}>
                  {formatGB(f.sizeGB)}
                </div>
              )}
              {showShare && <div className="font-mono text-[10px] text-hud-dim">{f.share.toFixed(1)}%</div>}
              {/* 底部能量线：宽度按占最大的那块的比例算，不再写死 37.7 */}
              <div
                className="absolute bottom-0 left-0 h-0.5"
                style={{ width: `${Math.min(100, (f.share / maxShare) * 100)}%`, background: f.color, boxShadow: `0 0 8px ${f.color}` }}
              />
            </motion.button>
          )
        })}
      </div>
      <footer className="mt-3 border-t border-hud-purple/20 pt-2 font-mono text-[11px] text-hud-dim">
        {biggest
          ? `最大的一块是 ${biggest.cn} ${formatGB(biggest.sizeGB)} —— ${biggest.desc}`
          : '点「开始扫描」，开始分析 C 盘…'}
      </footer>
    </section>
  )
}
