const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const fs = require('fs')
const os = require('os')
const { execFile } = require('child_process')

const isDev = !app.isPackaged

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#05070d',
    title: 'C盘清理小助手 · DISK HUD',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
    // 按 F12 打开开发者工具，方便调试
    // win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ---- 真实磁盘操作：主进程调 PowerShell，渲染进程只通过 IPC 拿 JSON ----
// 安全规则（与 PowerShell 版 Cleaner.ps1 v1.9 完全一致，绝不放宽）：
//  * 只扫描、不删不改；清理只清安全垃圾（临时文件 / 系统临时文件 / 更新残留 /
//    Chrome 缓存 / Edge 缓存 / 回收站），绝不删文件、聊天记录、系统文件
//  * 搬家只搬数据文件夹（微信文件 / 下载 / 桌面），绝不搬已装好的软件
//  * 搬家先复制到 D 盘、核对大小 >=95% 再删 C 盘原文件、留链接；链接失败自动搬回
//  * 清理 / 搬家前 UI 必须先展示清单、用户点确认才执行（主进程不再二次确认）
const SCRIPTS_DIR = path.join(__dirname, 'scripts')

// 关键修复：打包后的脚本在 resources/app.asar 里面，PowerShell 是外部进程，
// 打不开 asar 里的虚拟路径（…\app.asar\electron\scripts\scan.ps1 在磁盘上
// 根本不存在），所以以前的版本一到真机上扫描就失败、只返回空结果。
// 修复办法：主进程先用 Node 的 fs 把脚本从 asar 里读出来（Electron 的 fs
// 能读 asar），写到一个真正的临时 .ps1 文件，再让 powershell.exe 去跑
// 那个临时文件，跑完删掉。开发模式（脚本本来就是磁盘真文件）同样走这
// 条路，行为一致。package.json 里还加了 asarUnpack 做第二层保险。
function extractScriptToTemp(scriptName) {
  const src = path.join(SCRIPTS_DIR, scriptName)
  const buf = fs.readFileSync(src)
  const tmpPath = path.join(os.tmpdir(), `disk-hud-${process.pid}-${Date.now()}-${scriptName}`)
  fs.writeFileSync(tmpPath, buf)
  return tmpPath
}

function runPowerShell(scriptName, timeoutMs) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ ok: false, error: 'REAL_SCAN_REQUIRES_WINDOWS', detail: '真实扫描/清理/搬家只能在 Windows 上运行，当前系统不是 Windows。' })
      return
    }
    let tmpPath = null
    try {
      tmpPath = extractScriptToTemp(scriptName)
    } catch (e) {
      resolve({
        ok: false,
        error: 'SCRIPT_MISSING',
        detail: `找不到脚本文件 ${scriptName}：${e.message}。安装包可能损坏，请重新解压。`,
        script: scriptName
      })
      return
    }
    const startedAt = Date.now()
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', tmpPath],
      { timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024, windowsHide: true, encoding: 'utf8' },
      (err, stdout, stderr) => {
        try { if (tmpPath) fs.unlinkSync(tmpPath) } catch (e) { /* 临时文件删不掉也不影响 */ }
        const elapsedSec = Math.round((Date.now() - startedAt) / 1000)
        if (err && err.killed) {
          resolve({ ok: false, error: 'TIMEOUT', detail: `PowerShell 执行超时（已跑 ${elapsedSec} 秒，C 盘太大可能需要更久，请再试一次）。`, script: scriptName })
          return
        }
        const errText = String(stderr || '').replace(/^\uFEFF/, '').trim()
        const text = String(stdout || '').replace(/^\uFEFF/, '').trim()
        // 脚本只输出一行 JSON；取最后一个以 { 开头的行，防警告/空行混进来；
        // 解析失败时再试整段输出
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
        const jsonLine = [...lines].reverse().find((l) => l.trim().startsWith('{')) || lines[lines.length - 1] || ''
        let data = null
        for (const candidate of [jsonLine, text]) {
          if (!candidate) continue
          try { data = JSON.parse(candidate); break } catch (e) { /* 再试下一个 */ }
        }
        if (data) { resolve(data); return }
        // 非零退出码但没 JSON：PowerShell 本身就没跑起来
        if (err) {
          resolve({
            ok: false,
            error: 'PS_ERROR',
            detail: `PowerShell 启动失败（退出码 ${err.code}）：${(errText || err.message || '').slice(0, 500)}`,
            script: scriptName,
            raw: text.slice(0, 300)
          })
          return
        }
        resolve({
          ok: false,
          error: 'BAD_OUTPUT',
          detail: `PowerShell 没有返回可用的 JSON 结果（脚本 ${scriptName}）。` + (errText ? ` PowerShell 报错：${errText.slice(0, 800)}` : ' 没有任何报错输出，脚本可能被杀毒软件拦截了。'),
          script: scriptName,
          raw: text.slice(0, 500)
        })
      }
    )
  })
}

// 扫描：返回 C 盘总览 + 大文件夹 + Program Files 钻取 + 搬家/清理候选
// C 盘全量递归扫描可能要几分钟，超时放宽到 15 分钟
ipcMain.handle('scan-disk', async () => runPowerShell('scan.ps1', 900000))

// 清理：只清安全垃圾，返回每类清出的字节数
ipcMain.handle('clean-disk', async () => runPowerShell('clean.ps1', 300000))

// 搬家：只搬微信文件 / 下载 / 桌面，返回每项结果（复制 GB 级文件可能很久）
ipcMain.handle('move-folders', async () => runPowerShell('move.ps1', 900000))
