import { motion } from 'framer-motion'
import { folders as demoFolders, formatGB } from '../data/fakeData.js'

// 左侧文件夹列表：每行带横向能量条，逐行带故障闪烁（glitch）出现
// folders 由父组件传入（真实扫描结果）；没传时用演示数据
export default function FolderList({ folders, visibleCount, selectedId, onSelect }) {
  const list = folders || demoFolders
  const shown = list.slice(0, visibleCount)
  return (
    <section className="hud-card flex min-h-0 flex-1 flex-col p-4">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="font-orbitron text-sm font-bold tracking-[0.25em] text-hud-cyan glow-cyan">
          FOLDER LIST · 文件夹
        </h2>
        <span className="font-mono text-xs text-hud-dim">{shown.length} / {list.length} 项</span>
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {shown.map((f, i) => {
          const selected = f.id === selectedId
          return (
            <motion.button
              key={f.id}
              type="button"
              onClick={() => onSelect(f.id)}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.09, duration: 0.35, ease: 'easeOut' }}
              whileHover={{ x: 4 }}
              className={`glitch block w-full rounded-sm border px-3 py-2 text-left transition-colors ${
                selected
                  ? 'border-hud-cyan/70 bg-hud-cyan/10'
                  : 'border-hud-cyan/15 bg-white/[0.02] hover:border-hud-cyan/40'
              }`}
              style={{ willChange: 'transform, opacity' }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-mono text-sm font-bold text-white">
                  {f.name}
                  <span className="ml-2 font-yahei text-xs font-normal text-hud-dim">{f.cn}</span>
                </span>
                <span className="shrink-0 font-mono text-sm font-bold tabular-nums" style={{ color: f.color }}>
                  {formatGB(f.sizeGB)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                {/* 横向能量条 */}
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: f.color, boxShadow: `0 0 8px ${f.color}` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(4, Math.min(100, (f.share / 37.7) * 100))}%` }}
                    transition={{ delay: 0.15 + i * 0.09, duration: 0.6, ease: 'easeOut' }}
                  />
                </div>
                <span className="w-12 shrink-0 text-right font-mono text-[11px] text-hud-dim tabular-nums">
                  {f.share.toFixed(1)}%
                </span>
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-hud-dim">{f.path}</div>
            </motion.button>
          )
        })}
        {visibleCount === 0 && (
          <div className="py-10 text-center font-mono text-xs tracking-widest text-hud-dim">
            点「开始扫描」，开始分析 C 盘…
          </div>
        )}
      </div>
      <footer className="mt-3 border-t border-hud-cyan/15 pt-2 font-mono text-[11px] text-hud-dim">
        提示：点一行，右侧方块图会同步高亮
      </footer>
    </section>
  )
}
