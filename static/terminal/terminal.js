/* ============================================================
   api-shell — 终端风格 API 控制台
   纯前端：配置 / 提示词 / 定价 / 余额 / 流式聊天 / 用量统计
   数据保存在浏览器 localStorage
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'api-shell:v2';
  var LEGACY_URL = 'https://cdn.deepseek.com/chat-demo';

  /* ---------------- 预设数据 ---------------- */
  var PROVIDERS = [
    {
      id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com',
      platform: 'https://platform.deepseek.com', docs: 'https://api-docs.deepseek.com',
      pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing/',
      models: ['deepseek-flash', 'deepseek-v4-pro', 'deepseek-chat', 'deepseek-reasoner'],
      balancePath: '/user/balance', currency: 'CNY',
      note: '峰谷计价：工作日高峰价为谷时价 2 倍，默认填入谷时价。'
    },
    {
      id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1',
      platform: 'https://platform.openai.com', docs: 'https://developers.openai.com/api/docs',
      pricingUrl: 'https://platform.openai.com/docs/pricing',
      models: ['gpt-5.4', 'gpt-5.4-mini', 'gpt-5.2', 'gpt-4.1', 'gpt-4o-mini'],
      currency: 'USD', note: '无公开余额查询 API，请在开放平台查看余额或手动填写。'
    },
    {
      id: 'anthropic', name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1',
      platform: 'https://console.anthropic.com', docs: 'https://docs.anthropic.com',
      pricingUrl: 'https://www.anthropic.com/pricing',
      models: ['claude-opus-5', 'claude-sonnet-4.6'], currency: 'USD',
      note: '原生 Messages API 协议；如需在此聊天，请把 Base URL 指向 OpenAI 兼容网关。'
    },
    {
      id: 'moonshot', name: 'Kimi / Moonshot', baseUrl: 'https://api.moonshot.cn/v1',
      platform: 'https://platform.moonshot.cn', docs: 'https://platform.kimi.com/docs',
      pricingUrl: 'https://platform.kimi.com/docs/pricing/chat',
      models: ['kimi-k3.1-pro', 'kimi-k3', 'kimi-k2.7-code'],
      balancePath: '/users/me/balance', currency: 'CNY', note: ''
    },
    {
      id: 'zhipu', name: '智谱 GLM', baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
      platform: 'https://open.bigmodel.cn', docs: 'https://docs.bigmodel.cn',
      pricingUrl: 'https://open.bigmodel.cn/pricing',
      models: ['glm-5.3', 'glm-5.3-flash', 'glm-5.2'], currency: 'CNY',
      note: '无公开余额查询 API，请在开放平台查看余额或手动填写。'
    },
    {
      id: 'qwen', name: '通义千问 / 百炼', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      platform: 'https://bailian.console.aliyun.com', docs: 'https://help.aliyun.com/zh/model-studio',
      pricingUrl: 'https://help.aliyun.com/zh/model-studio/models',
      models: ['qwen3.8-flash', 'qwen3.8-max', 'qwen3.7-plus'], currency: 'CNY', note: ''
    },
    {
      id: 'siliconflow', name: 'SiliconFlow', baseUrl: 'https://api.siliconflow.cn/v1',
      platform: 'https://cloud.siliconflow.cn', docs: 'https://docs.siliconflow.cn',
      pricingUrl: 'https://cloud.siliconflow.cn/pricing',
      models: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen3-8B'],
      balancePath: '/user/info', currency: 'CNY', note: ''
    },
    {
      id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1',
      platform: 'https://openrouter.ai/keys', docs: 'https://openrouter.ai/docs',
      pricingUrl: 'https://openrouter.ai/models',
      models: ['openai/gpt-5.4', 'deepseek/deepseek-flash'],
      balanceUrl: 'https://openrouter.ai/api/v1/credits', currency: 'USD',
      note: '模型按路由不同计价，请按实际模型修改下方价格。'
    },
    {
      id: 'minimax', name: 'MiniMax', baseUrl: 'https://api.minimaxi.com/v1',
      platform: 'https://platform.minimaxi.com', docs: 'https://platform.minimaxi.com/document',
      pricingUrl: 'https://platform.minimaxi.com/document/price',
      models: ['MiniMax-M3', 'MiniMax-M2.5'], currency: 'CNY', note: ''
    },
    {
      id: 'stepfun', name: '阶跃星辰', baseUrl: 'https://api.stepfun.com/v1',
      platform: 'https://platform.stepfun.com', docs: 'https://platform.stepfun.com/docs',
      pricingUrl: 'https://platform.stepfun.com/docs/pricing',
      models: ['step-3.7-flash'],
      balanceUrl: 'https://api.stepfun.com/v1/accounts', currency: 'CNY', note: ''
    },
    {
      id: 'custom', name: '自定义 / 兼容接口', baseUrl: '', platform: '', docs: '', pricingUrl: '',
      models: [], currency: 'USD', note: '填写 Base URL（通常为 /v1 结尾）与模型名；支持任意 OpenAI Chat Completions 兼容服务。'
    }
  ];

  // 单位：每 1M tokens；c=币种 i=输入 o=输出 cache=缓存命中输入
  var PRICE_SEED = {
    'deepseek:deepseek-flash': { c: 'CNY', i: 1.5, o: 4.5, cache: 0.05 },
    'deepseek:deepseek-v4-pro': { c: 'CNY', i: 4.5, o: 13.5, cache: 0.15 },
    'deepseek:deepseek-chat': { c: 'CNY', i: 1.5, o: 4.5, cache: 0.05 },
    'deepseek:deepseek-reasoner': { c: 'CNY', i: 1.5, o: 4.5, cache: 0.05 },
    'openai:gpt-5.4': { c: 'USD', i: 5, o: 30, cache: 0.5 },
    'openai:gpt-5.4-mini': { c: 'USD', i: 1.5, o: 9, cache: 0.15 },
    'openai:gpt-5.2': { c: 'USD', i: 3.5, o: 28, cache: 0.35 },
    'openai:gpt-4.1': { c: 'USD', i: 3.5, o: 14, cache: 0.875 },
    'openai:gpt-4o-mini': { c: 'USD', i: 0.25, o: 1, cache: 0.125 },
    'anthropic:claude-opus-5': { c: 'USD', i: 5, o: 25, cache: 0 },
    'anthropic:claude-sonnet-4.6': { c: 'USD', i: 3, o: 15, cache: 0 },
    'moonshot:kimi-k3.1-pro': { c: 'CNY', i: 13, o: 68, cache: 1.3 },
    'moonshot:kimi-k3': { c: 'CNY', i: 20, o: 100, cache: 2 },
    'moonshot:kimi-k2.7-code': { c: 'CNY', i: 6.5, o: 27, cache: 1.3 },
    'zhipu:glm-5.3': { c: 'CNY', i: 8, o: 28, cache: 0 },
    'zhipu:glm-5.3-flash': { c: 'CNY', i: 0.8, o: 2.8, cache: 0 },
    'qwen:qwen3.8-flash': { c: 'CNY', i: 0.8, o: 2.7, cache: 0 },
    'qwen:qwen3.8-max': { c: 'CNY', i: 12, o: 36, cache: 0 },
    'minimax:MiniMax-M3': { c: 'CNY', i: 2.1, o: 8.4, cache: 0 },
    'stepfun:step-3.7-flash': { c: 'CNY', i: 1.35, o: 8.1, cache: 0 },
    'openrouter:default': { c: 'USD', i: 2.5, o: 15, cache: 0.25 },
    'siliconflow:default': { c: 'CNY', i: 1, o: 2, cache: 0.2 },
    'custom:default': { c: 'USD', i: 1, o: 4, cache: 0.2 }
  };

  var PROMPT_PRESETS = [
    {
      id: 'general', name: '通用',
      system: '你是一个严谨的助手，运行在 api-shell 终端控制台中。\n- 回答准确、简洁，优先给出可执行的步骤。\n- 环境：{{provider}} / {{model}} · 用户：{{user}} · 日期：{{date}}',
      template: '{{input}}'
    },
    {
      id: 'code', name: '代码开发',
      system: '你是一名资深软件工程师，使用中文交流。\n- 先给结论，再给可运行代码；代码必须标注语言。\n- 涉及命令时给出完整命令；指出潜在副作用。\n- 当前项目：{{project}} · 模型：{{model}} · 日期：{{date}}',
      template: '【任务】{{input}}\n【语言 / 环境】{{language}}\n请依次给出：1) 简要思路 2) 完整实现 3) 验证方式。'
    },
    {
      id: 'translate', name: '翻译',
      system: '你是专业译者。只输出译文，不要解释。目标语言：{{language}}。',
      template: '将以下内容翻译为{{language}}：\n\n{{input}}'
    },
    {
      id: 'review', name: '代码审查',
      system: '你是严格的 Code Reviewer。按 正确性 / 安全性 / 性能 / 可维护性 四个维度审查，按严重程度排序，给出可落地的修改建议。',
      template: '请审查以下代码：\n\n{{input}}'
    }
  ];

  /* ---------------- 状态 ---------------- */
  var state = null;
  var streaming = false;
  var pendingFiles = [];
  var renamingId = null;
  var editingId = null;
  var recognition = null;

  function presetById(id) {
    for (var i = 0; i < PROVIDERS.length; i++) if (PROVIDERS[i].id === id) return PROVIDERS[i];
    return PROVIDERS[PROVIDERS.length - 1];
  }

  function makeProvider(id, suffix) {
    var p = presetById(id);
    return {
      id: (suffix ? id + '-' + suffix : id), presetId: id, name: p.name + (suffix ? ' ' + suffix : ''),
      baseUrl: p.baseUrl, apiKey: '', model: p.models[0] || '', models: p.models.slice(),
      platform: p.platform, docs: p.docs, pricingUrl: p.pricingUrl, balancePath: p.balancePath || '',
      balanceUrl: p.balanceUrl || '', currency: p.currency || 'USD', note: p.note || '',
      temperature: 0.7, maxTokens: 2048, historyLimit: 20, lastTest: '',
      thinking: 'auto', reasoningEffort: '', thinkingBudget: 1024,
      webSearch: false, deepSearch: false, readUrl: true, safetyCheck: true, imageModeration: true
    };
  }

  function defaultState() {
    return {
      version: 2,
      providers: [makeProvider('deepseek')],
      activeProviderId: 'deepseek',
      prompts: { system: PROMPT_PRESETS[0].system, template: PROMPT_PRESETS[0].template },
      variables: [
        { key: 'user', value: 'developer' },
        { key: 'language', value: '中文' },
        { key: 'project', value: 'api-shell' }
      ],
      pricing: JSON.parse(JSON.stringify(PRICE_SEED)),
      balance: { manual: '', currency: 'CNY', fetched: null },
      sessions: [],
      activeSessionId: null,
      userMeta: { language: '中文', region: '中国' },
      ui: { view: 'settings', tab: 'overview', accent: 'green', scanlines: true, compact: false, estimateOutput: 512, draftText: '', lang: 'zh-CN', scroll: 0 }
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      var d = defaultState();
      for (var k in d) if (!(k in s)) s[k] = d[k];
      for (var u in d.ui) if (!(u in s.ui)) s.ui[u] = d.ui[u];
      if (!s.providers || !s.providers.length) s.providers = d.providers;
      if (!s.userMeta) s.userMeta = d.userMeta;
      if (!s.ui.lang) s.ui.lang = 'zh-CN';
      s.providers.forEach(function (p) {
        if (p.thinking == null) p.thinking = 'auto';
        if (p.reasoningEffort == null) p.reasoningEffort = '';
        if (p.thinkingBudget == null) p.thinkingBudget = 1024;
        if (p.webSearch == null) p.webSearch = false;
        if (p.deepSearch == null) p.deepSearch = false;
        if (p.readUrl == null) p.readUrl = true;
        if (p.safetyCheck == null) p.safetyCheck = true;
        if (p.imageModeration == null) p.imageModeration = true;
      });
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { toast('本地存储写入失败：' + e.message, 'err'); }
  }

  /* ---------------- 工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function money(n, cur) { return (cur === 'USD' ? '$' : '¥') + Number(n || 0).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); }
  function nowStr() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
  }
  function dateStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function setPath(obj, path, val) {
    var parts = path.split('.'), cur = obj;
    for (var i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    cur[parts[parts.length - 1]] = val;
  }
  function activeProvider() {
    for (var i = 0; i < state.providers.length; i++) if (state.providers[i].id === state.activeProviderId) return state.providers[i];
    return state.providers[0];
  }
  function activeSession() {
    for (var i = 0; i < state.sessions.length; i++) if (state.sessions[i].id === state.activeSessionId) return state.sessions[i];
    return null;
  }
  function priceKey(p, model) {
    var k = p.id + ':' + (model || p.model);
    return state.pricing[k] ? k : (p.id + ':default');
  }
  function getPrice(p, model) {
    return state.pricing[priceKey(p, model)] || { c: 'USD', i: 0, o: 0, cache: 0 };
  }
  function tr(s) {
    return (typeof i18nText === 'function' && state && state.ui) ? i18nText(s, state.ui.lang) : s;
  }
  function applyI18n(root) {
    if (!state || !state.ui || state.ui.lang === 'zh-CN') return;
    if (typeof NodeFilter === 'undefined' || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        while (p) {
          if (p.hasAttribute && p.hasAttribute('data-no-i18n')) return NodeFilter.FILTER_REJECT;
          p = p.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var v = tr(n.nodeValue);
      if (v !== n.nodeValue) n.nodeValue = v;
    });
    $$('[placeholder],[title]', root).forEach(function (el) {
      if (el.closest && el.closest('[data-no-i18n]')) return;
      var ph = el.getAttribute('placeholder');
      if (ph) el.setAttribute('placeholder', tr(ph));
      var ti = el.getAttribute('title');
      if (ti) el.setAttribute('title', tr(ti));
    });
  }
  function toast(msg, type) {
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = '[' + (type === 'err' ? 'ERR' : type === 'warn' ? 'WARN' : ' OK') + '] ' + tr(msg);
    $('#toastLayer').appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 320); }, 3600);
  }

  /* ---------------- token 估算 / 费用 ---------------- */
  function estimateTokens(text) {
    if (!text) return 0;
    var s = String(text);
    var cjk = (s.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af\uf900-\ufaff]/g) || []).length;
    var words = (s.match(/[A-Za-z][A-Za-z'-]*/g) || []).reduce(function (a, w) { return a + Math.max(1, Math.ceil(w.length / 4)); }, 0);
    var nums = (s.match(/\d[\d.,eE+-]*/g) || []).reduce(function (a, w) { return a + Math.max(1, Math.ceil(w.length / 3)); }, 0);
    var punct = (s.match(/[^\sA-Za-z0-9\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af\uf900-\ufaff]/g) || []).length;
    return { total: cjk + words + nums + punct + 2, cjk: cjk, words: words, nums: nums, punct: punct };
  }
  function est(text) {
    var r = estimateTokens(text);
    return typeof r === 'number' ? r : r.total;
  }
  function calcCost(usage, price) {
    var prompt = Number(usage.prompt) || 0, comp = Number(usage.completion) || 0, cached = Number(usage.cached) || 0;
    var fresh = Math.max(0, prompt - cached);
    var cacheRate = price.cache > 0 ? price.cache : price.i;
    var amount = (fresh * price.i + cached * cacheRate + comp * price.o) / 1000000;
    return { amount: amount, currency: price.c };
  }
  function totalUsage() {
    var out = { prompt: 0, completion: 0, cost: 0, currency: 'CNY', count: 0, byProvider: {} };
    state.sessions.forEach(function (s) {
      s.messages.forEach(function (m) {
        if (!m.usage) return;
        out.prompt += m.usage.prompt || 0;
        out.completion += m.usage.completion || 0;
        out.count++;
        var c = m.usage.cost || 0;
        out.cost += c;
        out.currency = m.usage.currency || out.currency;
        var pk = m.usage.provider || 'unknown';
        if (!out.byProvider[pk]) out.byProvider[pk] = { tokens: 0, cost: 0, currency: m.usage.currency || 'CNY', count: 0 };
        out.byProvider[pk].tokens += (m.usage.prompt || 0) + (m.usage.completion || 0);
        out.byProvider[pk].cost += c;
        out.byProvider[pk].currency = m.usage.currency || 'CNY';
        out.byProvider[pk].count++;
      });
    });
    return out;
  }

  /* ---------------- 模板 ---------------- */
  function varMap(extra) {
    var m = { date: dateStr(), time: nowStr(), datetime: dateStr() + ' ' + nowStr() };
    state.variables.forEach(function (v) { if (v.key) m[v.key] = v.value; });
    var p = activeProvider();
    m.provider = p.name; m.model = p.model;
    m.user_language = (state.userMeta && state.userMeta.language) || '';
    m.region = (state.userMeta && state.userMeta.region) || '';
    if (extra) for (var k in extra) m[k] = extra[k];
    return m;
  }
  function renderTemplate(tpl, extra) {
    var m = varMap(extra);
    return String(tpl || '').replace(/\{\{\s*([\w.-]+)\s*\}\}/g, function (full, key) {
      return Object.prototype.hasOwnProperty.call(m, key) ? String(m[key]) : full;
    });
  }

  /* ---------------- markdown / mermaid ---------------- */
  function mdLiteFallback(src) {
    var blocks = [], s = esc(src == null ? '' : src);
    s = s.replace(/```([\w+-]*)\n?([\s\S]*?)```/g, function (m, lang, code) {
      blocks.push('<pre><code data-lang="' + esc(lang) + '">' + code.replace(/\n$/, '') + '</code></pre>');
      return '\u0000B' + (blocks.length - 1) + '\u0000';
    });
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    s = s.split('\n').join('<br>');
    return s.replace(/\u0000B(\d+)\u0000/g, function (m, i) { return blocks[Number(i)]; });
  }
  function mdLite(src) {
    var s = String(src == null ? '' : src);
    if (typeof marked === 'undefined') return mdLiteFallback(s);
    s = s.replace(/```mermaid\s*\n([\s\S]*?)```/gi, function (m, code) {
      return '<pre class="mermaid">' + esc(code.trim()) + '</pre>';
    });
    var html = marked.parse(s, { breaks: true, gfm: true });
    html = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*"[^"]*"/gi, '');
    return html;
  }
  var mermaidSeq = 0;
  function renderMermaid(root) {
    if (typeof mermaid === 'undefined') return;
    var nodes = (root || document).querySelectorAll('pre.mermaid');
    Array.prototype.forEach.call(nodes, function (n) {
      if (n.getAttribute('data-mermaid-done')) return;
      n.setAttribute('data-mermaid-done', '1');
      var code = n.textContent || '';
      var holder = document.createElement('div');
      holder.className = 'mermaid-holder';
      if (n.parentNode) n.parentNode.insertBefore(holder, n);
      n.style.display = 'none';
      mermaid.render('mmd-' + (++mermaidSeq), code).then(function (res) {
        holder.innerHTML = res.svg;
      }).catch(function (e) {
        holder.innerHTML = '<pre class="mermaid-error">' + esc(e && e.message ? e.message : String(e)) + '</pre>';
      });
    });
  }

  /* ---------------- 渲染：骨架 ---------------- */
  function renderApp(preserveScroll) {
    var oldContent = $('#settingsContent'), oldLog = $('#chatLog');
    var scrollContent = preserveScroll && oldContent ? oldContent.scrollTop : 0;
    var scrollLog = preserveScroll && oldLog ? oldLog.scrollBottom || oldLog.scrollTop : -1;
    document.body.setAttribute('data-accent', state.ui.accent);
    document.body.setAttribute('data-scanlines', state.ui.scanlines ? 'on' : 'off');
    document.body.classList.toggle('compact', !!state.ui.compact);
    if (document.documentElement) document.documentElement.lang = state.ui.lang;

    $('#app').innerHTML =
      '<div class="app-shell">' +
        '<header class="topbar">' + topbarHTML() + '</header>' +
        '<div class="workspace">' + sidebarHTML() + '<main class="main">' +
          (state.ui.view === 'settings' ? settingsHTML() : chatHTML()) +
        '</main></div>' +
      '</div>';

    if (state.ui.view === 'settings') {
      var scroller = $('#settingsContent');
      if (scroller) {
        if (scrollContent) scroller.scrollTop = scrollContent;
        scroller.addEventListener('scroll', syncSettingsNav, { passive: true });
        syncSettingsNav();
      }
    }
    if (state.ui.view === 'chat' && scrollLog >= 0) $('#chatLog').scrollTop = scrollLog;
    if (state.ui.view === 'chat' && scrollLog < 0) scrollChatBottom();
    renderMermaid(document);
    applyI18n(document);
    var ri = $('[data-role="rename-input"]'); if (ri) { ri.focus(); ri.select(); }
    var ei = $('[data-role="edit-input"]'); if (ei) { ei.focus(); }
  }

  var navSaveTimer = null;
  function syncSettingsNav() {
    var scroller = $('#settingsContent');
    if (!scroller) return;
    var base = scroller.getBoundingClientRect().top;
    var threshold = scroller.scrollTop + 48;
    var current = SECTIONS[0].id;
    SECTIONS.forEach(function (s) {
      var sec = document.getElementById('sec-' + s.id);
      if (!sec) return;
      var relativeTop = sec.getBoundingClientRect().top - base + scroller.scrollTop;
      if (relativeTop <= threshold) current = s.id;
    });
    $$('.settings-nav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-tab') === current);
    });
    var changed = state.ui.tab !== current;
    state.ui.tab = current;
    if (changed) {
      clearTimeout(navSaveTimer);
      navSaveTimer = setTimeout(save, 400);
    }
  }

  function topbarHTML() {
    var p = activeProvider();
    var bal = balanceHTML();
    return '<span class="logo">root@api-shell <small>v2.0</small></span>' +
      '<span class="topbar-sep">/</span>' +
      '<span class="chip" data-no-i18n><span class="dot"></span><b>' + esc(p.name) + '</b> ' + esc(p.model || '未选模型') + '</span>' +
      '<span class="chip">' + bal + '</span>' +
      '<span class="topbar-spacer"></span>' +
      '<button class="btn ' + (state.ui.view === 'settings' ? 'active' : '') + '" data-action="view-settings">[ 设置 ]</button>' +
      '<button class="btn ' + (state.ui.view === 'chat' ? 'active' : '') + '" data-action="view-chat">[ 聊天 ]</button>';
  }
  function balanceHTML() {
    var f = state.balance.fetched;
    if (f) return '余额 <b>' + money(f.amount, f.currency) + '</b>';
    if (state.balance.manual !== '') return '余额 <b>' + money(state.balance.manual, state.balance.currency) + '</b> (手动)';
    return '余额 <b>--</b>';
  }

  function sidebarHTML() {
    var s = state.sessions.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    var items = s.map(function (x, i) {
      var cost = x.messages.reduce(function (a, m) { return a + (m.usage && m.usage.cost || 0); }, 0);
      var titleHTML = renamingId === x.id
        ? '<input class="rename-input" data-role="rename-input" value="' + esc(x.title || '') + '" data-id="' + x.id + '">'
        : '<span class="title" data-no-i18n>' + esc(x.title || '未命名会话') + '</span>';
      return '<div class="session-item ' + (x.id === state.activeSessionId ? 'active' : '') + '" data-action="select-session" data-id="' + x.id + '">' +
        '<span class="idx">' + ('0' + (i + 1)).slice(-2) + '</span>' +
        '<span class="body">' + titleHTML + '</span>' +
        '<span class="meta">' + x.messages.length + ' 条 · ' + money(cost, 'CNY') + '</span>' +
        (renamingId === x.id ? '' : '<span class="rename" data-action="rename-session" data-id="' + x.id + '" title="重命名会话">✎</span>') +
        '<span class="del" data-action="delete-session" data-id="' + x.id + '" title="删除会话">×</span></div>';
    }).join('');
    var u = totalUsage();
    return '<aside class="sidebar">' +
      '<div class="sidebar-head"><div class="sidebar-title">// SESSIONS</div>' +
      '<button class="btn" data-action="new-session">＋ 新建会话</button></div>' +
      '<div class="session-list">' + (items || '<div class="empty">暂无会话<br>首次使用请先完成设置</div>') + '</div>' +
      '<div class="sidebar-foot">' +
        '<div class="status-line"><span class="dot"></span>' + (streaming ? 'streaming...' : 'ready') + '</div>' +
        '<div>tokens ' + (u.prompt + u.completion).toLocaleString() + ' · cost ' + money(u.cost, u.currency) + '</div>' +
        '<div>config: localStorage</div>' +
      '</div></aside>';
  }

  /* ---------------- 渲染：设置 ---------------- */
  var SECTIONS = [
    { id: 'overview', num: '00', name: '状态概览' },
    { id: 'providers', num: '01', name: '模型提供商' },
    { id: 'prompts', num: '02', name: '提示词 / 变量' },
    { id: 'billing', num: '03', name: '余额 / 定价' },
    { id: 'general', num: '04', name: '通用 / 数据' }
  ];

  function settingsHTML() {
    var nav = SECTIONS.map(function (s) {
      return '<a href="#sec-' + s.id + '" class="' + (state.ui.tab === s.id ? 'active' : '') + '" data-action="nav" data-tab="' + s.id + '">' + s.num + ' · ' + s.name + '</a>';
    }).join('');
    return '<div class="settings-layout">' +
      '<nav class="settings-nav"><div class="nav-title">// SETTINGS</div>' + nav +
      '<div class="nav-hint">全部设置都在右侧。<br>修改后自动保存到本机。<br>API Key 仅存于浏览器。</div></nav>' +
      '<section class="settings-content" id="settingsContent">' +
        overviewHTML() + providersHTML() + promptsHTML() + billingHTML() + generalHTML() +
      '</section></div>';
  }

  function sectionHead(num, title, sub) {
    return '<div class="section-head"><span class="section-num">[' + num + ']</span>' +
      '<span class="section-title">' + title + '</span><span class="section-sub">' + esc(sub || '') + '</span></div>';
  }

  function overviewHTML() {
    var p = activeProvider(), u = totalUsage(), f = state.balance.fetched;
    var bal = f ? money(f.amount, f.currency) : (state.balance.manual !== '' ? money(state.balance.manual, state.balance.currency) : '--');
    var hasKey = !!(p.apiKey && p.apiKey.trim());
    return '<section class="section" id="sec-overview">' +
      sectionHead('00', '状态概览', 'SYSTEM STATUS') +
      '<div class="grid cols-4">' +
        '<div class="panel"><div class="metric-label">PROVIDER</div><div class="metric small">' + esc(p.name) + '</div><div class="hint">' + esc(p.baseUrl || '未设置 Base URL') + '</div></div>' +
        '<div class="panel"><div class="metric-label">MODEL</div><div class="metric small">' + esc(p.model || '--') + '</div><div class="hint">temperature ' + esc(p.temperature) + ' · max ' + esc(p.maxTokens) + '</div></div>' +
        '<div class="panel"><div class="metric-label">BALANCE</div><div class="metric small">' + bal + '</div><div class="hint">' + (f ? '查询于 ' + esc(f.at) : '未查询 / 手动值') + '</div></div>' +
        '<div class="panel"><div class="metric-label">TOTAL COST</div><div class="metric small">' + money(u.cost, u.currency) + '</div><div class="hint">' + u.count + ' 次计费 · ' + (u.prompt + u.completion).toLocaleString() + ' tokens</div></div>' +
      '</div>' +
      '<div class="panel hl" style="margin-top:12px">' +
        '<div class="kv-line"><span>API Key</span><span>' + (hasKey ? '<span class="badge ok">已配置 ' + esc(maskKey(p.apiKey)) + '</span>' : '<span class="badge warn">未配置</span>') + '</span></div>' +
        '<div class="kv-line"><span>连通性</span><span>' + (p.lastTest ? esc(p.lastTest) : '<span class="badge">未测试</span>') + '</span></div>' +
        '<div class="kv-line"><span>提示词</span><span>' + state.prompts.system.length + ' 字符 · 模板 ' + state.prompts.template.length + ' 字符 · ' + state.variables.length + ' 个自定义变量</span></div>' +
        '<div class="kv-line"><span>会话</span><span>' + state.sessions.length + ' 个会话</span></div>' +
        '<div class="form-actions">' +
          '<button class="btn primary" data-action="view-chat">进入聊天 →</button>' +
          '<button class="btn" data-action="jump" data-target="sec-providers">配置提供商</button>' +
          '<button class="btn" data-action="query-balance">从 API 查询余额</button>' +
        '</div>' +
      '</div></section>';
  }
  function maskKey(k) {
    k = String(k || '');
    return k.length <= 8 ? '••••' : k.slice(0, 4) + '••••' + k.slice(-4);
  }

  var THINK_LABELS = { auto: '跟随', enabled: '开启', disabled: '关闭' };
  var EFFORT_LABELS = { '': '默认', low: 'low', medium: 'medium', high: 'high' };
  function thinkingSelect(p) {
    var opts = [['auto', '跟随模型（不发送该字段）'], ['enabled', '开启思考'], ['disabled', '关闭思考']];
    return '<select data-bind="provider.thinking">' +
      opts.map(function (o) {
        return '<option value="' + o[0] + '"' + (p.thinking === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>';
  }
  function effortSelect(p) {
    var opts = [['', '默认（不发送该字段）'], ['low', 'low'], ['medium', 'medium'], ['high', 'high']];
    return '<select data-bind="provider.reasoningEffort"' + (p.thinking === 'disabled' ? ' disabled' : '') + '>' +
      opts.map(function (o) {
        return '<option value="' + o[0] + '"' + ((p.reasoningEffort || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>';
  }

  function providersHTML() {
    var p = activeProvider();
    var cards = PROVIDERS.map(function (pre) {
      var configured = null;
      for (var i = 0; i < state.providers.length; i++) {
        if (state.providers[i].presetId === pre.id || state.providers[i].id === pre.id) { configured = state.providers[i]; break; }
      }
      var active = configured && configured.id === p.id;
      return '<div class="provider-card ' + (active ? 'selected' : '') + '" data-action="select-provider" data-preset="' + pre.id + '" data-id="' + esc(configured ? configured.id : '') + '">' +
        '<div class="pc-head"><span class="pc-name">' + esc(pre.name) + '</span><span class="pc-mark">' + (active ? '● ACTIVE' : (configured ? '○' : '＋ 添加')) + '</span></div>' +
        '<div class="pc-models">' + esc(pre.models.slice(0, 3).join(' / ') || '自定义模型') + '</div>' +
        '<div class="pc-links">' +
          (pre.platform ? '<a href="' + esc(pre.platform) + '" target="_blank" rel="noopener">开放平台 ↗</a>' : '') +
          (pre.docs ? '<a href="' + esc(pre.docs) + '" target="_blank" rel="noopener">文档 ↗</a>' : '') +
        '</div></div>';
    }).join('');
    var options = (p.models || []).map(function (m) { return '<option value="' + esc(m) + '"></option>'; }).join('');
    var pre = presetById(p.presetId || p.id);
    return '<section class="section" id="sec-providers">' +
      sectionHead('01', '模型提供商', 'PROVIDERS & ENDPOINTS') +
      '<div class="hint" style="margin-bottom:10px">点击卡片切换当前提供商。<b>开放平台</b>用于申请 Key 与查看账单，<b>文档 / 定价</b>用于核对接口与单价。</div>' +
      '<div class="provider-grid">' + cards + '</div>' +

      '<div class="panel hl" style="margin-top:14px">' +
        '<div class="panel-title">当前配置 <span class="tag">' + esc(p.id) + '</span>' +
          (p.id !== 'deepseek' || state.providers.length > 1 ? '<button class="btn sm danger" style="margin-left:auto" data-action="delete-provider" data-id="' + esc(p.id) + '">删除</button>' : '') +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="field"><label>显示名称</label><input type="text" data-bind="provider.name" value="' + esc(p.name) + '"></div>' +
          '<div class="field"><label>模型 (可手填)</label><div class="input-row"><input type="text" list="modelOptions" data-bind="provider.model" value="' + esc(p.model) + '" placeholder="model name"><datalist id="modelOptions">' + options + '</datalist></div></div>' +
          '<div class="field full"><label>Base URL (Chat Completions 兼容端点)</label><input type="text" data-bind="provider.baseUrl" value="' + esc(p.baseUrl) + '" placeholder="https://api.example.com/v1"></div>' +
          '<div class="field full"><label>API Key</label><div class="input-row"><input type="password" id="apiKeyInput" data-bind="provider.apiKey" value="' + esc(p.apiKey) + '" placeholder="sk-..." autocomplete="off"><button class="btn sm" data-action="toggle-key">显示</button></div></div>' +
          '<div class="field"><label>随机性 temperature</label><input type="number" step="0.1" min="0" max="2" data-bind="provider.temperature" value="' + esc(p.temperature) + '"></div>' +
          '<div class="field"><label>最大输出 tokens</label><input type="number" min="1" data-bind="provider.maxTokens" value="' + esc(p.maxTokens) + '"></div>' +
          '<div class="field"><label>上下文携带条数（不含当前输入）</label><input type="number" min="0" data-bind="provider.historyLimit" value="' + esc(p.historyLimit) + '"></div>' +
          '<div class="field"><label>余额币种</label><select data-bind="provider.currency"><option value="CNY"' + (p.currency === 'CNY' ? ' selected' : '') + '>CNY ¥</option><option value="USD"' + (p.currency === 'USD' ? ' selected' : '') + '>USD $</option></select></div>' +
          '<div class="field"><label>思考模式</label>' + thinkingSelect(p) + '</div>' +
          '<div class="field"><label>推理强度（OpenAI / OpenRouter；关闭思考时不可用）</label>' + effortSelect(p) + '</div>' +
          '<div class="field"><label>思考预算 tokens（Anthropic）</label><input type="number" min="0" data-bind="provider.thinkingBudget" value="' + esc(p.thinkingBudget) + '"></div>' +
          '<div class="hint full">思考相关字段仅在支持的模型上生效；部分服务会忽略不支持的字段，也可能直接返回参数错误。返回的思考内容会折叠显示在回答上方。</div>' +
          '<div class="field"><label>联网搜索</label><select data-bind="provider.webSearch"><option value="false"' + (!p.webSearch ? ' selected' : '') + '>关闭</option><option value="true"' + (p.webSearch ? ' selected' : '') + '>开启</option></select></div>' +
          '<div class="field"><label>深度思考搜索（同时开启思考与搜索）</label><select data-bind="provider.deepSearch"><option value="false"' + (!p.deepSearch ? ' selected' : '') + '>关闭</option><option value="true"' + (p.deepSearch ? ' selected' : '') + '>开启</option></select></div>' +
          '<div class="field"><label>阅读链接</label><select data-bind="provider.readUrl"><option value="false"' + (!p.readUrl ? ' selected' : '') + '>关闭</option><option value="true"' + (p.readUrl ? ' selected' : '') + '>开启</option></select></div>' +
          '<div class="field"><label>内容安全审核</label><select data-bind="provider.safetyCheck"><option value="false"' + (!p.safetyCheck ? ' selected' : '') + '>关闭</option><option value="true"' + (p.safetyCheck ? ' selected' : '') + '>开启</option></select></div>' +
          '<div class="field"><label>图片审核</label><select data-bind="provider.imageModeration"><option value="false"' + (!p.imageModeration ? ' selected' : '') + '>关闭</option><option value="true"' + (p.imageModeration ? ' selected' : '') + '>开启</option></select></div>' +
          '<div class="hint full">搜索 / 阅读链接会在请求中附带 DeepSeek 服务端工具；其他提供商可能会忽略。内容安全与图片审核对应 safety_check 参数。</div>' +
          '<div class="field full"><label>余额接口（相对 Base URL 的路径，或完整 URL；留空表示不支持 API 查询）</label><input type="text" data-bind="provider.balancePath" value="' + esc(p.balancePath || '') + '" placeholder="/user/balance 或 https://..."></div>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn" data-action="test-connection">测试连接并拉取模型</button>' +
          '<button class="btn" data-action="query-balance">从 API 查询余额</button>' +
          (pre.platform || p.platform ? '<a class="btn" href="' + esc(p.platform || pre.platform) + '" target="_blank" rel="noopener">开放平台 ↗</a>' : '') +
          (p.docs || pre.docs ? '<a class="btn" href="' + esc(p.docs || pre.docs) + '" target="_blank" rel="noopener">API 文档 ↗</a>' : '') +
        '</div>' +
        (p.note ? '<div class="warn-note" style="margin-top:9px">// ' + esc(p.note) + '</div>' : '') +
        '<div class="output" id="testResult" data-no-i18n style="margin-top:9px">' + esc(p.lastTest || '> 等待测试… 测试会请求 Base URL + /models，仅读取模型列表。') + '</div>' +
      '</div>' +
      '<div class="hint" style="margin-top:9px">常用开放平台：' +
        '<a href="https://platform.deepseek.com" target="_blank" rel="noopener">DeepSeek</a> · ' +
        '<a href="https://platform.openai.com" target="_blank" rel="noopener">OpenAI</a> · ' +
        '<a href="https://console.anthropic.com" target="_blank" rel="noopener">Anthropic</a> · ' +
        '<a href="https://platform.moonshot.cn" target="_blank" rel="noopener">Kimi</a> · ' +
        '<a href="https://open.bigmodel.cn" target="_blank" rel="noopener">智谱</a> · ' +
        '<a href="https://bailian.console.aliyun.com" target="_blank" rel="noopener">百炼</a> · ' +
        '<a href="https://cloud.siliconflow.cn" target="_blank" rel="noopener">SiliconFlow</a> · ' +
        '<a href="https://openrouter.ai/keys" target="_blank" rel="noopener">OpenRouter</a>' +
      '</div></section>';
  }

  function promptsHTML() {
    var builtins = [
      ['date', dateStr()], ['time', nowStr()], ['datetime', dateStr() + ' ' + nowStr()],
      ['provider', activeProvider().name], ['model', activeProvider().model], ['input', '用户输入']
    ];
    var varRows = state.variables.map(function (v, i) {
      return '<tr><td style="width:38%"><input type="text" data-bind="variables.' + i + '.key" value="' + esc(v.key) + '" placeholder="变量名"></td>' +
        '<td><input type="text" data-bind="variables.' + i + '.value" value="' + esc(v.value) + '" placeholder="值"></td>' +
        '<td style="width:40px"><button class="btn sm danger" data-action="del-variable" data-index="' + i + '">×</button></td></tr>';
    }).join('');
    return '<section class="section" id="sec-prompts">' +
      sectionHead('02', '提示词 / 变量', 'SYSTEM PROMPT & TEMPLATE') +
      '<div class="hint" style="margin-bottom:10px">变量语法 <b>{{key}}</b>。内置：<b>' + builtins.map(function (b) { return esc(b[0]); }).join('</b> <b>') + '</b>；自定义变量见下表。发送时 system 与用户模板都会渲染。</div>' +
      '<div class="grid cols-2">' +
        '<div class="panel"><div class="panel-title">SYSTEM PROMPT <span class="tag">' + state.prompts.system.length + ' chars</span></div>' +
          '<textarea data-no-i18n class="code" data-bind="prompts.system" data-live="preview" spellcheck="false">' + esc(state.prompts.system) + '</textarea></div>' +
        '<div class="panel"><div class="panel-title">MESSAGE TEMPLATE <span class="tag">' + state.prompts.template.length + ' chars</span></div>' +
          '<textarea data-no-i18n class="code" data-bind="prompts.template" data-live="preview" spellcheck="false">' + esc(state.prompts.template) + '</textarea>' +
          '<div class="form-actions">' + PROMPT_PRESETS.map(function (x) {
            return '<button class="btn sm" data-action="preset-prompt" data-id="' + x.id + '">' + x.name + '</button>';
          }).join('') + '</div></div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><div class="panel-title">自定义变量 <span class="tag">' + state.variables.length + '</span>' +
        '<button class="btn sm" style="margin-left:auto" data-action="add-variable">＋ 添加变量</button></div>' +
        '<table class="tbl"><thead><tr><th>KEY</th><th>VALUE</th><th></th></tr></thead><tbody>' +
        (varRows || '<tr><td colspan="3" class="empty">暂无自定义变量</td></tr>') + '</tbody></table>' +
        '<div class="hint" style="margin-top:8px">内置值：' + builtins.map(function (b) { return esc(b[0]) + '=' + esc(b[1]); }).join(' · ') + '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><div class="panel-title">渲染预览 <span class="tag">sample input = "帮我写一个快速排序"</span></div>' +
        '<div class="output" id="previewBox" data-no-i18n>' + previewHTML() + '</div></div>' +
    '</section>';
  }
  function previewHTML() {
    var sample = { input: '帮我写一个快速排序' };
    return '<span class="k">[system]</span> ' + esc(renderTemplate(state.prompts.system, sample)) + '\n' +
      '<span class="k">[user]</span> ' + esc(renderTemplate(state.prompts.template, sample));
  }

  function billingHTML() {
    var p = activeProvider(), pr = getPrice(p), key = priceKey(p), f = state.balance.fetched;
    var u = totalUsage();
    var rows = Object.keys(u.byProvider).map(function (k) {
      var x = u.byProvider[k];
      return '<tr><td>' + esc(k) + '</td><td class="num">' + x.count + '</td><td class="num">' + x.tokens.toLocaleString() + '</td><td class="num">' + money(x.cost, x.currency) + '</td></tr>';
    }).join('');
    var recent = [];
    state.sessions.forEach(function (s) { s.messages.forEach(function (m) { if (m.usage) recent.push({ m: m, s: s }); }); });
    recent = recent.slice(-8).reverse();
    var recentRows = recent.map(function (x) {
      var us = x.m.usage;
      return '<tr><td>' + esc(x.s.title) + '</td><td class="num">' + (us.prompt || 0) + '</td><td class="num">' + (us.completion || 0) + '</td><td class="num">' + esc(us.provider) + '</td><td class="num">' + money(us.cost, us.currency) + (us.estimated ? ' ~' : '') + '</td></tr>';
    }).join('');
    return '<section class="section" id="sec-billing">' +
      sectionHead('03', '余额 / 定价 / 估算', 'USAGE & COST') +
      '<div class="grid cols-2">' +
        '<div class="panel hl"><div class="panel-title">账户余额 <span class="tag">' + esc(p.name) + '</span></div>' +
          '<div class="metric">' + (f ? money(f.amount, f.currency) : (state.balance.manual !== '' ? money(state.balance.manual, state.balance.currency) : '--')) + '</div>' +
          '<div class="hint">' + (f ? f.provider + ' · ' + esc(f.at) : (state.balance.manual !== '' ? '手动填写值' : '未获取；可查询或手动填写')) + '</div>' +
          '<div class="form-grid" style="margin-top:10px">' +
            '<div class="field"><label>手动余额（无 API 查询时）</label><input type="text" data-bind="balance.manual" value="' + esc(state.balance.manual) + '" placeholder="例如 100"></div>' +
            '<div class="field"><label>币种</label><select data-bind="balance.currency"><option value="CNY"' + (state.balance.currency === 'CNY' ? ' selected' : '') + '>CNY ¥</option><option value="USD"' + (state.balance.currency === 'USD' ? ' selected' : '') + '>USD $</option></select></div>' +
          '</div>' +
          '<div class="form-actions"><button class="btn" data-action="query-balance">从 API 查询余额</button>' +
            (p.platform ? '<a class="btn" href="' + esc(p.platform) + '" target="_blank" rel="noopener">去开放平台 ↗</a>' : '') + '</div>' +
          '<div class="hint" style="margin-top:8px">无公开余额 API 的提供商请手动填写；查询失败时会提示原因。</div>' +
        '</div>' +
        '<div class="panel"><div class="panel-title">当前模型定价 <span class="tag">' + esc(key) + '</span></div>' +
          '<div class="hint" style="margin-bottom:8px">单位：每 1M tokens。价格为参考值，<b>请以后官方文档为准并自行修改</b>。</div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>输入 (未命中缓存)</label><input type="number" step="0.001" min="0" data-price="i" value="' + pr.i + '"></div>' +
            '<div class="field"><label>输出</label><input type="number" step="0.001" min="0" data-price="o" value="' + pr.o + '"></div>' +
            '<div class="field"><label>缓存命中输入</label><input type="number" step="0.001" min="0" data-price="cache" value="' + pr.cache + '"></div>' +
            '<div class="field"><label>币种</label><select data-price="c"><option value="CNY"' + (pr.c === 'CNY' ? ' selected' : '') + '>CNY ¥</option><option value="USD"' + (pr.c === 'USD' ? ' selected' : '') + '>USD $</option></select></div>' +
          '</div>' +
          '<div class="form-actions">' + (p.pricingUrl ? '<a class="btn" href="' + esc(p.pricingUrl) + '" target="_blank" rel="noopener">官方定价页 ↗</a>' : '') +
            '<button class="btn" data-action="estimate">用下方文本估算</button></div>' +
          '<div class="hint" style="margin-top:8px">当前：' + esc(p.model) + ' · ' + (pr.c === 'CNY' ? '¥' : '$') + pr.i + ' / ' + pr.o + ' 每百万 tokens</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><div class="panel-title">Token / 费用估算器 <span class="tag">启发式 tokenizer</span></div>' +
        '<div class="grid cols-2">' +
          '<div><textarea data-no-i18n id="estimatorText" class="code" spellcheck="false" placeholder="粘贴要估算的文本…">// 在此粘贴文本，例如：\nfunction quickSort(arr) { return arr.length < 2 ? arr : quickSort(arr.slice(1)); }\n你好，世界！</textarea>' +
            '<div class="inline" style="margin-top:8px"><span class="mono-note">假设输出 tokens</span><input type="number" id="estimatorOut" min="0" style="width:90px" value="' + esc(state.ui.estimateOutput) + '">' +
            '<button class="btn sm" data-action="estimate">估算 →</button></div></div>' +
          '<div><div class="output" id="estimatorResult" data-no-i18n>&gt; 等待输入…</div>' +
            '<div class="warn-note" style="margin-top:7px">// tokenizer 为字符级启发式估算（中日韩 1 字≈1 token，英文 4 字符≈1 token），与厂商真实分词可能有 ±20% 误差；实际账单以 API 返回的 usage 为准。</div></div>' +
        '</div></div>' +
      '<div class="panel" style="margin-top:12px"><div class="panel-title">累计用量 <span class="tag">' + u.count + ' 次计费</span></div>' +
        '<div class="grid cols-3" style="margin-bottom:10px">' +
          '<div class="panel"><div class="metric-label">INPUT TOKENS</div><div class="metric small">' + u.prompt.toLocaleString() + '</div></div>' +
          '<div class="panel"><div class="metric-label">OUTPUT TOKENS</div><div class="metric small">' + u.completion.toLocaleString() + '</div></div>' +
          '<div class="panel"><div class="metric-label">TOTAL COST</div><div class="metric small">' + money(u.cost, u.currency) + '</div></div>' +
        '</div>' +
        '<table class="tbl"><thead><tr><th>PROVIDER</th><th class="num">CALLS</th><th class="num">TOKENS</th><th class="num">COST</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="4" class="empty">还没有产生用量</td></tr>') + '</tbody></table>' +
        '<div class="panel-title" style="margin-top:14px">最近调用</div>' +
        '<table class="tbl"><thead><tr><th>SESSION</th><th class="num">IN</th><th class="num">OUT</th><th class="num">MODEL</th><th class="num">COST</th></tr></thead><tbody>' +
        (recentRows || '<tr><td colspan="5" class="empty">暂无记录</td></tr>') + '</tbody></table>' +
      '</div></section>';
  }

  function generalHTML() {
    var ui = state.ui;
    return '<section class="section" id="sec-general">' +
      sectionHead('04', '通用 / 数据', 'PREFERENCES') +
      '<div class="grid cols-2">' +
        '<div class="panel"><div class="panel-title">终端外观</div>' +
          '<div class="hint">强调色</div><div class="inline" style="margin:6px 0 12px">' +
            ['green', 'cyan', 'amber'].map(function (a) {
              return '<button class="btn sm ' + (ui.accent === a ? 'active' : '') + '" data-action="set-accent" data-value="' + a + '">' + a + '</button>';
            }).join('') + '</div>' +
          '<label class="inline"><input type="checkbox" data-bind="ui.scanlines" ' + (ui.scanlines ? 'checked' : '') + '> CRT 扫描线</label>' +
          '<label class="inline" style="margin-top:6px"><input type="checkbox" data-bind="ui.compact" ' + (ui.compact ? 'checked' : '') + '> 紧凑字号</label>' +
        '</div>' +
        '<div class="panel"><div class="panel-title">数据管理</div>' +
          '<div class="hint">配置、会话与用量保存在本机浏览器 localStorage；不会上传到服务器。API Key 同样保存在本机，请注意共享设备风险。</div>' +
          '<div class="form-actions">' +
            '<button class="btn" data-action="export-config">导出配置 JSON</button>' +
            '<button class="btn" data-action="import-config">导入配置 JSON</button>' +
            '<button class="btn danger" data-action="reset-all">重置全部</button>' +
          '</div>' +
          '<input type="file" id="importFile" accept=".json,application/json" hidden>' +
          '<div class="hint" style="margin-top:10px">旧版 demo：<a href="' + LEGACY_URL + '" target="_blank" rel="noopener">DeepSeek Chat Demo ↗</a></div>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><div class="panel-title">语言 / 地区 / 用户元信息</div>' +
        '<div class="hint">界面语言用于切换简体中文 / 繁体中文 / 英文；用户语言与所在地会写入 system prompt，并作为元数据随请求发送。</div>' +
        '<div class="form-grid" style="margin-top:10px">' +
          '<div class="field"><label>界面语言</label><select data-bind="ui.lang">' +
            [['zh-CN', '简体中文'], ['zh-TW', '繁體中文'], ['en', 'English']].map(function (o) {
              return '<option value="' + o[0] + '"' + (ui.lang === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
            }).join('') + '</select></div>' +
          '<div class="field"><label>用户语言</label><select data-bind="userMeta.language">' +
            ['中文', 'English', '日本語', '한국어', '其他'].map(function (o) {
              return '<option value="' + o + '"' + ((state.userMeta.language) === o ? ' selected' : '') + '>' + o + '</option>';
            }).join('') + '</select></div>' +
          '<div class="field"><label>所在地</label><select data-bind="userMeta.region">' +
            ['中国', '中国香港', '中国台湾', '新加坡', '日本', '美国', '英国', '德国', '其他'].map(function (o) {
              return '<option value="' + o + '"' + ((state.userMeta.region) === o ? ' selected' : '') + '>' + o + '</option>';
            }).join('') + '</select></div>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><div class="panel-title">历史对话</div>' +
        '<div class="hint">导出为 JSON；导入会<b>覆盖当前全部会话</b>，操作不可撤销。建议先导出备份。</div>' +
        '<div class="form-actions">' +
          '<button class="btn" data-action="export-history">导出历史对话</button>' +
          '<button class="btn danger" data-action="import-history">导入历史对话（覆盖）</button>' +
        '</div><input type="file" id="historyFile" accept=".json,application/json" hidden>' +
      '</div></section>';
  }

  /* ---------------- 渲染：聊天 ---------------- */
  function chatHTML() {
    var s = activeSession(), p = activeProvider();
    var msgs = s ? s.messages.map(function (m, mi) {
      var foot = '';
      if (m.role === 'assistant' && m.usage) {
        var us = m.usage;
        foot = '<span>tokens ↓' + (us.prompt || 0) + ' ↑' + (us.completion || 0) +
          (us.reasoningTokens ? ' (思考 ' + us.reasoningTokens + ')' : '') + '</span>' +
          '<span>' + money(us.cost, us.currency) + (us.estimated ? ' (估算)' : '') + '</span>' +
          (us.latency ? '<span>' + (us.latency / 1000).toFixed(1) + 's</span>' : '') +
          '<button class="btn ghost" data-action="regenerate" data-id="' + m.id + '">重新生成</button>' +
          (mi === s.messages.length - 1 ? '<button class="btn ghost" data-action="continue-generation">继续生成</button>' : '') +
          (m.content ? '<button class="btn ghost" data-action="speak" data-id="' + m.id + '">朗读</button>' : '');
      }
      if (m.role === 'user' && !streaming) {
        foot = '<button class="btn ghost" data-action="edit-message" data-id="' + m.id + '">编辑消息</button>';
      }
      var reasoning = m.reasoning ? '<details class="reasoning"><summary>思考过程（约 ' + est(m.reasoning) + ' tokens）</summary>' +
        '<div class="reasoning-body" data-no-i18n>' + mdLite(m.reasoning) + '</div></details>' : '';
      var atts = (m.attachments || []).map(function (a) {
        return '<span class="att-chip"><span>' + (a.kind === 'image' ? '[图]' : (a.kind === 'file' ? '[档]' : '[文]')) + '</span><span class="name" data-no-i18n>' + esc(a.name) + '</span><span class="mono-note">' + fmtSize(a.size) + '</span></span>';
      }).join('');
      var bodyHTML = editingId === m.id
        ? '<div class="edit-box"><textarea data-no-i18n data-role="edit-input" data-id="' + m.id + '">' + esc(m.rawContent != null ? m.rawContent : m.content) + '</textarea>' +
          '<div class="inline"><button class="btn sm primary" data-action="save-edit" data-id="' + m.id + '">保存并重发</button>' +
          '<button class="btn sm" data-action="cancel-edit">取消</button></div></div>'
        : '<div class="msg-body" data-no-i18n>' + mdLite(m.content) + (m.streaming ? '<span class="cursor">_</span>' : '') + '</div>';
      return '<div class="msg ' + m.role + '" data-msg-id="' + m.id + '">' +
        '<div class="msg-head"><span class="who">' + (m.role === 'user' ? 'user@local' : 'assistant@' + esc(usName(m))) + '</span>' +
        '<span class="ts">' + esc(m.ts || '') + '</span><span class="spacer"></span></div>' +
        reasoning + bodyHTML +
        (atts ? '<div class="msg-attachments">' + atts + '</div>' : '') +
        (foot ? '<div class="msg-foot">' + foot + '</div>' : '') +
      '</div>';
    }).join('') : '<div class="empty">暂无消息。输入内容开始对话。<br>提示：先在设置里配置 API Key。</div>';
    return '<div class="chat-shell">' +
      '<div class="chat-head"><span class="title" data-no-i18n>$ ' + esc(s ? s.title : 'no session') + '</span>' +
        '<span class="chip">' + esc(p.name) + ' / ' + esc(p.model) + '</span><span class="spacer"></span>' +
        '<button class="btn sm" data-action="clear-chat">清空当前会话</button>' +
        '<button class="btn sm" data-action="view-settings">设置</button></div>' +
      '<div class="chat-log" id="chatLog">' + msgs + '</div>' +
      '<div class="composer">' +
        '<div class="prompt-line"><span class="path">~/chat</span> user@api-shell:$</div>' +
        '<textarea data-no-i18n id="chatInput" placeholder="输入消息，Enter 发送，Shift+Enter 换行；可粘贴图片或拖入文件" ' + (streaming ? 'disabled' : '') + '>' + esc(state.ui.draftText || '') + '</textarea>' +
        '<div class="composer-tools">' +
          '<button class="btn sm" data-action="attach" ' + (streaming ? 'disabled' : '') + '>＋ 附件</button>' +
          '<button class="btn sm" id="micBtn" data-action="voice-input" ' + (streaming ? 'disabled' : '') + '>[MIC] 语音输入</button>' +
          '<input type="file" id="attachInput" hidden multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.markdown,.json,.csv,.tsv,.log,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.h,.go,.rs,.html,.css,.xml,.yaml,.yml,.sql">' +
          '<button class="mini-menu-btn ' + (p.webSearch ? 'on' : '') + '" data-action="toggle-flag" data-flag="webSearch" title="联网搜索">搜索 ' + (p.webSearch ? 'ON' : 'OFF') + '</button>' +
          '<button class="mini-menu-btn ' + (p.readUrl ? 'on' : '') + '" data-action="toggle-flag" data-flag="readUrl" title="阅读链接">链接 ' + (p.readUrl ? 'ON' : 'OFF') + '</button>' +
          '<button class="mini-menu-btn" id="thinkingBtn" title="跟随=不发送 thinking 字段；开启/关闭会显式发送" data-action="mini-menu" data-menu="thinking"><span class="mono-note">思考</span><b>' + esc(THINK_LABELS[p.thinking] || '跟随') + '</b><span class="caret">▾</span></button>' +
          '<button class="mini-menu-btn" id="effortBtn" title="默认=不发送 reasoning_effort，由模型决定推理强度；仅 OpenAI / OpenRouter / 自定义接口支持；关闭思考时不可用" data-action="mini-menu" data-menu="effort"' + (p.thinking === 'disabled' ? ' disabled' : '') + '><span class="mono-note">强度</span><b>' + esc(EFFORT_LABELS[p.reasoningEffort || ''] || '默认') + '</b><span class="caret">▾</span></button>' +
          '<span class="mono-note">图片 ≤8MB（压缩），文本 ≤300KB，文档 ≤2MB（base64 随请求发送，是否可解析取决于模型）</span>' +
          '<span class="mono-note">详细思考参数见「设置 → 模型提供商」</span>' +
        '</div>' +
        '<div class="mini-menu-pop" id="miniMenuPop" hidden></div>' +
        '<div class="attachments" id="attachmentTray">' + attachmentTrayHTML() + '</div>' +
        accountBarHTML() +
        '<div class="composer-foot"><span id="inputTokens">~' + draftTokens() + ' tokens</span><span>· 上下文 ' + esc(p.historyLimit) + ' 条</span>' +
          '<span class="spacer"></span><button class="btn primary sm" data-action="send" ' + (streaming ? 'disabled' : '') + '>发送 ⏎</button></div>' +
      '</div></div>';
  }
  function draftTokens() {
    var n = est(state.ui.draftText || '');
    pendingFiles.forEach(function (f) { if (f.kind === 'text') n += est(f.text); });
    return n;
  }
  function sessionCost(s) {
    var amount = 0, currency = 'CNY';
    if (s) s.messages.forEach(function (m) {
      if (m.usage) { amount += Number(m.usage.cost) || 0; currency = m.usage.currency || currency; }
    });
    return { amount: amount, currency: currency };
  }
  function accountBarHTML() {
    var p = activeProvider(), pr = getPrice(p), f = state.balance.fetched;
    var bal = f ? money(f.amount, f.currency) : (state.balance.manual !== '' ? money(state.balance.manual, state.balance.currency) + ' (手动)' : '--');
    var tokens = draftTokens();
    var estCost = tokens * pr.i / 1000000;
    var sc = sessionCost(activeSession());
    return '<div class="account-bar" id="accountBar">' +
      '<span class="acct-item">余额 <b>' + bal + '</b></span>' +
      '<span class="acct-item">本次预估 <b id="inputEstimate">' + money(estCost, pr.c) + ' (≈' + tokens + ' tokens)</b></span>' +
      '<span class="acct-item">会话消耗 <b>' + money(sc.amount, sc.currency) + '</b></span>' +
      '<button class="btn sm ghost" data-action="query-balance">刷新余额</button>' +
      '<span class="mono-note">余额与单价见「设置 → 余额 / 定价」</span>' +
    '</div>';
  }
  function refreshEstimate() {
    var n = $('#inputTokens'); if (n) n.textContent = '~' + draftTokens() + ' tokens';
    var ie = $('#inputEstimate');
    if (ie) {
      var pr = getPrice(activeProvider()), tk = draftTokens();
      ie.textContent = money(tk * pr.i / 1000000, pr.c) + ' (≈' + tk + ' tokens)';
    }
  }
  function fmtSize(n) {
    n = Number(n) || 0;
    return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  }
  function attachmentTrayHTML() {
    return pendingFiles.map(function (a, i) {
      return '<span class="att-chip">' +
        (a.kind === 'image' ? '<img src="' + a.dataUrl + '" alt="">' : '') +
        '<span class="name" data-no-i18n>' + esc(a.name) + '</span><span class="mono-note">' + fmtSize(a.size) + '</span>' +
        '<span class="remove" data-action="remove-attachment" data-index="' + i + '" title="移除">×</span></span>';
    }).join('');
  }
  function renderAttachmentTray() {
    var tray = $('#attachmentTray');
    if (tray) tray.innerHTML = attachmentTrayHTML();
    refreshEstimate();
  }
  function clearComposer() {
    pendingFiles = [];
    state.ui.draftText = '';
    save();
  }

  /* ---------------- 附件 ---------------- */
  var TEXT_EXT = /\.(txt|md|markdown|json|csv|tsv|log|js|jsx|ts|tsx|py|java|c|cpp|h|go|rs|html|css|xml|yaml|yml|sql)$/i;
  var DOC_EXT = /\.(pdf|docx?|xlsx?|pptx?)$/i;
  function isTextFile(file) {
    return file.type.indexOf('text/') === 0 || file.type === 'application/json' || TEXT_EXT.test(file.name);
  }
  function handleFiles(files) {
    Array.prototype.forEach.call(files || [], function (file) {
      if (file.type.indexOf('image/') === 0) {
        if (file.size > 8 * 1024 * 1024) { toast('图片超过 8 MB：' + file.name, 'warn'); return; }
        compressImage(file).then(function (a) {
          pendingFiles.push(a); renderAttachmentTray(); toast('已添加图片：' + a.name);
        }).catch(function () { toast('图片读取失败：' + file.name, 'err'); });
      } else if (isTextFile(file)) {
        if (file.size > 300 * 1024) { toast('文本文件超过 300 KB：' + file.name, 'warn'); return; }
        var reader = new FileReader();
        reader.onload = function () {
          pendingFiles.push({
            kind: 'text', name: file.name, size: file.size,
            type: file.type || 'text/plain', text: String(reader.result || '')
          });
          renderAttachmentTray(); toast('已添加文件：' + file.name);
        };
        reader.onerror = function () { toast('文件读取失败：' + file.name, 'err'); };
        reader.readAsText(file);
      } else if (DOC_EXT.test(file.name)) {
        if (file.size > 2 * 1024 * 1024) { toast('文档超过 2 MB：' + file.name, 'warn'); return; }
        var dr = new FileReader();
        dr.onload = function () {
          pendingFiles.push({ kind: 'file', name: file.name, size: file.size, type: file.type || 'application/octet-stream', dataUrl: String(dr.result || '') });
          renderAttachmentTray(); toast('已添加文档（base64）：' + file.name);
        };
        dr.onerror = function () { toast('文档读取失败：' + file.name, 'err'); };
        dr.readAsDataURL(file);
      } else {
        toast('暂不支持 ' + file.name + '，请转为图片或文本文件', 'warn');
      }
    });
  }
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var max = 1280, w = img.width, h = img.height;
          if (w > max || h > max) {
            var scale = max / Math.max(w, h);
            w = Math.round(w * scale); h = Math.round(h * scale);
          }
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          URL.revokeObjectURL(url);
          resolve({ kind: 'image', name: file.name, size: Math.round(dataUrl.length * 0.75), type: 'image/jpeg', dataUrl: dataUrl, w: w, h: h });
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image decode')); };
      img.src = url;
    });
  }
  function usName(m) {
    return (m.usage && m.usage.providerShort) || activeProvider().name;
  }
  function scrollChatBottom() {
    var el = $('#chatLog');
    if (el) el.scrollTop = el.scrollHeight;
  }
  function exportHistory() {
    var blob = new Blob([JSON.stringify({ version: 2, sessions: state.sessions }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'api-shell-history-' + dateStr() + '.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('历史对话已导出');
  }
  var speakingId = null;
  function speakText(text, id) {
    if (typeof speechSynthesis === 'undefined') { toast('当前浏览器不支持朗读', 'warn'); return; }
    if (speakingId === id) { speechSynthesis.cancel(); speakingId = null; return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(String(text || '').replace(/```[\s\S]*?```/g, '代码已省略'));
    var lang = (state.userMeta && state.userMeta.language) || '';
    u.lang = lang.indexOf('English') >= 0 ? 'en-US' : (lang === '中文' ? 'zh-CN' : 'zh-CN');
    u.rate = 1;
    speakingId = id;
    u.onend = u.onerror = function () { speakingId = null; };
    speechSynthesis.speak(u);
  }
  function toggleVoiceInput() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('当前浏览器不支持语音输入', 'warn'); return; }
    if (recognition) { recognition.stop(); recognition = null; return; }
    recognition = new SR();
    recognition.lang = (state.userMeta && state.userMeta.language && state.userMeta.language.indexOf('English') >= 0) ? 'en-US' : 'zh-CN';
    recognition.interimResults = false;
    var btn = $('#micBtn');
    if (btn) { btn.classList.add('listening'); btn.textContent = '[MIC] 监听中…'; }
    recognition.onresult = function (e) {
      var txt = e.results[0][0].transcript;
      var input = $('#chatInput');
      if (input) {
        input.value = (input.value ? input.value + ' ' : '') + txt;
        state.ui.draftText = input.value; save(); refreshEstimate();
      }
    };
    recognition.onend = recognition.onerror = function () {
      recognition = null;
      var b = $('#micBtn'); if (b) { b.classList.remove('listening'); b.textContent = '[MIC] 语音输入'; }
    };
    recognition.start();
  }
  function openMiniMenu(type, btn) {
    var pop = $('#miniMenuPop');
    if (!pop || !btn) return;
    var defs = type === 'thinking'
      ? [['auto', '跟随'], ['enabled', '开启'], ['disabled', '关闭']]
      : [['', '默认'], ['low', 'low'], ['medium', 'medium'], ['high', 'high']];
    var p = activeProvider();
    var cur = type === 'thinking' ? p.thinking : (p.reasoningEffort || '');
    pop.innerHTML = defs.map(function (d) {
      return '<div class="opt' + (String(cur) === d[0] ? ' sel' : '') + '" data-action="mini-menu-select" data-menu-type="' + type + '" data-menu-value="' + esc(d[0]) + '">' + esc(d[1]) + '</div>';
    }).join('');
    pop.hidden = false;
    var r = btn.getBoundingClientRect();
    var h = pop.offsetHeight || defs.length * 22 + 8;
    var left = Math.max(6, Math.min(r.left, window.innerWidth - 140));
    var top = r.top - h - 6;
    if (top < 6) top = r.bottom + 6;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  function ensureReasoningNode(id) {
    var msg = $('[data-msg-id="' + id + '"]');
    if (!msg) return null;
    var node = msg.querySelector('.reasoning');
    if (!node) {
      node = document.createElement('details');
      node.className = 'reasoning';
      node.innerHTML = '<summary>思考过程</summary><div class="reasoning-body" data-no-i18n></div>';
      var body = msg.querySelector('.msg-body');
      if (body) msg.insertBefore(node, body); else msg.appendChild(node);
    }
    return node;
  }

  /* ---------------- 交互 ---------------- */
  function switchView(view, tab) {
    state.ui.view = view;
    if (tab) state.ui.tab = tab;
    save(); renderApp();
    if (view === 'chat') { var i = $('#chatInput'); if (i) i.focus(); }
  }
  function newSession() {
    var s = { id: uid(), title: '会话 ' + (state.sessions.length + 1), createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    state.sessions.unshift(s); state.activeSessionId = s.id; clearComposer(); save(); switchView('chat');
  }
  function ensureSession() {
    if (activeSession()) return activeSession();
    var s = { id: uid(), title: '会话 1', createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    state.sessions.unshift(s); state.activeSessionId = s.id; save(); return s;
  }

  document.addEventListener('click', function (ev) {
    var pop = $('#miniMenuPop');
    var el = ev.target.closest('[data-action]');
    if (pop && !pop.hidden && (!el || el.getAttribute('data-action') !== 'mini-menu-select')) pop.hidden = true;
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'mini-menu') {
      var menuType = el.getAttribute('data-menu');
      if (menuType === 'effort' && activeProvider().thinking === 'disabled') {
        toast('思考已关闭，推理强度不可用', 'warn'); return;
      }
      openMiniMenu(menuType, el); return;
    }
    if (action === 'mini-menu-select') {
      var mt = el.getAttribute('data-menu-type'), mv = el.getAttribute('data-menu-value');
      var ap = activeProvider();
      if (mt === 'thinking') {
        ap.thinking = mv;
        if (mv === 'disabled') ap.reasoningEffort = '';
      } else {
        if (ap.thinking === 'disabled') { toast('思考已关闭，推理强度不可用', 'warn'); if (pop) pop.hidden = true; return; }
        ap.reasoningEffort = mv;
      }
      save();
      var btn = $(mt === 'thinking' ? '#thinkingBtn' : '#effortBtn');
      if (btn) {
        var label = mt === 'thinking' ? (THINK_LABELS[mv] || '跟随') : (EFFORT_LABELS[mv] || '默认');
        var b = btn.querySelector('b'); if (b) b.textContent = label;
      }
      if (mt === 'thinking') {
        var eb = $('#effortBtn');
        if (eb) {
          eb.disabled = mv === 'disabled';
          if (mv === 'disabled') { var elb = eb.querySelector('b'); if (elb) elb.textContent = '默认'; }
        }
        var es = $('[data-bind="provider.reasoningEffort"]');
        if (es) {
          es.disabled = mv === 'disabled';
          if (mv === 'disabled') es.value = '';
        }
      }
      if (pop) pop.hidden = true;
      return;
    }
    var id = el.getAttribute('data-id');
    var p = activeProvider();

    if (action === 'view-settings') return switchView('settings');
    if (action === 'view-chat') return switchView('chat');
    if (action === 'nav') { state.ui.tab = el.getAttribute('data-tab'); save(); return; }
    if (action === 'jump') {
      var t = document.getElementById(el.getAttribute('data-target'));
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); state.ui.tab = el.getAttribute('data-target').replace('sec-', ''); save(); }
      return;
    }
    if (action === 'new-session') return newSession();
    if (action === 'select-session') {
      state.activeSessionId = id; clearComposer(); save(); switchView('chat'); return;
    }
    if (action === 'delete-session') {
      ev.stopPropagation();
      state.sessions = state.sessions.filter(function (x) { return x.id !== id; });
      if (state.activeSessionId === id) state.activeSessionId = state.sessions.length ? state.sessions[0].id : null;
      save(); renderApp(); return;
    }
    if (action === 'clear-chat') {
      var s = activeSession(); if (s) { s.messages = []; s.updatedAt = Date.now(); clearComposer(); save(); renderApp(); } return;
    }
    if (action === 'rename-session') { renamingId = id; renderApp(true); return; }
    if (action === 'edit-message') { editingId = id; renderApp(true); return; }
    if (action === 'cancel-edit') { editingId = null; renderApp(true); return; }
    if (action === 'save-edit') {
      var ed = $('[data-role="edit-input"]');
      var val = ed ? ed.value.trim() : '';
      if (!val) { toast('消息内容不能为空', 'warn'); return; }
      var ses = activeSession(), idx = ses ? ses.messages.findIndex(function (m) { return m.id === id; }) : -1;
      if (idx < 0) return;
      var target = ses.messages[idx];
      target.content = val; target.rawContent = val; target.payload = renderTemplate(state.prompts.template, { input: val });
      delete target.attachments;
      ses.messages = ses.messages.slice(0, idx + 1);
      editingId = null;
      var ci = $('#chatInput'); if (ci) ci.value = '';
      state.ui.draftText = ''; pendingFiles = [];
      save(); renderApp(true); sendChat(true, id);
      return;
    }
    if (action === 'continue-generation') { sendChat(false, null, 'continue'); return; }
    if (action === 'speak') {
      var sm = null;
      if (s) s.messages.forEach(function (m) { if (m.id === id) sm = m; });
      speakText(sm ? sm.content : '', id); return;
    }
    if (action === 'voice-input') { toggleVoiceInput(); return; }
    if (action === 'toggle-flag') {
      var flag = el.getAttribute('data-flag');
      var cur = activeProvider();
      cur[flag] = !cur[flag];
      if (flag === 'webSearch' && cur[flag]) cur.deepSearch = false;
      if (flag === 'webSearch' && !cur[flag]) cur.deepSearch = false;
      save(); renderApp(true); return;
    }
    if (action === 'export-history') { exportHistory(); return; }
    if (action === 'import-history') { var hf = $('#historyFile'); if (hf) hf.click(); return; }
    if (action === 'attach') {
      var fi = $('#attachInput'); if (fi) fi.click(); return;
    }
    if (action === 'remove-attachment') {
      pendingFiles.splice(Number(el.getAttribute('data-index')), 1); renderAttachmentTray(); return;
    }
    if (action === 'select-provider') {
      if (!id) {
        var presetId = el.getAttribute('data-preset');
        var np = makeProvider(presetId);
        if (presetId === 'custom') {
          var n = state.providers.filter(function (x) { return x.presetId === 'custom'; }).length + 1;
          np = makeProvider('custom', String(n)); np.name = '自定义兼容接口 ' + n;
        }
        state.providers.push(np); id = np.id;
      }
      state.activeProviderId = id;
      state.balance.fetched = null;
      save(); renderApp(true); return;
    }
    if (action === 'delete-provider') {
      if (!confirm(tr('删除该提供商配置？此操作不可撤销。'))) return;
      state.providers = state.providers.filter(function (x) { return x.id !== id; });
      if (!state.providers.length) state.providers = [makeProvider('deepseek')];
      state.activeProviderId = state.providers[0].id; save(); renderApp(true); return;
    }
    if (action === 'toggle-key') {
      var inp = $('#apiKeyInput');
      if (inp) { inp.type = inp.type === 'password' ? 'text' : 'password'; el.textContent = inp.type === 'password' ? '显示' : '隐藏'; }
      return;
    }
    if (action === 'test-connection') return testConnection();
    if (action === 'query-balance') return queryBalance();
    if (action === 'add-variable') {
      state.variables.push({ key: '', value: '' }); save(); renderApp(true); return;
    }
    if (action === 'del-variable') {
      state.variables.splice(Number(el.getAttribute('data-index')), 1); save(); renderApp(true); return;
    }
    if (action === 'preset-prompt') {
      var preset = PROMPT_PRESETS.filter(function (x) { return x.id === id; })[0];
      if (preset) {
        if (!confirm(tr('用「' + preset.name + '」预设覆盖当前 system prompt 与消息模板？'))) return;
        state.prompts.system = preset.system; state.prompts.template = preset.template; save(); renderApp(true);
      }
      return;
    }
    if (action === 'estimate') return runEstimate();
    if (action === 'set-accent') {
      state.ui.accent = el.getAttribute('data-value'); save(); renderApp(true); return;
    }
    if (action === 'export-config') {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'api-shell-config-' + dateStr() + '.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      toast('配置已导出'); return;
    }
    if (action === 'import-config') { var f = $('#importFile'); if (f) f.click(); return; }
    if (action === 'reset-all') {
      if (!confirm(tr('重置所有设置、会话与用量？将清除本机保存的全部数据。'))) return;
      localStorage.removeItem(STORAGE_KEY); state = defaultState(); save(); renderApp(); toast('已重置'); return;
    }
    if (action === 'send') { sendChat(false); return; }
    if (action === 'regenerate') { sendChat(true, id); return; }
  });

  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.id === 'chatInput') {
      state.ui.draftText = el.value;
      refreshEstimate();
      save(); return;
    }
    if (el.id === 'estimatorText' || el.id === 'estimatorOut') {
      state.ui.estimateOutput = Number($('#estimatorOut') ? $('#estimatorOut').value : 512) || 0;
      save(); return;
    }
    var bind = el.getAttribute && el.getAttribute('data-bind');
    if (bind) applyBind(bind, el, true);
    if (el.getAttribute && el.getAttribute('data-price')) {
      var ap = activeProvider(), pr = getPrice(ap), f = el.getAttribute('data-price');
      pr[f] = f === 'c' ? el.value : Number(el.value);
      state.pricing[ap.id + ':' + ap.model] = pr; save();
      var chip = $('.topbar .chip b');
      if (chip) chip.textContent = ap.name + ' ' + ap.model;
    }
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.id === 'historyFile' && el.files && el.files[0]) {
      var hr = new FileReader();
      hr.onload = function () {
        try {
          var obj = JSON.parse(hr.result);
          var list = obj.sessions || obj;
          if (!Array.isArray(list)) throw new Error('格式不正确');
          if (!confirm(tr('导入会覆盖当前全部会话，确定继续？'))) return;
          state.sessions = list;
          state.activeSessionId = list.length ? list[0].id : null;
          save(); renderApp(); toast('历史对话已导入');
        } catch (e) { toast('导入失败：' + e.message, 'err'); }
      };
      hr.readAsText(el.files[0]); el.value = ''; return;
    }
    if (el.id === 'attachInput') {
      if (el.files && el.files.length) handleFiles(el.files);
      el.value = '';
      return;
    }
    if (el.id === 'importFile' && el.files && el.files[0]) {
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var obj = JSON.parse(reader.result);
          if (!obj.providers || !obj.ui) throw new Error('配置格式不正确');
          state = obj; save(); renderApp(); toast('配置已导入');
        } catch (e) { toast('导入失败：' + e.message, 'err'); }
      };
      reader.readAsText(el.files[0]); return;
    }
    var bind = el.getAttribute && el.getAttribute('data-bind');
    if (bind && (el.tagName === 'SELECT' || el.type === 'checkbox')) applyBind(bind, el, false);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.target.id === 'chatInput' && ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault(); sendChat(false); return;
    }
    if (ev.target.getAttribute && ev.target.getAttribute('data-role') === 'rename-input') {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        var s = state.sessions.filter(function (x) { return x.id === ev.target.getAttribute('data-id'); })[0];
        if (s && ev.target.value.trim()) s.title = ev.target.value.trim();
        renamingId = null; save(); renderApp(true);
      } else if (ev.key === 'Escape') { renamingId = null; renderApp(true); }
    }
  });

  document.addEventListener('paste', function (ev) {
    if (!ev.target || ev.target.id !== 'chatInput') return;
    var files = ev.clipboardData && ev.clipboardData.files;
    if (files && files.length) { ev.preventDefault(); handleFiles(files); }
  });
  document.addEventListener('dragover', function (ev) {
    var box = ev.target && ev.target.closest && ev.target.closest('.composer');
    if (!box) return;
    ev.preventDefault();
    box.classList.add('dragover');
  });
  document.addEventListener('dragleave', function (ev) {
    var box = ev.target && ev.target.closest && ev.target.closest('.composer');
    if (box) box.classList.remove('dragover');
  });
  document.addEventListener('drop', function (ev) {
    var box = ev.target && ev.target.closest && ev.target.closest('.composer');
    if (!box) return;
    ev.preventDefault(); box.classList.remove('dragover');
    if (ev.dataTransfer && ev.dataTransfer.files) handleFiles(ev.dataTransfer.files);
  });

  function applyBind(bind, el, isInput) {
    var val = el.type === 'checkbox' ? el.checked : el.value;
    if (['provider.webSearch', 'provider.deepSearch', 'provider.readUrl', 'provider.safetyCheck', 'provider.imageModeration'].indexOf(bind) >= 0) {
      val = (val === true || val === 'true');
    }
    try {
      if (bind.indexOf('provider.') === 0) setPath(activeProvider(), bind.slice(9), val);
      else setPath(state, bind, val);
      save();
      if (bind === 'provider.currency' || bind === 'provider.model') {
        var chip = $('.topbar .chip b'); if (chip) chip.textContent = activeProvider().name + ' ' + activeProvider().model;
      }
      if (bind === 'ui.lang') { save(); renderApp(true); return; }
      if (bind === 'provider.thinking') {
        var off = val === 'disabled';
        var es = $('[data-bind="provider.reasoningEffort"]');
        if (es) { es.disabled = off; if (off) { es.value = ''; activeProvider().reasoningEffort = ''; save(); } }
        var eb = $('#effortBtn');
        if (eb) {
          eb.disabled = off;
          if (off) { var b = eb.querySelector('b'); if (b) b.textContent = '默认'; }
        }
      }
      if (el.getAttribute('data-live') === 'preview') {
        var box = $('#previewBox'); if (box) box.innerHTML = previewHTML();
        var cnt = el.closest('.panel').querySelector('.tag');
        if (cnt) cnt.textContent = el.value.length + ' chars';
      }
    } catch (e) { toast('保存失败：' + e.message, 'err'); }
  }

  /* ---------------- 网络 ---------------- */
  function authHeaders(p) {
    var h = { 'Content-Type': 'application/json' };
    if (p.apiKey) h.Authorization = 'Bearer ' + p.apiKey;
    return h;
  }
  function apiUrl(p, suffix) {
    var base = String(p.baseUrl || '').replace(/\/+$/, '');
    if (/^https?:\/\//i.test(suffix)) return suffix;
    return base + suffix;
  }

  async function testConnection() {
    var p = activeProvider();
    var out = $('#testResult');
    if (!p.baseUrl) { toast('请先填写 Base URL', 'warn'); return; }
    if (out) out.textContent = '> GET ' + apiUrl(p, '/models') + ' ...';
    try {
      var res = await fetch(apiUrl(p, '/models'), { headers: authHeaders(p) });
      var txt = await res.text();
      var data = {};
      try { data = JSON.parse(txt); } catch (e) {}
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + txt.slice(0, 220));
      var ids = (data.data || []).map(function (m) { return m.id; }).filter(Boolean);
      if (ids.length) { p.models = ids; }
      p.lastTest = 'OK ' + nowStr() + ' · ' + ids.length + ' models';
      save(); renderApp(true);
      toast('连接成功，获取到 ' + ids.length + ' 个模型');
    } catch (e) {
      p.lastTest = 'FAIL ' + e.message;
      save(); renderApp(true);
      toast('连接失败：' + e.message, 'err');
    }
  }

  async function queryBalance() {
    var p = activeProvider();
    var url = p.balanceUrl || (p.balancePath ? apiUrl(p, p.balancePath) : '');
    if (!url) {
      toast('该提供商无公开余额 API；请在开放平台查看或手动填写余额', 'warn');
      if (p.platform) window.open(p.platform, '_blank', 'noopener');
      return;
    }
    if (!p.apiKey) { toast('请先配置 API Key', 'warn'); return; }
    toast('正在查询余额…');
    try {
      var res = await fetch(url, { headers: { Authorization: 'Bearer ' + p.apiKey } });
      var txt = await res.text();
      var d = {};
      try { d = JSON.parse(txt); } catch (e) {}
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + txt.slice(0, 180));
      var amount = null, cur = p.currency || 'CNY';
      if (p.id === 'deepseek') {
        var infos = d.balance_infos || [];
        var pick = infos.filter(function (x) { return x.currency === cur; })[0] || infos[0];
        if (pick) { amount = Number(pick.total_balance); cur = pick.currency; }
      } else if (p.id === 'openrouter') {
        amount = Number(d.total_credits) - Number(d.total_usage);
      } else if (p.id === 'siliconflow') {
        amount = Number((d.data || {}).totalBalance); cur = 'CNY';
      } else if (p.id === 'stepfun') {
        amount = Number(d.balance); cur = 'CNY';
      } else {
        amount = Number(d.balance != null ? d.balance : (d.data || {}).balance);
      }
      if (amount == null || isNaN(amount)) throw new Error('响应中没有识别到余额字段');
      state.balance.fetched = { amount: amount, currency: cur, at: nowStr(), provider: p.name };
      save(); renderApp(true); toast('余额：' + money(amount, cur));
    } catch (e) {
      toast('余额查询失败：' + e.message + (e.message.indexOf('Failed to fetch') >= 0 ? '（可能是跨域限制，请改用手动余额）' : ''), 'err');
    }
  }

  function runEstimate() {
    var text = $('#estimatorText') ? $('#estimatorText').value : '';
    var outN = Number($('#estimatorOut') ? $('#estimatorOut').value : 0) || 0;
    var p = activeProvider(), pr = getPrice(p);
    var r = estimateTokens(text);
    var inCost = r.total * pr.i / 1000000, outCost = outN * pr.o / 1000000;
    var box = $('#estimatorResult');
    if (!box) return;
    box.innerHTML =
      '<span class="k">text</span> = ' + text.length + ' chars\n' +
      '<span class="k">tokens(input)</span> ≈ ' + r.total + '  [CJK ' + r.cjk + ' · EN ' + r.words + ' · NUM ' + r.nums + ' · punctuation ' + r.punct + ']\n' +
      '<span class="k">tokens(output)</span> = ' + outN + ' (假设)\n' +
      '<span class="k">model</span> = ' + esc(p.model) + '  ' + esc(pr.c) + ' / 1M tokens\n' +
      '<span class="k">cost(input)</span> ≈ ' + money(inCost, pr.c) + '\n' +
      '<span class="k">cost(output)</span> ≈ ' + money(outCost, pr.c) + '\n' +
      '<span class="k">cost(total)</span> ≈ <span class="v">' + money(inCost + outCost, pr.c) + '</span>';
  }

  /* ---------------- 聊天 ---------------- */
  async function sendChat(isRegenerate, msgId, mode) {
    if (streaming) return;
    var isContinue = mode === 'continue';
    var s = ensureSession(), p = activeProvider();
    var input = $('#chatInput');
    var text = (isRegenerate || isContinue) ? '' : (input ? input.value.trim() : '');
    if (!isRegenerate && !isContinue && !text && !pendingFiles.length) { toast('请输入内容或添加附件', 'warn'); return; }
    if (!p.apiKey) { toast('请先在设置中配置 API Key', 'warn'); switchView('settings', 'providers'); return; }
    if (!p.baseUrl || !p.model) { toast('请填写 Base URL 与模型名', 'warn'); switchView('settings', 'providers'); return; }

    var templateText = renderTemplate(state.prompts.template, { input: text });
    var payload = templateText, displayAttachments = [];
    if (!isRegenerate && !isContinue && pendingFiles.length) {
      var parts = [], images = [];
      pendingFiles.forEach(function (f) {
        displayAttachments.push({ name: f.name, size: f.size, kind: f.kind });
        if (f.kind === 'image') {
          parts.push('[图片：' + f.name + ']');
          images.push({ type: 'image_url', image_url: { url: f.dataUrl, detail: 'auto' } });
        } else if (f.kind === 'file') {
          parts.push('--- 文档：' + f.name + '（' + f.type + '，' + fmtSize(f.size) + '）---\n' + f.dataUrl);
        } else {
          parts.push('--- 文件：' + f.name + ' ---\n' + f.text);
        }
      });
      var extra = '\n\n' + parts.join('\n\n');
      if (images.length) payload = [{ type: 'text', text: templateText + extra }].concat(images);
      else payload = templateText + extra;
    }
    var displayContent = text + (displayAttachments.length ? '\n\n[附件] ' + displayAttachments.map(function (a) { return a.name; }).join('、') : '');

    var original = text;
    if (!isRegenerate && !isContinue) {
      s.messages.push({
        id: uid(), role: 'user', content: displayContent, rawContent: text, payload: payload,
        attachments: displayAttachments, ts: nowStr()
      });
      clearComposer();
    } else if (isRegenerate) {
      var idx = s.messages.findIndex(function (m) { return m.id === msgId; });
      if (idx < 0) return;
      s.messages = s.messages.slice(0, idx);
      var lastUser = s.messages.slice().reverse().filter(function (m) { return m.role === 'user'; })[0];
      original = lastUser ? (lastUser.rawContent || lastUser.content) : '';
    } else {
      var lastU = s.messages.slice().reverse().filter(function (m) { return m.role === 'user'; })[0];
      original = lastU ? (lastU.rawContent || lastU.content) : '';
    }
    s.updatedAt = Date.now();
    if (!s.title || s.title.indexOf('会话') === 0) s.title = (original || (displayAttachments.length ? '[附件] ' + displayAttachments[0].name : s.title)).slice(0, 22);

    var aid = uid();
    var aMsg = { id: aid, role: 'assistant', content: '', reasoning: '', ts: nowStr(), streaming: true, usage: null };
    s.messages.push(aMsg);
    streaming = true; save(); renderApp();

    var sysText = renderTemplate(state.prompts.system, {});
    var um = state.userMeta || {};
    sysText += '\n\n[用户元信息] 语言：' + (um.language || '未指定') + '；所在地：' + (um.region || '未指定');
    var payloadMessages = [{ role: 'system', content: sysText }];
    var lim = Math.max(0, Number(p.historyLimit) || 0);
    var history = s.messages.filter(function (m) { return m !== aMsg && !m.streaming && m.content && !m.error; });
    if (lim) history = history.slice(-lim);
    history.forEach(function (m) {
      payloadMessages.push({ role: m.role, content: m.role === 'user' ? (m.payload || m.content) : m.content });
    });
    if (isContinue) payloadMessages.push({ role: 'user', content: '请继续上面的回答，不要重复已有内容。' });

    var body = {
      model: p.model, messages: payloadMessages, stream: true,
      temperature: Number(p.temperature) || 0, max_tokens: Number(p.maxTokens) || 2048
    };
    if (p.thinking === 'enabled') {
      body.thinking = { type: 'enabled' };
      if ((p.presetId === 'anthropic' || p.id === 'anthropic') && Number(p.thinkingBudget) > 0) {
        body.thinking.budget_tokens = Number(p.thinkingBudget);
      }
    } else if (p.thinking === 'disabled') {
      body.thinking = { type: 'disabled' };
    }
    if (p.reasoningEffort && ['openai', 'openrouter', 'custom'].indexOf(p.presetId || p.id) >= 0) {
      body.reasoning_effort = p.reasoningEffort;
    }
    if (p.deepSearch && p.thinking !== 'disabled') body.thinking = { type: 'enabled' };
    var needSearch = !!(p.webSearch || p.deepSearch);
    var tools = [];
    if (p.readUrl) tools.push({ type: 'deepseek_read_url', name: 'deepseek_read_url' });
    if (needSearch) tools.push({ type: 'deepseek_web_search', name: 'deepseek_web_search' });
    if (tools.length && (p.presetId === 'deepseek' || p.id === 'deepseek')) body.tools = tools;
    if (p.safetyCheck && (p.presetId === 'deepseek' || p.id === 'deepseek')) {
      body.safety_check = { level: 'high' };
      if (p.imageModeration) body.safety_check.image_moderation = true;
    }
    if (['deepseek', 'custom'].indexOf(p.presetId || p.id) >= 0) {
      body.user_metadata = { language: um.language || '', region: um.region || '' };
    }
    var started = Date.now(), usage = null, full = '', fullReasoning = '', done = false;

    try {
      var res = await fetch(apiUrl(p, '/chat/completions'), {
        method: 'POST', headers: authHeaders(p), body: JSON.stringify(body)
      });
      if (!res.ok) {
        var errText = await res.text();
        throw new Error('HTTP ' + res.status + ' ' + errText.slice(0, 300));
      }
      if (!res.body) throw new Error('浏览器不支持流式响应');
      var reader = res.body.getReader(), decoder = new TextDecoder('utf-8'), buffer = '';
      while (true) {
        var rd = await reader.read();
        if (rd.done) break;
        buffer += decoder.decode(rd.value, { stream: true }).replace(/\r\n/g, '\n');
        var chunks = buffer.split('\n\n'); buffer = chunks.pop();
        for (var ci = 0; ci < chunks.length; ci++) {
          var lines = chunks[ci].split('\n');
          for (var li = 0; li < lines.length; li++) {
            var line = lines[li].trim();
            if (line.indexOf('data:') !== 0) continue;
            var data = line.slice(5).trim();
            if (data === '[DONE]') { done = true; continue; }
            var obj;
            try { obj = JSON.parse(data); } catch (e) { continue; }
            if (obj.usage) usage = obj.usage;
            var choice = (obj.choices || [])[0];
            if (choice) {
              var delta = choice.delta && choice.delta.content != null ? choice.delta.content : (choice.message && choice.message.content);
              if (delta) {
                full += delta; aMsg.content = full;
                var node = $('[data-msg-id="' + aid + '"] .msg-body');
                if (node) node.innerHTML = mdLite(full) + '<span class="cursor">_</span>';
                var log = $('#chatLog'); if (log) log.scrollTop = log.scrollHeight;
              }
              var rdelta = choice.delta ? (choice.delta.reasoning_content || choice.delta.reasoning || '') : '';
              if (!rdelta && choice.message) rdelta = choice.message.reasoning_content || choice.message.reasoning || '';
              if (rdelta) {
                fullReasoning += rdelta; aMsg.reasoning = fullReasoning;
                var rnode = ensureReasoningNode(aid);
                if (rnode) {
                  var rb = rnode.querySelector('.reasoning-body');
                  if (rb) rb.innerHTML = mdLite(fullReasoning);
                }
              }
            }
          }
        }
        if (done) break;
      }
      if (!full && !fullReasoning && !done) throw new Error('未收到任何内容');
    } catch (e) {
      full = aMsg.content || ('[ERROR] ' + e.message + '\n\n// 若是 Failed to fetch：请检查网络 / CORS 限制，或改用支持浏览器的兼容网关。');
      aMsg.error = true;
      toast('请求失败：' + e.message, 'err');
    }

    aMsg.content = full; aMsg.reasoning = fullReasoning; aMsg.streaming = false;
    var promptTokens = usage ? (usage.prompt_tokens || usage.input_tokens || 0) : est(JSON.stringify(payloadMessages));
    var completionTokens = usage ? (usage.completion_tokens || usage.output_tokens || 0) : est(full);
    var cached = 0, reasoningTokens = 0;
    if (usage) {
      var det = usage.prompt_tokens_details || usage.input_tokens_details || {};
      cached = Number(det.cached_tokens || det.cache_read_input_tokens || 0);
      var odet = usage.completion_tokens_details || usage.output_tokens_details || {};
      reasoningTokens = Number(odet.reasoning_tokens || 0);
    }
    var pr = getPrice(p);
    var cost = calcCost({ prompt: promptTokens, completion: completionTokens, cached: cached }, pr);
    aMsg.usage = {
      prompt: promptTokens, completion: completionTokens, cached: cached,
      reasoningTokens: reasoningTokens,
      cost: cost.amount, currency: cost.currency, estimated: !usage,
      provider: p.name + ' / ' + p.model, providerShort: p.name,
      latency: Date.now() - started
    };
    streaming = false; s.updatedAt = Date.now(); save(); renderApp();
  }

  /* ---------------- 启动 ---------------- */
  if (typeof mermaid !== 'undefined') {
    try { mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose' }); } catch (e) {}
  }
  state = loadState();
  // 首次打开：直接进入设置（默认 ui.view = settings）
  if (!localStorage.getItem(STORAGE_KEY)) { state.ui.view = 'settings'; state.ui.tab = 'overview'; save(); }
  renderApp();
})();
