const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, execFileSync } = require('child_process');
const { LocalStore } = require('./store');

const GITHUB_REPO = 'richgoo888-debug/lawrence-desktop';

let mainWindow = null;
let store = null;

function createAppMenu() {
  const isMac = process.platform === 'darwin';
  const sendAction = (action) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('menu:action', action);
    }
  };

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: '关于 Lawrence 2.0' },
              { type: 'separator' },
              {
                label: '偏好设置...',
                accelerator: 'CmdOrCtrl+,',
                click: () => sendAction('open-settings')
              },
              { type: 'separator' },
              { role: 'hide', label: '隐藏 Lawrence 2.0' },
              { role: 'hideOthers', label: '隐藏其他' },
              { role: 'unhide', label: '全部显示' },
              { type: 'separator' },
              { role: 'quit', label: '退出 Lawrence 2.0' }
            ]
          }
        ]
      : []),
    {
      label: '文件',
      submenu: [
        {
          label: '新建旁聊',
          accelerator: 'CmdOrCtrl+N',
          click: () => sendAction('new-topic')
        },
        {
          label: '新建项目',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => sendAction('new-project')
        },
        { type: 'separator' },
        {
          label: '切换免打扰',
          accelerator: 'CmdOrCtrl+D',
          click: () => sendAction('toggle-dnd')
        },
        { type: 'separator' },
        isMac ? { role: 'close', label: '关闭窗口' } : { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '拷贝' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        {
          label: '展开/收起左侧导航',
          accelerator: 'CmdOrCtrl+\\',
          click: () => sendAction('toggle-rail')
        },
        {
          label: '展开/收起会话列表',
          accelerator: 'CmdOrCtrl+B',
          click: () => sendAction('toggle-subrail')
        },
        {
          label: '展开/收起右侧抽屉',
          accelerator: 'CmdOrCtrl+E',
          click: () => sendAction('toggle-drawer')
        },
        { type: 'separator' },
        { role: 'reload', label: '重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { role: 'togglefullscreen', label: '切换全屏' }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize', label: '最小化' },
        { role: 'zoom', label: '缩放' },
        ...(isMac ? [{ type: 'separator' }, { role: 'front', label: '前置全部窗口' }] : [])
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  const isMac = process.platform === 'darwin';

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    title: 'Lawrence 2.0 — WiseLaw 法律数字员工工作台',
    backgroundColor: '#FFFFFF',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: isMac ? { x: 16, y: 18 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'src', 'index.html'));

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('store:load', () => {
    return store.load();
  });

  ipcMain.handle('store:save', (_event, state) => {
    return store.save(state);
  });

  ipcMain.handle('store:reset', () => {
    return store.reset();
  });

  ipcMain.handle('app:get-info', () => {
    return {
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      userDataPath: app.getPath('userData'),
      stateFilePath: store.filePath
    };
  });

  ipcMain.handle('app:open-external', async (_event, url) => {
    if (url && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('app:check-update', async () => {
    try {
      const currentVersion = app.getVersion();
      const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
        headers: {
          'User-Agent': 'Lawrence-Desktop',
          Accept: 'application/vnd.github+json'
        }
      });
      if (!response.ok) {
        return { ok: false, currentVersion, error: `检查更新失败 (HTTP ${response.status})` };
      }
      const release = await response.json();
      const latestVersion = String(release.tag_name || '').replace(/^v/i, '');
      const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
      const assets = Array.isArray(release.assets) ? release.assets : [];

      let targetAsset = null;
      if (process.platform === 'darwin') {
        targetAsset =
          assets.find((a) => a.name.endsWith(`mac-${process.arch}.zip`)) ||
          assets.find((a) => a.name.endsWith(`mac-${process.arch}.dmg`)) ||
          assets.find((a) => a.name.includes('mac') && a.name.endsWith('.zip'));
      } else if (process.platform === 'win32') {
        targetAsset = assets.find((a) => a.name.endsWith('.exe'));
      }

      return {
        ok: true,
        currentVersion,
        latestVersion,
        hasUpdate,
        releaseUrl: release.html_url || `https://github.com/${GITHUB_REPO}/releases`,
        notes: release.body || '',
        assetName: targetAsset ? targetAsset.name : '',
        downloadUrl: targetAsset ? targetAsset.browser_download_url : ''
      };
    } catch (err) {
      return { ok: false, currentVersion: app.getVersion(), error: err.message || '网络异常' };
    }
  });

  ipcMain.handle('app:install-update', async (_event, payload) => {
    const sendProgress = (info) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('update:progress', info);
      }
    };

    try {
      const { downloadUrl, assetName } = payload || {};
      if (!downloadUrl || !assetName) {
        return { ok: false, error: '缺少安装包下载地址' };
      }

      sendProgress({ stage: 'downloading', percent: 5, message: '正在连接下载新版安装包...' });
      const res = await fetch(downloadUrl, {
        headers: { 'User-Agent': 'Lawrence-Desktop' },
        redirect: 'follow'
      });
      if (!res.ok || !res.body) {
        return { ok: false, error: `下载失败 (HTTP ${res.status})` };
      }

      const totalBytes = Number(res.headers.get('content-length') || 0);
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lawrence-update-'));
      const downloadPath = path.join(tmpDir, assetName);
      const fileStream = fs.createWriteStream(downloadPath);

      let received = 0;
      const reader = res.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fileStream.write(Buffer.from(value));
        received += value.byteLength;
        if (totalBytes > 0) {
          const percent = Math.min(99, Math.round((received / totalBytes) * 100));
          sendProgress({ stage: 'downloading', percent, message: `正在下载新版 (${percent}%)...` });
        }
      }
      await new Promise((resolve, reject) => {
        fileStream.on('finish', resolve);
        fileStream.on('error', reject);
        fileStream.end();
      });

      if (process.platform === 'darwin' && assetName.endsWith('.zip')) {
        sendProgress({ stage: 'installing', percent: 100, message: '正在解压并替换应用，即将自动重启...' });
        const extractDir = path.join(tmpDir, 'extracted');
        fs.mkdirSync(extractDir, { recursive: true });
        execFileSync('ditto', ['-xk', downloadPath, extractDir]);

        const extractedEntries = fs.readdirSync(extractDir);
        const appBundleName = extractedEntries.find((n) => n.endsWith('.app'));
        if (!appBundleName) {
          return { ok: false, error: '未在安装包中找到 .app 应用' };
        }
        const newAppPath = path.join(extractDir, appBundleName);
        try {
          execFileSync('xattr', ['-cr', newAppPath]);
        } catch {}

        const currentAppPath = path.resolve(process.execPath, '../../..');
        const isPackagedApp = currentAppPath.endsWith('.app') && !currentAppPath.includes('Electron.app');
        const targetAppPath = isPackagedApp ? currentAppPath : path.join('/Applications', appBundleName);

        const updaterScript = path.join(tmpDir, 'apply-update.sh');
        const scriptContent = [
          '#!/bin/bash',
          'sleep 1.5',
          `TARGET="${targetAppPath.replace(/"/g, '\\"')}"`,
          `NEW_APP="${newAppPath.replace(/"/g, '\\"')}"`,
          'rm -rf "$TARGET"',
          'mv "$NEW_APP" "$TARGET"',
          'xattr -cr "$TARGET" 2>/dev/null || true',
          'open "$TARGET"',
          `rm -rf "${tmpDir.replace(/"/g, '\\"')}"`
        ].join('\n');
        fs.writeFileSync(updaterScript, scriptContent, { mode: 0o755 });

        const child = spawn('/bin/bash', [updaterScript], {
          detached: true,
          stdio: 'ignore'
        });
        child.unref();
        setTimeout(() => app.quit(), 400);
        return { ok: true, restarting: true };
      }

      sendProgress({ stage: 'installing', percent: 100, message: '下载完成，正在启动安装程序...' });
      await shell.openPath(downloadPath);
      if (process.platform === 'win32') {
        setTimeout(() => app.quit(), 800);
      }
      return { ok: true, openedInstaller: true };
    } catch (err) {
      return { ok: false, error: err.message || '自动更新失败' };
    }
  });

  ipcMain.handle('dialog:select-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择本地案件文件夹',
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || !result.filePaths.length) {
      return { canceled: true };
    }
    const folderPath = result.filePaths[0];
    let fileCount = 0;
    try {
      const entries = fs.readdirSync(folderPath);
      fileCount = entries.filter((name) => !name.startsWith('.')).length;
    } catch {
      fileCount = 0;
    }
    return {
      canceled: false,
      path: folderPath,
      name: path.basename(folderPath),
      fileCount
    };
  });

  ipcMain.handle('dialog:select-files', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择要上传的文件',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: '法律文档与资料',
          extensions: ['docx', 'doc', 'pdf', 'xlsx', 'xls', 'pptx', 'md', 'txt', 'csv', 'html', 'json', 'png', 'jpg', 'jpeg']
        },
        { name: '所有文件', extensions: ['*'] }
      ]
    });
    if (result.canceled || !result.filePaths.length) {
      return { canceled: true, files: [] };
    }

    const textExts = new Set(['.txt', '.md', '.csv', '.json', '.html', '.htm']);
    const files = result.filePaths.map((filePath) => {
      const stat = fs.statSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      let previewText = '';
      if (textExts.has(ext) && stat.size < 256 * 1024) {
        try {
          previewText = fs.readFileSync(filePath, 'utf-8').slice(0, 8000);
        } catch {
          previewText = '';
        }
      }
      return {
        name: path.basename(filePath),
        path: filePath,
        ext: ext.replace('.', '') || 'file',
        sizeBytes: stat.size,
        sizeLabel: formatFileSize(stat.size),
        previewText
      };
    });

    return { canceled: false, files };
  });

  ipcMain.handle('file:export', async (_event, payload) => {
    const { defaultName, content, filters } = payload || {};
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '导出文件',
      defaultPath: defaultName || 'lawrence-export.md',
      filters: filters || [
        { name: 'Word 文档 (.doc)', extensions: ['doc', 'docx'] },
        { name: 'Markdown (.md)', extensions: ['md'] },
        { name: 'HTML 网页 (.html)', extensions: ['html'] },
        { name: '文本文件 (.txt)', extensions: ['txt'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    try {
      fs.writeFileSync(result.filePath, content || '', 'utf-8');
      return { canceled: false, ok: true, filePath: result.filePath };
    } catch (err) {
      return { canceled: false, ok: false, error: err.message };
    }
  });

  ipcMain.handle('file:open-path', async (_event, targetPath) => {
    if (!targetPath) return { ok: false, error: '路径为空' };
    try {
      const errMsg = await shell.openPath(targetPath);
      if (errMsg) return { ok: false, error: errMsg };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('ai:test-connection', async (_event, config) => {
    try {
      const { baseUrl, apiKey, model } = config || {};
      const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(baseUrl || '');
      if (!baseUrl || !model || (!apiKey && !isLocal)) {
        return { ok: false, error: '请先填写 API Base URL、API Key（本地 Ollama 可留空）和模型名称。' };
      }
      const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: '请回复“连接成功”四个字。' }],
          max_tokens: 32,
          temperature: 0
        })
      });

      if (!response.ok) {
        const text = await response.text();
        return { ok: false, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
      }
      const data = await response.json();
      const reply = data?.choices?.[0]?.message?.content?.trim() || '连接成功';
      return { ok: true, reply };
    } catch (err) {
      return { ok: false, error: err.message || '网络请求失败' };
    }
  });

  ipcMain.handle('ai:chat', async (_event, payload) => {
    try {
      const { config, messages } = payload || {};
      const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(config?.baseUrl || '');
      if (!config || !config.enabled || !config.baseUrl || !config.model || (!config.apiKey && !isLocal)) {
        return { ok: false, fallback: true, reason: 'AI API 未启用或未配置' };
      }
      const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
      const headers = { 'Content-Type': 'application/json' };
      if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: config.model,
          messages,
          temperature: typeof config.temperature === 'number' ? config.temperature : 0.3
        })
      });

      if (!response.ok) {
        const text = await response.text();
        return { ok: false, fallback: true, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
      }
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (!content) {
        return { ok: false, fallback: true, error: '模型返回内容为空' };
      }
      return { ok: true, content, model: data.model || config.model };
    } catch (err) {
      return { ok: false, fallback: true, error: err.message || '请求异常' };
    }
  });
}

function compareSemver(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

app.whenReady().then(() => {
  store = new LocalStore(app.getPath('userData'));
  createAppMenu();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
