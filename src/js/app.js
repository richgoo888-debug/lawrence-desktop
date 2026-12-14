(function () {
  const { AVATARS, ROLE_PERMISSION_MATRIX, renderAvatarSvg, createDefaultState, createDemoState } = window.LAWRENCE_CONSTANTS;
  const { generateReply, formatNowTime, escapeHtml } = window.LAWRENCE_ENGINE;

  const ICONS = {
    chat: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    projects: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    inbox: '<svg viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    ideas: '<svg viewBox="0 0 24 24"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
    automations: '<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    skills: '<svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    artifacts: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
    sidebar: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>'
  };

  let state = createDefaultState();
  let appInfo = { version: '1.0.3', platform: 'browser', stateFilePath: 'localStorage' };
  let updateState = { checked: false, hasUpdate: false, installing: false, info: null, progressText: '' };
  let saveTimer = null;

  // Ephemeral composer attachments
  let composerAttachments = {
    files: [],
    projectId: null,
    skillIds: []
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  async function init() {
    injectIcons();
    await loadPersistedState();
    bindGlobalEvents();
    renderAll();
    if (window.lawrenceAPI && window.lawrenceAPI.checkUpdate) {
      window.lawrenceAPI.onUpdateProgress((info) => {
        updateState.progressText = info.message || `正在下载 (${info.percent || 0}%)...`;
        renderUpdateButton();
      });
      setTimeout(() => checkAppUpdate(true), 2500);
    }
  }

  async function checkAppUpdate(silent = false) {
    if (!window.lawrenceAPI || !window.lawrenceAPI.checkUpdate) {
      if (!silent) toast('仅桌面客户端支持自动检查更新');
      return;
    }
    if (!silent) toast('正在检查最新版本...');
    const res = await window.lawrenceAPI.checkUpdate();
    updateState.checked = true;
    if (!res || !res.ok) {
      if (!silent) toast(res?.error || '检查更新失败，请稍后重试');
      return;
    }
    updateState.hasUpdate = !!res.hasUpdate;
    updateState.info = res;
    renderUpdateButton();
    if (state.ui.activeView === 'settings' && state.ui.settingsTab === 'general') {
      renderSettingsView();
    }
    if (res.hasUpdate) {
      toast(`发现新版本 v${res.latestVersion}，点击右上角按钮即可一键自动更新`);
    } else if (!silent) {
      toast(`当前已是最新版本 (v${res.currentVersion})`);
    }
  }

  async function startAutoUpdate() {
    if (updateState.installing) return;
    const info = updateState.info;
    if (!info || !info.downloadUrl) {
      if (info && info.releaseUrl && window.lawrenceAPI) {
        window.lawrenceAPI.openExternal(info.releaseUrl);
      }
      return;
    }
    updateState.installing = true;
    updateState.progressText = '准备下载更新...';
    renderUpdateButton();
    const res = await window.lawrenceAPI.installUpdate({
      downloadUrl: info.downloadUrl,
      assetName: info.assetName
    });
    if (!res || !res.ok) {
      updateState.installing = false;
      updateState.progressText = '';
      renderUpdateButton();
      toast(`自动更新失败：${res?.error || '请稍后重试'}`);
    }
  }

  function renderUpdateButton() {
    const btn = $('#updateBtn');
    const txt = $('#updateBtnText');
    if (!btn || !txt) return;
    if (updateState.installing) {
      btn.classList.remove('hidden');
      txt.textContent = `⏳ ${updateState.progressText || '正在更新...'}`;
    } else if (updateState.hasUpdate && updateState.info) {
      btn.classList.remove('hidden');
      txt.textContent = `⬇ 更新至 v${updateState.info.latestVersion}`;
    } else {
      btn.classList.add('hidden');
    }
  }

  function injectIcons() {
    $$('[data-icon]').forEach((el) => {
      const key = el.getAttribute('data-icon');
      if (ICONS[key]) el.innerHTML = ICONS[key];
    });
  }

  function isLegacyUntouchedDemoState(saved) {
    if (!saved || (saved.schemaVersion || 1) >= 2) return false;
    const demoIds = new Set(['proj-xinghai', 'proj-zhisuan', 'proj-gaoxin', 'proj-huadong']);
    const projs = Array.isArray(saved.projects) ? saved.projects : [];
    return projs.length > 0 && projs.every((p) => demoIds.has(p.id));
  }

  function preserveUserPrefs(baseState, prev) {
    if (!prev) return baseState;
    if (prev.aiConfig) {
      baseState.aiConfig = mergeDeep(baseState.aiConfig, prev.aiConfig);
      if (!Array.isArray(baseState.aiConfig.customProviders)) baseState.aiConfig.customProviders = [];
      if (baseState.aiConfig.apiKey && !baseState.aiConfig.enabled) {
        baseState.aiConfig.enabled = true;
      }
    }
    if (prev.currentUser) baseState.currentUser = mergeDeep(baseState.currentUser, prev.currentUser);
    if (prev.digitalHuman) baseState.digitalHuman = mergeDeep(baseState.digitalHuman, prev.digitalHuman);
    if (prev.ui) {
      baseState.ui.dnd = !!prev.ui.dnd;
      baseState.ui.railCollapsed = prev.ui.railCollapsed !== undefined ? prev.ui.railCollapsed : baseState.ui.railCollapsed;
      baseState.ui.subrailCollapsed = !!prev.ui.subrailCollapsed;
    }
    return baseState;
  }

  async function loadPersistedState() {
    try {
      let saved = null;
      if (window.lawrenceAPI) {
        appInfo = await window.lawrenceAPI.getAppInfo();
        saved = await window.lawrenceAPI.loadState();
        window.lawrenceAPI.onMenuAction(handleMenuAction);
      } else {
        const raw = localStorage.getItem('lawrence_desktop_state_v1');
        if (raw) saved = JSON.parse(raw);
      }

      if (saved && saved.schemaVersion) {
        if (isLegacyUntouchedDemoState(saved)) {
          state = preserveUserPrefs(createDefaultState(), saved);
          persistState();
        } else {
          state = mergeDeep(createDefaultState(), saved);
          state.schemaVersion = 2;
        }
        if (state.aiConfig && state.aiConfig.provider === 'openai-compatible' && !state.aiConfig.apiKey) {
          state.aiConfig.provider = 'deepseek';
          state.aiConfig.providerName = 'DeepSeek';
          state.aiConfig.baseUrl = 'https://api.deepseek.com/v1';
          state.aiConfig.model = 'deepseek-chat';
        }
        if (!Array.isArray(state.aiConfig.customProviders)) state.aiConfig.customProviders = [];
      }
    } catch (err) {
      console.error('Failed to load state:', err);
    }
  }

  function persistState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        if (window.lawrenceAPI) {
          await window.lawrenceAPI.saveState(state);
        } else {
          localStorage.setItem('lawrence_desktop_state_v1', JSON.stringify(state));
        }
      } catch (err) {
        console.error('Failed to save state:', err);
      }
    }, 220);
  }

  function mergeDeep(target, source) {
    if (!source || typeof source !== 'object') return target;
    const out = Array.isArray(target) ? [...target] : { ...target };
    for (const key of Object.keys(source)) {
      const val = source[key];
      if (val && typeof val === 'object' && !Array.isArray(val) && target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
        out[key] = mergeDeep(target[key], val);
      } else {
        out[key] = val;
      }
    }
    return out;
  }

  function toast(msg) {
    const host = $('#toastHost');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  function handleMenuAction(action) {
    if (action === 'open-settings') switchView('settings');
    else if (action === 'new-topic') openNewTopicModal();
    else if (action === 'new-project') openNewProjectModal();
    else if (action === 'toggle-dnd') toggleDnd();
    else if (action === 'toggle-rail') toggleRail();
    else if (action === 'toggle-subrail') toggleSubrail();
    else if (action === 'toggle-drawer') toggleDrawer();
  }

  function bindGlobalEvents() {
    // Primary rail nav
    $$('#railNav .rail-item, .rail-footer .rail-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        if (view) switchView(view);
      });
    });

    $('#toggleRailBtn').addEventListener('click', toggleRail);
    $('#toggleSubrailBtn').addEventListener('click', toggleSubrail);
    $('#toggleDrawerBtn').addEventListener('click', toggleDrawer);
    $('#dndToggleBtn').addEventListener('click', toggleDnd);
    $('#feedsBtn').addEventListener('click', openFeedsModal);
    if ($('#updateBtn')) {
      $('#updateBtn').addEventListener('click', startAutoUpdate);
    }
    $('#aiModePill').addEventListener('click', () => {
      state.ui.settingsTab = 'ai';
      switchView('settings');
    });

    // Role switcher
    $('#roleMenuBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleRolePopover();
    });

    // Subrail search & new topic
    $('#topicSearchInput').addEventListener('input', () => renderSubrail());
    $('#newTopicBtn').addEventListener('click', openNewTopicModal);

    // Drawer tabs
    $$('#drawerTabs .drawer-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.ui.drawerTab = tab.getAttribute('data-tab');
        renderDrawer();
        persistState();
      });
    });

    // Composer events
    const chatInput = $('#chatInput');
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
      }
    });
    chatInput.addEventListener('input', () => {
      chatInput.style.height = 'auto';
      chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
    });
    $('#sendMsgBtn').addEventListener('click', sendChatMessage);
    $('#voiceInputBtn').addEventListener('click', handleVoiceMemo);

    // Composer + popover
    $('#composerPlusBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      $('#composerPopover').classList.toggle('hidden');
      $('#composerSubPopover').classList.add('hidden');
    });
    $('#popUploadFile').addEventListener('click', async () => {
      closePopovers();
      await pickLocalFilesForComposer();
    });
    $('#popBindProject').addEventListener('mouseenter', () => openComposerSubPopover('project'));
    $('#popBindProject').addEventListener('click', (e) => {
      e.stopPropagation();
      openComposerSubPopover('project');
    });
    $('#popMountSkill').addEventListener('mouseenter', () => openComposerSubPopover('skill'));
    $('#popMountSkill').addEventListener('click', (e) => {
      e.stopPropagation();
      openComposerSubPopover('skill');
    });

    // Modal close
    $('#modalCloseBtn').addEventListener('click', closeModal);
    $('#modalBackdrop').addEventListener('click', (e) => {
      if (e.target === $('#modalBackdrop')) closeModal();
    });

    // Dismiss popovers on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.composer-plus-wrap')) closePopovers();
      if (!e.target.closest('#rolePopover') && !e.target.closest('#roleMenuBtn')) {
        $('#rolePopover').classList.add('hidden');
      }
    });
  }

  function closePopovers() {
    $('#composerPopover').classList.add('hidden');
    $('#composerSubPopover').classList.add('hidden');
  }

  function toggleRail() {
    state.ui.railCollapsed = !state.ui.railCollapsed;
    renderChrome();
    persistState();
  }

  function toggleSubrail() {
    state.ui.subrailCollapsed = !state.ui.subrailCollapsed;
    renderChrome();
    persistState();
  }

  function toggleDrawer() {
    state.ui.drawerOpen = !state.ui.drawerOpen;
    renderChrome();
    renderDrawer();
    persistState();
  }

  function toggleDnd() {
    state.ui.dnd = !state.ui.dnd;
    toast(state.ui.dnd ? '已开启免打扰模式：暂停非紧急渠道推送' : '已关闭免打扰模式');
    renderChrome();
    persistState();
  }

  function switchView(viewName) {
    state.ui.activeView = viewName;
    renderAll();
    persistState();
  }

  function renderAll() {
    renderChrome();
    renderSubrail();
    renderActiveView();
    renderDrawer();
  }

  function renderChrome() {
    const rail = $('#navRail');
    rail.classList.toggle('collapsed', !!state.ui.railCollapsed);

    const subrail = $('#chatSubrail');
    const showSubrail = state.ui.activeView === 'chat' && !state.ui.subrailCollapsed;
    subrail.classList.toggle('collapsed', !showSubrail);
    $('#toggleSubrailBtn').classList.toggle('hidden', state.ui.activeView !== 'chat');

    $('#rightDrawer').classList.toggle('closed', !state.ui.drawerOpen);

    // Nav active state
    $$('.rail-item[data-view]').forEach((el) => {
      const v = el.getAttribute('data-view');
      const isMatch = v === state.ui.activeView || (v === 'projects' && state.ui.activeView === 'project');
      el.classList.toggle('active', isMatch);
    });

    // Badges
    const pendingInbox = state.inbox.filter((i) => i.status === 'pending').length;
    const activeIdeas = state.ideas.filter((i) => i.status === 'active').length;
    const pendingCal = state.calendar.filter((c) => !c.done).length;
    setBadge('#badgeInbox', pendingInbox);
    setBadge('#badgeIdeas', activeIdeas);
    setBadge('#badgeCalendar', pendingCal);
    $('#feedsCount').textContent = state.feeds.length;

    // User footer
    $('#railUserAvatar').textContent = state.currentUser.shortName;
    $('#railUserLabel').textContent = `${state.currentUser.name} · ${state.currentUser.title}`;

    // DND button
    const dndBtn = $('#dndToggleBtn');
    dndBtn.classList.toggle('active-dnd', !!state.ui.dnd);
    $('#dndIndicator').textContent = state.ui.dnd ? '免打扰：开' : '免打扰：关';

    // AI Mode Pill
    const isLocalAi = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(state.aiConfig?.baseUrl || '');
    const aiActive = !!(state.aiConfig && state.aiConfig.enabled && state.aiConfig.baseUrl && state.aiConfig.model && (state.aiConfig.apiKey || isLocalAi));
    const pill = $('#aiModePill');
    pill.classList.toggle('api-active', aiActive);
    $('#aiModeText').textContent = aiActive ? `${state.aiConfig.providerName || 'DeepSeek'} · ${state.aiConfig.model}` : '内置法律引擎';

    // Topbar title
    const titleMap = {
      chat: getCurrentTopic()?.title || '主聊天',
      projects: '项目卷宗',
      project: getCurrentProject()?.name || '项目详情',
      inbox: '待处理审批',
      ideas: '主动点子',
      automations: '任务与自动化',
      calendar: '日程管理',
      skills: '法律技能库',
      artifacts: '工作成果资源库',
      settings: '工作台设置'
    };
    $('#topbarTitle').textContent = titleMap[state.ui.activeView] || 'Lawrence 2.0';
    $('#topbarSubtitle').textContent = state.ui.activeView === 'chat'
      ? `${state.digitalHuman.customName} · 本地持久化已开启`
      : `WiseLaw 桌面客户端 v${appInfo.version}`;

    // Active rules hint
    const activeRuleCount = state.rules.filter((r) => r.enabled).length;
    $('#activeRulesHint').textContent = `已加载 ${activeRuleCount} 条生效规则`;
  }

  function setBadge(sel, count) {
    const el = $(sel);
    el.textContent = count;
    el.classList.toggle('zero', count <= 0);
  }

  function getCurrentTopic() {
    return state.topics.find((t) => t.id === state.ui.activeTopicId) || state.topics[0];
  }

  function getCurrentProject() {
    return state.projects.find((p) => p.id === state.ui.activeProjectId) || state.projects[0];
  }

  function getCurrentAvatar() {
    const base = AVATARS.find((a) => a.id === state.digitalHuman.avatarId) || AVATARS[0];
    return { ...base, customDataUrl: state.digitalHuman.customDataUrl || '' };
  }

  /* ==================== SUBRAIL ==================== */
  function renderSubrail() {
    const container = $('#subrailList');
    const q = ($('#topicSearchInput').value || '').trim().toLowerCase();
    const mainTopic = state.topics.find((t) => t.isMain);
    const sideTopics = state.topics
      .filter((t) => !t.isMain && (!q || t.title.toLowerCase().includes(q)))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    let html = '';
    if (mainTopic) {
      html += `<div class="subrail-section-label">主工作流</div>`;
      html += renderTopicRow(mainTopic);
    }
    html += `<div class="subrail-section-label">旁聊会话 (${sideTopics.length})</div>`;
    if (!sideTopics.length) {
      html += `<div class="card-meta" style="padding:8px;">暂无匹配旁聊，点击右上角「＋」新建。</div>`;
    } else {
      html += sideTopics.map(renderTopicRow).join('');
    }
    container.innerHTML = html;

    $$('.topic-item', container).forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.topic-act-btn')) return;
        state.ui.activeTopicId = el.getAttribute('data-id');
        state.ui.activeView = 'chat';
        renderAll();
        persistState();
      });
    });

    $$('.topic-act-btn', container).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const act = btn.getAttribute('data-act');
        const topic = state.topics.find((t) => t.id === id);
        if (!topic) return;
        if (act === 'pin') {
          topic.pinned = !topic.pinned;
          toast(topic.pinned ? '已置顶旁聊' : '已取消置顶');
        } else if (act === 'rename') {
          openRenameTopicModal(topic);
          return;
        } else if (act === 'delete') {
          state.topics = state.topics.filter((t) => t.id !== id);
          delete state.messagesByTopic[id];
          if (state.ui.activeTopicId === id) state.ui.activeTopicId = 'main';
          toast('已删除旁聊');
        }
        renderAll();
        persistState();
      });
    });
  }

  function renderTopicRow(topic) {
    const active = state.ui.activeTopicId === topic.id ? 'active' : '';
    const proj = topic.projectId ? state.projects.find((p) => p.id === topic.projectId) : null;
    return `
      <div class="topic-item ${active}" data-id="${topic.id}">
        ${topic.pinned && !topic.isMain ? '<span title="已置顶">📌</span>' : ''}
        ${proj ? '<span class="topic-meta-dot" title="已关联项目：' + escapeHtml(proj.name) + '"></span>' : ''}
        <span class="topic-title">${escapeHtml(topic.title)}</span>
        ${!topic.isMain ? `
          <div class="topic-actions">
            <button class="topic-act-btn" data-id="${topic.id}" data-act="pin" title="置顶">📌</button>
            <button class="topic-act-btn" data-id="${topic.id}" data-act="rename" title="重命名">✎</button>
            <button class="topic-act-btn" data-id="${topic.id}" data-act="delete" title="删除">✕</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  /* ==================== ACTIVE VIEW ROUTER ==================== */
  function renderActiveView() {
    $$('.view').forEach((v) => v.classList.remove('active'));
    const target = $(`#view-${state.ui.activeView}`);
    if (target) target.classList.add('active');

    switch (state.ui.activeView) {
      case 'chat': renderChatView(); break;
      case 'projects': renderProjectsView(); break;
      case 'project': renderProjectDetailView(); break;
      case 'inbox': renderInboxView(); break;
      case 'ideas': renderIdeasView(); break;
      case 'automations': renderAutomationsView(); break;
      case 'calendar': renderCalendarView(); break;
      case 'skills': renderSkillsView(); break;
      case 'artifacts': renderArtifactsView(); break;
      case 'settings': renderSettingsView(); break;
    }
  }

  /* ==================== VIEW 1: CHAT ==================== */
  function renderChatView() {
    const topic = getCurrentTopic();
    const banner = $('#chatMatterBanner');
    const proj = topic.projectId ? state.projects.find((p) => p.id === topic.projectId) : null;

    if (proj) {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div>
          <span class="badge badge-indigo">已关联项目</span>
          <strong style="margin-left:6px;">${escapeHtml(proj.name)}</strong>
          <span class="card-meta" style="margin-left:8px;">卷宗文件 ${proj.files.length} 份${proj.localFolder ? ' · 已绑定本地目录' : ''}</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-sm" id="bannerOpenProject">进入项目卷宗</button>
          <button class="btn btn-sm" id="bannerUnbindProject">解除关联</button>
        </div>
      `;
      $('#bannerOpenProject').addEventListener('click', () => {
        state.ui.activeProjectId = proj.id;
        switchView('project');
      });
      $('#bannerUnbindProject').addEventListener('click', () => {
        topic.projectId = null;
        renderAll();
        persistState();
      });
    } else {
      banner.classList.add('hidden');
    }

    // Floating Digital Human Hero
    const avatar = getCurrentAvatar();
    const hero = $('#floatingAvatarHero');
    hero.innerHTML = `
      <div class="avatar-stage" id="heroAvatarClick" title="点击切换数字人形象">
        ${renderAvatarSvg(avatar, 74)}
      </div>
      <div class="avatar-hero-name">${escapeHtml(state.digitalHuman.customName)}</div>
      <div class="avatar-hero-desc">${escapeHtml(avatar.role)} · 您的专属法律数字员工，本地运行、审批可控</div>
      <div class="quick-prompts">
        <button class="quick-chip" data-prompt="帮我起草一份双边保密协议（NDA）核心条款">起草保密协议条款</button>
        <button class="quick-chip" data-prompt="请梳理合同违约责任与赔偿上限的常见谈判底线">梳理赔偿上限谈判底线</button>
        <button class="quick-chip" data-prompt="创建一个明日下午的客户案件沟通日程">创建客户日程</button>
        <button class="quick-chip" data-prompt="设置每周一早上 9 点的行业法规动态追踪任务">设置周期法规追踪</button>
      </div>
    `;
    $('#heroAvatarClick').addEventListener('click', () => {
      state.ui.settingsTab = 'avatar';
      switchView('settings');
    });
    $$('.quick-chip', hero).forEach((chip) => {
      chip.addEventListener('click', () => {
        $('#chatInput').value = chip.getAttribute('data-prompt');
        sendChatMessage();
      });
    });

    // Messages
    const msgs = state.messagesByTopic[topic.id] || [];
    const container = $('#chatMessages');
    container.innerHTML = msgs.map((m) => renderMessageHtml(m)).join('');

    // Bind inline card actions
    $$('[data-card-action]', container).forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-card-action');
        const refId = btn.getAttribute('data-ref-id');
        handleInlineCardAction(action, refId, topic.id);
      });
    });

    $$('.saved-pill', container).forEach((pill) => {
      pill.addEventListener('click', () => {
        const kind = pill.getAttribute('data-kind');
        const tid = pill.getAttribute('data-target');
        if (kind === 'artifact') openArtifactPreview(tid);
        else if (kind === 'calendar') switchView('calendar');
        else if (kind === 'task') switchView('automations');
      });
    });

    renderComposerChips();
    const scroll = $('#chatScrollArea');
    scroll.scrollTop = scroll.scrollHeight;
  }

  function formatChatText(raw) {
    const safe = escapeHtml(raw || '');
    return safe
      .replace(/^###\s+(.+)$/gm, '<strong>$1</strong>')
      .replace(/^##\s+(.+)$/gm, '<strong>$1</strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code style="background:rgba(15,23,42,0.07);padding:1px 5px;border-radius:4px;font-size:12px;">$1</code>');
  }

  function renderMessageHtml(m) {
    const isUser = m.sender === 'user';
    const who = isUser ? state.currentUser.name : state.digitalHuman.customName;
    const modelTag = m.viaModel ? ` · ${escapeHtml(m.viaModel)}` : '';

    let cardHtml = '';
    if (m.card) {
      cardHtml = renderInlineCard(m.card);
    }

    let pillsHtml = '';
    if (m.savedPills && m.savedPills.length) {
      pillsHtml = `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">${m.savedPills
        .map((p) => `<button class="saved-pill" data-kind="${p.kind}" data-target="${p.targetId}">${escapeHtml(p.label)}</button>`)
        .join('')}</div>`;
    }

    return `
      <div class="msg-row ${isUser ? 'user' : 'ai'}">
        <div class="msg-meta">${escapeHtml(who)} · ${escapeHtml(m.time || '')}${modelTag}</div>
        <div class="msg-bubble">${isUser ? escapeHtml(m.text || '') : formatChatText(m.text || '')}</div>
        ${cardHtml}
        ${pillsHtml}
      </div>
    `;
  }

  function renderInlineCard(card) {
    if (card.type === 'mandate') {
      const inb = state.inbox.find((i) => i.id === card.inboxId);
      const status = inb ? inb.status : card.status;
      const badge = status === 'approved'
        ? '<span class="badge badge-green">已批准发送</span>'
        : status === 'rejected'
          ? '<span class="badge badge-red">已退回修改</span>'
          : '<span class="badge badge-amber">待律师审批</span>';
      return `
        <div class="inline-card">
          <div class="inline-card-header">
            <div class="inline-card-title">✉️ ${escapeHtml(card.title)}</div>
            ${badge}
          </div>
          <div class="inline-card-body">
            <div><strong>收件人：</strong>${escapeHtml(card.recipient)}</div>
            <div style="margin-top:4px;">${escapeHtml(card.summary)}</div>
          </div>
          <div class="inline-card-actions">
            <button class="btn btn-primary btn-sm" data-card-action="review-mandate" data-ref-id="${card.inboxId}">审阅红线并发送</button>
            <button class="btn btn-sm" data-card-action="export-mandate-word" data-ref-id="${card.inboxId}">导出 Word (.doc)</button>
          </div>
        </div>
      `;
    }

    if (card.type === 'promote') {
      const done = card.status === 'done';
      return `
        <div class="inline-card">
          <div class="inline-card-header">
            <div class="inline-card-title">📁 升级为独立项目：${escapeHtml(card.projectName)}</div>
            <span class="badge ${done ? 'badge-green' : 'badge-indigo'}">${done ? '已建项' : '建议升级'}</span>
          </div>
          <div class="inline-card-body">自动建立专属卷宗目录、客户档案（${escapeHtml(card.client)}）与成果归档。</div>
          <div class="inline-card-actions">
            ${done
              ? `<button class="btn btn-sm" data-card-action="open-promoted" data-ref-id="${card.createdProjectId || ''}">查看项目卷宗</button>`
              : `<button class="btn btn-primary btn-sm" data-card-action="promote-project" data-ref-id="${card.id}">确认新建项目</button>`}
          </div>
        </div>
      `;
    }

    if (card.type === 'a2a-auth') {
      const inb = state.inbox.find((i) => i.id === card.inboxId);
      const status = inb ? inb.status : card.status;
      return `
        <div class="inline-card">
          <div class="inline-card-header">
            <div class="inline-card-title">🔐 跨项目 A2A 读取授权</div>
            <span class="badge ${status === 'approved' ? 'badge-green' : status === 'rejected' ? 'badge-red' : 'badge-amber'}">
              ${status === 'approved' ? '已授权' : status === 'rejected' ? '已拒绝' : '待授权'}
            </span>
          </div>
          <div class="inline-card-body">
            <div><strong>来源：</strong>${escapeHtml(card.sourceProject)} → <strong>目标：</strong>${escapeHtml(card.targetProject)}</div>
            <div style="margin-top:4px;"><strong>范围：</strong>${escapeHtml(card.scope)}</div>
          </div>
          ${status === 'pending' ? `
            <div class="inline-card-actions">
              <button class="btn btn-primary btn-sm" data-card-action="approve-a2a" data-ref-id="${card.inboxId}">批准并加入白名单</button>
              <button class="btn btn-danger btn-sm" data-card-action="reject-a2a" data-ref-id="${card.inboxId}">拒绝读取</button>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (card.type === 'recurring') {
      const done = card.status === 'done';
      return `
        <div class="inline-card">
          <div class="inline-card-header">
            <div class="inline-card-title">🔁 周期自动化任务提议</div>
            <span class="badge ${done ? 'badge-green' : 'badge-indigo'}">${done ? '已开启' : card.cron}</span>
          </div>
          <div class="inline-card-body">${escapeHtml(card.title)}</div>
          <div class="inline-card-actions">
            ${done
              ? `<button class="btn btn-sm" data-card-action="goto-automations" data-ref-id="${card.id}">前往任务管理</button>`
              : `<button class="btn btn-primary btn-sm" data-card-action="enable-recurring" data-ref-id="${card.id}">开启周期监控</button>`}
          </div>
        </div>
      `;
    }

    return '';
  }

  async function handleInlineCardAction(action, refId, topicId) {
    if (action === 'review-mandate') {
      openMandateModal(refId);
    } else if (action === 'export-mandate-word') {
      await exportMandateAsWord(refId);
    } else if (action === 'promote-project') {
      const msgs = state.messagesByTopic[topicId] || [];
      const msg = msgs.find((m) => m.card && m.card.id === refId);
      if (!msg) return;
      const newProjId = 'proj-' + Date.now();
      state.projects.unshift({
        id: newProjId,
        name: msg.card.projectName,
        client: msg.card.client,
        ownership: 'personal',
        ethicalWall: false,
        localFolder: '',
        updatedAt: `今天 ${formatNowTime()}`,
        summary: '由主会话自动升级建立的合规专项卷宗。',
        members: [{ name: state.currentUser.name, email: state.currentUser.email, perm: '可编辑', owner: true }],
        connectors: [],
        files: [],
        skills: ['sk-memo']
      });
      msg.card.status = 'done';
      msg.card.createdProjectId = newProjId;
      toast(`已创建项目「${msg.card.projectName}」`);
      renderAll();
      persistState();
    } else if (action === 'open-promoted') {
      if (refId) {
        state.ui.activeProjectId = refId;
        switchView('project');
      } else {
        switchView('projects');
      }
    } else if (action === 'approve-a2a') {
      const inb = state.inbox.find((i) => i.id === refId);
      if (inb) {
        inb.status = 'approved';
        state.a2aWhitelist.unshift({
          id: 'wl-' + Date.now(),
          sourceProjectId: inb.projectId || 'proj-xinghai',
          targetProjectId: 'proj-zhisuan',
          scope: inb.scope,
          active: true
        });
        toast('已批准跨项目 A2A 读取并写入白名单');
        renderAll();
        persistState();
      }
    } else if (action === 'reject-a2a') {
      const inb = state.inbox.find((i) => i.id === refId);
      if (inb) {
        inb.status = 'rejected';
        toast('已拒绝该跨项目读取请求');
        renderAll();
        persistState();
      }
    } else if (action === 'enable-recurring') {
      const msgs = state.messagesByTopic[topicId] || [];
      const msg = msgs.find((m) => m.card && m.card.id === refId);
      if (msg) {
        msg.card.status = 'done';
        state.automations.unshift({
          id: 'auto-' + Date.now(),
          type: 'recurring',
          title: msg.card.title,
          projectId: null,
          status: 'running',
          schedule: msg.card.cron,
          lastRun: '尚未运行',
          createdAt: '2026-12-13'
        });
        toast('已开启周期监控任务');
        renderAll();
        persistState();
      }
    } else if (action === 'goto-automations') {
      switchView('automations');
    }
  }

  /* ==================== COMPOSER & SEND ==================== */
  function openComposerSubPopover(mode) {
    const sub = $('#composerSubPopover');
    sub.classList.remove('hidden');
    if (mode === 'project') {
      sub.innerHTML = state.projects
        .map((p) => `<button class="popover-item" data-pick-proj="${p.id}"><span>📁 ${escapeHtml(p.name)}</span></button>`)
        .join('') + `<button class="popover-item" id="subCreateProj" style="color:var(--brand-purple);font-weight:600;">＋ 新建项目...</button>`;
      $$('[data-pick-proj]', sub).forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-pick-proj');
          composerAttachments.projectId = pid;
          const topic = getCurrentTopic();
          if (!topic.isMain) topic.projectId = pid;
          closePopovers();
          renderChatView();
          persistState();
        });
      });
      $('#subCreateProj').addEventListener('click', () => {
        closePopovers();
        openNewProjectModal();
      });
    } else if (mode === 'skill') {
      sub.innerHTML = state.skills
        .filter((s) => s.enabled)
        .map((s) => `<button class="popover-item" data-pick-skill="${s.id}"><span>⚡ ${escapeHtml(s.name)}</span></button>`)
        .join('');
      $$('[data-pick-skill]', sub).forEach((btn) => {
        btn.addEventListener('click', () => {
          const sid = btn.getAttribute('data-pick-skill');
          if (!composerAttachments.skillIds.includes(sid)) {
            composerAttachments.skillIds.push(sid);
          }
          closePopovers();
          renderComposerChips();
        });
      });
    }
  }

  async function pickLocalFilesForComposer() {
    if (window.lawrenceAPI) {
      const res = await window.lawrenceAPI.selectFiles();
      if (!res || res.canceled || !res.files.length) return;
      res.files.forEach((f) => {
        composerAttachments.files.push(f);
        state.inputsLog.unshift({
          id: 'inp-' + Date.now() + Math.random().toString(16).slice(2, 6),
          name: f.name,
          size: f.sizeLabel,
          time: `今天 ${formatNowTime()}`,
          topicId: state.ui.activeTopicId,
          path: f.path
        });
      });
      toast(`已加载 ${res.files.length} 个本地文件`);
      renderComposerChips();
      renderDrawer();
      persistState();
    } else {
      toast('请在桌面客户端中使用本地文件读取功能');
    }
  }

  function renderComposerChips() {
    const host = $('#composerChips');
    const chips = [];
    if (composerAttachments.projectId) {
      const p = state.projects.find((x) => x.id === composerAttachments.projectId);
      if (p) chips.push(`<span class="chip-tag">📁 ${escapeHtml(p.name)} <button data-rm-proj="1">✕</button></span>`);
    }
    composerAttachments.skillIds.forEach((sid) => {
      const s = state.skills.find((x) => x.id === sid);
      if (s) chips.push(`<span class="chip-tag">⚡ ${escapeHtml(s.name)} <button data-rm-skill="${sid}">✕</button></span>`);
    });
    composerAttachments.files.forEach((f, idx) => {
      chips.push(`<span class="chip-tag">📎 ${escapeHtml(f.name)} (${f.sizeLabel || ''}) <button data-rm-file="${idx}">✕</button></span>`);
    });

    if (!chips.length) {
      host.classList.add('hidden');
      host.innerHTML = '';
      return;
    }
    host.classList.remove('hidden');
    host.innerHTML = chips.join('');
    $$('[data-rm-proj]', host).forEach((b) => b.addEventListener('click', () => { composerAttachments.projectId = null; renderComposerChips(); }));
    $$('[data-rm-skill]', host).forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-rm-skill');
      composerAttachments.skillIds = composerAttachments.skillIds.filter((x) => x !== id);
      renderComposerChips();
    }));
    $$('[data-rm-file]', host).forEach((b) => b.addEventListener('click', () => {
      composerAttachments.files.splice(Number(b.getAttribute('data-rm-file')), 1);
      renderComposerChips();
    }));
  }

  function handleVoiceMemo() {
    const input = $('#chatInput');
    input.value = '刚和星海 CFO 通完电话，请整理交割共管账户变更备忘并更新待办日程。';
    input.focus();
    toast('已录入语音转写内容，按 Enter 发送');
  }

  async function sendChatMessage() {
    const input = $('#chatInput');
    const text = input.value.trim();
    if (!text) return;

    const topic = getCurrentTopic();
    if (!state.messagesByTopic[topic.id]) state.messagesByTopic[topic.id] = [];

    const attachedContext = {
      files: [...composerAttachments.files],
      project: state.projects.find((p) => p.id === (composerAttachments.projectId || topic.projectId)) || null,
      skills: composerAttachments.skillIds.map((id) => state.skills.find((s) => s.id === id)).filter(Boolean)
    };

    state.messagesByTopic[topic.id].push({
      id: 'm-' + Date.now(),
      sender: 'user',
      time: formatNowTime(),
      text
    });

    input.value = '';
    input.style.height = 'auto';
    composerAttachments = { files: [], projectId: null, skillIds: [] };
    renderChatView();

    // Generate reply (real LLM if enabled, else local engine)
    const reply = await generateReply(state, topic, text, attachedContext);
    state.messagesByTopic[topic.id].push({
      id: 'm-' + (Date.now() + 1),
      sender: 'ai',
      time: formatNowTime(),
      text: reply.text,
      card: reply.card || null,
      savedPills: reply.savedPills || null,
      viaModel: reply.viaModel || null
    });

    topic.updatedAt = formatNowTime();
    renderAll();
    persistState();
  }

  /* ==================== RIGHT DRAWER (5 TABS) ==================== */
  function renderDrawer() {
    if (!state.ui.drawerOpen) return;
    $$('#drawerTabs .drawer-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-tab') === state.ui.drawerTab);
    });
    const host = $('#drawerContent');
    const tab = state.ui.drawerTab;

    if (tab === 'artifacts') {
      host.innerHTML = state.artifacts.slice(0, 8).map((a) => `
        <div class="card clickable" data-open-art="${a.id}">
          <div class="card-row">
            <div class="card-title" style="font-size:13px;">📄 ${escapeHtml(a.name)}</div>
            <span class="badge">${a.ext.toUpperCase()}</span>
          </div>
          <div class="card-meta">更新于 ${escapeHtml(a.updatedAt)}</div>
        </div>
      `).join('');
      $$('[data-open-art]', host).forEach((el) => {
        el.addEventListener('click', () => openArtifactPreview(el.getAttribute('data-open-art')));
      });
    } else if (tab === 'inputs') {
      host.innerHTML = `
        <button class="btn btn-primary btn-sm" id="drawerAddInputBtn">＋ 上传本地原始文件</button>
        ${state.inputsLog.map((f) => `
          <div class="card">
            <div class="card-title" style="font-size:13px;">📎 ${escapeHtml(f.name)}</div>
            <div class="card-meta">${escapeHtml(f.size)} · ${escapeHtml(f.time)}</div>
            ${f.path ? `<button class="btn btn-sm" data-open-path="${escapeHtml(f.path)}">在访达/资源管理器中打开</button>` : ''}
          </div>
        `).join('')}
      `;
      $('#drawerAddInputBtn').addEventListener('click', pickLocalFilesForComposer);
      $$('[data-open-path]', host).forEach((b) => {
        b.addEventListener('click', () => window.lawrenceAPI && window.lawrenceAPI.openPath(b.getAttribute('data-open-path')));
      });
    } else if (tab === 'sources') {
      host.innerHTML = `
        <div class="card">
          <div class="card-title" style="font-size:13px;">📚 新加坡 PDPA (2020 修订版)</div>
          <div class="card-sub">第 26 条：跨境个人数据传输相当保护义务。</div>
        </div>
        <div class="card">
          <div class="card-title" style="font-size:13px;">📚 2026 亚太区跨境 M&A 条款基准</div>
          <div class="card-sub">买方一般保证赔偿上限中位数：15% 交易对价。</div>
        </div>
        <div class="card">
          <div class="card-title" style="font-size:13px;">📚 律所内部合规红线规则</div>
          <div class="card-sub">所有对外发送文书必须先进入「待处理」审批流。</div>
        </div>
      `;
    } else if (tab === 'memory') {
      host.innerHTML = state.channels.map((ch) => `
        <div class="card" style="${ch.anchor ? 'border-color:var(--brand-purple);background:var(--brand-tint);' : ''}">
          <div class="card-row">
            <div class="card-title" style="font-size:13px;">${escapeHtml(ch.name)}</div>
            <span class="badge ${ch.status === 'connected' ? 'badge-green' : ''}">${ch.status === 'connected' ? '已同步' : '未连接'}</span>
          </div>
          <div class="card-meta">${ch.anchor ? '桌面主锚点 · ' : ''}${escapeHtml(ch.lastSync)}</div>
        </div>
      `).join('');
    } else if (tab === 'tasklog') {
      host.innerHTML = state.taskLog.map((t) => `
        <div class="card">
          <div class="card-row">
            <div class="card-title" style="font-size:13px;">${escapeHtml(t.title)}</div>
            <span class="badge ${t.status === 'running' ? 'badge-indigo' : t.status === 'delivered' ? 'badge-green' : 'badge-red'}">
              ${t.status === 'running' ? '运行中' : t.status === 'delivered' ? '已交付' : '已停止'}
            </span>
          </div>
          <div class="card-row">
            <span class="card-meta">${escapeHtml(t.time)}</span>
            ${t.status === 'running' ? `<button class="btn btn-danger btn-sm" data-stop-log="${t.id}">停止</button>` : ''}
          </div>
        </div>
      `).join('');
      $$('[data-stop-log]', host).forEach((b) => {
        b.addEventListener('click', () => {
          const item = state.taskLog.find((x) => x.id === b.getAttribute('data-stop-log'));
          if (item) {
            item.status = 'stopped';
            toast('已停止后台任务');
            renderDrawer();
            persistState();
          }
        });
      });
    }
  }

  /* ==================== VIEW 2 & 3: PROJECTS ==================== */
  function renderProjectsView() {
    const host = $('#view-projects');
    const filter = state.ui.projectFilter;
    const list = state.projects.filter((p) => filter === 'all' || p.ownership === filter);

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">项目卷宗</div>
            <div class="page-desc">按案件/交易管理文件、本地文件夹绑定、协作成员与利益冲突隔离墙</div>
          </div>
          <button class="btn btn-primary" id="btnNewProject">＋ 新建项目</button>
        </div>
        <div class="filter-bar">
          ${[
            ['all', '全部'],
            ['personal', '个人'],
            ['shared', '共享'],
            ['shared_with_me', '与我共享']
          ].map(([k, label]) => `<button class="seg-btn ${filter === k ? 'active' : ''}" data-pfilter="${k}">${label}</button>`).join('')}
        </div>
        ${list.length ? `<div class="card-grid">
          ${list.map((p) => `
            <div class="card clickable" data-open-proj="${p.id}">
              <div class="card-row">
                <div class="card-title">${escapeHtml(p.name)}</div>
                ${p.ethicalWall
                  ? '<span class="badge badge-red">隔离墙</span>'
                  : `<span class="badge badge-indigo">${p.ownership === 'shared' ? '共享' : p.ownership === 'shared_with_me' ? '与我共享' : '个人'}</span>`}
              </div>
              <div class="card-sub">${escapeHtml(p.summary)}</div>
              <div class="card-row card-meta">
                <span>客户：${escapeHtml(p.client)}</span>
                <span>${p.files.length} 份文件 · ${p.members.length} 人</span>
              </div>
              ${p.localFolder ? `<div class="card-meta" style="color:var(--brand-purple);">📂 已绑定本地目录：${escapeHtml(p.localFolder)}</div>` : ''}
            </div>
          `).join('')}
        </div>` : '<div class="card"><div class="card-meta">暂无项目卷宗，点击右上角「＋ 新建项目」创建您的第一个案件或交易卷宗。</div></div>'}
      </div>
    `;

    $('#btnNewProject').addEventListener('click', openNewProjectModal);
    $$('[data-pfilter]', host).forEach((b) => {
      b.addEventListener('click', () => {
        state.ui.projectFilter = b.getAttribute('data-pfilter');
        renderProjectsView();
        persistState();
      });
    });
    $$('[data-open-proj]', host).forEach((el) => {
      el.addEventListener('click', () => {
        state.ui.activeProjectId = el.getAttribute('data-open-proj');
        switchView('project');
      });
    });
  }

  function renderProjectDetailView() {
    const host = $('#view-project');
    const p = getCurrentProject();
    if (!p) return;
    const pArts = state.artifacts.filter((a) => a.projectId === p.id);
    const pTasks = state.automations.filter((t) => t.projectId === p.id);
    const pCals = state.calendar.filter((c) => c.projectId === p.id);

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <button class="btn btn-sm" id="backToProjects" style="margin-bottom:8px;">← 返回项目列表</button>
            <div class="page-title">${escapeHtml(p.name)} ${p.ethicalWall ? '<span class="badge badge-red">利益冲突隔离墙</span>' : ''}</div>
            <div class="page-desc">客户：${escapeHtml(p.client)} · ${escapeHtml(p.summary)}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn" id="projBindFolderBtn">📂 ${p.localFolder ? '更换本地目录' : '绑定本地文件夹'}</button>
            <button class="btn" id="projShareBtn">👥 共享与权限 (${p.members.length})</button>
            <button class="btn btn-primary" id="projStartChatBtn">💬 在旁聊中打开</button>
          </div>
        </div>

        ${p.localFolder ? `
          <div class="card" style="margin-bottom:14px;background:var(--brand-tint);border-color:rgba(67,56,202,0.2);">
            <div class="card-row">
              <div><strong>已绑定本地案件文件夹：</strong><code>${escapeHtml(p.localFolder)}</code></div>
              <button class="btn btn-sm" id="projOpenLocalFolder">打开本地文件夹</button>
            </div>
          </div>
        ` : ''}

        <div class="project-detail-layout">
          <div class="stack-list">
            <div class="card">
              <div class="card-title">项目内快速下达指令</div>
              <div style="display:flex;gap:8px;">
                <input id="projQuickInput" class="form-input" placeholder="针对「${escapeHtml(p.name)}」下达任务，例如：生成交割清单核查报告..." />
                <button class="btn btn-primary" id="projQuickRun">执行</button>
              </div>
            </div>

            <div class="card">
              <div class="card-title">交付成果 (${pArts.length})</div>
              ${pArts.length ? pArts.map((a) => `
                <div class="card-row" style="padding:8px 0;border-bottom:1px solid var(--hairline);">
                  <span>📄 ${escapeHtml(a.name)}</span>
                  <button class="btn btn-sm" data-proj-art="${a.id}">在线预览</button>
                </div>
              `).join('') : '<div class="card-meta">暂无项目成果</div>'}
            </div>

            <div class="card">
              <div class="card-title">关联任务与日程 (${pTasks.length + pCals.length})</div>
              ${pTasks.map((t) => `<div class="card-meta">🔁 [任务] ${escapeHtml(t.title)} (${t.status})</div>`).join('')}
              ${pCals.map((c) => `<div class="card-meta">📅 [日程] ${escapeHtml(c.date)} ${escapeHtml(c.time)} · ${escapeHtml(c.title)}</div>`).join('')}
            </div>
          </div>

          <div class="stack-list">
            <div class="card">
              <div class="card-row">
                <div class="card-title">文件和资源 (${p.files.length})</div>
                <button class="btn btn-sm" id="projUploadFileBtn">＋ 上传</button>
              </div>
              ${p.files.map((f) => `
                <div class="card-row" style="font-size:12.5px;padding:6px 0;border-bottom:1px solid var(--hairline);">
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📎 ${escapeHtml(f.name)}</span>
                  <span class="card-meta">${escapeHtml(f.size)}</span>
                </div>
              `).join('')}
            </div>

            <div class="card">
              <div class="card-title">项目连接器</div>
              ${p.connectors.length ? p.connectors.map((c) => `<span class="badge badge-indigo">${escapeHtml(c)}</span>`).join('') : '<div class="card-meta">未挂载外部连接器</div>'}
            </div>
          </div>
        </div>
      </div>
    `;

    $('#backToProjects').addEventListener('click', () => switchView('projects'));
    $('#projBindFolderBtn').addEventListener('click', async () => {
      if (!window.lawrenceAPI) return toast('请在桌面端中使用本地文件夹绑定');
      const res = await window.lawrenceAPI.selectFolder();
      if (res && !res.canceled) {
        p.localFolder = res.path;
        toast(`已绑定本地文件夹：${res.name}`);
        renderProjectDetailView();
        persistState();
      }
    });
    if ($('#projOpenLocalFolder')) {
      $('#projOpenLocalFolder').addEventListener('click', () => window.lawrenceAPI.openPath(p.localFolder));
    }
    $('#projShareBtn').addEventListener('click', () => openProjectShareModal(p));
    $('#projStartChatBtn').addEventListener('click', () => {
      let existing = state.topics.find((t) => t.projectId === p.id);
      if (!existing) {
        existing = { id: 'topic-' + Date.now(), title: `${p.name} · 专案会话`, isMain: false, pinned: false, projectId: p.id, updatedAt: formatNowTime() };
        state.topics.push(existing);
        state.messagesByTopic[existing.id] = [{
          id: 'm-' + Date.now(),
          sender: 'ai',
          time: formatNowTime(),
          text: `已进入「${p.name}」专案会话上下文，随时可以针对本项目卷宗下达指令。`
        }];
      }
      state.ui.activeTopicId = existing.id;
      switchView('chat');
    });
    $('#projQuickRun').addEventListener('click', () => {
      const val = $('#projQuickInput').value.trim();
      if (!val) return;
      let existing = state.topics.find((t) => t.projectId === p.id);
      if (!existing) {
        existing = { id: 'topic-' + Date.now(), title: `${p.name} · 专案会话`, isMain: false, pinned: false, projectId: p.id, updatedAt: formatNowTime() };
        state.topics.push(existing);
        state.messagesByTopic[existing.id] = [];
      }
      state.ui.activeTopicId = existing.id;
      switchView('chat');
      $('#chatInput').value = val;
      sendChatMessage();
    });
    $('#projUploadFileBtn').addEventListener('click', async () => {
      if (!window.lawrenceAPI) return toast('请在桌面端上传本地文件');
      const res = await window.lawrenceAPI.selectFiles();
      if (res && !res.canceled && res.files.length) {
        res.files.forEach((f) => {
          p.files.unshift({ id: 'pf-' + Date.now() + Math.random(), name: f.name, size: f.sizeLabel, updatedAt: `今天 ${formatNowTime()}`, shared: false, path: f.path });
        });
        toast(`已添加 ${res.files.length} 份卷宗文件`);
        renderProjectDetailView();
        persistState();
      }
    });
    $$('[data-proj-art]', host).forEach((b) => {
      b.addEventListener('click', () => openArtifactPreview(b.getAttribute('data-proj-art')));
    });
  }

  /* ==================== VIEW 4: INBOX ==================== */
  function renderInboxView() {
    const host = $('#view-inbox');
    const filter = state.ui.inboxFilter;
    const list = state.inbox.filter((i) => filter === 'all' || i.category === filter);

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">待处理审批</div>
            <div class="page-desc">所有对外邮件发送、跨项目 A2A 读取授权与待归档语音备忘均在此统一把关</div>
          </div>
        </div>
        <div class="filter-bar">
          ${[
            ['all', '全部'],
            ['mandate', '对外邮件'],
            ['a2a', '协作授权'],
            ['unfiled', '待归档']
          ].map(([k, label]) => `<button class="seg-btn ${filter === k ? 'active' : ''}" data-ifilter="${k}">${label}</button>`).join('')}
        </div>
        <div class="stack-list">
          ${list.length ? list.map((item) => `
            <div class="card">
              <div class="card-row">
                <div class="card-title">${escapeHtml(item.title)}</div>
                <span class="badge ${item.status === 'approved' ? 'badge-green' : item.status === 'rejected' ? 'badge-red' : 'badge-amber'}">
                  ${item.status === 'approved' ? '已处理' : item.status === 'rejected' ? '已退回/拒绝' : '待处理'}
                </span>
              </div>
              <div class="card-meta">项目：${escapeHtml(item.projectName)} · ${escapeHtml(item.createdAt)}</div>
              ${item.transcript ? `<div class="summary-box serif">${escapeHtml(item.transcript)}</div>` : ''}
              ${item.scope ? `<div class="card-sub">授权范围：${escapeHtml(item.scope)}</div>` : ''}
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${item.category === 'mandate' ? `
                  <button class="btn btn-primary btn-sm" data-inb-act="review" data-id="${item.id}">审阅红线并发送</button>
                  <button class="btn btn-sm" data-inb-act="export" data-id="${item.id}">导出 Word (.doc)</button>
                ` : ''}
                ${item.category === 'a2a' && item.status === 'pending' ? `
                  <button class="btn btn-primary btn-sm" data-inb-act="approve-a2a" data-id="${item.id}">批准并加入白名单</button>
                  <button class="btn btn-danger btn-sm" data-inb-act="reject-a2a" data-id="${item.id}">拒绝</button>
                ` : ''}
                ${item.category === 'unfiled' && item.status === 'pending' ? `
                  <button class="btn btn-primary btn-sm" data-inb-act="file-memo" data-id="${item.id}">归档至项目卷宗</button>
                ` : ''}
              </div>
            </div>
          `).join('') : '<div class="card"><div class="card-meta">当前暂无待处理审批事项。</div></div>'}
        </div>
      </div>
    `;

    $$('[data-ifilter]', host).forEach((b) => {
      b.addEventListener('click', () => {
        state.ui.inboxFilter = b.getAttribute('data-ifilter');
        renderInboxView();
        persistState();
      });
    });
    $$('[data-inb-act]', host).forEach((b) => {
      b.addEventListener('click', async () => {
        const act = b.getAttribute('data-inb-act');
        const id = b.getAttribute('data-id');
        if (act === 'review') openMandateModal(id);
        else if (act === 'export') await exportMandateAsWord(id);
        else if (act === 'approve-a2a') await handleInlineCardAction('approve-a2a', id, 'main');
        else if (act === 'reject-a2a') await handleInlineCardAction('reject-a2a', id, 'main');
        else if (act === 'file-memo') {
          const item = state.inbox.find((x) => x.id === id);
          if (item) {
            item.status = 'approved';
            item.projectName = '星海跨境并购案';
            const proj = state.projects.find((p) => p.id === 'proj-xinghai');
            if (proj) proj.files.unshift({ id: 'pf-' + Date.now(), name: '客户电话纪要_共管账户变更.md', size: '4 KB', updatedAt: `今天 ${formatNowTime()}`, shared: false });
            toast('已归档语音备忘至「星海跨境并购案」');
            renderAll();
            persistState();
          }
        }
      });
    });
  }

  /* ==================== VIEW 5: IDEAS ==================== */
  function renderIdeasView() {
    const host = $('#view-ideas');
    const active = state.ideas.filter((i) => i.status === 'active');

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">主动点子</div>
            <div class="page-desc">数字员工基于您的在办案件与法规变化，主动识别的可执行提议</div>
          </div>
          <button class="btn" id="refreshIdeasBtn">↻ 检查新动态</button>
        </div>
        <div class="stack-list">
          ${active.length ? active.map((idea) => `
            <div class="card">
              <div class="card-title">💡 ${escapeHtml(idea.title)}</div>
              <div class="card-sub">${escapeHtml(idea.detail)}</div>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-primary btn-sm" data-idea-act="exec" data-id="${idea.id}">立即在对话中执行</button>
                <button class="btn btn-sm" data-idea-act="once" data-id="${idea.id}">转为待办任务</button>
                <button class="btn btn-sm" data-idea-act="ignore" data-id="${idea.id}">忽略</button>
              </div>
            </div>
          `).join('') : '<div class="card"><div class="card-meta">当前暂无待处理的点子，可点击右上角「检查新动态」重新扫描。</div></div>'}
        </div>
      </div>
    `;

    $('#refreshIdeasBtn').addEventListener('click', () => {
      state.ideas.unshift({
        id: 'idea-' + Date.now(),
        title: '核查所有在办跨境项目的年底交割截止日与假期冲突',
        detail: '12 月下旬涉及新加坡及欧美圣诞假期，建议提前锁定银行放款与公证窗口。',
        projectId: null,
        status: 'active'
      });
      toast('已发现 1 条新主动建议');
      renderAll();
      persistState();
    });

    $$('[data-idea-act]', host).forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.getAttribute('data-idea-act');
        const id = b.getAttribute('data-id');
        const idea = state.ideas.find((x) => x.id === id);
        if (!idea) return;
        idea.status = 'done';
        if (act === 'exec') {
          state.ui.activeTopicId = 'main';
          switchView('chat');
          $('#chatInput').value = idea.title;
          sendChatMessage();
        } else if (act === 'once') {
          state.automations.unshift({
            id: 'auto-' + Date.now(),
            type: 'once',
            title: idea.title,
            projectId: idea.projectId,
            status: 'running',
            schedule: '单次执行',
            lastRun: '刚刚创建',
            createdAt: '2026-12-13'
          });
          toast('已转为任务列表中的待办事项');
          renderAll();
          persistState();
        } else {
          toast('已忽略该建议');
          renderAll();
          persistState();
        }
      });
    });
  }

  /* ==================== VIEW 6: AUTOMATIONS ==================== */
  function renderAutomationsView() {
    const host = $('#view-automations');
    const tab = state.ui.autoTab;
    const sf = state.ui.autoStatusFilter;
    const list = state.automations
      .filter((a) => a.type === tab && (sf === 'all' || a.status === sf));

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">任务与自动化</div>
            <div class="page-desc">管理单次交付任务与周期性法规/邮件监控任务</div>
          </div>
          <button class="btn btn-primary" id="btnNewAuto">＋ 新建任务</button>
        </div>
        <div class="filter-bar">
          <button class="seg-btn ${tab === 'once' ? 'active' : ''}" data-atab="once">任务</button>
          <button class="seg-btn ${tab === 'recurring' ? 'active' : ''}" data-atab="recurring">周期任务</button>
          <span style="width:12px;"></span>
          ${[
            ['all', '全部状态'],
            ['running', '进行中'],
            ['paused', '已暂停'],
            ['done', '已完成']
          ].map(([k, l]) => `<button class="seg-btn ${sf === k ? 'active' : ''}" data-asf="${k}">${l}</button>`).join('')}
        </div>
        <div class="stack-list">
          ${list.length ? list.map((a) => `
            <div class="card">
              <div class="card-row">
                <div class="card-title">${escapeHtml(a.title)}</div>
                <span class="badge ${a.status === 'running' ? 'badge-indigo' : a.status === 'done' ? 'badge-green' : 'badge-amber'}">
                  ${a.status === 'running' ? '进行中' : a.status === 'done' ? '已完成' : '已暂停'}
                </span>
              </div>
              <div class="card-meta">频率：${escapeHtml(a.schedule)} · 最近运行：${escapeHtml(a.lastRun)}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" data-auto-act="run" data-id="${a.id}">立即执行</button>
                <button class="btn btn-sm" data-auto-act="toggle" data-id="${a.id}">${a.status === 'running' ? '暂停' : '启用'}</button>
                <button class="btn btn-sm" data-auto-act="done" data-id="${a.id}">${a.status === 'done' ? '重新开启' : '标记已完成'}</button>
                <button class="btn btn-sm" data-auto-act="chat" data-id="${a.id}">在对话中跟进</button>
              </div>
            </div>
          `).join('') : '<div class="card"><div class="card-meta">当前暂无任务，点击右上角「＋ 新建任务」或在对话中直接下达指令。</div></div>'}
        </div>
      </div>
    `;

    $('#btnNewAuto').addEventListener('click', openNewAutoModal);
    $$('[data-atab]', host).forEach((b) => b.addEventListener('click', () => { state.ui.autoTab = b.getAttribute('data-atab'); renderAutomationsView(); persistState(); }));
    $$('[data-asf]', host).forEach((b) => b.addEventListener('click', () => { state.ui.autoStatusFilter = b.getAttribute('data-asf'); renderAutomationsView(); persistState(); }));
    $$('[data-auto-act]', host).forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.getAttribute('data-auto-act');
        const a = state.automations.find((x) => x.id === b.getAttribute('data-id'));
        if (!a) return;
        if (act === 'run') {
          a.lastRun = `今天 ${formatNowTime()}`;
          state.taskLog.unshift({ id: 'tl-' + Date.now(), title: a.title, status: 'delivered', time: `今天 ${formatNowTime()}`, topicId: 'main' });
          toast(`已立即执行任务：${a.title}`);
        } else if (act === 'toggle') {
          a.status = a.status === 'running' ? 'paused' : 'running';
        } else if (act === 'done') {
          a.status = a.status === 'done' ? 'running' : 'done';
        } else if (act === 'chat') {
          state.ui.activeTopicId = 'main';
          switchView('chat');
          $('#chatInput').value = `跟进任务进度：${a.title}`;
          sendChatMessage();
          return;
        }
        renderAutomationsView();
        renderDrawer();
        persistState();
      });
    });
  }

  /* ==================== VIEW 7: CALENDAR ==================== */
  function renderCalendarView() {
    const host = $('#view-calendar');
    const { year, month } = state.ui.calendarMonth;
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const selected = state.ui.calendarSelectedDate;
    const statusFilter = state.ui.calendarStatusFilter;

    let cells = '';
    for (let i = 0; i < startWeekday; i++) {
      cells += `<div class="cal-day other-month"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = state.calendar.filter((c) => c.date === dateStr);
      const isSelected = selected === dateStr;
      const isToday = dateStr === '2026-12-14';
      cells += `
        <div class="cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}" data-cal-date="${dateStr}">
          <span class="cal-num">${d}</span>
          <div class="cal-dots">
            ${dayEvents.map((e) => `<span class="cal-dot ${e.done ? 'done' : 'pending'}"></span>`).join('')}
          </div>
        </div>
      `;
    }

    const filteredEvents = state.calendar.filter((c) => {
      const matchDate = !selected || c.date === selected;
      const matchStatus = statusFilter === 'all' || (statusFilter === 'done' ? c.done : !c.done);
      return matchDate && matchStatus;
    });

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">日程管理</div>
            <div class="page-desc">管理开庭、交割截止日与客户会议，支持一键发送渠道提醒至主聊天</div>
          </div>
          <button class="btn btn-primary" id="btnNewCal">＋ 新建日程</button>
        </div>

        <div class="calendar-layout">
          <div class="card">
            <div class="card-row">
              <div style="display:flex;align-items:center;gap:8px;">
                <button class="btn btn-sm" id="calPrev">‹</button>
                <strong>${year} 年 ${month + 1} 月</strong>
                <button class="btn btn-sm" id="calNext">›</button>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-sm" id="calToday">今天</button>
                <button class="btn btn-sm" id="calClearDate">显示全月</button>
              </div>
            </div>
            <div class="cal-grid">
              ${['日', '一', '二', '三', '四', '五', '六'].map((w) => `<div class="cal-weekday">${w}</div>`).join('')}
              ${cells}
            </div>
          </div>

          <div class="stack-list">
            <div class="filter-bar" style="margin-bottom:4px;">
              ${[['all', '全部'], ['pending', '未完成'], ['done', '已完成']].map(([k, l]) =>
                `<button class="seg-btn ${statusFilter === k ? 'active' : ''}" data-csf="${k}">${l}</button>`
              ).join('')}
            </div>
            <div class="card-meta">${selected ? `当前筛选日期：${selected}` : '当前显示全部日程'}</div>
            ${filteredEvents.length ? filteredEvents.map((e) => `
              <div class="card">
                <div class="card-row">
                  <div class="card-title" style="${e.done ? 'text-decoration:line-through;color:var(--ink-muted);' : ''}">${escapeHtml(e.title)}</div>
                  <span class="badge ${e.done ? 'badge-green' : 'badge-indigo'}">${e.done ? '已完成' : '待办'}</span>
                </div>
                <div class="card-meta">🕒 ${escapeHtml(e.date)} ${escapeHtml(e.time)} · 📍 ${escapeHtml(e.location)}</div>
                <div style="display:flex;gap:8px;">
                  <button class="btn btn-sm" data-cal-toggle="${e.id}">${e.done ? '标为未完成' : '标记完成'}</button>
                  <button class="btn btn-primary btn-sm" data-cal-remind="${e.id}">发送提醒至主聊天</button>
                </div>
              </div>
            `).join('') : '<div class="card"><div class="card-meta">该筛选条件下暂无日程</div></div>'}
          </div>
        </div>
      </div>
    `;

    $('#btnNewCal').addEventListener('click', openNewCalModal);
    $('#calPrev').addEventListener('click', () => {
      let { year: y, month: m } = state.ui.calendarMonth;
      m -= 1; if (m < 0) { m = 11; y -= 1; }
      state.ui.calendarMonth = { year: y, month: m };
      renderCalendarView();
    });
    $('#calNext').addEventListener('click', () => {
      let { year: y, month: m } = state.ui.calendarMonth;
      m += 1; if (m > 11) { m = 0; y += 1; }
      state.ui.calendarMonth = { year: y, month: m };
      renderCalendarView();
    });
    $('#calToday').addEventListener('click', () => {
      state.ui.calendarMonth = { year: 2026, month: 11 };
      state.ui.calendarSelectedDate = '2026-12-14';
      renderCalendarView();
    });
    $('#calClearDate').addEventListener('click', () => {
      state.ui.calendarSelectedDate = '';
      renderCalendarView();
    });
    $$('[data-cal-date]', host).forEach((el) => {
      el.addEventListener('click', () => {
        state.ui.calendarSelectedDate = el.getAttribute('data-cal-date');
        renderCalendarView();
      });
    });
    $$('[data-csf]', host).forEach((b) => b.addEventListener('click', () => { state.ui.calendarStatusFilter = b.getAttribute('data-csf'); renderCalendarView(); }));
    $$('[data-cal-toggle]', host).forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.calendar.find((x) => x.id === b.getAttribute('data-cal-toggle'));
        if (item) { item.done = !item.done; renderAll(); persistState(); }
      });
    });
    $$('[data-cal-remind]', host).forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.calendar.find((x) => x.id === b.getAttribute('data-cal-remind'));
        if (item) {
          state.messagesByTopic.main.push({
            id: 'm-' + Date.now(),
            sender: 'ai',
            time: formatNowTime(),
            text: `🔔 日程提醒已同步推送至桌面客户端与企业微信：\n「${item.title}」将于 ${item.date} ${item.time} 开始（地点：${item.location}）。`
          });
          toast('已推送日程提醒至主聊天');
          persistState();
        }
      });
    });
  }

  /* ==================== VIEW 8: SKILLS ==================== */
  function renderSkillsView() {
    const host = $('#view-skills');
    const tab = state.ui.skillTab;
    const q = (state.ui.skillSearch || '').toLowerCase();
    const list = state.skills.filter((s) => s.category === tab && (!q || s.name.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q)));

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">法律技能库</div>
            <div class="page-desc">沉淀可复用的合同审阅、尽调清单与合规分析工作流技能</div>
          </div>
          <button class="btn btn-primary" id="btnAddSkill">＋ 添加技能</button>
        </div>
        <div class="filter-bar">
          ${[['personal', '个人技能'], ['org', '组织共享'], ['system', '系统内置']].map(([k, l]) =>
            `<button class="seg-btn ${tab === k ? 'active' : ''}" data-sktab="${k}">${l}</button>`
          ).join('')}
          <input id="skillSearchInput" class="form-input" style="max-width:240px;margin-left:auto;" placeholder="搜索技能..." value="${escapeHtml(state.ui.skillSearch || '')}" />
        </div>
        ${list.length ? `<div class="card-grid">
          ${list.map((s) => `
            <div class="card">
              <div class="card-row">
                <div class="card-title">⚡ ${escapeHtml(s.name)}</div>
                <span class="badge ${s.enabled ? 'badge-green' : ''}">${s.enabled ? '已启用' : '已停用'}</span>
              </div>
              <div class="card-sub">${escapeHtml(s.desc)}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;">
                <button class="btn btn-sm" data-sk-toggle="${s.id}">${s.enabled ? '停用' : '启用'}</button>
                ${s.category === 'personal' ? `<button class="btn btn-sm" data-sk-share="${s.id}">${s.sharedOrg ? '取消组织共享' : '共享给律所'}</button>` : ''}
                ${s.category === 'personal' ? `<button class="btn btn-danger btn-sm" data-sk-del="${s.id}">删除</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>` : '<div class="card"><div class="card-meta">当前分类下暂无技能，可点击右上角「＋ 添加技能」创建您的专属法律技能。</div></div>'}
      </div>
    `;

    $('#btnAddSkill').addEventListener('click', openAddSkillModal);
    $('#skillSearchInput').addEventListener('input', (e) => { state.ui.skillSearch = e.target.value; renderSkillsView(); });
    $$('[data-sktab]', host).forEach((b) => b.addEventListener('click', () => { state.ui.skillTab = b.getAttribute('data-sktab'); renderSkillsView(); }));
    $$('[data-sk-toggle]', host).forEach((b) => b.addEventListener('click', () => {
      const s = state.skills.find((x) => x.id === b.getAttribute('data-sk-toggle'));
      if (s) { s.enabled = !s.enabled; renderSkillsView(); persistState(); }
    }));
    $$('[data-sk-share]', host).forEach((b) => b.addEventListener('click', () => {
      const s = state.skills.find((x) => x.id === b.getAttribute('data-sk-share'));
      if (s) { s.sharedOrg = !s.sharedOrg; toast(s.sharedOrg ? '已共享至律所组织库' : '已设为仅个人可见'); renderSkillsView(); persistState(); }
    }));
    $$('[data-sk-del]', host).forEach((b) => b.addEventListener('click', () => {
      state.skills = state.skills.filter((x) => x.id !== b.getAttribute('data-sk-del'));
      toast('已删除个人技能');
      renderSkillsView();
      persistState();
    }));
  }

  /* ==================== VIEW 9: ARTIFACTS ==================== */
  function renderArtifactsView() {
    const host = $('#view-artifacts');
    const of = state.ui.artifactOwnerFilter;
    const sf = state.ui.artifactSourceFilter;
    const tf = state.ui.artifactTypeFilter;

    const list = state.artifacts.filter((a) =>
      (of === 'all' || a.owner === of) &&
      (sf === 'all' || a.source === sf) &&
      (tf === 'all' || a.typeGroup === tf)
    );

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">工作成果资源库</div>
            <div class="page-desc">统一管理 Word 红线稿、Excel 清单、PPT 汇报、PDF 法律意见书、Markdown 与网页成果</div>
          </div>
        </div>
        <div class="filter-bar">
          ${[['all', '全部'], ['mine', '我的'], ['shared', '与我分享']].map(([k, l]) =>
            `<button class="seg-btn ${of === k ? 'active' : ''}" data-aof="${k}">${l}</button>`
          ).join('')}
          <select id="artSourceSel" class="form-select" style="width:140px;">
            <option value="all" ${sf === 'all' ? 'selected' : ''}>全部来源</option>
            <option value="project" ${sf === 'project' ? 'selected' : ''}>项目成果</option>
            <option value="main" ${sf === 'main' ? 'selected' : ''}>主会话</option>
            <option value="topic" ${sf === 'topic' ? 'selected' : ''}>旁聊</option>
          </select>
          ${[['all', '全部类型'], ['doc', '文档'], ['sheet', '表格'], ['web', '网页']].map(([k, l]) =>
            `<button class="seg-btn ${tf === k ? 'active' : ''}" data-atf="${k}">${l}</button>`
          ).join('')}
        </div>
        ${list.length ? `<div class="card-grid">
          ${list.map((a) => `
            <div class="card clickable" data-art-id="${a.id}">
              <div class="card-row">
                <div class="card-title">📄 ${escapeHtml(a.name)}</div>
                <span class="badge badge-indigo">${a.ext.toUpperCase()}</span>
              </div>
              <div class="card-meta">更新：${escapeHtml(a.updatedAt)} · 共享：${a.sharedWith.length} 人</div>
              <div style="display:flex;gap:8px;margin-top:auto;">
                <button class="btn btn-primary btn-sm" data-art-preview="${a.id}">在线预览</button>
                <button class="btn btn-sm" data-art-export="${a.id}">导出本地</button>
              </div>
            </div>
          `).join('')}
        </div>` : '<div class="card"><div class="card-meta">暂无已沉淀的工作成果，在对话中生成法律文书或表格后将自动归档于此。</div></div>'}
      </div>
    `;

    $$('[data-aof]', host).forEach((b) => b.addEventListener('click', () => { state.ui.artifactOwnerFilter = b.getAttribute('data-aof'); renderArtifactsView(); }));
    $('#artSourceSel').addEventListener('change', (e) => { state.ui.artifactSourceFilter = e.target.value; renderArtifactsView(); });
    $$('[data-atf]', host).forEach((b) => b.addEventListener('click', () => { state.ui.artifactTypeFilter = b.getAttribute('data-atf'); renderArtifactsView(); }));
    $$('[data-art-preview]', host).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openArtifactPreview(b.getAttribute('data-art-preview')); }));
    $$('[data-art-export]', host).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); exportArtifactFile(b.getAttribute('data-art-export')); }));
    $$('[data-art-id]', host).forEach((el) => el.addEventListener('click', () => openArtifactPreview(el.getAttribute('data-art-id'))));
  }

  /* ==================== VIEW 10: SETTINGS (10 TABS) ==================== */
  function renderSettingsView() {
    const host = $('#view-settings');
    const tab = state.ui.settingsTab;
    const isAdmin = state.currentUser.role === 'admin';

    const tabs = [
      ['general', '常规与数据'],
      ['ai', 'AI 模型配置'],
      ['profile', '个人资料'],
      ['avatar', '数字人形象'],
      ['rules', '规则引擎'],
      ['feeds', '动态订阅'],
      ['connectors', '外部连接器'],
      ['channels', '消息渠道'],
      ['a2a', '协作白名单']
    ];
    if (isAdmin) tabs.push(['admin', '律所管理']);

    host.innerHTML = `
      <div class="page-scroll">
        <div class="page-header">
          <div>
            <div class="page-title">工作台设置</div>
            <div class="page-desc">所有更改均实时持久化保存至本地数据文件：<code>${escapeHtml(appInfo.stateFilePath || 'localStorage')}</code></div>
          </div>
        </div>
        <div class="settings-layout">
          <div class="settings-nav">
            ${tabs.map(([k, l]) => `<button class="settings-tab-btn ${tab === k ? 'active' : ''}" data-stab="${k}">${l}</button>`).join('')}
          </div>
          <div id="settingsPane" class="stack-list"></div>
        </div>
      </div>
    `;

    $$('[data-stab]', host).forEach((b) => {
      b.addEventListener('click', () => {
        state.ui.settingsTab = b.getAttribute('data-stab');
        renderSettingsView();
        persistState();
      });
    });

    renderSettingsPane($('#settingsPane'), tab, isAdmin);
  }

  function renderSettingsPane(pane, tab, isAdmin) {
    if (tab === 'general') {
      pane.innerHTML = `
        <div class="card">
          <div class="card-title">免打扰与通知</div>
          <div class="card-row">
            <span class="card-sub">开启后将暂停所有非紧急渠道消息提醒</span>
            <button class="btn" id="setDndBtn">${state.ui.dnd ? '已开启（点击关闭）' : '已关闭（点击开启）'}</button>
          </div>
        </div>
        <div class="card">
          <div class="card-title">软件版本与自动更新</div>
          <div class="card-row">
            <div>
              <div class="card-sub">当前版本：<strong>v${escapeHtml(appInfo.version)}</strong></div>
              <div class="card-meta">${updateState.hasUpdate && updateState.info ? `发现新版本 v${escapeHtml(updateState.info.latestVersion)}，点击右侧按钮将自动下载并重启完成更新` : '每次启动自动检查 GitHub 最新版本'}</div>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn" id="manualCheckUpdateBtn">检查更新</button>
              ${updateState.hasUpdate ? `<button class="btn btn-primary" id="settingsInstallUpdateBtn">${updateState.installing ? '正在更新...' : `立即更新至 v${escapeHtml(updateState.info.latestVersion)}`}</button>` : ''}
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-title">本地持久化数据管理</div>
          <div class="card-meta">数据存储路径：<code>${escapeHtml(appInfo.stateFilePath || 'Browser localStorage')}</code></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn" id="openDataDirBtn">打开本地数据目录</button>
            <button class="btn btn-danger" id="clearDataBtn">清空全部业务数据（保留 AI 配置）</button>
            <button class="btn" id="loadDemoBtn">加载演示数据（体验全流程）</button>
          </div>
        </div>
      `;
      $('#setDndBtn').addEventListener('click', () => { toggleDnd(); renderSettingsView(); });
      $('#manualCheckUpdateBtn').addEventListener('click', () => checkAppUpdate(false));
      if ($('#settingsInstallUpdateBtn')) {
        $('#settingsInstallUpdateBtn').addEventListener('click', startAutoUpdate);
      }
      $('#openDataDirBtn').addEventListener('click', () => {
        if (window.lawrenceAPI && appInfo.userDataPath) window.lawrenceAPI.openPath(appInfo.userDataPath);
        else toast('仅桌面端支持打开本地目录');
      });
      $('#clearDataBtn').addEventListener('click', async () => {
        state = preserveUserPrefs(createDefaultState(), state);
        state.ui.activeView = 'settings';
        state.ui.settingsTab = 'general';
        toast('已清空全部业务数据（已保留您的 AI 模型配置）');
        renderAll();
        persistState();
      });
      $('#loadDemoBtn').addEventListener('click', async () => {
        state = preserveUserPrefs(createDemoState(), state);
        toast('已加载演示数据（已保留您的 AI 模型配置）');
        renderAll();
        persistState();
      });
    } else if (tab === 'ai') {
      const cfg = state.aiConfig;
      if (!Array.isArray(cfg.customProviders)) cfg.customProviders = [];
      const isDeepSeek = (cfg.provider || 'deepseek') === 'deepseek';
      pane.innerHTML = `
        <div class="card">
          <div class="card-title">大模型配置（默认 DeepSeek，支持自定义其他模型商）</div>
          <div class="card-sub">默认已预置 DeepSeek 官方配置；切换为「自定义模型商」后可自由添加任意 OpenAI 兼容模型商并保存。填写 API Key 并保存后将自动启用真实大模型对话。</div>
          <div class="form-group">
            <label style="display:flex;align-items:center;gap:8px;font-weight:600;">
              <input type="checkbox" id="aiEnabledChk" ${cfg.enabled ? 'checked' : ''} /> 启用真实大模型对话
            </label>
          </div>
          <div class="form-group">
            <label class="form-label">模型服务商</label>
            <select id="aiProviderSel" class="form-select">
              <option value="deepseek" ${isDeepSeek ? 'selected' : ''}>DeepSeek（默认）</option>
              <option value="custom" ${!isDeepSeek ? 'selected' : ''}>自定义模型商（OpenAI 兼容）</option>
            </select>
          </div>
          <div class="form-group ${isDeepSeek ? 'hidden' : ''}" id="aiCustomNameWrap">
            <label class="form-label">自定义模型商名称</label>
            <input id="aiCustomName" class="form-input" value="${escapeHtml(isDeepSeek ? '' : (cfg.providerName || ''))}" placeholder="例如：通义千问 / OpenAI / Kimi / 公司私有模型" />
          </div>
          <div class="form-group">
            <label class="form-label">API Base URL</label>
            <input id="aiBaseUrl" class="form-input" value="${escapeHtml(cfg.baseUrl || 'https://api.deepseek.com/v1')}" placeholder="https://api.deepseek.com/v1" />
          </div>
          <div class="form-group">
            <label class="form-label">API Key（仅保存在本机，不会上传至第三方）</label>
            <input id="aiApiKey" type="password" class="form-input" value="${escapeHtml(cfg.apiKey)}" placeholder="sk-..." />
          </div>
          <div class="form-group">
            <label class="form-label">模型名称（API Model ID）</label>
            <input id="aiModel" class="form-input" value="${escapeHtml(cfg.model || 'deepseek-chat')}" placeholder="deepseek-chat" />
            ${isDeepSeek ? `
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
                <button class="quick-chip" data-pick-model="deepseek-chat">DeepSeek-V3 (deepseek-chat)</button>
                <button class="quick-chip" data-pick-model="deepseek-reasoner">DeepSeek-R1 深度推理 (deepseek-reasoner)</button>
              </div>
              <div class="card-meta" style="margin-top:6px;">说明：DeepSeek 官方 API 的模型 ID 固定为 <code>deepseek-chat</code>（对应 DeepSeek-V3）和 <code>deepseek-reasoner</code>（对应 DeepSeek-R1）。</div>
            ` : ''}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="saveAiBtn">保存并应用</button>
            <button class="btn" id="testAiBtn">测试连通性</button>
            <button class="btn" id="saveCustomProviderBtn">＋ 保存到自定义模型商列表</button>
          </div>
          <div id="aiTestResult" class="card-meta"></div>
        </div>
        <div class="card">
          <div class="card-title">我的自定义模型商 (${cfg.customProviders.length})</div>
          ${cfg.customProviders.length ? cfg.customProviders.map((cp) => `
            <div class="card-row" style="padding:8px 0;border-bottom:1px solid var(--hairline);">
              <div>
                <strong>${escapeHtml(cp.name)}</strong> <span class="badge badge-indigo">${escapeHtml(cp.model)}</span>
                <div class="card-meta">${escapeHtml(cp.baseUrl)}</div>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-primary btn-sm" data-use-cp="${cp.id}">切换使用</button>
                <button class="btn btn-danger btn-sm" data-del-cp="${cp.id}">删除</button>
              </div>
            </div>
          `).join('') : '<div class="card-meta">暂无已保存的自定义模型商。切换上方为「自定义模型商」，填写名称、Base URL、API Key 与模型名后点击「保存到自定义模型商列表」，即可随时一键切换。</div>'}
        </div>
      `;
      $('#aiProviderSel').addEventListener('change', (e) => {
        const pid = e.target.value;
        cfg.provider = pid;
        if (pid === 'deepseek') {
          cfg.providerName = 'DeepSeek';
          cfg.baseUrl = 'https://api.deepseek.com/v1';
          cfg.model = 'deepseek-chat';
        } else {
          cfg.providerName = cfg.providerName && cfg.providerName !== 'DeepSeek' ? cfg.providerName : '';
          if (cfg.baseUrl === 'https://api.deepseek.com/v1') cfg.baseUrl = '';
          if (cfg.model === 'deepseek-chat' || cfg.model === 'deepseek-reasoner') cfg.model = '';
        }
        renderSettingsView();
      });
      $$('[data-pick-model]', pane).forEach((b) => {
        b.addEventListener('click', () => {
          $('#aiModel').value = b.getAttribute('data-pick-model');
        });
      });
      $('#saveAiBtn').addEventListener('click', () => {
        const pid = $('#aiProviderSel').value;
        const wasEnabled = !!cfg.enabled;
        const baseUrl = $('#aiBaseUrl').value.trim();
        const apiKey = $('#aiApiKey').value.trim();
        const model = $('#aiModel').value.trim();
        const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(baseUrl);
        let enabled = $('#aiEnabledChk').checked;
        if (!wasEnabled && !enabled && baseUrl && model && (apiKey || isLocal)) {
          enabled = true;
          $('#aiEnabledChk').checked = true;
        }
        cfg.enabled = enabled;
        cfg.provider = pid;
        cfg.providerName = pid === 'deepseek' ? 'DeepSeek' : ($('#aiCustomName').value.trim() || '自定义模型商');
        cfg.baseUrl = baseUrl;
        cfg.apiKey = apiKey;
        cfg.model = model;
        toast(`已保存模型配置：${cfg.providerName} (${cfg.model})${cfg.enabled ? ' · 已启用' : ''}`);
        renderChrome();
        persistState();
      });
      $('#saveCustomProviderBtn').addEventListener('click', () => {
        const pid = $('#aiProviderSel').value;
        const name = pid === 'deepseek' ? 'DeepSeek' : ($('#aiCustomName').value.trim() || '自定义模型商');
        const baseUrl = $('#aiBaseUrl').value.trim();
        const apiKey = $('#aiApiKey').value.trim();
        const model = $('#aiModel').value.trim();
        if (!baseUrl || !model) return toast('请先填写 Base URL 和模型名称');
        cfg.customProviders.unshift({ id: 'cp-' + Date.now(), name, baseUrl, apiKey, model });
        toast(`已保存自定义模型商「${name}」`);
        renderSettingsView();
        persistState();
      });
      $$('[data-use-cp]', pane).forEach((b) => {
        b.addEventListener('click', () => {
          const cp = cfg.customProviders.find((x) => x.id === b.getAttribute('data-use-cp'));
          if (!cp) return;
          cfg.provider = 'custom';
          cfg.providerName = cp.name;
          cfg.baseUrl = cp.baseUrl;
          cfg.apiKey = cp.apiKey;
          cfg.model = cp.model;
          cfg.enabled = true;
          toast(`已切换至：${cp.name} (${cp.model})`);
          renderSettingsView();
          renderChrome();
          persistState();
        });
      });
      $$('[data-del-cp]', pane).forEach((b) => {
        b.addEventListener('click', () => {
          cfg.customProviders = cfg.customProviders.filter((x) => x.id !== b.getAttribute('data-del-cp'));
          toast('已删除自定义模型商');
          renderSettingsView();
          persistState();
        });
      });
      $('#testAiBtn').addEventListener('click', async () => {
        const resEl = $('#aiTestResult');
        resEl.textContent = '正在测试连接...';
        if (!window.lawrenceAPI) {
          resEl.textContent = '请在 Electron 桌面客户端中测试 API 连通性。';
          return;
        }
        const baseUrl = $('#aiBaseUrl').value.trim();
        const apiKey = $('#aiApiKey').value.trim();
        const model = $('#aiModel').value.trim();
        const res = await window.lawrenceAPI.testAIConnection({ baseUrl, apiKey, model });
        if (res.ok) {
          const pid = $('#aiProviderSel').value;
          cfg.enabled = true;
          cfg.provider = pid;
          cfg.providerName = pid === 'deepseek' ? 'DeepSeek' : ($('#aiCustomName').value.trim() || '自定义模型商');
          cfg.baseUrl = baseUrl;
          cfg.apiKey = apiKey;
          cfg.model = model;
          $('#aiEnabledChk').checked = true;
          renderChrome();
          persistState();
          resEl.textContent = `✅ 连接成功并已自动启用！模型回复：${res.reply}`;
        } else {
          resEl.textContent = `❌ 连接失败：${res.error}`;
        }
      });
    } else if (tab === 'profile') {
      const u = state.currentUser;
      pane.innerHTML = `
        <div class="card">
          <div class="card-title">个人资料</div>
          <div class="form-group"><label class="form-label">姓名</label><input id="profName" class="form-input" value="${escapeHtml(u.name)}" /></div>
          <div class="form-group"><label class="form-label">职位</label><input id="profTitle" class="form-input" value="${escapeHtml(u.title)}" /></div>
          <div class="form-group"><label class="form-label">邮箱</label><input id="profEmail" class="form-input" value="${escapeHtml(u.email)}" /></div>
          <button class="btn btn-primary" id="saveProfileBtn">保存资料</button>
        </div>
      `;
      $('#saveProfileBtn').addEventListener('click', () => {
        u.name = $('#profName').value.trim() || u.name;
        u.shortName = u.name.slice(0, 1);
        u.title = $('#profTitle').value.trim() || u.title;
        u.email = $('#profEmail').value.trim() || u.email;
        toast('个人资料已更新');
        renderChrome();
        persistState();
      });
    } else if (tab === 'avatar') {
      pane.innerHTML = `
        <div class="card">
          <div class="card-title">数字人形象与称呼</div>
          <div class="form-group">
            <label class="form-label">自定义数字人名称</label>
            <div style="display:flex;gap:8px;">
              <input id="dhNameInput" class="form-input" value="${escapeHtml(state.digitalHuman.customName)}" />
              <button class="btn btn-primary" id="saveDhNameBtn">保存名称</button>
            </div>
          </div>
          <div class="card-grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr));">
            ${AVATARS.map((a) => `
              <div class="card clickable" data-pick-avatar="${a.id}" style="align-items:center;text-align:center;${state.digitalHuman.avatarId === a.id ? 'border-color:var(--brand-purple);background:var(--brand-tint);' : ''}">
                ${renderAvatarSvg(a, 54)}
                <div class="card-title" style="font-size:13px;">${a.name}</div>
                <div class="card-meta">${a.role}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      $('#saveDhNameBtn').addEventListener('click', () => {
        state.digitalHuman.customName = $('#dhNameInput').value.trim() || state.digitalHuman.customName;
        toast('数字人名称已保存');
        renderAll();
        persistState();
      });
      $$('[data-pick-avatar]', pane).forEach((el) => {
        el.addEventListener('click', () => {
          const aid = el.getAttribute('data-pick-avatar');
          const found = AVATARS.find((a) => a.id === aid);
          state.digitalHuman.avatarId = aid;
          state.digitalHuman.customName = `${found.name} · Lawrence`;
          toast(`已切换数字人形象：${found.name}`);
          renderAll();
          persistState();
        });
      });
    } else if (tab === 'rules') {
      pane.innerHTML = `
        <div class="card">
          <div class="card-row">
            <div class="card-title">律所全局规则与个人规则</div>
            <button class="btn btn-primary btn-sm" id="addRuleBtn">＋ 新增个人规则</button>
          </div>
          <div class="stack-list">
            ${state.rules.map((r) => `
              <div class="card" style="background:var(--surface-soft);">
                <div class="card-row">
                  <div>
                    <span class="badge ${r.scope === 'global' ? 'badge-red' : 'badge-indigo'}">${r.scope === 'global' ? '全局规则' : '个人规则'}</span>
                    <strong style="margin-left:6px;">${escapeHtml(r.title)}</strong>
                  </div>
                  <div style="display:flex;gap:6px;">
                    ${(r.scope === 'personal' || isAdmin) ? `<button class="btn btn-sm" data-rule-toggle="${r.id}">${r.enabled ? '已启用' : '已停用'}</button>` : '<span class="card-meta">仅管理员可改</span>'}
                    ${r.scope === 'personal' ? `<button class="btn btn-danger btn-sm" data-rule-del="${r.id}">删除</button>` : ''}
                  </div>
                </div>
                <div class="card-sub">${escapeHtml(r.content)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      $('#addRuleBtn').addEventListener('click', openAddRuleModal);
      $$('[data-rule-toggle]', pane).forEach((b) => b.addEventListener('click', () => {
        const r = state.rules.find((x) => x.id === b.getAttribute('data-rule-toggle'));
        if (r) { r.enabled = !r.enabled; renderSettingsView(); renderChrome(); persistState(); }
      }));
      $$('[data-rule-del]', pane).forEach((b) => b.addEventListener('click', () => {
        state.rules = state.rules.filter((x) => x.id !== b.getAttribute('data-rule-del'));
        renderSettingsView(); renderChrome(); persistState();
      }));
    } else if (tab === 'feeds') {
      pane.innerHTML = `
        <div class="card">
          <div class="card-row">
            <div class="card-title">法律动态追踪主题</div>
            <button class="btn btn-primary btn-sm" id="addFeedTopicBtn">＋ 添加追踪主题</button>
          </div>
          ${state.feedTopics.map((ft) => `
            <div class="card" style="background:var(--surface-soft);">
              <div class="card-row">
                <strong>${escapeHtml(ft.name)}</strong>
                <span class="badge badge-indigo">${escapeHtml(ft.schedule)}</span>
              </div>
              <div class="card-sub">${escapeHtml(ft.prompt)}</div>
            </div>
          `).join('')}
        </div>
      `;
      $('#addFeedTopicBtn').addEventListener('click', () => {
        state.feedTopics.push({ id: 'ft-' + Date.now(), name: '跨境投资外汇监管新规', prompt: '每周汇总外汇局与商务部最新境外投资备案政策', schedule: '每周三 09:00' });
        toast('已添加新的动态追踪主题');
        renderSettingsView();
        persistState();
      });
    } else if (tab === 'connectors') {
      pane.innerHTML = state.connectors.map((c) => `
        <div class="card">
          <div class="card-row">
            <div>
              <div class="card-title">${escapeHtml(c.name)}</div>
              <div class="card-sub">${escapeHtml(c.desc)}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge ${c.status === 'connected' ? 'badge-green' : ''}">${c.status === 'connected' ? '已连接' : '未连接'}</span>
              <button class="btn btn-sm" data-conn-toggle="${c.id}">${c.status === 'connected' ? '断开' : '授权连接'}</button>
            </div>
          </div>
        </div>
      `).join('');
      $$('[data-conn-toggle]', pane).forEach((b) => b.addEventListener('click', () => {
        const c = state.connectors.find((x) => x.id === b.getAttribute('data-conn-toggle'));
        if (c) { c.status = c.status === 'connected' ? 'disconnected' : 'connected'; renderSettingsView(); persistState(); }
      }));
    } else if (tab === 'channels') {
      pane.innerHTML = `
        <div class="card-grid">
          ${state.channels.map((ch) => `
            <div class="card" style="${ch.anchor ? 'border-color:var(--brand-purple);' : ''}">
              <div class="card-row">
                <div class="card-title">${escapeHtml(ch.name)}</div>
                <span class="badge ${ch.status === 'connected' ? 'badge-green' : ''}">${ch.status === 'connected' ? '已连接' : '未连接'}</span>
              </div>
              <div class="card-meta">${escapeHtml(ch.lastSync)}</div>
              ${!ch.anchor ? `<button class="btn btn-sm" data-ch-toggle="${ch.id}">${ch.status === 'connected' ? '断开渠道' : '扫码/OAuth 连接'}</button>` : '<span class="badge badge-indigo">本机桌面主通道</span>'}
            </div>
          `).join('')}
        </div>
      `;
      $$('[data-ch-toggle]', pane).forEach((b) => b.addEventListener('click', () => {
        const ch = state.channels.find((x) => x.id === b.getAttribute('data-ch-toggle'));
        if (ch) {
          ch.status = ch.status === 'connected' ? 'disconnected' : 'connected';
          ch.lastSync = ch.status === 'connected' ? '刚刚同步' : '未连接';
          renderSettingsView(); renderDrawer(); persistState();
        }
      }));
    } else if (tab === 'a2a') {
      pane.innerHTML = `
        <div class="card">
          <div class="card-title">跨项目 A2A 协作白名单（自动遵守利益冲突隔离墙）</div>
          ${state.a2aWhitelist.map((w) => {
            const sp = state.projects.find((p) => p.id === w.sourceProjectId)?.name || w.sourceProjectId;
            const tp = state.projects.find((p) => p.id === w.targetProjectId)?.name || w.targetProjectId;
            return `
              <div class="card-row" style="padding:8px 0;border-bottom:1px solid var(--hairline);">
                <div><strong>${escapeHtml(sp)}</strong> → <strong>${escapeHtml(tp)}</strong><div class="card-meta">${escapeHtml(w.scope)}</div></div>
                <button class="btn btn-danger btn-sm" data-wl-del="${w.id}">撤销授权</button>
              </div>
            `;
          }).join('')}
        </div>
      `;
      $$('[data-wl-del]', pane).forEach((b) => b.addEventListener('click', () => {
        state.a2aWhitelist = state.a2aWhitelist.filter((x) => x.id !== b.getAttribute('data-wl-del'));
        toast('已撤销该跨项目 A2A 白名单授权');
        renderSettingsView(); persistState();
      }));
    } else if (tab === 'admin' && isAdmin) {
      pane.innerHTML = `
        <div class="card">
          <div class="card-title">律所成员管理 (${state.users.length} 人)</div>
          <table class="data-table">
            <thead><tr><th>姓名</th><th>角色</th><th>团队</th><th>邮箱</th><th>操作</th></tr></thead>
            <tbody>
              ${state.users.map((u) => `
                <tr>
                  <td>${escapeHtml(u.name)}</td>
                  <td><span class="badge badge-indigo">${escapeHtml(u.roleLabel)}</span></td>
                  <td>${escapeHtml(u.team)}</td>
                  <td>${escapeHtml(u.email)}</td>
                  <td><button class="btn btn-sm" data-impersonate="${u.id}">切换登录</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="card">
          <div class="card-title">律所角色权限矩阵</div>
          <table class="data-table">
            <thead><tr><th>功能模块</th><th>合伙人</th><th>办案律师</th><th>律师助理</th><th>律所管理员</th></tr></thead>
            <tbody>
              ${ROLE_PERMISSION_MATRIX.map((r) => `
                <tr><td>${r.module}</td><td>${r.partner}</td><td>${r.lawyer}</td><td>${r.paralegal}</td><td>${r.admin}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      $$('[data-impersonate]', pane).forEach((b) => b.addEventListener('click', () => switchUserAccount(b.getAttribute('data-impersonate'))));
    }
  }

  /* ==================== ROLE POPOVER ==================== */
  function toggleRolePopover() {
    const pop = $('#rolePopover');
    if (!pop.classList.contains('hidden')) {
      pop.classList.add('hidden');
      return;
    }
    pop.classList.remove('hidden');
    pop.innerHTML = `
      <div class="card-meta" style="padding:4px 8px 6px;">切换身份 / 成员账号</div>
      ${state.users.map((u) => `
        <button class="popover-item" data-switch-user="${u.id}">
          <span>${escapeHtml(u.name)} · ${escapeHtml(u.roleLabel)}</span>
          ${state.currentUser.id === u.id ? '<span style="color:var(--brand-purple);">✓</span>' : ''}
        </button>
      `).join('')}
    `;
    $$('[data-switch-user]', pop).forEach((b) => {
      b.addEventListener('click', () => {
        pop.classList.add('hidden');
        switchUserAccount(b.getAttribute('data-switch-user'));
      });
    });
  }

  function switchUserAccount(userId) {
    const u = state.users.find((x) => x.id === userId);
    if (!u) return;
    state.currentUser = { ...u };
    if (u.role !== 'admin' && state.ui.settingsTab === 'admin') {
      state.ui.settingsTab = 'general';
    }
    toast(`已切换登录身份：${u.name}（${u.roleLabel}）`);
    renderAll();
    persistState();
  }

  /* ==================== MODALS & PREVIEWS ==================== */
  function openModal(title, bodyHtml, footerHtml = '') {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHtml;
    $('#modalFooter').innerHTML = footerHtml;
    $('#modalBackdrop').classList.remove('hidden');
  }

  function closeModal() {
    $('#modalBackdrop').classList.add('hidden');
  }

  function openMandateModal(inboxId) {
    const item = state.inbox.find((i) => i.id === inboxId);
    if (!item) return;
    const clausesHtml = (item.clauses || []).map((c) => `
      <div style="margin-bottom:10px;">
        <div style="font-weight:700;font-size:12.5px;color:var(--brand-purple);">${escapeHtml(c.heading)}</div>
        <div class="summary-box serif">${c.html}</div>
      </div>
    `).join('');

    openModal(
      item.title,
      `
        <div class="card-meta" style="margin-bottom:10px;">
          <strong>收件人：</strong>${escapeHtml(item.recipient)} &nbsp;|&nbsp; <strong>抄送：</strong>${escapeHtml(item.cc || '无')}
        </div>
        <div style="font-weight:700;margin-bottom:6px;">核心条款红线修订对比</div>
        ${clausesHtml}
        <div style="font-weight:700;margin:12px 0 6px;">对外邮件正文预览</div>
        <pre style="white-space:pre-wrap;background:var(--surface-soft);padding:12px;border-radius:8px;border:1px solid var(--hairline);font-family:inherit;font-size:12.5px;">${escapeHtml(item.emailPreview || '')}</pre>
      `,
      `
        <button class="btn" id="mExportWord">导出 Word (.doc)</button>
        ${item.status === 'pending' ? `
          <button class="btn btn-danger" id="mReject">退回修改</button>
          <button class="btn btn-primary" id="mApprove">批准并发送</button>
        ` : `<span class="badge badge-green">状态：${item.status === 'approved' ? '已批准发送' : '已退回'}</span>`}
      `
    );

    $('#mExportWord').addEventListener('click', () => exportMandateAsWord(inboxId));
    if ($('#mReject')) {
      $('#mReject').addEventListener('click', () => {
        item.status = 'rejected';
        toast('已退回该邮件草稿，等待重新修订');
        closeModal(); renderAll(); persistState();
      });
    }
    if ($('#mApprove')) {
      $('#mApprove').addEventListener('click', () => {
        item.status = 'approved';
        toast('已批准并发送对外邮件（审计日志已留存）');
        closeModal(); renderAll(); persistState();
      });
    }
  }

  async function exportMandateAsWord(inboxId) {
    const item = state.inbox.find((i) => i.id === inboxId);
    if (!item) return;
    const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${item.title}</title>
      <style>body{font-family:Georgia,serif;line-height:1.8;padding:32px;} .diff-del{color:#C81E1E;text-decoration:line-through;} .diff-ins{color:#4338CA;text-decoration:underline;font-weight:bold;}</style>
      </head><body><h1>${item.title}</h1><p><strong>收件人：</strong>${item.recipient}</p>
      ${(item.clauses || []).map((c) => `<h3>${c.heading}</h3><p>${c.html}</p>`).join('')}
      <h3>邮件正文</h3><pre>${item.emailPreview || ''}</pre></body></html>`;

    await saveExportFile(`${item.projectName}_红线审阅稿.doc`, htmlDoc);
  }

  async function exportArtifactFile(artId) {
    const a = state.artifacts.find((x) => x.id === artId);
    if (!a) return;
    let content = '';
    if (a.ext === 'md') content = a.content.markdown || '';
    else if (a.ext === 'html') content = a.content.html || '';
    else if (a.ext === 'xlsx') {
      const sheet = a.content.sheets[0];
      content = [sheet.headers.join(','), ...sheet.rows.map((r) => r.join(','))].join('\n');
    } else if (a.ext === 'docx') {
      content = `<h1>${a.name}</h1>` + (a.content.clauses || []).map((c) => `<p>${c}</p>`).join('');
    } else {
      content = JSON.stringify(a.content, null, 2);
    }
    const exportExt = a.ext === 'xlsx' ? 'csv' : a.ext === 'docx' ? 'doc' : a.ext;
    await saveExportFile(a.name.replace(/\.[^.]+$/, '.' + exportExt), content);
  }

  async function saveExportFile(defaultName, content) {
    if (window.lawrenceAPI) {
      const res = await window.lawrenceAPI.exportFile({ defaultName, content });
      if (res && !res.canceled && res.ok) {
        toast(`已成功导出至：${res.filePath}`);
      }
    } else {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = defaultName; a.click();
      URL.revokeObjectURL(url);
      toast(`已下载文件：${defaultName}`);
    }
  }

  function openArtifactPreview(artId) {
    const a = state.artifacts.find((x) => x.id === artId);
    if (!a) return;
    let body = '';
    if (a.ext === 'docx') {
      body = (a.content.clauses || []).map((c) => {
        const rendered = escapeHtml(c)
          .replace(/\[del:(.*?)\]/g, '<span class="diff-del">$1</span>')
          .replace(/\[ins:(.*?)\]/g, '<span class="diff-ins">$1</span>');
        return `<div class="summary-box serif">${rendered}</div>`;
      }).join('');
    } else if (a.ext === 'xlsx') {
      const sheet = a.content.sheets[0];
      body = `
        <div class="card-meta" style="margin-bottom:8px;">工作表：${escapeHtml(sheet.name)}</div>
        <table class="data-table">
          <thead><tr>${sheet.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
          <tbody>${sheet.rows.map((r) => `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      `;
    } else if (a.ext === 'pptx') {
      body = (a.content.slides || []).map((s, idx) => `
        <div class="ppt-stage" style="margin-bottom:12px;">
          <div style="font-size:11px;opacity:0.8;">SLIDE ${idx + 1}</div>
          <div style="font-size:18px;font-weight:700;">${escapeHtml(s.title)}</div>
          <ul style="padding-left:18px;">${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        </div>
      `).join('');
    } else if (a.ext === 'pdf') {
      body = `
        <div class="pdf-page">
          <h3 style="text-align:center;margin-bottom:14px;">${escapeHtml(a.content.heading)}</h3>
          <p>${escapeHtml(a.content.body)}</p>
          <div class="pdf-stamp">WiseLaw<br/>律师事务所<br/>专用章</div>
        </div>
      `;
    } else if (a.ext === 'md') {
      body = `<pre style="white-space:pre-wrap;background:var(--surface-soft);padding:14px;border-radius:8px;border:1px solid var(--hairline);">${escapeHtml(a.content.markdown || '')}</pre>`;
    } else if (a.ext === 'html') {
      body = `<div style="border:1px solid var(--hairline);border-radius:8px;overflow:hidden;">${a.content.html || ''}</div>`;
    }

    openModal(
      `预览成果：${a.name}`,
      body,
      `<button class="btn btn-primary" id="previewExportBtn">导出到本地文件</button><button class="btn" id="previewCloseBtn">关闭</button>`
    );
    $('#previewExportBtn').addEventListener('click', () => exportArtifactFile(a.id));
    $('#previewCloseBtn').addEventListener('click', closeModal);
  }

  function openFeedsModal() {
    const mode = state.ui.feedMode;
    const renderBody = () => `
      <div class="filter-bar">
        <button class="seg-btn ${state.ui.feedMode === 'rich' ? 'active' : ''}" id="feedRichBtn">图文模式</button>
        <button class="seg-btn ${state.ui.feedMode === 'brief' ? 'active' : ''}" id="feedBriefBtn">简要模式</button>
      </div>
      <div class="stack-list">
        ${state.feeds.map((f) => `
          <div class="card">
            <div class="card-row">
              <span class="badge badge-indigo">${escapeHtml(f.tag)}</span>
              <span class="card-meta">${escapeHtml(f.time)}</span>
            </div>
            <div class="card-title">${escapeHtml(f.title)}</div>
            <div class="card-sub">${escapeHtml(f.summary)}</div>
            ${state.ui.feedMode === 'rich' && f.bars ? f.bars.map((b) => `
              <div class="bar-chart-row">
                <span style="width:120px;">${escapeHtml(b.label)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${b.value}%;"></div></div>
                <span style="width:36px;text-align:right;font-weight:600;">${b.value}%</span>
              </div>
            `).join('') : ''}
            <div style="display:flex;gap:8px;">
              <button class="btn btn-sm" data-feed-like="${f.id}">${f.liked ? '❤️ 已赞' : '🤍 点赞'}</button>
              <button class="btn btn-sm" data-feed-bm="${f.id}">${f.bookmarked ? '🔖 已收藏' : '📑 收藏'}</button>
              <button class="btn btn-primary btn-sm" data-feed-chat="${f.id}">在对话中深入讨论</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    openModal('法律动态与行业简报', renderBody(), '<button class="btn" id="closeFeedBtn">关闭</button>');
    $('#closeFeedBtn').addEventListener('click', closeModal);
    $('#feedRichBtn').addEventListener('click', () => { state.ui.feedMode = 'rich'; openFeedsModal(); });
    $('#feedBriefBtn').addEventListener('click', () => { state.ui.feedMode = 'brief'; openFeedsModal(); });
    $$('[data-feed-like]').forEach((b) => b.addEventListener('click', () => {
      const f = state.feeds.find((x) => x.id === b.getAttribute('data-feed-like'));
      if (f) { f.liked = !f.liked; openFeedsModal(); persistState(); }
    }));
    $$('[data-feed-bm]').forEach((b) => b.addEventListener('click', () => {
      const f = state.feeds.find((x) => x.id === b.getAttribute('data-feed-bm'));
      if (f) { f.bookmarked = !f.bookmarked; openFeedsModal(); persistState(); }
    }));
    $$('[data-feed-chat]').forEach((b) => b.addEventListener('click', () => {
      const f = state.feeds.find((x) => x.id === b.getAttribute('data-feed-chat'));
      if (f) {
        closeModal();
        state.ui.activeTopicId = 'main';
        switchView('chat');
        $('#chatInput').value = `请结合我们的在办项目，深入解读这篇动态对客户的影响：《${f.title}》`;
        sendChatMessage();
      }
    }));
  }

  function openNewTopicModal() {
    openModal(
      '新建旁聊会话',
      `
        <div class="form-group"><label class="form-label">旁聊标题</label><input id="ntTitle" class="form-input" placeholder="例如：新加坡数据合规专项讨论" /></div>
        <div class="form-group">
          <label class="form-label">关联项目（可选）</label>
          <select id="ntProj" class="form-select">
            <option value="">不关联项目（独立旁聊）</option>
            ${state.projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
      `,
      '<button class="btn" id="ntCancel">取消</button><button class="btn btn-primary" id="ntCreate">创建</button>'
    );
    $('#ntCancel').addEventListener('click', closeModal);
    $('#ntCreate').addEventListener('click', () => {
      const title = $('#ntTitle').value.trim() || `新旁聊 ${formatNowTime()}`;
      const projectId = $('#ntProj').value || null;
      const id = 'topic-' + Date.now();
      state.topics.push({ id, title, isMain: false, pinned: false, projectId, updatedAt: '刚刚' });
      state.messagesByTopic[id] = [{
        id: 'm-' + Date.now(),
        sender: 'ai',
        time: formatNowTime(),
        text: `已为您开启旁聊「${title}」，请直接输入您的法律任务或上传本地文件。`
      }];
      state.ui.activeTopicId = id;
      state.ui.activeView = 'chat';
      closeModal();
      renderAll();
      persistState();
    });
  }

  function openRenameTopicModal(topic) {
    openModal(
      '重命名旁聊',
      `<div class="form-group"><label class="form-label">新标题</label><input id="rtInput" class="form-input" value="${escapeHtml(topic.title)}" /></div>`,
      '<button class="btn" id="rtCancel">取消</button><button class="btn btn-primary" id="rtSave">保存</button>'
    );
    $('#rtCancel').addEventListener('click', closeModal);
    $('#rtSave').addEventListener('click', () => {
      const val = $('#rtInput').value.trim();
      if (val) { topic.title = val; renderAll(); persistState(); }
      closeModal();
    });
  }

  function openNewProjectModal() {
    let selectedFolder = '';
    openModal(
      '新建项目卷宗',
      `
        <div class="form-group"><label class="form-label">项目名称</label><input id="npName" class="form-input" placeholder="例如：亚太新能源跨境收购案" /></div>
        <div class="form-group"><label class="form-label">客户名称</label><input id="npClient" class="form-input" placeholder="例如：远景科技" /></div>
        <div class="form-group"><label class="form-label">项目简介</label><textarea id="npSummary" class="form-textarea" rows="2" placeholder="简述交易结构或争议焦点..."></textarea></div>
        <div class="form-group">
          <label class="form-label">绑定本地案件文件夹（可选）</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="btn btn-sm" id="npPickFolder">📂 选择本地文件夹</button>
            <span id="npFolderLabel" class="card-meta">未选择</span>
          </div>
        </div>
        <div class="form-group">
          <label style="display:flex;align-items:center;gap:8px;">
            <input type="checkbox" id="npWall" /> 开启利益冲突隔离墙（Ethical Wall）
          </label>
        </div>
      `,
      '<button class="btn" id="npCancel">取消</button><button class="btn btn-primary" id="npCreate">创建项目</button>'
    );
    $('#npCancel').addEventListener('click', closeModal);
    $('#npPickFolder').addEventListener('click', async () => {
      if (!window.lawrenceAPI) return toast('请在桌面端选择本地文件夹');
      const res = await window.lawrenceAPI.selectFolder();
      if (res && !res.canceled) {
        selectedFolder = res.path;
        $('#npFolderLabel').textContent = res.path;
      }
    });
    $('#npCreate').addEventListener('click', () => {
      const name = $('#npName').value.trim();
      if (!name) return toast('请输入项目名称');
      const id = 'proj-' + Date.now();
      state.projects.unshift({
        id,
        name,
        client: $('#npClient').value.trim() || '未指定客户',
        ownership: 'personal',
        ethicalWall: $('#npWall').checked,
        localFolder: selectedFolder,
        updatedAt: `今天 ${formatNowTime()}`,
        summary: $('#npSummary').value.trim() || '新建法律专项卷宗。',
        members: [{ name: state.currentUser.name, email: state.currentUser.email, perm: '可编辑', owner: true }],
        connectors: [],
        files: [],
        skills: []
      });
      state.ui.activeProjectId = id;
      closeModal();
      switchView('project');
      toast(`已创建项目「${name}」`);
    });
  }

  function openProjectShareModal(p) {
    openModal(
      `项目共享与成员权限 — ${p.name}`,
      `
        <div class="stack-list">
          ${p.members.map((m, idx) => `
            <div class="card-row" style="padding:8px 0;border-bottom:1px solid var(--hairline);">
              <div><strong>${escapeHtml(m.name)}</strong> <span class="card-meta">${escapeHtml(m.email)}</span></div>
              <span class="badge badge-indigo">${m.owner ? '负责人' : escapeHtml(m.perm)}</span>
            </div>
          `).join('')}
          <div style="display:flex;gap:8px;margin-top:8px;">
            <input id="shareEmailInput" class="form-input" placeholder="输入律所成员姓名或邮箱..." />
            <select id="sharePermSel" class="form-select" style="width:110px;"><option value="可编辑">可编辑</option><option value="可读">可读</option></select>
            <button class="btn btn-primary" id="shareAddBtn">添加</button>
          </div>
        </div>
      `,
      '<button class="btn" id="shareDoneBtn">完成</button>'
    );
    $('#shareDoneBtn').addEventListener('click', closeModal);
    $('#shareAddBtn').addEventListener('click', () => {
      const val = $('#shareEmailInput').value.trim();
      if (!val) return;
      p.members.push({ name: val.split('@')[0], email: val.includes('@') ? val : `${val}@wiselaw.cn`, perm: $('#sharePermSel').value, owner: false });
      p.ownership = 'shared';
      toast('已添加项目协作成员');
      openProjectShareModal(p);
      renderProjectDetailView();
      persistState();
    });
  }

  function openNewAutoModal() {
    openModal(
      '新建任务',
      `
        <div class="form-group"><label class="form-label">任务名称</label><input id="naTitle" class="form-input" placeholder="例如：每周检查新加坡公司注册处变更公告" /></div>
        <div class="form-group">
          <label class="form-label">类型</label>
          <select id="naType" class="form-select"><option value="once">单次任务</option><option value="recurring">周期任务</option></select>
        </div>
        <div class="form-group"><label class="form-label">执行计划</label><input id="naSched" class="form-input" value="每周一 09:00" /></div>
      `,
      '<button class="btn" id="naCancel">取消</button><button class="btn btn-primary" id="naCreate">创建</button>'
    );
    $('#naCancel').addEventListener('click', closeModal);
    $('#naCreate').addEventListener('click', () => {
      const title = $('#naTitle').value.trim();
      if (!title) return;
      const type = $('#naType').value;
      state.automations.unshift({
        id: 'auto-' + Date.now(),
        type,
        title,
        projectId: null,
        status: 'running',
        schedule: type === 'once' ? '单次执行' : ($('#naSched').value.trim() || '每周一 09:00'),
        lastRun: '刚刚创建',
        createdAt: '2026-12-13'
      });
      state.ui.autoTab = type;
      closeModal(); renderAutomationsView(); persistState();
    });
  }

  function openNewCalModal() {
    openModal(
      '新建日程',
      `
        <div class="form-group"><label class="form-label">事项标题</label><input id="ncTitle" class="form-input" placeholder="例如：SPA 最终签字仪式" /></div>
        <div class="form-group"><label class="form-label">日期</label><input id="ncDate" type="date" class="form-input" value="${state.ui.calendarSelectedDate || '2026-12-14'}" /></div>
        <div class="form-group"><label class="form-label">时间</label><input id="ncTime" class="form-input" value="15:00 - 16:00" /></div>
        <div class="form-group"><label class="form-label">地点 / 会议链接</label><input id="ncLoc" class="form-input" value="线上视频会议" /></div>
      `,
      '<button class="btn" id="ncCancel">取消</button><button class="btn btn-primary" id="ncCreate">保存</button>'
    );
    $('#ncCancel').addEventListener('click', closeModal);
    $('#ncCreate').addEventListener('click', () => {
      const title = $('#ncTitle').value.trim();
      if (!title) return;
      state.calendar.unshift({
        id: 'cal-' + Date.now(),
        title,
        date: $('#ncDate').value || '2026-12-14',
        time: $('#ncTime').value || '15:00',
        location: $('#ncLoc').value || '线上',
        projectId: null,
        done: false
      });
      closeModal(); renderAll(); persistState();
    });
  }

  function openAddSkillModal() {
    openModal(
      '添加自定义法律技能',
      `
        <div class="form-group"><label class="form-label">技能名称</label><input id="skName" class="form-input" placeholder="例如：劳动争议仲裁风险评估" /></div>
        <div class="form-group"><label class="form-label">技能指令与说明</label><textarea id="skDesc" class="form-textarea" rows="3" placeholder="描述该技能的审阅维度与输出格式..."></textarea></div>
      `,
      '<button class="btn" id="skCancel">取消</button><button class="btn btn-primary" id="skSave">保存技能</button>'
    );
    $('#skCancel').addEventListener('click', closeModal);
    $('#skSave').addEventListener('click', () => {
      const name = $('#skName').value.trim();
      if (!name) return;
      state.skills.unshift({ id: 'sk-' + Date.now(), name, category: 'personal', sharedOrg: false, enabled: true, desc: $('#skDesc').value.trim() || '自定义法律分析技能。' });
      state.ui.skillTab = 'personal';
      closeModal(); renderSkillsView(); persistState();
    });
  }

  function openAddRuleModal() {
    openModal(
      '新增个人规则',
      `
        <div class="form-group"><label class="form-label">规则标题</label><input id="rlTitle" class="form-input" placeholder="例如：条款引用必须附带法条原文" /></div>
        <div class="form-group"><label class="form-label">规则内容（Markdown）</label><textarea id="rlContent" class="form-textarea" rows="3"></textarea></div>
      `,
      '<button class="btn" id="rlCancel">取消</button><button class="btn btn-primary" id="rlSave">保存规则</button>'
    );
    $('#rlCancel').addEventListener('click', closeModal);
    $('#rlSave').addEventListener('click', () => {
      const title = $('#rlTitle').value.trim();
      if (!title) return;
      state.rules.push({ id: 'r-' + Date.now(), scope: 'personal', title, enabled: true, content: $('#rlContent').value.trim() || title });
      closeModal(); renderSettingsView(); renderChrome(); persistState();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
