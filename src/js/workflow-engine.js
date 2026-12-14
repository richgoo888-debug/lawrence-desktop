(function () {
  function buildSystemPrompt(state, topic, attachedContext) {
    const activeRules = (state.rules || [])
      .filter((r) => r.enabled)
      .map((r) => `- [${r.scope === 'global' ? '律所全局规则' : '个人规则'}] ${r.title}: ${r.content}`)
      .join('\n');

    const project = topic && topic.projectId
      ? state.projects.find((p) => p.id === topic.projectId)
      : null;

    const projectText = project
      ? `\n当前关联项目：${project.name}（客户：${project.client}）\n项目简介：${project.summary}\n利益冲突隔离墙：${project.ethicalWall ? '已开启（严禁引用其他项目信息）' : '未开启'}`
      : '';

    const skillsText = attachedContext.skills.length
      ? `\n已挂载技能：${attachedContext.skills.map((s) => `${s.name}（${s.desc}）`).join('；')}`
      : '';

    const filesText = attachedContext.files.length
      ? `\n用户附加文件：\n${attachedContext.files.map((f) => `- ${f.name} (${f.sizeLabel || ''})${f.previewText ? `\n摘要内容：\n${f.previewText.slice(0, 1500)}` : ''}`).join('\n')}`
      : '';

    return [
      `你是 Lawrence 2.0（${state.digitalHuman.customName}），WiseLaw 专业法律数字员工助手。`,
      '请使用专业、清晰、结构化的简体中文回复律师的指令，必要时给出条款修订建议、风险等级与下一步行动。',
      activeRules ? `\n生效规则：\n${activeRules}` : '',
      projectText,
      skillsText,
      filesText
    ].filter(Boolean).join('\n');
  }

  function runLocalWorkflowEngine(state, topic, userText, attachedContext) {
    const text = userText.trim();
    const nowTime = formatNowTime();
    const project = topic && topic.projectId
      ? state.projects.find((p) => p.id === topic.projectId)
      : (attachedContext.project || null);

    // 1. Outbound email / redline workflow
    if (/邮件|发给对方|红线|spa|赔偿上限|条款修订/i.test(text)) {
      const inboxId = 'inb-' + Date.now();
      const projName = project ? project.name : '星海跨境并购案';
      state.inbox.unshift({
        id: inboxId,
        category: 'mandate',
        title: `对外邮件审批：${text.slice(0, 26)}`,
        projectId: project ? project.id : 'proj-xinghai',
        projectName: projName,
        recipient: 'counsel@counterparty.com',
        cc: state.currentUser.email,
        createdAt: `今天 ${nowTime}`,
        status: 'pending',
        emailPreview: `Dear Counsel,\n\nPursuant to our client's instructions regarding "${text}", please find our proposed redline revisions below for your review.\n\nBest regards,\n${state.currentUser.name} | WiseLaw`,
        clauses: [
          {
            heading: '核心条款修订建议（依据您的最新指令）',
            html: `针对「${escapeHtml(text)}」，建议将原条款中的 <span class="diff-del">无限制连带责任 / 宽泛免责表述</span> 修订为 <span class="diff-ins">附明确上限、除外情形及 15 个工作日书面救济期的限定条款</span>，以锁定客户核心底线。`
          }
        ]
      });
      state.taskLog.unshift({
        id: 'tl-' + Date.now(),
        title: `生成条款修订与对外邮件审批：${projName}`,
        status: 'delivered',
        time: `今天 ${nowTime}`,
        topicId: topic.id
      });
      return {
        text: `已根据律所「对外发送强制人工审批」规则，为您起草条款红线修订与对外邮件草稿，并同步推送至「待处理」队列：`,
        card: {
          type: 'mandate',
          inboxId,
          title: `对外邮件与红线修订审批（${projName}）`,
          recipient: 'counsel@counterparty.com',
          summary: '点击「审阅并发送」可查看红线对比、导出 Word 文档或批准发送。',
          status: 'pending'
        }
      };
    }

    // 2. Schedule / calendar workflow
    if (/日程|会议|提醒|截止|开会|电话会/i.test(text)) {
      const calId = 'cal-' + Date.now();
      const targetDate = state.ui.calendarSelectedDate || '2026-12-15';
      const title = text.length > 28 ? text.slice(0, 28) + '…' : text;
      state.calendar.unshift({
        id: calId,
        title,
        date: targetDate,
        time: '15:00 - 16:00',
        projectId: project ? project.id : null,
        location: '线上会议 / 客户端提醒',
        done: false
      });
      return {
        text: `已为您在日程表中创建新事项「${title}」（日期：${targetDate} 15:00），您可以随时在日程视图中触发多渠道提醒：`,
        savedPills: [
          { label: `📅 ${title}`, kind: 'calendar', targetId: calId }
        ]
      };
    }

    // 3. Recurring task / monitor workflow
    if (/每周|每天|定期|监控|追踪|自动/i.test(text)) {
      const cardId = 'card-rec-' + Date.now();
      return {
        text: `检测到周期性追踪需求，已为您生成自动化任务方案，确认后即可加入「任务 → 周期任务」自动运行：`,
        card: {
          type: 'recurring',
          id: cardId,
          title: text.slice(0, 36),
          cron: /每天|每日/.test(text) ? '每日 09:00' : '每周一 09:00',
          status: 'pending'
        }
      };
    }

    // 4. Document / memo / checklist generation
    if (/起草|生成|清单|备忘录|报告|合同|协议|总结/i.test(text)) {
      const artId = 'art-' + Date.now();
      const docTitle = `${text.replace(/[帮我请起草生成一份]/g, '').trim().slice(0, 18) || '法律工作成果'}.md`;
      const mdBody = [
        `# ${docTitle.replace('.md', '')}`,
        '',
        `- **起草人**：${state.currentUser.name}（由 ${state.digitalHuman.customName} 协同生成）`,
        `- **关联项目**：${project ? project.name : '主会话独立工作成果'}`,
        `- **生成时间**：今天 ${nowTime}`,
        '',
        '## 一、核心结论与风险提示',
        `针对指令「${text}」，已完成初步法律分析与结构化梳理：`,
        '1. **合规底线**：优先核查主体资质、监管审批前置条件及数据/资金跨境合规路径。',
        '2. **条款保护**：建议明确违约救济上限、保密义务与争议解决管辖地（优先新加坡国际仲裁中心 SIAC 或上海国际仲裁中心）。',
        '3. **下一步行动**：建议与业务方核对关键时间表后，导出正式 Word 文本提交客户审阅。'
      ].join('\n');

      state.artifacts.unshift({
        id: artId,
        name: docTitle,
        ext: 'md',
        typeGroup: 'doc',
        owner: 'mine',
        source: project ? 'project' : (topic.isMain ? 'main' : 'topic'),
        projectId: project ? project.id : null,
        updatedAt: `今天 ${nowTime}`,
        sharedWith: [],
        content: { markdown: mdBody }
      });

      return {
        text: `已为您生成结构化法律文档「${docTitle}」并自动归档至「资源库」与右侧「交付成果」抽屉，支持在线预览或一键导出到本地：`,
        savedPills: [
          { label: `📄 ${docTitle}`, kind: 'artifact', targetId: artId }
        ]
      };
    }

    // 5. Cross-project A2A check
    if (/跨项目|引用.*项目|华东专利/i.test(text)) {
      if (/华东专利/.test(text)) {
        return {
          text: '⚠️ 已触发律所全局规则「利益冲突隔离墙红线」：\n\n「华东专利侵权案」已启用 Ethical Wall 隔离策略，系统已自动拦截任何跨项目读取与摘要引用请求。'
        };
      }
      const inboxId = 'inb-' + Date.now();
      state.inbox.unshift({
        id: inboxId,
        category: 'a2a',
        title: `跨项目 A2A 读取授权：${text.slice(0, 24)}`,
        projectId: 'proj-xinghai',
        projectName: '星海跨境并购案',
        sourceProject: '星海跨境并购案',
        targetProject: project ? project.name : '当前会话',
        scope: '只读访问脱敏条款与先例摘要',
        createdAt: `今天 ${nowTime}`,
        status: 'pending'
      });
      return {
        text: '该操作涉及跨项目资料读取，已自动发起 A2A 协作授权申请，请您确认授权范围：',
        card: {
          type: 'a2a-auth',
          inboxId,
          sourceProject: '星海跨境并购案',
          targetProject: project ? project.name : '当前会话',
          scope: '只读访问脱敏条款与先例摘要',
          status: 'pending'
        }
      };
    }

    // 6. General helpful legal assistant response
    const mountedInfo = [];
    if (project) mountedInfo.push(`关联项目「${project.name}」`);
    if (attachedContext.skills.length) mountedInfo.push(`挂载技能「${attachedContext.skills.map((s) => s.name).join('、')}」`);
    if (attachedContext.files.length) mountedInfo.push(`已读取本地文件 ${attachedContext.files.length} 份`);

    const prefix = mountedInfo.length ? `已结合 ${mountedInfo.join(' · ')} 完成分析：\n\n` : '';
    const fileSnippet = attachedContext.files.some((f) => f.previewText)
      ? `\n\n📎 本地文件内容摘录已纳入本次审阅上下文（共 ${attachedContext.files.length} 个文件）。`
      : '';

    return {
      text: `${prefix}收到您的指令：「${text}」。\n\n基于当前生效的 ${state.rules.filter((r) => r.enabled).length} 条律所与个人规则，建议按以下三步推进：\n1. **事实与卷宗核验**：确认核心交易文件与最新往来邮件版本一致。\n2. **法律风险拆解**：围绕违约责任、监管前置审批与争议解决条款逐项核查。\n3. **成果沉淀**：您可以直接说「起草一份合规备忘录」、「生成对外邮件红线审批」或「创建明日电话会日程」，我将自动联动对应模块。\n\n💡 提示：如需接入真实大模型对话，可在「设置 → AI 模型」中填写 OpenAI / DeepSeek / 通义千问 / Ollama 接口。${fileSnippet}`
    };
  }

  async function generateReply(state, topic, userText, attachedContext) {
    // If real LLM API is enabled and configured, call via Electron main process
    const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(state.aiConfig?.baseUrl || '');
    if (window.lawrenceAPI && state.aiConfig && state.aiConfig.enabled && state.aiConfig.baseUrl && state.aiConfig.model && (state.aiConfig.apiKey || isLocal)) {
      const history = (state.messagesByTopic[topic.id] || [])
        .slice(-8)
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text || ''
        }));

      const messages = [
        { role: 'system', content: buildSystemPrompt(state, topic, attachedContext) },
        ...history
      ];

      const res = await window.lawrenceAPI.chatWithAI({
        config: state.aiConfig,
        messages
      });

      if (res && res.ok && res.content) {
        return {
          text: res.content,
          viaModel: res.model
        };
      }
      // Fallback transparently if API fails
      const localRes = runLocalWorkflowEngine(state, topic, userText, attachedContext);
      localRes.text = `[大模型接口暂不可用，已自动切换本地引擎：${res?.error || '连接失败'}]\n\n` + localRes.text;
      return localRes;
    }

    return runLocalWorkflowEngine(state, topic, userText, attachedContext);
  }

  function formatNowTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  window.LAWRENCE_ENGINE = {
    generateReply,
    formatNowTime,
    escapeHtml
  };
})();
