// 把 PowerShell 扫描返回的原始结果，转换成 HUD 界面用的文件夹数据。
// 软件名映射与 PowerShell 版 Cleaner.ps1 的 Explain-Text 完全一致。
import { GB } from '../data/fakeData.js'

const PALETTE = ['#ff6b00', '#00f0ff', '#a855f7', '#22ff88', '#00f0ff', '#a855f7', '#ff6b00', '#22ff88', '#8b9bb4', '#00f0ff']

// 文件夹名 -> 中文名 / 说明（与 Cleaner.ps1 Explain-Text 一致）
export function describeFolder(path) {
  const s = path.toLowerCase()
  if (s.includes('netease') || s.includes('mumu'))
    return { cn: '网易 MuMu 模拟器', desc: '安卓模拟器，里面是虚拟手机系统和游戏。不要直接删，不玩了请卸载，玩的话请重装到 D 盘。' }
  if (s.includes('microsoft office') || s.includes('\\office'))
    return { cn: '微软 Office', desc: 'Word / Excel / PowerPoint 办公软件。不要删，删了就打不开文档了。' }
  if (s.includes('tencent'))
    return { cn: '腾讯软件', desc: '微信 / QQ / 腾讯会议等。不要直接删，删了软件就打不开了。' }
  if (s.includes('windows kits'))
    return { cn: 'Windows 开发工具包', desc: '给程序员用的开发工具包。不常用可以考虑卸载。' }
  if (s.includes('steam'))
    return { cn: 'Steam 游戏平台', desc: '里面是你下载的游戏。不要直接删文件夹，想腾地方请在 Steam 里卸载不玩的游戏。' }
  if (s.includes('adobe'))
    return { cn: 'Adobe 软件', desc: '可能是 Photoshop、Premiere 这些做图做视频的软件。不要直接删。' }
  if (s.includes('google') || s.includes('chrome'))
    return { cn: '谷歌软件', desc: '一般是 Chrome 浏览器。不要直接删文件夹。' }
  if (s.includes('wechat files'))
    return { cn: '微信文件', desc: '聊天里的图片、视频、文件都在这里。只搬家，不删除，搬完微信还能正常用。' }
  if (s.includes('downloads'))
    return { cn: '下载文件夹', desc: '从网上下载的安装包、图片、视频都在这里。搬走后东西还在 D 盘。' }
  if (s.includes('desktop'))
    return { cn: '桌面', desc: '你放在桌面上的大文件。搬走后文件还在，只是不占 C 盘了。' }
  if (s.includes('gamerecordercache'))
    return { cn: '游戏录制缓存', desc: '系统录游戏视频留下的临时文件，可以删，删了不影响游戏本身。' }
  if (s.includes('temp'))
    return { cn: '临时文件', desc: '软件用完留下的垃圾，可以放心删。' }
  if (s.includes('softwaredistribution'))
    return { cn: '系统更新残留', desc: '更新完就没用了，可以删。' }
  if (s.includes('program files'))
    return { cn: '装好的软件', desc: '装好的软件都装在这里。下面会一个一个列出来是哪个软件。不要整文件夹搬。' }
  if (s.startsWith('c:\\windows'))
    return { cn: 'Windows 系统', desc: 'Windows 系统本身，千万别碰。我们只清它里面的临时文件。' }
  if (s.startsWith('c:\\users'))
    return { cn: '用户文件', desc: '所有用户的文件都在这里，包括文档、下载、桌面等。' }
  return { cn: '文件夹', desc: '这个文件夹占的地方比较大，先看清楚再决定。' }
}

function leafName(path) {
  const parts = path.replace(/\\+$/, '').split('\\')
  return parts[parts.length - 1] || path
}

function colorFor(index, path) {
  const s = path.toLowerCase()
  if (s.includes('netease') || s.includes('mumu')) return '#ff6b00'
  return PALETTE[index % PALETTE.length]
}

function makeId(path, index) {
  const leaf = leafName(path).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return (leaf || 'folder') + '-' + index
}

// PowerShell label (MuMu / Office / Tencent / ...) -> 中文名
const LABEL_CN = {
  MuMu: '网易 MuMu 模拟器',
  Office: '微软 Office',
  Tencent: '腾讯软件',
  WinKits: 'Windows 开发工具包',
  Steam: 'Steam 游戏平台',
  Adobe: 'Adobe 软件',
  Google: '谷歌软件',
  Microsoft: '微软软件',
  Software: '装好的软件'
}

export function convertScanResult(result) {
  const totalGB = result.total / GB
  const usedGB = result.used / GB
  const freeGB = result.free / GB
  const usedPct = totalGB > 0 ? (usedGB / totalGB) * 100 : 0

  const overview = {
    drive: 'C:',
    label: '本地磁盘 (C:)',
    totalGB,
    usedGB,
    freeGB,
    usedPct,
    status: freeGB < 10 ? 'CRITICAL' : freeGB < 20 ? 'WARNING' : 'OK',
    statusText: freeGB < 10 ? '空间告急' : freeGB < 20 ? '空间紧张' : '空间充足',
    statusDesc:
      freeGB < 10
        ? '剩余不足 10 GB，更新装不上，软件可能打不开'
        : freeGB < 20
          ? '剩余不多，尽快清理或搬家'
          : '空间还够用，定期清理即可'
  }

  // 左侧列表：C 盘大文件夹（已按大小排好序）+ Program Files 钻取的软件
  const folders = []
  const seen = new Set()
  const pushFolder = (path, sizeBytes) => {
    if (!path || seen.has(path.toLowerCase())) return
    seen.add(path.toLowerCase())
    const { cn, desc } = describeFolder(path)
    const idx = folders.length
    folders.push({
      id: makeId(path, idx),
      name: leafName(path),
      cn,
      path,
      sizeGB: sizeBytes / GB,
      share: usedGB > 0 ? (sizeBytes / GB / usedGB) * 100 : 0,
      color: colorFor(idx, path),
      desc
    })
  }
  ;(result.folders || []).forEach((f) => pushFolder(f.path, f.size))
  // Program Files 里的大软件也放进列表，写清楚是哪个软件
  ;(result.programFiles || []).forEach((f) => {
    if (seen.has(f.path.toLowerCase())) return
    const { desc } = describeFolder(f.path)
    const cn = LABEL_CN[f.label] || describeFolder(f.path).cn
    const idx = folders.length
    folders.push({
      id: makeId(f.path, idx),
      name: leafName(f.path),
      cn,
      path: f.path,
      sizeGB: f.size / GB,
      share: usedGB > 0 ? (f.size / GB / usedGB) * 100 : 0,
      color: colorFor(idx, f.path),
      desc
    })
  })
  folders.sort((a, b) => b.sizeGB - a.sizeGB)

  // 清理候选：key -> 中文名
  const CLEAN_CN = {
    temp: '临时文件',
    winTemp: '系统临时文件',
    update: '系统更新残留',
    chrome: 'Chrome 缓存',
    edge: 'Edge 缓存'
  }
  const cleanCandidates = (result.cleanCandidates || []).map((c) => ({
    key: c.key,
    name: CLEAN_CN[c.key] || c.name,
    path: c.path,
    size: c.size,
    sizeGB: c.size / GB
  }))
  const cleanTotal = cleanCandidates.reduce((a, c) => a + c.size, 0)

  // 搬家候选：key -> 中文名（只搬数据文件夹，绝不搬软件）
  const MOVE_CN = { wechat: '微信文件', downloads: '下载文件夹', desktop: '桌面' }
  const moveCandidates = (result.moveCandidates || []).map((m) => ({
    key: m.key,
    name: MOVE_CN[m.key] || m.name,
    path: m.path,
    size: m.size,
    sizeGB: m.size / GB,
    eligible: m.eligible
  }))
  const moveTotal = moveCandidates.filter((m) => m.eligible).reduce((a, m) => a + m.size, 0)

  return {
    overview,
    folders,
    cleanCandidates,
    cleanTotal,
    moveCandidates,
    moveTotal,
    recycleBin: result.recycleBin || { count: 0, total: 0, items: [] },
    hasD: result.hasD,
    dFreeGB: (result.dFree || 0) / GB,
    isAdmin: result.isAdmin
  }
}

export function formatBytes(n) {
  if (n >= GB) return (n / GB).toFixed(2) + ' GB'
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB'
  if (n >= 1024) return (n / 1024).toFixed(0) + ' KB'
  return n + ' B'
}
