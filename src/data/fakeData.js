// 演示数据（DEMO FALLBACK）：只有在 Electron 真实接口不可用时才用，
// 比如在浏览器里直接打开页面。界面上会明确标出“演示数据”字样。
// 在 Windows 的 Electron 里，点「开始扫描」后会用真实扫描结果替换这份数据。
// C 盘总共约 192 GB，已用约 183 GB，还剩约 8 GB（快满了，橙色警告）
// 单位全部用 GB，方便换算

export const GB = 1024 * 1024 * 1024

export const diskOverview = {
  drive: 'C:',
  label: '本地磁盘 (C:)',
  totalGB: 191.94,
  usedGB: 183.27,
  freeGB: 8.67,
  // 已用占比 95.5%
  usedPct: 95.5,
  status: 'CRITICAL',
  statusText: '空间告急',
  statusDesc: '剩余不足 10 GB，更新装不上，软件可能打不开'
}

// 左侧列表 + 右侧方块图共用同一份数据
// share 是占 C 盘已用空间的百分比，color 决定方块描边颜色
export const folders = [
  {
    id: 'netease',
    name: 'Netease',
    cn: '网易 MuMu 模拟器',
    path: 'C:\\Program Files\\Netease',
    sizeGB: 69.1,
    share: 37.7,
    color: '#ff6b00',
    desc: '安卓模拟器，里面是虚拟手机系统和游戏'
  },
  {
    id: 'windows',
    name: 'Windows',
    cn: 'Windows 系统',
    path: 'C:\\Windows',
    sizeGB: 26.23,
    share: 14.3,
    color: '#00f0ff',
    desc: 'Windows 系统本身，千万别碰，只清临时文件'
  },
  {
    id: 'ms-x86',
    name: 'Microsoft (x86)',
    cn: '微软软件 (x86)',
    path: 'C:\\Program Files (x86)\\Microsoft',
    sizeGB: 5.98,
    share: 3.3,
    color: '#a855f7',
    desc: '微软 32 位软件组件'
  },
  {
    id: 'office',
    name: 'Microsoft Office',
    cn: '微软 Office',
    path: 'C:\\Program Files\\Microsoft Office',
    sizeGB: 4.67,
    share: 2.5,
    color: '#00f0ff',
    desc: 'Word / Excel / PowerPoint 办公软件'
  },
  {
    id: 'tencent',
    name: 'Tencent',
    cn: '腾讯软件',
    path: 'C:\\Program Files\\Tencent',
    sizeGB: 1.82,
    share: 1.0,
    color: '#22ff88',
    desc: '微信 / QQ / 腾讯会议等'
  },
  {
    id: 'users',
    name: 'Users',
    cn: '用户文件',
    path: 'C:\\Users\\swordshuai',
    sizeGB: 1.61,
    share: 0.9,
    color: '#a855f7',
    desc: '文档、下载、桌面等用户文件'
  },
  {
    id: 'win-kits',
    name: 'Windows Kits',
    cn: 'Windows 开发工具包',
    path: 'C:\\Program Files (x86)\\Windows Kits',
    sizeGB: 1.69,
    share: 0.9,
    color: '#00f0ff',
    desc: '给程序员用的开发工具包'
  },
  {
    id: 'downloads',
    name: 'Downloads',
    cn: '下载文件夹',
    path: 'C:\\Users\\swordshuai\\Downloads',
    sizeGB: 0.61,
    share: 0.3,
    color: '#ff6b00',
    desc: '从网上下载的安装包、图片、视频'
  },
  {
    id: 'gamerecorder',
    name: 'GameRecorderCache',
    cn: '游戏录制缓存',
    path: 'C:\\GameRecorderCache',
    sizeGB: 0.76,
    share: 0.4,
    color: '#22ff88',
    desc: '系统录游戏视频留下的临时文件'
  },
  {
    id: 'temp',
    name: 'Temp',
    cn: '临时文件',
    path: 'C:\\Users\\swordshuai\\AppData\\Local\\Temp',
    sizeGB: 0.26,
    share: 0.1,
    color: '#8b9bb4',
    desc: '软件用完留下的垃圾，可以放心删'
  }
]

export function formatGB(n) {
  return n.toFixed(2) + ' GB'
}

export function folderById(id) {
  return folders.find((f) => f.id === id)
}
