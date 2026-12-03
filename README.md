# api-shell

终端风格的 API 控制台（纯前端、无构建步骤）。首次打开直接进入设置页，配置完成后可切换到聊天。

## 快速开始

1. 用任意静态服务器打开 `index.html`（例如 `python -m http.server 8000`），不要直接双击 `file://` 打开，部分浏览器会限制本地文件访问。
2. 在「设置 → 模型提供商」选择服务商（DeepSeek / OpenAI / Anthropic / Kimi / 智谱 / 百炼 / SiliconFlow / OpenRouter / MiniMax / 阶跃星辰 / 自定义兼容接口）。
3. 填写 Base URL、API Key、模型名，点击「测试连接并拉取模型」验证。
4. 点击顶栏「聊天」开始对话。

旧版 demo 仍然可以在线访问：<https://cdn.deepseek.com/chat-demo>。

## 功能

- **设置**：全部设置位于右侧主区域，分状态概览、提供商、提示词/变量、余额/定价、通用/数据五个分区；侧栏高亮随滚动同步。
- **提供商**：每个预设都带开放平台、API 文档和定价页链接；支持自定义 OpenAI 兼容接口、Base URL、Key、模型、temperature、最大输出、上下文条数。
- **提示词**：System Prompt、消息模板、自定义变量与内置变量（`{{date}}`、`{{input}}`、`{{model}}` 等），4 套预设与实时渲染预览。
- **思考 / 搜索**：思考模式（跟随 / 开启 / 关闭）、推理强度（OpenAI / OpenRouter / 自定义）、思考预算；联网搜索、深度思考搜索、阅读链接、内容安全与图片审核。关闭思考时强度控件自动禁用。
- **用户元信息**：界面语言、用户语言、所在地；后两者写入 system prompt 并随请求发送元数据。
- **附件**：图片（≤8MB 自动压缩为 JPEG）、文本/代码（≤300KB）、PDF/Word/Excel/PPT（≤2MB，以 base64 随请求发送，是否可解析取决于模型）；支持点击选择、粘贴和拖放。
- **消息**：Markdown（含表格、列表、链接）与 Mermaid 图表；编辑消息、重新生成、继续生成、朗读回答、语音输入。
- **会话**：自动/手动标题、重命名、删除、新建；历史对话导出与导入（导入会覆盖已有会话）。
- **计费**：按提供商参考定价和启发式 tokenizer 估算；支持 API 查询余额（DeepSeek / Kimi / SiliconFlow / OpenRouter / 阶跃）或手动填写；聊天区显示余额、本次预估与会话累计消耗。
- **界面**：简体中文 / 繁體中文 / English；终端配色、扫描线、紧凑模式。

## 数据与隐私

配置、API Key、会话和用量都保存在浏览器 `localStorage`，不会上传到服务器。清除浏览器数据会丢失这些配置；共享设备上请谨慎使用。配置与历史对话可导出为 JSON 备份。

## 说明

- 定价表为参考值，峰谷计价按谷时价填入，请以官方定价页为准。
- tokenizer 为字符级启发式估算（中日韩 1 字≈1 token，英文 4 字符≈1 token），与真实分词可能有 ±20% 误差；实际账单以 API 返回的 `usage` 为准。
- 直接调用服务商 API 可能受 CORS 限制；遇到 `Failed to fetch` 时可改用支持浏览器的兼容网关。
- 搜索 / 阅读链接 / 安全审核字段是 DeepSeek 服务端工具参数，其他提供商可能忽略。

## 文件

- `index.html` — 新入口
- `static/terminal/terminal.js` — 应用逻辑
- `static/terminal/terminal.css` — 终端风格样式
- `static/terminal/i18n.js` — 简中/繁中/英文词典
- `static/terminal/marked.min.js`、`mermaid.min.js` — 本地 Markdown / Mermaid 渲染库
- `index.legacy.html` — 旧版入口备份

其他语言：[繁體中文](README.zh-TW.md) · [English](README.en.md)
