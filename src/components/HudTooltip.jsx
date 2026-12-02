import { motion, AnimatePresence } from 'framer-motion'
import { formatGB } from '../data/fakeData.js'

// HUD 风格信息框：悬停方块时弹出，显示文件名、大小、路径
export default function HudTooltip({ folder }) {
  return (
    <AnimatePresence>
      {folder && (
        <motion.div
          key={folder.id}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="hud-card pointer-events-none fixed right-6 top-24 z-40 w-80 p-4"
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-orbitron text-[10px] tracking-[0.3em] text-hud-cyan">TARGET LOCKED</span>
            <span className="h-2 w-2 rounded-full bg-hud-cyan shadow-[0_0_10px_#00f0ff]" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-white">{folder.name}</div>
          <div className="font-yahei text-sm text-white/80">{folder.cn}</div>
          <div className="mt-3 flex items-end gap-2 font-mono">
            <span className="text-3xl font-bold tabular-nums" style={{ color: folder.color }}>
              {formatGB(folder.sizeGB)}
            </span>
            <span className="pb-1 text-xs text-hud-dim">占已用 {folder.share.toFixed(1)}%</span>
          </div>
          <div className="mt-2 break-all font-mono text-[11px] leading-relaxed text-hud-dim">
            {folder.path}
          </div>
          <div className="mt-3 border-t border-hud-cyan/15 pt-2 text-xs text-white/70">
            {folder.desc}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
