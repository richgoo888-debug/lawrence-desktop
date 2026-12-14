const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { LocalStore } = require('./store');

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
