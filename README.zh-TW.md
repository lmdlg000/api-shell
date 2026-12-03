# api-shell

終端機風格的 API 控制台（純前端、無需建置）。首次開啟會直接进入設定頁，設定完成後可切換到聊天。

## 快速開始

1. 用任意靜態伺服器開啟 `index.html`（例如 `python -m http.server 8000`）；部分瀏覽器會限制 `file://` 本機檔案存取。
2. 在「設定 → 模型提供商」選擇服務商（DeepSeek / OpenAI / Anthropic / Kimi / 智譜 / 百鍊 / SiliconFlow / OpenRouter / MiniMax / 階躍星辰 / 自訂相容介面）。
3. 填寫 Base URL、API Key、模型名稱，點「測試連線並拉取模型」驗證。
4. 點頂欄「聊天」開始對話。

舊版 demo 仍可線上存取：<https://cdn.deepseek.com/chat-demo>。

## 功能

- **設定**：所有設定位於右側主區域，分為狀態總覽、提供商、提示詞/變數、餘額/定價、一般/資料五個分區；側欄高亮隨捲動同步。
- **提供商**：每張預設卡片都附開放平台、API 文件與定價頁連結；支援自訂 OpenAI 相容介面、Base URL、金鑰、模型、temperature、最大輸出、上下文條數。
- **提示詞**：System Prompt、訊息範本、自訂變數與內建變數（`{{date}}`、`{{input}}`、`{{model}}` 等），4 組預設與即時預覽。
- **思考 / 搜尋**：思考模式（跟隨 / 開啟 / 關閉）、推理強度（OpenAI / OpenRouter / 自訂）、思考預算；聯網搜尋、深度思考搜尋、閱讀連結、內容安全與圖片稽核。關閉思考時強度控制項自動停用。
- **使用者後設資料**：介面語言、使用者語言、所在地；後兩者寫入 system prompt 並隨請求傳送後設資料。
- **附件**：圖片（≤8MB 自動壓縮為 JPEG）、文字/程式碼（≤300KB）、PDF/Word/Excel/PPT（≤2MB，以 base64 隨請求傳送，能否解析取決於模型）；支援點選、貼上與拖放。
- **訊息**：Markdown（含表格、清單、連結）與 Mermaid 圖表；編輯訊息、重新產生、繼續產生、朗讀回答、語音輸入。
- **工作階段**：自動/手動標題、重新命名、刪除、新增；歷史對話匯出與匯入（匯入會覆蓋現有對話）。
- **計費**：依提供商參考定價與啟發式 tokenizer 估算；支援 API 查詢餘額（DeepSeek / Kimi / SiliconFlow / OpenRouter / 階躍）或手動填寫；聊天區顯示餘額、本次預估與工作阶段累計消耗。
- **介面**：簡體中文 / 繁體中文 / English；終端機配色、掃描線、緊湊字級。

## 資料與隱私

設定、API Key、工作階段與用量都存放在瀏覽器 `localStorage`，不會上傳到伺服器。清除瀏覽器資料會遺失這些設定；共用裝置請謹慎使用。設定與歷史對話可匯出為 JSON 備份。

## 說明

- 定價表為參考值，尖離峰計價以離峰價填入，請以官方定價頁為準。
- tokenizer 為字元級啟發式估算（中日韓 1 字≈1 token，英文 4 字元≈1 token），與實際分詞可能有 ±20% 誤差；實際帳單以 API 回傳的 `usage` 為準。
- 直接呼叫服務商 API 可能受 CORS 限制；遇到 `Failed to fetch` 時可改用支援瀏覽器的相容閘道。
- 搜尋 / 閱讀連結 / 安全稽核欄位是 DeepSeek 服務端工具參數，其他提供商可能忽略。

## 檔案

- `index.html` — 新入口
- `static/terminal/terminal.js` — 應用程式邏輯
- `static/terminal/terminal.css` — 終端機風格樣式
- `static/terminal/i18n.js` — 簡中/繁中/英文字典
- `static/terminal/marked.min.js`、`mermaid.min.js` — 本機 Markdown / Mermaid 渲染函式庫
- `index.legacy.html` — 舊版入口備份

其他語言：[简体中文](README.md) · [English](README.en.md)
