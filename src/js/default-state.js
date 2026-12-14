(function () {
  const AVATARS = [
    { id: 'yingshi', name: '颖诗', role: '跨境并购资深数字法助', bg: '#EEF2FF', hair: '#1E293B', coat: '#4338CA', skin: '#FCD5B5' },
    { id: 'emma', name: '艾玛', role: '英文合同审阅专员', bg: '#F0FDF4', hair: '#92400E', coat: '#15803D', skin: '#FDE4CF' },
    { id: 'amara', name: '阿玛拉', role: '合规与监管追踪专员', bg: '#FEF2F2', hair: '#111827', coat: '#991B1B', skin: '#A16245' },
    { id: 'sofia', name: '索菲亚', role: '投融资交易文件专员', bg: '#FFFBEB', hair: '#78350F', coat: '#B45309', skin: '#F5CBA7' },
    { id: 'jiahao', name: '家豪', role: '商事争议解决专员', bg: '#EFF6FF', hair: '#0F172A', coat: '#1D4ED8', skin: '#F6CFAF' },
    { id: 'ethan', name: '伊桑', role: '知识产权尽调专员', bg: '#F5F3FF', hair: '#3F3F46', coat: '#6D28D9', skin: '#FDE2C8' },
    { id: 'jabari', name: '贾巴里', role: '数据跨境合规专员', bg: '#ECFEFF', hair: '#18181B', coat: '#0E7490', skin: '#8D5524' },
    { id: 'marco', name: '马可', role: '资本市场核查专员', bg: '#F8FAFC', hair: '#334155', coat: '#334155', skin: '#F3C6A5' }
  ];

  function renderAvatarSvg(avatar, size = 64) {
    const a = avatar || AVATARS[0];
    if (a.customDataUrl) {
      return `<img src="${a.customDataUrl}" alt="${a.name}" style="width:${size}px;height:${size}px;object-fit:cover;border-radius:50%;" />`;
    }
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
        <rect width="80" height="80" rx="40" fill="${a.bg}" />
        <path d="M16 78 C18 57 30 52 40 52 C50 52 62 57 64 78 Z" fill="${a.coat}" />
        <path d="M35 52 L40 62 L45 52 Z" fill="#FFFFFF" opacity="0.92" />
        <circle cx="40" cy="34" r="15" fill="${a.skin}" />
        <path d="M24 34 C24 19 32 14 40 14 C48 14 56 19 56 34 C53 26 48 23 40 23 C32 23 27 26 24 34 Z" fill="${a.hair}" />
        <circle cx="34.5" cy="35" r="1.8" fill="#172033" />
        <circle cx="45.5" cy="35" r="1.8" fill="#172033" />
        <path d="M35 41.5 Q40 45 45 41.5" stroke="#172033" stroke-width="1.6" fill="none" stroke-linecap="round" />
      </svg>
    `;
  }

  const ROLE_PERMISSION_MATRIX = [
    { module: '对话与旁聊', partner: '全部', lawyer: '全部', paralegal: '全部', admin: '全部' },
    { module: '项目卷宗创建与分享', partner: '全部', lawyer: '个人/共享', paralegal: '仅受邀', admin: '全局审计' },
    { module: '对外邮件/文书审批发送', partner: '可批准发送', lawyer: '可批准发送', paralegal: '仅起草提交', admin: '只读审计' },
    { module: '律所全局规则配置', partner: '只读', lawyer: '只读', paralegal: '只读', admin: '完全管理' },
    { module: '跨项目 A2A 白名单与利益冲突墙', partner: '项目级审批', lawyer: '项目级审批', paralegal: '无权限', admin: '强制策略控制' },
    { module: '律所成员与角色管理', partner: '只读', lawyer: '无权限', paralegal: '无权限', admin: '完全管理' }
  ];

  function getTodayIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createDefaultState() {
    const now = new Date();
    return {
      schemaVersion: 2,
      ui: {
        activeView: 'chat',
        activeTopicId: 'main',
        activeProjectId: null,
        railCollapsed: true,
        subrailCollapsed: false,
        drawerOpen: false,
        drawerTab: 'artifacts',
        dnd: false,
        settingsTab: 'general',
        inboxFilter: 'all',
        projectFilter: 'all',
        projectDetailTab: 'all',
        autoTab: 'once',
        autoStatusFilter: 'all',
        autoSort: 'recent',
        calendarSelectedDate: getTodayIsoDate(),
        calendarStatusFilter: 'all',
        calendarMonth: { year: now.getFullYear(), month: now.getMonth() },
        skillTab: 'personal',
        skillSearch: '',
        artifactOwnerFilter: 'all',
        artifactSourceFilter: 'all',
        artifactTypeFilter: 'all',
        feedMode: 'rich'
      },
      currentUser: {
        id: 'u-lin',
        name: '林致远',
        shortName: '林',
        title: '办案律师',
        role: 'lawyer',
        email: 'lin.zhiyuan@wiselaw.cn',
        team: '跨境并购与投融资部'
      },
      users: [
        { id: 'u-lin', name: '林致远', shortName: '林', title: '办案律师', role: 'lawyer', roleLabel: '办案律师', email: 'lin.zhiyuan@wiselaw.cn', team: '跨境并购部', status: 'active' },
        { id: 'u-admin', name: '陈明哲', shortName: '陈', title: '律所管理员', role: 'admin', roleLabel: '律所管理员', email: 'chen.mingzhe@wiselaw.cn', team: '风险与合规委员会', status: 'active' }
      ],
      digitalHuman: {
        avatarId: 'yingshi',
        customName: '颖诗 · Lawrence',
        customDataUrl: ''
      },
      aiConfig: {
        enabled: false,
        provider: 'deepseek',
        providerName: 'DeepSeek',
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: '',
        model: 'deepseek-chat',
        temperature: 0.3,
        customProviders: []
      },
      projects: [],
      topics: [
        {
          id: 'main',
          title: '主聊天',
          isMain: true,
          pinned: true,
          projectId: null,
          updatedAt: '刚刚'
        }
      ],
      messagesByTopic: {
        main: [
          {
            id: 'm-welcome',
            sender: 'ai',
            time: '刚刚',
            text: '您好！我是您的专属法律数字员工 Lawrence。\n当前为全新空白工作台，您可以直接发送法律问题、上传本地合同文件，或前往左侧「项目卷宗」创建您的第一个案件。如需体验完整示例数据，可在「设置 → 常规与数据」中一键加载演示数据。'
          }
        ]
      },
      inbox: [],
      ideas: [],
      automations: [],
      calendar: [],
      skills: [
        {
          id: 'sk-conflict',
          name: '律所利益冲突与隔离墙合规校验',
          category: 'system',
          sharedOrg: true,
          enabled: true,
          desc: '系统内置合规技能：跨项目引用前强制检查 Ethical Wall 与 A2A 白名单。'
        }
      ],
      artifacts: [],
      feeds: [],
      rules: [
        { id: 'r-g1', scope: 'global', title: '对外发送强制人工审批', enabled: true, content: '所有对外发送的邮件、律师函及合同修订稿必须先进入「待处理」审批流，严禁自动静默发送。' },
        { id: 'r-g2', scope: 'global', title: '利益冲突隔离墙红线', enabled: true, content: '标记为「利益冲突隔离墙」的项目禁止一切跨项目检索、A2A 授权与知识摘要共享。' }
      ],
      connectors: [
        { id: 'conn-mail', name: 'Microsoft Outlook / Exchange', status: 'disconnected', mode: 'read-only', desc: '监听案件相关往来邮件，对外发信须经人工审批。' },
        { id: 'conn-imanage', name: 'iManage 律所卷宗库', status: 'disconnected', mode: 'write-approval', desc: '双向同步项目卷宗文档与版本号。' },
        { id: 'conn-gdrive', name: 'Google Drive / OneDrive', status: 'disconnected', mode: 'read-only', desc: '连接云盘共享数据室（VDR）资料。' },
        { id: 'conn-lexis', name: '威科先行 / LexisNexis 法规库', status: 'disconnected', mode: 'read-only', desc: '实时核验最新法规与判例引用。' }
      ],
      channels: [
        { id: 'ch-desktop', name: 'Lawrence 桌面客户端', status: 'connected', anchor: true, lastSync: '实时在线' },
        { id: 'ch-wecom', name: '企业微信', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-feishu', name: '飞书 Feishu', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-wechat', name: '微信个人号助手', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-whatsapp', name: 'WhatsApp Business', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-teams', name: 'Microsoft Teams', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-slack', name: 'Slack', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-dingtalk', name: '钉钉', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-email', name: '邮件推送网关', status: 'disconnected', anchor: false, lastSync: '未连接' }
      ],
      a2aWhitelist: [],
      feedTopics: [],
      taskLog: [],
      inputsLog: []
    };
  }

  function createDemoState() {
    return {
      schemaVersion: 2,
      ui: {
        activeView: 'chat',
        activeTopicId: 'main',
        activeProjectId: 'proj-xinghai',
        railCollapsed: true,
        subrailCollapsed: false,
        drawerOpen: false,
        drawerTab: 'artifacts',
        dnd: false,
        settingsTab: 'general',
        inboxFilter: 'all',
        projectFilter: 'all',
        projectDetailTab: 'all',
        autoTab: 'once',
        autoStatusFilter: 'all',
        autoSort: 'recent',
        calendarSelectedDate: '2026-12-14',
        calendarStatusFilter: 'all',
        calendarMonth: { year: 2026, month: 11 }, // 0-indexed: 11 = Dec
        skillTab: 'personal',
        skillSearch: '',
        artifactOwnerFilter: 'all',
        artifactSourceFilter: 'all',
        artifactTypeFilter: 'all',
        feedMode: 'rich'
      },
      currentUser: {
        id: 'u-lin',
        name: '林致远',
        shortName: '林',
        title: '办案律师',
        role: 'lawyer', // 'lawyer' | 'admin'
        email: 'lin.zhiyuan@wiselaw.cn',
        team: '跨境并购与投融资部'
      },
      users: [
        { id: 'u-lin', name: '林致远', shortName: '林', title: '办案律师', role: 'lawyer', roleLabel: '办案律师', email: 'lin.zhiyuan@wiselaw.cn', team: '跨境并购部', status: 'active' },
        { id: 'u-admin', name: '陈明哲', shortName: '陈', title: '律所管理员', role: 'admin', roleLabel: '律所管理员', email: 'chen.mingzhe@wiselaw.cn', team: '风险与合规委员会', status: 'active' },
        { id: 'u-zhou', name: '周敬文', shortName: '周', title: '管理合伙人', role: 'lawyer', roleLabel: '合伙人', email: 'zhou.jingwen@wiselaw.cn', team: '投融资业务部', status: 'active' },
        { id: 'u-su', name: '苏婉清', shortName: '苏', title: '资深律师助理', role: 'lawyer', roleLabel: '律师助理', email: 'su.wanqing@wiselaw.cn', team: '跨境并购部', status: 'active' }
      ],
      digitalHuman: {
        avatarId: 'yingshi',
        customName: '颖诗 · Lawrence',
        customDataUrl: ''
      },
      aiConfig: {
        enabled: false,
        provider: 'deepseek',
        providerName: 'DeepSeek',
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: '',
        model: 'deepseek-chat',
        temperature: 0.3,
        customProviders: []
      },
      projects: [
        {
          id: 'proj-xinghai',
          name: '星海跨境并购案',
          client: '星海科技集团',
          ownership: 'shared',
          ethicalWall: false,
          localFolder: '',
          updatedAt: '今天 10:25',
          summary: '买方代表律师，正在推进 SPA 第三轮修订与新加坡交割先决条件核查。',
          members: [
            { name: '林致远', email: 'lin.zhiyuan@wiselaw.cn', perm: '可编辑', owner: true },
            { name: '周敬文', email: 'zhou.jingwen@wiselaw.cn', perm: '可编辑', owner: false },
            { name: '苏婉清', email: 'su.wanqing@wiselaw.cn', perm: '可读', owner: false }
          ],
          connectors: ['Outlook 企业邮箱（只读）', 'iManage 卷宗库'],
          files: [
            { id: 'pf-1', name: 'SPA_v3_买方修订稿.docx', size: '482 KB', updatedAt: '今天 09:40', shared: true },
            { id: 'pf-2', name: '新加坡交割先决条件清单.xlsx', size: '126 KB', updatedAt: '昨天 18:10', shared: false }
          ],
          skills: ['sk-spa', 'sk-dd']
        },
        {
          id: 'proj-zhisuan',
          name: '智算 A 轮融资',
          client: '智算云科技',
          ownership: 'shared_with_me',
          sharedBy: '周合伙人',
          ethicalWall: false,
          localFolder: '',
          updatedAt: '昨天 17:30',
          summary: '领投方股权融资交易文件审阅，重点核查反稀释条款与领售权触发条件。',
          members: [
            { name: '周敬文', email: 'zhou.jingwen@wiselaw.cn', perm: '可编辑', owner: true },
            { name: '林致远', email: 'lin.zhiyuan@wiselaw.cn', perm: '可编辑', owner: false }
          ],
          connectors: ['企业微信项目群'],
          files: [
            { id: 'pf-3', name: 'SHA_A轮股东协议批注.docx', size: '310 KB', updatedAt: '昨天 16:05', shared: true }
          ],
          skills: ['sk-spa']
        },
        {
          id: 'proj-gaoxin',
          name: '高新生物股权激励',
          client: '高新生物医药',
          ownership: 'personal',
          ethicalWall: false,
          localFolder: '',
          updatedAt: '12 月 11 日',
          summary: '境内外联动 ESOP 方案设计与行权税务合规备忘录。',
          members: [
            { name: '林致远', email: 'lin.zhiyuan@wiselaw.cn', perm: '可编辑', owner: true }
          ],
          connectors: [],
          files: [
            { id: 'pf-4', name: 'ESOP_激励计划草案.md', size: '44 KB', updatedAt: '12 月 11 日', shared: false }
          ],
          skills: ['sk-memo']
        },
        {
          id: 'proj-huadong',
          name: '华东专利侵权案',
          client: '华东精密制造',
          ownership: 'personal',
          ethicalWall: true,
          localFolder: '',
          updatedAt: '12 月 09 日',
          summary: '已开启利益冲突隔离墙（Ethical Wall），禁止任何跨项目 A2A 读取与知识共享。',
          members: [
            { name: '林致远', email: 'lin.zhiyuan@wiselaw.cn', perm: '可编辑', owner: true }
          ],
          connectors: [],
          files: [
            { id: 'pf-5', name: '侵权比对分析报告_绝密.pdf', size: '1.8 MB', updatedAt: '12 月 09 日', shared: false }
          ],
          skills: []
        }
      ],
      topics: [
        {
          id: 'main',
          title: '主聊天',
          isMain: true,
          pinned: true,
          projectId: null,
          updatedAt: '刚刚'
        },
        {
          id: 'topic-xinghai-spa',
          title: '星海 SPA 赔偿上限谈判',
          isMain: false,
          pinned: true,
          projectId: 'proj-xinghai',
          updatedAt: '10:25'
        },
        {
          id: 'topic-outbound',
          title: '盛华医疗出海合规咨询',
          isMain: false,
          pinned: false,
          projectId: null,
          updatedAt: '昨天'
        }
      ],
      messagesByTopic: {
        main: [
          {
            id: 'm-1',
            sender: 'ai',
            time: '09:30',
            text: '早上好，林律师。我已同步您的本地卷宗与今日议程，以下是需要您确认的关键事项：'
          },
          {
            id: 'm-2',
            sender: 'ai',
            time: '09:32',
            text: '我已完成「星海跨境并购案」SPA 第三轮买方修订，并起草了致对方律师的回复邮件（含 3 处核心赔偿条款红线修订）。发送前需要您审阅并批准：',
            card: {
              type: 'mandate',
              inboxId: 'inb-1',
              title: '待审阅对外邮件：Re: Project StarSea — SPA v3 Buyer Markup',
              recipient: 'counsel@targetlaw.sg (抄送: zhou.jingwen@wiselaw.cn)',
              summary: '包含第 8.2 条赔偿上限（20% → 15%）、第 8.4 条起赔额及第 11.1 条交割前违约救济修订。',
              status: 'pending'
            }
          },
          {
            id: 'm-3',
            sender: 'ai',
            time: '09:45',
            text: '检测到您最近 3 天持续跟进「盛华医疗东南亚出海合规」事项，是否将其升级为独立项目卷宗，自动归集相关对话与文件？',
            card: {
              type: 'promote',
              id: 'card-promote-1',
              projectName: '盛华医疗出海合规',
              client: '盛华医疗器械',
              status: 'pending'
            }
          },
          {
            id: 'm-4',
            sender: 'ai',
            time: '10:02',
            text: '「智算 A 轮融资」项目中的数字助理请求跨项目读取「星海跨境并购案」的《新加坡监管审批时间表》作为先例参考。该操作需经您授权：',
            card: {
              type: 'a2a-auth',
              inboxId: 'inb-2',
              sourceProject: '星海跨境并购案',
              targetProject: '智算 A 轮融资',
              scope: '仅读取《新加坡监管审批时间表》摘要（脱敏）',
              status: 'pending'
            }
          },
          {
            id: 'm-5',
            sender: 'ai',
            time: '10:15',
            text: '另外，您刚才的条款审阅已沉淀为结构化成果，可随时点击查看：',
            savedPills: [
              { label: '📄 SPA_v3_红线批注稿.docx', kind: 'artifact', targetId: 'art-1' },
              { label: '📅 星海买方电话会（明日 14:00）', kind: 'calendar', targetId: 'cal-1' }
            ]
          }
        ],
        'topic-xinghai-spa': [
          {
            id: 'm-xh-1',
            sender: 'user',
            time: '10:18',
            text: '帮我把 SPA 第 8.2 条赔偿上限从交易对价 20% 压到 15%，并明确税务与知识产权基本保证不受一般赔偿上限约束。'
          },
          {
            id: 'm-xh-2',
            sender: 'ai',
            time: '10:19',
            text: '已按「星海跨境并购案」买方立场完成第 8.2 条修订，并同步生成了红线对比与对外说明邮件草稿。',
            card: {
              type: 'mandate',
              inboxId: 'inb-1',
              title: 'SPA 第 8.2 / 8.4 / 11.1 条红线修订与邮件审批',
              recipient: 'counsel@targetlaw.sg',
              summary: '已纳入买方核心底线，可点击审阅完整对比或直接导出 Word。',
              status: 'pending'
            }
          }
        ],
        'topic-outbound': [
          {
            id: 'm-ob-1',
            sender: 'user',
            time: '昨天 16:40',
            text: '盛华医疗准备在新加坡和印尼设点，先帮我列一个医疗器械注册与数据合规的初步核查清单。'
          },
          {
            id: 'm-ob-2',
            sender: 'ai',
            time: '昨天 16:41',
            text: '已为您梳理新加坡 HSA 医疗器械分类注册与印尼 BPOM/PDP 法案核心合规节点：\n1. 新加坡：需先通过 HSA MEDICS 确认 Class A–D 风险等级，委任当地持牌授权代表（Local Registrant）。\n2. 印尼：须向卫生部申请 NIE 医疗器械流通许可，并对照《个人数据保护法》(UU PDP) 完成跨境传输评估。\n\n如需定期追踪两国法规变动，可以开启每周监控任务：',
            card: {
              type: 'recurring',
              id: 'card-rec-1',
              title: '每周一 09:00 追踪新加坡 HSA 与印尼医疗法规更新',
              cron: '每周一 09:00',
              status: 'pending'
            }
          }
        ]
      },
      inbox: [
        {
          id: 'inb-1',
          category: 'mandate',
          title: '对外邮件审批：Re: Project StarSea — SPA v3 Buyer Markup',
          projectId: 'proj-xinghai',
          projectName: '星海跨境并购案',
          recipient: 'counsel@targetlaw.sg',
          cc: 'zhou.jingwen@wiselaw.cn',
          createdAt: '今天 09:32',
          status: 'pending',
          emailPreview: 'Dear Counsel,\n\nPlease find attached the Buyer\'s revised markup of the Share Purchase Agreement (v3). We have narrowed the general indemnity cap in Section 8.2 to 15% of the Purchase Price while carving out Fundamental Warranties and Tax Indemnities, aligned the basket structure in Section 8.4 as a tipping basket, and clarified pre-closing breach remedies under Section 11.1.\n\nBest regards,\nZhiyuan Lin | WiseLaw',
          clauses: [
            {
              heading: 'Section 8.2 — Aggregate Liability Cap（总体赔偿上限）',
              html: 'The Seller\'s aggregate liability for all General Warranty Claims shall not exceed <span class="diff-del">twenty percent (20%)</span> <span class="diff-ins">fifteen percent (15%)</span> of the Purchase Price, <span class="diff-ins">provided that Fundamental Warranties, Intellectual Property Core Warranties, and Tax Indemnities shall be carved out from such Cap and capped at 100% of the Purchase Price</span>.'
            },
            {
              heading: 'Section 8.4 — De Minimis & Basket（免赔额与起赔门槛）',
              html: 'No claim shall be brought unless the aggregate amount exceeds USD 500,000, in which event Seller shall be liable for <span class="diff-del">the excess above USD 500,000 only (deductible)</span> <span class="diff-ins">the entire amount from dollar one (tipping basket)</span>.'
            },
            {
              heading: 'Section 11.1 — Pre-Closing Termination & Remedies（交割前违约救济）',
              html: 'In the event of a Material Adverse Effect prior to Closing, Buyer may terminate this Agreement <span class="diff-ins">without penalty and claim documented out-of-pocket transaction expenses up to USD 300,000</span>.'
            }
          ]
        },
        {
          id: 'inb-2',
          category: 'a2a',
          title: '跨项目 A2A 读取授权：智算 A 轮融资 → 星海跨境并购案',
          projectId: 'proj-xinghai',
          projectName: '星海跨境并购案',
          sourceProject: '星海跨境并购案',
          targetProject: '智算 A 轮融资',
          scope: '只读访问《新加坡监管审批时间表》脱敏摘要',
          createdAt: '今天 10:02',
          status: 'pending'
        },
        {
          id: 'inb-3',
          category: 'unfiled',
          title: '待归档语音备忘：客户电话纪要（关于交割账户监管行变更）',
          projectId: null,
          projectName: '未归档',
          transcript: '刚才星海 CFO 来电确认，交割共管账户希望从原定银行切换为星展银行新加坡分行，要求我们在周四前更新 Escrow Agreement 附件一。',
          createdAt: '今天 10:12',
          status: 'pending'
        }
      ],
      ideas: [
        {
          id: 'idea-1',
          title: '自动核对 SPA v3 与交割先决条件清单的条款编号一致性',
          detail: '检测到第 8.2 条新增除外条款后，CP 清单第 14 项引用编号可能需要同步更新。',
          projectId: 'proj-xinghai',
          status: 'active'
        },
        {
          id: 'idea-2',
          title: '为「智算 A 轮融资」生成投资人反稀释条款敏感性测算表（Excel）',
          detail: '对比完全棘轮与广义加权平均在下一轮折价融资下的股权稀释差异。',
          projectId: 'proj-zhisuan',
          status: 'active'
        },
        {
          id: 'idea-3',
          title: '汇总本周新加坡 MAS 与中国证监会境外上市备案新规简报',
          detail: '一键生成 1 页合伙人晨会摘要并同步至主聊天。',
          projectId: null,
          status: 'active'
        }
      ],
      automations: [
        {
          id: 'auto-1',
          type: 'once',
          title: '比对星海 SPA v2 与 v3 全文差异并生成红线审阅表',
          projectId: 'proj-xinghai',
          status: 'running',
          schedule: '单次执行',
          lastRun: '今天 09:35',
          createdAt: '2026-12-13'
        },
        {
          id: 'auto-2',
          type: 'once',
          title: '起草高新生物 ESOP 境内员工行权税务提示函',
          projectId: 'proj-gaoxin',
          status: 'done',
          schedule: '单次执行',
          lastRun: '昨天 15:20',
          createdAt: '2026-12-11'
        },
        {
          id: 'auto-3',
          type: 'recurring',
          title: '每日 08:30 扫描星海并购案对方律师新邮件并提炼待办',
          projectId: 'proj-xinghai',
          status: 'running',
          schedule: '每个工作日 08:30',
          lastRun: '今天 08:30',
          createdAt: '2026-12-01'
        },
        {
          id: 'auto-4',
          type: 'recurring',
          title: '每周五 17:00 自动汇总所有在办项目的周报与风险台账',
          projectId: null,
          status: 'paused',
          schedule: '每周五 17:00',
          lastRun: '12 月 11 日 17:00',
          createdAt: '2026-11-20'
        }
      ],
      calendar: [
        {
          id: 'cal-1',
          title: '星海跨境并购案 — 买方 SPA 条款电话会',
          date: '2026-12-14',
          time: '14:00 - 15:30',
          projectId: 'proj-xinghai',
          location: 'Zoom / 新加坡律所会议室',
          done: false
        },
        {
          id: 'cal-2',
          title: '智算 A 轮融资 — 股东协议终稿签署截止',
          date: '2026-12-16',
          time: '18:00',
          projectId: 'proj-zhisuan',
          location: '线上签章平台',
          done: false
        },
        {
          id: 'cal-3',
          title: '高新生物股权激励方案客户汇报',
          date: '2026-12-14',
          time: '10:00 - 11:00',
          projectId: 'proj-gaoxin',
          location: '腾讯会议',
          done: true
        },
        {
          id: 'cal-4',
          title: '华东专利侵权案 — 证据交换截止日',
          date: '2026-12-21',
          time: '17:00',
          projectId: 'proj-huadong',
          location: '上海知识产权法院',
          done: false
        }
      ],
      skills: [
        {
          id: 'sk-spa',
          name: '跨境并购 SPA 条款红线审阅',
          category: 'personal',
          sharedOrg: true,
          enabled: true,
          desc: '按买方/卖方立场自动识别赔偿上限、起赔门槛、MAC 与交割先决条件风险，并输出 Word 红线修订建议。'
        },
        {
          id: 'sk-dd',
          name: '法律尽职调查清单与问题矩阵',
          category: 'org',
          sharedOrg: true,
          enabled: true,
          desc: '基于目标公司行业自动生成红黄绿三级风险矩阵（Excel 格式）。'
        },
        {
          id: 'sk-memo',
          name: '监管合规法律备忘录起草',
          category: 'personal',
          sharedOrg: false,
          enabled: true,
          desc: '遵循 IRAC 结构输出中英双语合规备忘录，自动附带法规依据引用。'
        },
        {
          id: 'sk-conflict',
          name: '律所利益冲突与隔离墙合规校验',
          category: 'system',
          sharedOrg: true,
          enabled: true,
          desc: '系统内置合规技能：跨项目引用前强制检查 Ethical Wall 与 A2A 白名单。'
        }
      ],
      artifacts: [
        {
          id: 'art-1',
          name: 'SPA_v3_买方红线批注稿.docx',
          ext: 'docx',
          typeGroup: 'doc',
          owner: 'mine',
          source: 'project',
          projectId: 'proj-xinghai',
          updatedAt: '今天 09:32',
          sharedWith: ['周敬文（可编辑）', '苏婉清（可读）'],
          content: {
            clauses: [
              'Section 8.2: The Seller\'s aggregate liability shall not exceed [del:20%][ins:15%] of the Purchase Price, excluding Fundamental Warranties and Tax Indemnities.',
              'Section 8.4: Tipping basket set at USD 500,000 from dollar one.',
              'Section 11.1: Buyer termination right upon Material Adverse Effect with expense reimbursement cap of USD 300,000.'
            ]
          }
        },
        {
          id: 'art-2',
          name: '星海并购_交割先决条件核查表.xlsx',
          ext: 'xlsx',
          typeGroup: 'sheet',
          owner: 'mine',
          source: 'project',
          projectId: 'proj-xinghai',
          updatedAt: '昨天 18:10',
          sharedWith: ['周敬文（可编辑）'],
          content: {
            sheets: [
              {
                name: 'CP 核查总表',
                headers: ['编号', '先决条件事项', '责任方', '状态', '风险等级'],
                rows: [
                  ['CP-01', '新加坡竞争与消费者委员会（CCCS）咨询确认', '买方律师', '进行中', '中'],
                  ['CP-02', '核心知识产权权属无负担证明', '卖方律师', '待补充', '高'],
                  ['CP-03', '星展银行共管账户协议签署', '双方财务', '待更新', '中'],
                  ['CP-04', '关键高管留任协议签署', '目标公司', '已完成', '低']
                ]
              },
              {
                name: '时间轴',
                headers: ['里程碑', '目标日期', '负责人'],
                rows: [
                  ['SPA 终稿锁定', '2026-12-16', '林致远'],
                  ['交割日 (Closing)', '2026-12-30', '周敬文']
                ]
              }
            ]
          }
        },
        {
          id: 'art-3',
          name: '智算A轮_核心条款谈判汇报.pptx',
          ext: 'pptx',
          typeGroup: 'doc',
          owner: 'shared',
          source: 'project',
          projectId: 'proj-zhisuan',
          updatedAt: '昨天 16:40',
          sharedWith: ['林致远（可编辑）'],
          content: {
            slides: [
              { title: '智算云科技 A 轮融资交易结构概览', bullets: ['投前估值：RMB 4.2 亿元', '领投方占比：18.5%', '交割预计：2026 年 12 月下旬'] },
              { title: '三大核心谈判焦点与底线建议', bullets: ['反稀释条款：坚持广义加权平均', '回购权触发：延长至交割后 5 年', '领售权：需经董事会 2/3 及主要创始股东同意'] }
            ]
          }
        },
        {
          id: 'art-4',
          name: '境外架构税务合规法律意见书.pdf',
          ext: 'pdf',
          typeGroup: 'doc',
          owner: 'mine',
          source: 'main',
          projectId: 'proj-gaoxin',
          updatedAt: '12 月 11 日',
          sharedWith: [],
          content: {
            heading: '关于高新生物医药境外员工股权激励计划的法律意见书',
            body: '本所接受高新生物医药股份有限公司委托，就其拟实施的 2026 年度境外持股平台股权激励计划涉及的 7 号文外汇登记、个人所得税代扣代缴义务及离职回购机制出具本正式法律意见。经核查，激励对象通过境内合伙企业间接持股方案符合现行监管口径，建议在授予前完成相关备案手续。'
          }
        },
        {
          id: 'art-5',
          name: '盛华医疗东南亚出海合规清单.md',
          ext: 'md',
          typeGroup: 'doc',
          owner: 'mine',
          source: 'topic',
          projectId: null,
          updatedAt: '昨天 16:45',
          sharedWith: [],
          content: {
            markdown: '# 盛华医疗东南亚出海合规清单\n\n## 一、新加坡 HSA 注册\n- 确认医疗器械风险分类（Class A–D）\n- 指定新加坡持牌授权代表（Local Registrant）\n- 提交 GDPMDS 质量体系证明\n\n## 二、印尼 BPOM 与数据合规\n- 申请卫生部 NIE 医疗器械流通许可\n- 依据印尼 UU PDP 完成跨境个人数据评估与标准合同签署'
          }
        },
        {
          id: 'art-6',
          name: '东南亚数据跨境法规对比视图.html',
          ext: 'html',
          typeGroup: 'web',
          owner: 'mine',
          source: 'main',
          projectId: null,
          updatedAt: '12 月 10 日',
          sharedWith: [],
          content: {
            html: '<div style="padding:16px;font-family:sans-serif"><h3 style="color:#4338CA;margin-bottom:8px">新加坡 PDPA vs 印尼 UU PDP 跨境传输对比</h3><p style="font-size:13px;color:#475569">新加坡采取相当保护标准（Comparable Protection），支持 ASEAN MCCs；印尼要求数据控制者验证接收国同等保护水平，否则需取得数据主体明示同意。</p></div>'
          }
        }
      ],
      feeds: [
        {
          id: 'feed-1',
          tag: '跨境并购',
          title: '2026 Q4 亚太区跨境 M&A 赔偿上限市场基准报告',
          time: '今天 08:00',
          summary: '中大型科技并购交易中，一般保证赔偿上限中位数已由 20% 下降至 15%，W&I 保险使用率提升至 46%。',
          liked: false,
          bookmarked: true,
          bars: [
            { label: '赔偿上限 ≤ 15%', value: 62 },
            { label: '赔偿上限 16%–20%', value: 28 },
            { label: '赔偿上限 > 20%', value: 10 }
          ]
        },
        {
          id: 'feed-2',
          tag: '数据合规',
          title: '新加坡 PDPC 发布生成式 AI 个人数据治理更新指南',
          time: '昨天 19:20',
          summary: '明确企业部署本地/云端 AI 法律助手时，应落实数据最小化、脱敏审计与项目隔离机制。',
          liked: true,
          bookmarked: false,
          bars: [
            { label: '要求脱敏审计', value: 88 },
            { label: '要求本地/专有部署', value: 74 }
          ]
        },
        {
          id: 'feed-3',
          tag: '资本市场',
          title: '境内企业境外上市备案提速：12 月新增 14 家科技与医药企业获批',
          time: '12 月 12 日',
          summary: '审核重点集中在股权激励核查、核心数据出境安全评估及历史沿革合规性。',
          liked: false,
          bookmarked: false,
          bars: [
            { label: '科技与 AI', value: 57 },
            { label: '生物医药', value: 29 },
            { label: '先进制造', value: 14 }
          ]
        }
      ],
      rules: [
        { id: 'r-g1', scope: 'global', title: '对外发送强制人工审批', enabled: true, content: '所有对外发送的邮件、律师函及合同修订稿必须先进入「待处理」审批流，严禁自动静默发送。' },
        { id: 'r-g2', scope: 'global', title: '利益冲突隔离墙红线', enabled: true, content: '标记为「利益冲突隔离墙」的项目禁止一切跨项目检索、A2A 授权与知识摘要共享。' },
        { id: 'r-p1', scope: 'personal', title: '买方合同审阅输出风格', enabled: true, content: '优先使用红线对比列出核心商务风险，条款引用使用衬线体并注明具体节号。' },
        { id: 'r-p2', scope: 'personal', title: '中英双语术语一致性', enabled: true, content: '涉外并购文书中首次出现专有名词需保留英文定义（如 Material Adverse Effect）。' }
      ],
      connectors: [
        { id: 'conn-mail', name: 'Microsoft Outlook / Exchange', status: 'connected', mode: 'read-only', desc: '监听案件相关往来邮件，对外发信须经人工审批。' },
        { id: 'conn-imanage', name: 'iManage 律所卷宗库', status: 'connected', mode: 'write-approval', desc: '双向同步项目卷宗文档与版本号。' },
        { id: 'conn-gdrive', name: 'Google Drive / OneDrive', status: 'disconnected', mode: 'read-only', desc: '连接云盘共享数据室（VDR）资料。' },
        { id: 'conn-lexis', name: '威科先行 / LexisNexis 法规库', status: 'connected', mode: 'read-only', desc: '实时核验最新法规与判例引用。' }
      ],
      channels: [
        { id: 'ch-desktop', name: 'Lawrence 桌面客户端', status: 'connected', anchor: true, lastSync: '实时在线' },
        { id: 'ch-wecom', name: '企业微信', status: 'connected', anchor: false, lastSync: '2 分钟前' },
        { id: 'ch-feishu', name: '飞书 Feishu', status: 'connected', anchor: false, lastSync: '10 分钟前' },
        { id: 'ch-wechat', name: '微信个人号助手', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-whatsapp', name: 'WhatsApp Business', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-teams', name: 'Microsoft Teams', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-slack', name: 'Slack', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-dingtalk', name: '钉钉', status: 'disconnected', anchor: false, lastSync: '未连接' },
        { id: 'ch-email', name: '邮件推送网关', status: 'connected', anchor: false, lastSync: '今天 08:30' }
      ],
      a2aWhitelist: [
        { id: 'wl-1', sourceProjectId: 'proj-xinghai', targetProjectId: 'proj-gaoxin', scope: '允许读取通用模板结构（脱敏）', active: true }
      ],
      feedTopics: [
        { id: 'ft-1', name: '跨境并购条款市场基准', prompt: '每周追踪亚太区 M&A 赔偿上限、交割机制与 W&I 保险趋势', schedule: '每日 08:00' },
        { id: 'ft-2', name: '东南亚数据与医疗监管', prompt: '关注新加坡 HSA/PDPC 与印尼 BPOM/PDP 法规动态', schedule: '每周一 09:00' }
      ],
      taskLog: [
        { id: 'tl-1', title: 'SPA v3 条款差异分析与红线生成', status: 'delivered', time: '今天 09:32', topicId: 'main' },
        { id: 'tl-2', title: '星海并购案邮箱新件扫描', status: 'running', time: '今天 10:20', topicId: 'topic-xinghai-spa' },
        { id: 'tl-3', title: '高新生物 ESOP 税务意见书排版', status: 'delivered', time: '12 月 11 日', topicId: 'main' }
      ],
      inputsLog: [
        { id: 'inp-1', name: 'SPA_v2_卖方反馈稿.docx', size: '465 KB', time: '今天 09:10', topicId: 'main', path: '' },
        { id: 'inp-2', name: '星海财务交割假设表.xlsx', size: '188 KB', time: '昨天 17:50', topicId: 'topic-xinghai-spa', path: '' }
      ]
    };
  }

  window.LAWRENCE_CONSTANTS = {
    AVATARS,
    ROLE_PERMISSION_MATRIX,
    renderAvatarSvg,
    createDefaultState,
    createDemoState
  };
})();
