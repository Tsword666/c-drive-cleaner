// 雷达扫描圈：点「开始扫描」后旋转，带扫描光带 + 脉冲环
export default function RadarScan({ active, progress }) {
  return (
    <div className="relative h-28 w-28 shrink-0">
      {/* 脉冲环 */}
      <div className="absolute inset-0 rounded-full border border-hud-cyan/40 animate-pulse-ring" />
      <div className="absolute inset-0 rounded-full border border-hud-cyan/20" />
      {/* 同心圆 */}
      <div className="absolute inset-4 rounded-full border border-hud-cyan/20" />
      <div className="absolute inset-8 rounded-full border border-hud-cyan/20" />
      {/* 十字线 */}
      <div className="absolute left-1/2 top-0 h-full w-px bg-hud-cyan/15" />
      <div className="absolute left-0 top-1/2 h-px w-full bg-hud-cyan/15" />
      {/* 旋转扫描扇形 */}
      <div
        className={`absolute inset-0 rounded-full ${active ? 'animate-radar-spin' : ''}`}
        style={{
          background:
            'conic-gradient(from 0deg, rgba(0,240,255,0.55) 0deg, rgba(0,240,255,0.12) 70deg, transparent 120deg)',
          willChange: 'transform'
        }}
      />
      {/* 中心点 */}
      <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-hud-cyan shadow-[0_0_12px_#00f0ff]" />
      {/* 进度数字 */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-lg font-bold text-white glow-cyan">
          {active ? `${Math.round(progress)}%` : '待机'}
        </span>
        <span className="font-mono text-[9px] tracking-widest text-hud-dim">
          {active ? 'SCANNING' : 'STANDBY'}
        </span>
      </div>
    </div>
  )
}
