import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { formatGB } from '../data/fakeData.js'
import RadarScan from './RadarScan.jsx'

// 顶部磁盘总览：发光环形进度条 + 大号数字
// 扫描时数字像电子表一样快速滚动跳变
// disk 由父组件传入：真实扫描结果，或演示数据回退
function useRollingNumber(target, active, durationMs = 1400) {
  const [value, setValue] = useState(active ? 0 : target)
  useEffect(() => {
    if (!active) {
      setValue(target)
      return
    }
    const start = performance.now()
    let raf = 0
    const tick = (now) => {
      const p = Math.min(1, (now - start) / durationMs)
      // 缓出：先快后慢，像电子表跳变
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(target * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, target, durationMs])
  return value
}

export default function TopOverview({ disk, scanning, progress, onScan, onClean, onMove, busy }) {
  const used = useRollingNumber(disk.usedGB, scanning)
  const free = useRollingNumber(disk.freeGB, scanning)
  const pct = disk.usedPct
  const critical = disk.freeGB < 10
  const ringColor = critical ? '#ff6b00' : '#00f0ff'
  const R = 52
  const C = 2 * Math.PI * R
  const dash = (pct / 100) * C

  return (
    <section className={`hud-card flex items-center gap-6 px-6 py-4 ${critical ? 'hud-card-warn' : ''}`}>
      <RadarScan active={scanning} progress={progress} />

      {/* 环形进度条 */}
      <div className="relative h-32 w-32 shrink-0">
        <svg width="128" height="128" viewBox="0 0 128 128" className="-rotate-90">
          <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(0,240,255,0.12)" strokeWidth="10" />
          <motion.circle
            cx="64" cy="64" r={R} fill="none"
            stroke={ringColor} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C - dash }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 6px ${ringColor})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-bold tabular-nums" style={{ color: ringColor }}>
            {pct.toFixed(1)}%
          </span>
          <span className="font-mono text-[10px] tracking-widest text-hud-dim">已用空间</span>
        </div>
      </div>

      {/* 大号数字 */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <span className="font-orbitron text-xl font-bold tracking-wider text-white">
            {disk.label}
          </span>
          <span
            className="rounded-sm border px-2 py-0.5 font-mono text-xs font-bold"
            style={{
              borderColor: critical ? 'rgba(255,107,0,0.6)' : 'rgba(0,240,255,0.5)',
              background: critical ? 'rgba(255,107,0,0.1)' : 'rgba(0,240,255,0.08)',
              color: critical ? '#ff6b00' : '#00f0ff'
            }}
          >
            {disk.statusText} · {disk.status}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-x-8 gap-y-1 font-mono">
          <div>
            <div className="text-[11px] tracking-widest text-hud-dim">已用 USED</div>
            <div className="text-3xl font-bold text-white glow-cyan tabular-nums">
              {used.toFixed(2)} <span className="text-base text-hud-cyan">GB</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] tracking-widest text-hud-dim">剩余 FREE</div>
            <div
              className="text-3xl font-bold tabular-nums"
              style={{ color: critical ? '#ff6b00' : '#22ff88' }}
            >
              {free.toFixed(2)} <span className="text-base">GB</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] tracking-widest text-hud-dim">总共 TOTAL</div>
            <div className="text-3xl font-bold text-white tabular-nums">
              {formatGB(disk.totalGB)}
            </div>
          </div>
        </div>
        <p className="mt-2 text-xs text-hud-dim">{disk.statusDesc}</p>
      </div>

      {/* 按钮：悬停光晕 + 点击波纹 */}
      <div className="flex shrink-0 flex-col gap-3">
        <ScanButton onClick={onScan} scanning={scanning} disabled={busy} />
        <motion.button
          type="button"
          onClick={onClean}
          disabled={busy}
          whileHover={busy ? {} : { scale: 1.03 }}
          whileTap={busy ? {} : { scale: 0.96 }}
          className="hud-btn rounded-sm border border-hud-purple/70 bg-hud-purple/15 px-6 py-2.5 font-orbitron text-sm font-bold tracking-widest text-white disabled:opacity-40"
        >
          一键清理
        </motion.button>
        <motion.button
          type="button"
          onClick={onMove}
          disabled={busy}
          whileHover={busy ? {} : { scale: 1.03 }}
          whileTap={busy ? {} : { scale: 0.96 }}
          className="hud-btn rounded-sm border border-hud-orange/70 bg-hud-orange/15 px-6 py-2.5 font-orbitron text-sm font-bold tracking-widest text-white disabled:opacity-40"
        >
          搬家到 D 盘
        </motion.button>
      </div>
    </section>
  )
}

function ScanButton({ onClick, scanning, disabled }) {
  const setGlow = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseMove={setGlow}
      disabled={disabled}
      whileHover={disabled ? {} : { scale: 1.04, boxShadow: '0 0 28px rgba(0,240,255,0.55)' }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
      className="hud-btn rounded-sm border border-hud-cyan bg-hud-cyan/20 px-6 py-2.5 font-orbitron text-sm font-bold tracking-widest text-hud-cyan glow-cyan disabled:opacity-40"
    >
      {scanning ? '扫描中…' : '开始扫描'}
    </motion.button>
  )
}
