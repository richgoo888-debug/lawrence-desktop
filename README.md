# Lawrence 2.0 — WiseLaw 法律数字员工桌面客户端

基于 **Electron** 构建的跨平台原生桌面客户端（支持 **macOS** 与 **Windows**），完整复刻 `Lawrence 2.0` 原型交互逻辑，内置本地持久化存储、真实本地文件/文件夹读写与导出，以及可选的大模型 API 接入，下载安装后即可直接使用，无需部署后端服务器。

## 直接下载安装（面向最终用户）

前往本仓库右侧 **[Releases](../../releases)** 页面，选择对应系统的安装包下载：

| 操作系统 | 安装包文件名 | 安装方式 |
| :--- | :--- | :--- |
| **macOS (Apple Silicon / M1-M4)** | `Lawrence-2.0-*-mac-arm64.dmg` | 双击打开 `.dmg`，拖入「应用程序」即可运行 |
| **macOS (Intel)** | `Lawrence-2.0-*-mac-x64.dmg` | 双击打开 `.dmg`，拖入「应用程序」即可运行 |
| **Windows (64位)** | `Lawrence-2.0-*-win-x64.exe` | 双击 `.exe` 按向导完成安装并创建桌面快捷方式 |

> **macOS 首次打开提示**：若未配置苹果开发者签名，首次打开时请在「访达 → 应用程序」中右键点击 **Lawrence 2.0** → 选择「打开」以通过 Gatekeeper 验证。

## 核心功能模块

1. **主聊天与多旁聊工作台**：内置 8 款可切换数字人形象、富交互审批卡片（对外邮件红线审阅、升级项目、跨项目 A2A 授权、周期任务提议）与 5 页签右侧工作抽屉（交付成果 / 原始文件 / 引用依据 / 渠道 / 任务日志）。
2. **项目卷宗管理**：支持个人/共享/与我共享视图、**真实绑定本地案件文件夹**、上传本地文件、成员权限配置与 **利益冲突隔离墙（Ethical Wall）**。
3. **待处理审批（Inbox）**：对外邮件红线对比审阅、一键导出 Word（`.doc`）、跨项目 A2A 授权与语音备忘归档。
4. **主动点子、任务自动化与交互式月历日程**：一键将点子转为任务或对话执行，管理单次/周期任务，月历视图支持一键向主聊天发送日程提醒。
5. **法律技能库与资源库**：支持 `.docx`（红线衬线对比）、`.xlsx`、`.pptx`、`.pdf`、`.md`、`.html` 六种成果在线预览与一键导出到本地。
6. **本地持久化与可选大模型 API**：
   - 所有会话、项目、规则、审批状态均实时原子写入本机用户数据目录（重启不丢失）。
   - 默认内置完整法律工作流引擎，完全离线开箱即用；也可在 **设置 → AI 模型配置** 中接入 OpenAI、DeepSeek、通义千问、Gemini（OpenAI 兼容接口）或本地 Ollama。

## 本地开发与自行打包

环境要求：**Node.js >= 20**

```bash
# 1. 安装依赖
npm install

# 2. 启动桌面客户端
npm start

# 3. 打包当前平台安装包（输出至 dist/ 目录）
npm run build:mac   # macOS (.dmg & .zip)
npm run build:win   # Windows (.exe)
```

## GitHub Actions 自动发布安装包

本仓库已内置 `.github/workflows/release.yml` 工作流。推送任意 `v*` 版本标签后，GitHub Actions 将自动在云端同时构建 macOS（`arm64` + `x64`）与 Windows（`x64`）安装包并发布到 **GitHub Releases**：

```bash
git tag v1.0.0
git push origin v1.0.0
```

也可以在 GitHub 仓库的 **Actions → Build & Release Desktop Installers → Run workflow** 中手动触发发布。
