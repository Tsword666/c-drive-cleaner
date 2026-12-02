const { contextBridge, ipcRenderer } = require('electron')

// 只暴露最小的安全接口，不直接暴露 Node 能力。
// 渲染进程只能调这三个：扫描 / 清理 / 搬家；具体删什么、搬什么由主进程
// 的 PowerShell 脚本按安全规则决定，渲染进程传不进任意命令。
contextBridge.exposeInMainWorld('hud', {
  scanDisk: () => ipcRenderer.invoke('scan-disk'),
  cleanDisk: () => ipcRenderer.invoke('clean-disk'),
  moveFolders: () => ipcRenderer.invoke('move-folders'),
  platform: process.platform
})
