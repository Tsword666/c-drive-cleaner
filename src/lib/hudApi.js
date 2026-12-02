// HUD 与主进程的通信。
// 在 Electron 里用 window.hud（preload 暴露的安全接口）；
// 在浏览器里直接跑（npm run dev 的 Vite 页面、或没有 preload 时）
// 则返回 null，由 App.jsx 回退到演示数据，并明确标出“演示数据”。
export function hasHud() {
  return typeof window !== 'undefined' && window.hud && typeof window.hud.scanDisk === 'function'
}

export async function scanDiskReal() {
  if (!hasHud()) return { ok: false, error: 'NO_HUD', detail: '当前不在 Electron 里，没有真实磁盘接口。' }
  try {
    return await window.hud.scanDisk()
  } catch (e) {
    return { ok: false, error: 'IPC_FAILED', detail: String(e && e.message ? e.message : e) }
  }
}

export async function cleanDiskReal() {
  if (!hasHud()) return { ok: false, error: 'NO_HUD', detail: '当前不在 Electron 里，没有真实磁盘接口。' }
  try {
    return await window.hud.cleanDisk()
  } catch (e) {
    return { ok: false, error: 'IPC_FAILED', detail: String(e && e.message ? e.message : e) }
  }
}

export async function moveFoldersReal() {
  if (!hasHud()) return { ok: false, error: 'NO_HUD', detail: '当前不在 Electron 里，没有真实磁盘接口。' }
  try {
    return await window.hud.moveFolders()
  } catch (e) {
    return { ok: false, error: 'IPC_FAILED', detail: String(e && e.message ? e.message : e) }
  }
}
