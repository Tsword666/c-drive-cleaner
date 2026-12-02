import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import BootAnimation from './components/BootAnimation.jsx'
import TopOverview from './components/TopOverview.jsx'
import FolderList from './components/FolderList.jsx'
import Treemap from './components/Treemap.jsx'
import HudTooltip from './components/HudTooltip.jsx'
import { folders as demoFolders, diskOverview as demoDisk, formatGB } from './data/fakeData.js'
import { convertScanResult, formatBytes } from './lib/realData.js'
import { hasHud, scanDiskReal, cleanDiskReal, moveFoldersReal } from './lib/hudApi.js'

const ERROR_TEXT = {
  NO_HUD: '当前不在 Electron 里，没有真实磁盘接口，用的演示数据。',
  REAL_SCAN_REQUIRES_WINDOWS: '真实扫描只能在 Windows 上运行，当前系统不是 Windows。',
  WECHAT_RUNNING: '微信还在运行，请先完全关掉微信，再点搬家。',
  D_FULL: 'D 盘空间不够，搬不下，请先清一下 D 盘。',
  NO_D_DRIVE: '没找到 D 盘，搬家需要 D 盘。',
  TIMEOUT: '扫描超时了，C 盘太大可能需要几分钟，请再点一次「开始扫描」。',
  SCAN_FAILED: '扫描失败了，请再试一次。',
  CLEAN_FAILED: '清理失败了，请再试一次。',
  MOVE_FAILED: '搬家失败了，C 盘原来的文件还在，没删。',
  BAD_OUTPUT: 'PowerShell 没有返回可用的结果，请再试一次。',
  IPC_FAILED: '和主进程通信失败了，请重启软件再试。',
  SCRIPT_MISSING: '找不到要执行的脚本文件，安装包可能损坏，请重新解压。',
  PS_ERROR: 'PowerShell 没能启动，请再试一次。'
}

// 基础设施类错误（BAD_OUTPUT / 超时 / 脚本缺失 / PowerShell 启动失败等）：
// 主进程的 detail 里带着真正的报错原因，必须显示出来，不能只给一句笼统的话。
// 脚本级错误（微信开着、D 盘满了等）中文提示本身已经够清楚，就不再重复贴英文 detail。
const DIAGNOSTIC_ERRORS = new Set(['BAD_OUTPUT', 'IPC_FAILED', 'TIMEOUT', 'SCRIPT_MISSING', 'PS_ERROR'])
function errorMessage(result, fallback) {
  if (!result) return fallback
  const base = ERROR_TEXT[result.error] || result.detail || fallback
  if (result.detail && DIAGNOSTIC_ERRORS.has(result.error) && result.detail !== base) {
    return base + '（' + result.detail + '）'
  }
  return base
}

export default function App() {
  const [booted, setBooted] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [visibleCount, setVisibleCount] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [cleanMsg, setCleanMsg] = useState('')
  const [demoMode, setDemoMode] = useState(true)
  const [disk, setDisk] = useState(demoDisk)
  const [folders, setFolders] = useState(demoFolders)
  const [scanData, setScanData] = useState(null)
  const [logs, setLogs] = useState(['你好，我是 C盘清理小助手。先点「开始扫描」，我会用真实数据告诉你 C 盘哪里最大。'])
  const [confirm, setConfirm] = useState(null) // { type: 'clean' | 'move' }
  const timerRef = useRef(null)
  const progressRef = useRef(null)

  // 清理定时器，避免泄漏
  useEffect(
    () => () => {
      clearInterval(timerRef.current)
      clearInterval(progressRef.current)
    },
    []
  )

  const addLog = useCallback((line) => {
    setLogs((prev) => [...prev.slice(-5), line])
  }, [])

  const applyScanResult = useCallback(
    (result) => {
      const converted = convertScanResult(result)
      setDisk(converted.overview)
      setFolders(converted.folders)
      setScanData(converted)
      setDemoMode(false)
      setVisibleCount(converted.folders.length)
      setSelectedId(null)
      const biggest = converted.folders[0]
      addLog(
        `扫描完成：C 盘总共 ${formatGB(converted.overview.totalGB)}，还剩 ${formatGB(converted.overview.freeGB)}。` +
          (biggest ? `最大的是 ${biggest.cn} ${formatGB(biggest.sizeGB)}。` : '')
      )
    },
    [addLog]
  )

  const startScan = useCallback(async () => {
    if (scanning || busy) return
    setScanning(true)
    setProgress(0)
    setVisibleCount(0)
    setSelectedId(null)
    setCleanMsg('')
    clearInterval(timerRef.current)
    clearInterval(progressRef.current)
    addLog('开始扫描，正在算每个大文件夹有多大，请稍等…')
    // 扫描是真的在跑（大磁盘可能要几十秒）：进度条先慢慢涨到 90%，等结果回来再冲到 100%
    progressRef.current = setInterval(() => {
      setProgress((p) => Math.min(90, p + 2))
    }, 300)
    const result = await scanDiskReal()
    clearInterval(progressRef.current)
    setProgress(100)
    if (result && result.ok) {
      applyScanResult(result)
    } else {
      const msg = errorMessage(result, '扫描失败了。')
      addLog('扫描没成功：' + msg)
      // 回退到演示数据，界面上明确标出“演示数据”
      setDemoMode(true)
      setDisk(demoDisk)
      setFolders(demoFolders)
      setTiles(demoTiles)
      setVisibleCount(demoFolders.length)
      setCleanMsg('真实扫描没成功，当前显示的是演示数据：' + msg)
    }
    setScanning(false)
  }, [scanning, busy, addLog, applyScanResult])

  const requestClean = useCallback(() => {
    if (busy || scanning) return
    if (!scanData) {
      setCleanMsg('先点「开始扫描」，扫出垃圾清单再清理。')
      addLog('先点「开始扫描」，扫出垃圾清单再清理。')
      return
    }
    setConfirm({ type: 'clean' })
  }, [busy, scanning, scanData, addLog])

  const doClean = useCallback(async () => {
    setConfirm(null)
    setBusy(true)
    addLog('开始清理安全垃圾…')
    const result = await cleanDiskReal()
    setBusy(false)
    if (result && result.ok) {
      const freedGB = result.freed / (1024 * 1024 * 1024)
      const lines = (result.items || [])
        .filter((i) => i.cleaned && i.size > 0)
        .map((i) => `${i.name} ${formatBytes(i.size)}`)
      setCleanMsg(`清理完成，这次大约清出 ${freedGB.toFixed(2)} GB。${lines.join('、')}${result.recycleBinCleaned ? '回收站已清空。' : ''}`)
      addLog(`清理完成，清出约 ${freedGB.toFixed(2)} GB。`)
      if (typeof result.freeAfter === 'number') {
        setDisk((d) => ({ ...d, freeGB: result.freeAfter / (1024 * 1024 * 1024), usedGB: d.totalGB - result.freeAfter / (1024 * 1024 * 1024), usedPct: ((d.totalGB - result.freeAfter / (1024 * 1024 * 1024)) / d.totalGB) * 100 }))
      }
      // 清完重新扫一次，刷新列表
      startScan()
    } else {
      const msg = errorMessage(result, '清理失败了。')
      setCleanMsg('清理没成功：' + msg)
      addLog('清理没成功：' + msg)
    }
  }, [addLog, startScan])

  const requestMove = useCallback(() => {
    if (busy || scanning) return
    if (!scanData) {
      setCleanMsg('先点「开始扫描」，扫出可搬的文件夹再搬家。')
      addLog('先点「开始扫描」，扫出可搬的文件夹再搬家。')
      return
    }
    if (!scanData.hasD) {
      setCleanMsg('没找到 D 盘，搬家需要 D 盘。')
      addLog('没找到 D 盘，搬家需要 D 盘。')
      return
    }
    const eligible = scanData.moveCandidates.filter((m) => m.eligible)
    if (eligible.length === 0) {
      setCleanMsg('微信、下载、桌面都不大，都不到 100MB，搬了也没什么用，先不用搬。')
      addLog('微信、下载、桌面都不大，先不用搬。')
      return
    }
    setConfirm({ type: 'move' })
  }, [busy, scanning, scanData, addLog])

  const doMove = useCallback(async () => {
    setConfirm(null)
    setBusy(true)
    addLog('开始搬家：先复制到 D 盘，核对大小，再删 C 盘原文件…')
    const result = await moveFoldersReal()
    setBusy(false)
    if (result && result.ok) {
      if ((result.items || []).length === 0) {
        setCleanMsg('没什么可搬的，微信、下载、桌面都不大。')
        addLog('没什么可搬的。')
        return
      }
      const moved = (result.items || []).filter((i) => i.status === 'moved')
      const skipped = (result.items || []).filter((i) => i.status === 'skipped')
      const failed = (result.items || []).filter((i) => i.status === 'failed')
      const movedGB = (result.moved || 0) / (1024 * 1024 * 1024)
      setCleanMsg(
        `搬家完成：${moved.map((i) => i.name).join('、') || '无'} 搬到 D 盘，C 盘腾出约 ${movedGB.toFixed(2)} GB。` +
          (skipped.length ? `跳过 ${skipped.length} 个（D 盘已有同名文件夹）。` : '') +
          (failed.length ? `失败 ${failed.length} 个，C 盘原文件还在，没删。` : '')
      )
      addLog(`搬家完成，C 盘腾出约 ${movedGB.toFixed(2)} GB。`)
      startScan()
    } else {
      const msg = errorMessage(result, '搬家失败了。')
      setCleanMsg('搬家没成功：' + msg)
      addLog('搬家没成功：' + msg)
    }
  }, [addLog, startScan])

  const hoveredFolder = hoveredId ? folders.find((f) => f.id === hoveredId) : null
  const cleanTotalGB = scanData ? scanData.cleanTotal / (1024 * 1024 * 1024) : 0
  const moveEligible = scanData ? scanData.moveCandidates.filter((m) => m.eligible) : []
  const moveTotalGB = scanData ? scanData.moveTotal / (1024 * 1024 * 1024) : 0

  return (
    <div className="relative h-full overflow-hidden bg-hud-bg font-yahei text-white">
      {/* 背景：淡网格 + 缓慢移动的扫描光带 */}
      <div className="hud-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-0 h-24 w-full animate-scan-band bg-gradient-to-b from-transparent via-hud-cyan/[0.07] to-transparent"
          style={{ willChange: 'transform' }}
        />
      </div>
      <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-hud-purple/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -top-10 h-80 w-80 rounded-full bg-hud-cyan/10 blur-3xl" />

      {/* 开机动画 */}
      <AnimatePresence>
        {!booted && <BootAnimation onDone={() => setBooted(true)} />}
      </AnimatePresence>

      {/* 主界面：开机动画画完框架后淡入 */}
      <motion.div
        className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col gap-4 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: booted ? 1 : 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        {/* 顶部标题栏 */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="font-orbitron text-2xl font-black tracking-[0.25em] text-white">
              DISK <span className="text-hud-cyan glow-cyan">HUD</span>
            </h1>
            <p className="mt-0.5 font-mono text-[11px] tracking-[0.3em] text-hud-dim">
              C盘清理小助手 · 磁盘空间分析控制台
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="rounded-sm border border-hud-cyan/40 px-2 py-1 text-hud-cyan">C: · NTFS</span>
            {demoMode ? (
              <span className="rounded-sm border border-yellow-400/60 bg-yellow-400/10 px-2 py-1 text-yellow-300">
                演示数据 · 点「开始扫描」换真实数据
              </span>
            ) : (
              <span className="rounded-sm border border-hud-green/60 bg-hud-green/10 px-2 py-1 text-hud-green">
                真实数据 · 已扫描
              </span>
            )}
            <span className="rounded-sm border border-hud-orange/60 bg-hud-orange/10 px-2 py-1 text-hud-orange">
              警告：剩余 {disk.freeGB.toFixed(2)} GB
            </span>
            <span className="flex items-center gap-1.5 text-hud-dim">
              <span className="h-2 w-2 rounded-full bg-hud-green shadow-[0_0_8px_#22ff88]" />
              {hasHud() ? 'Electron · 已连接' : '浏览器预览'}
            </span>
          </div>
        </header>

        {/* 顶部磁盘总览 */}
        <TopOverview
          disk={disk}
          scanning={scanning}
          progress={progress}
          onScan={startScan}
          onClean={requestClean}
          onMove={requestMove}
          busy={busy}
        />

        {cleanMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-sm border border-hud-green/50 bg-hud-green/10 px-4 py-2 font-mono text-xs text-hud-green"
          >
            {cleanMsg}
          </motion.div>
        )}

        {/* 左列表 + 右方块图 */}
        <div className="flex min-h-0 flex-1 gap-4">
          <div className="flex w-[42%] min-w-[380px] flex-col">
            <FolderList folders={folders} visibleCount={visibleCount} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <Treemap
              folders={folders}
              visible={visibleCount > 0}
              selectedId={selectedId}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              onSelect={setSelectedId}
            />
          </div>
        </div>

        {/* 操作记录 */}
        <div className="hud-card px-4 py-2 font-mono text-[11px] leading-relaxed text-hud-dim">
          {logs.slice(-3).map((line, i) => (
            <div key={i} className="truncate">
              <span className="text-hud-cyan">&gt; </span>
              {line}
            </div>
          ))}
        </div>

        {/* 底部状态栏 */}
        <footer className="flex items-center justify-between font-mono text-[11px] text-hud-dim">
          <span>本地运行 · 不上传数据 · 只清理安全垃圾，不搬已装好的软件</span>
          <span>DISK HUD v1.1 · 真实数据版 · Electron + React + Tailwind + Framer Motion</span>
        </footer>
      </motion.div>

      {/* 悬停 HUD 信息框 */}
      <HudTooltip folder={hoveredFolder} />

      {/* 清理 / 搬家前确认框：先看清单，点确认才动手 */}
      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              className="hud-card w-full max-w-[560px] p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-orbitron text-lg font-bold tracking-widest text-hud-cyan">
                {confirm.type === 'clean' ? '确认清理' : '确认搬家'}
              </h2>
              {confirm.type === 'clean' ? (
                <div className="mt-4 space-y-2 font-mono text-sm">
                  <p className="font-yahei text-xs text-hud-dim">
                    这次要清的，全是安全垃圾，不会删你的文件和聊天记录：
                  </p>
                  {scanData.cleanCandidates.map((c) => (
                    <div key={c.key} className="flex justify-between border-b border-hud-cyan/10 pb-1">
                      <span>{c.name}</span>
                      <span className="text-white">{formatBytes(c.size)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-1 font-bold text-white">
                    <span>总共能清出约</span>
                    <span>{cleanTotalGB.toFixed(2)} GB</span>
                  </div>
                  <p className="font-yahei text-xs text-hud-dim">
                    回收站：里面有 {scanData.recycleBin.count} 个文件，总共 {formatBytes(scanData.recycleBin.total)}。
                    {scanData.recycleBin.items.slice(0, 5).map((i) => i.name).join('、')}
                    {scanData.recycleBin.count > 5 ? '……' : ''}
                    想要的文件请先去回收站里点还原。
                  </p>
                  <p className="font-yahei text-xs text-hud-orange">
                    回收站里的东西清空后就找不回来了。点「确认清理」才开始清，点取消就什么都不动。
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-2 font-mono text-sm">
                  <p className="font-yahei text-xs text-hud-dim">
                    这次要搬的，都是数据文件夹，不是软件本身，搬完东西还在、还能正常用：
                  </p>
                  {moveEligible.map((m) => (
                    <div key={m.key} className="flex justify-between border-b border-hud-cyan/10 pb-1">
                      <span>
                        {m.name} <span className="text-hud-dim">→ D:\搬家\</span>
                      </span>
                      <span className="text-white">{formatBytes(m.size)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-1 font-bold text-white">
                    <span>总共要搬</span>
                    <span>{moveTotalGB.toFixed(2)} GB</span>
                  </div>
                  <p className="font-yahei text-xs text-hud-dim">
                    D 盘还剩 {scanData.dFreeGB.toFixed(2)} GB。搬家方法是先复制到 D 盘，核对大小没错，再删 C 盘原来的，最后留链接。
                  </p>
                  <p className="font-yahei text-xs text-hud-orange">
                    搬家前请确认：1. 已经关掉了微信；2. 搬的时候不要关电脑、不要断电；3. 搬的时候不要打开微信。
                  </p>
                </div>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirm(null)}
                  className="rounded-sm border border-white/30 px-5 py-2 font-orbitron text-sm text-white/80"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={confirm.type === 'clean' ? doClean : doMove}
                  className="rounded-sm border border-hud-cyan bg-hud-cyan/20 px-5 py-2 font-orbitron text-sm font-bold text-hud-cyan"
                >
                  {confirm.type === 'clean' ? '确认清理' : '确认搬家'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
