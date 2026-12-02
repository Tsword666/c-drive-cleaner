import { motion } from 'framer-motion'

// 开机动画：线条从中心向外绘制出整个界面框架，约 1.5 秒
// 画一个外框 + 中心十字 + 四角折角，最后整体淡出
export default function BootAnimation({ onDone }) {
  const line = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: { pathLength: 1, opacity: 1 }
  }
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070d]"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, delay: 1.55 }}
      onAnimationComplete={onDone}
    >
      <svg width="720" height="460" viewBox="0 0 720 460" fill="none">
        {/* 外框：从中心向外画 */}
        <motion.rect
          x="20" y="20" width="680" height="420"
          stroke="#00f0ff" strokeWidth="2"
          variants={line} initial="hidden" animate="visible"
          transition={{ duration: 1.1, ease: 'easeInOut' }}
        />
        {/* 中心十字 */}
        <motion.line x1="360" y1="60" x2="360" y2="400" stroke="#a855f7" strokeWidth="1"
          variants={line} initial="hidden" animate="visible"
          transition={{ duration: 0.9, delay: 0.25 }} />
        <motion.line x1="60" y1="230" x2="660" y2="230" stroke="#a855f7" strokeWidth="1"
          variants={line} initial="hidden" animate="visible"
          transition={{ duration: 0.9, delay: 0.25 }} />
        {/* 四角折角 */}
        {[
          'M20 60 L20 20 L60 20',
          'M660 20 L700 20 L700 60',
          'M700 400 L700 440 L660 440',
          'M60 440 L20 440 L20 400'
        ].map((d, i) => (
          <motion.path key={i} d={d} stroke="#ff6b00" strokeWidth="2"
            variants={line} initial="hidden" animate="visible"
            transition={{ duration: 0.6, delay: 0.6 + i * 0.1 }} />
        ))}
      </svg>
      <motion.div
        className="absolute text-center"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5, duration: 0.5 }}
      >
        <div className="font-orbitron text-3xl font-black tracking-[0.3em] text-white glow-cyan">
          DISK HUD
        </div>
        <div className="mt-2 font-mono text-xs tracking-[0.4em] text-hud-cyan">
          C盘清理小助手 · 系统启动中
        </div>
        <div className="mx-auto mt-4 h-px w-56 bg-gradient-to-r from-transparent via-hud-cyan to-transparent" />
      </motion.div>
    </motion.div>
  )
}
