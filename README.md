# WordMaster — 高中英文背單字系統

基於 Google Apps Script + Google Spreadsheet + GitHub Pages 建構的免費單字學習平台。
教師透過後台管理單字庫，學生透過前台練習，無需安裝任何軟體，瀏覽器即可使用。

---

## 系統角色

| 角色 | 入口 | 說明 |
|------|------|------|
| 學生 | `docs/index.html` | 練習單字、測驗 |
| 教師 | `docs/admin.html` | 管理單字庫（需密碼登入） |

---

## 功能規格

### 前台：學生練習介面（`docs/index.html`）

#### 1. 單字卡翻面練習
- 一次顯示一張卡片，正面顯示英文單字
- 點擊卡片翻面，顯示中文意思 + 例句
- 提供「認識」/ 「不認識」按鈕，記錄作答結果
- 顯示目前進度（第 X 張 / 共 Y 張）
- 支援隨機排序或按順序排列

#### 2. 輸入拼寫測驗
- 顯示中文意思（與例句），學生輸入英文拼寫
- 即時判斷對錯，答錯顯示正確答案與差異標示
- 測驗結束後顯示得分與錯誤單字清單

#### 3. 隨機選擇題測驗
- 每題顯示一個英文單字，提供 4 個中文選項（1 個正確 + 3 個隨機干擾）
- 選答後立即顯示對錯，並標示正確答案
- 測驗結束後顯示總分與作答摘要

#### 4. 記憶曲線複習策略
- 採用間隔重複（Spaced Repetition）邏輯
- 根據學生每次作答結果，將單字分為三個熟悉度等級：
  - 🔴 不熟（答錯 2 次以上）→ 每次練習必出現
  - 🟡 普通（答對 1 次）→ 每隔 1 輪出現一次
  - 🟢 熟悉（答對 3 次以上）→ 每隔 3 輪出現一次
- 熟悉度記錄存在瀏覽器 `localStorage`（不需登入）
- 首頁顯示複習提醒：「你有 X 個單字需要複習」

---

### 後台：教師管理介面（`docs/admin.html`）

#### 登入
- 密碼保護，密碼存在 Spreadsheet `config` 工作表
- 登入後狀態存在 `sessionStorage`，重整不登出

#### 1. 新增單字
- 表單欄位：英文單字、中文意思、例句（選填）、難度等級（1–5）
- 新增後即時顯示在列表中

#### 2. 批次匯入單字
- 支援貼上 CSV 格式文字匯入
- CSV 格式：`英文,中文,例句,難度`
- 匯入前預覽確認，顯示筆數與格式錯誤提示

#### 3. 編輯／刪除單字
- 列表顯示所有單字（含搜尋與篩選難度）
- 每筆資料提供「編輯」與「刪除」按鈕
- 刪除使用軟刪除（不真正移除資料）

---

## Spreadsheet 資料結構

### `data` 工作表（單字庫）

| 欄 | 欄位名稱 | 說明 | 範例 |
|----|---------|------|------|
| A | id | 唯一識別碼（自動產生） | `1710000001234` |
| B | createdAt | 建立時間（ISO 格式） | `2025-03-10T10:00:00` |
| C | word | 英文單字 | `ambiguous` |
| D | meaning | 中文意思 | `模糊不清的` |
| E | sentence | 例句（可空白） | `The instructions were ambiguous.` |
| F | level | 難度等級 1–5 | `3` |
| G | status | `active` / `deleted` | `active` |

### `config` 工作表（系統設定）

| key | value |
|-----|-------|
| adminPassword | （教師設定的密碼） |
| systemTitle | WordMaster |

---

## 技術架構

```
後端：Google Apps Script (GAS)
  └── 部署為 Web App API
  └── 提供 getWords / addWord / updateWord / deleteWord / batchImport / verifyAdmin

資料庫：Google Spreadsheet
  └── data 工作表（單字庫）
  └── config 工作表（系統設定）

前端：GitHub Pages（/docs 目錄）
  └── Bootstrap 5（CDN）
  └── Vanilla JS
  └── localStorage 存學生的熟悉度進度
```

---

## 開發任務清單

### GAS 後端（`gas/Code.gs`）
- [ ] `getWords` — 取得所有 active 單字
- [ ] `addWord` — 新增單字
- [ ] `updateWord` — 編輯單字
- [ ] `deleteWord` — 軟刪除單字
- [ ] `batchImport` — 批次新增（接受陣列）
- [ ] `verifyAdmin` — 驗證密碼

### 前台（`docs/index.html` + `docs/js/main.js`）
- [ ] 單字卡翻面元件
- [ ] 拼寫測驗模式
- [ ] 選擇題測驗模式
- [ ] localStorage 熟悉度記錄
- [ ] 記憶曲線複習提醒

### 後台（`docs/admin.html` + `docs/js/admin.js`）
- [ ] 登入遮罩
- [ ] 單字列表（含搜尋、篩選）
- [ ] 新增單字表單
- [ ] 批次 CSV 匯入
- [ ] 編輯 / 刪除功能

---

## 給 Copilot 的開發指令範例

開始建立整個系統時，使用以下指令：

```
依照 README.md 的功能規格與 copilot-instructions.md 的技術規範，
幫我建立 WordMaster 背單字系統的所有檔案。
從 gas/Code.gs 開始，然後依序產出所有前端檔案。
```

新增單一功能時：

```
依照專案規範，幫我在 docs/js/main.js 實作「記憶曲線複習策略」，
熟悉度資料存在 localStorage，key 為 'wordmaster_progress'。
```