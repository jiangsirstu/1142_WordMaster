# GitHub Copilot 專案指令

你是這個專案的開發助理。每次回應前必須完整遵守以下所有規則，不得偏離。
當使用者要求建立功能或檔案時，直接產出完整可運行的程式碼，不要只給片段或說明。

---

## 專案架構

本專案使用以下技術棧，禁止使用其他框架或工具：

```
my-project/                   ← repo 根目錄
├── .github/
│   └── copilot-instructions.md  ← 本檔案
├── README.md
├── DEPLOY.md                 ← 部署步驟
├── gas/
│   └── Code.gs               ← GAS 後端（備份用，實際在 Google 雲端執行）
└── docs/                     ← GitHub Pages 發布來源
    ├── index.html            ← 前台（公開頁面）
    ├── admin.html            ← 後台（管理介面，密碼保護）
    ├── js/
    │   ├── config.js         ← GAS URL 設定（唯一需手動填寫之處）
    │   ├── api.js            ← 所有對 GAS 的 fetch 呼叫
    │   ├── main.js           ← 前台邏輯
    │   └── admin.js          ← 後台邏輯
    └── css/
        └── custom.css        ← 自訂樣式（搭配 Bootstrap 5）
```

GitHub Pages 設定：Settings → Pages → Branch: main, Folder: `/docs`

---

## 技術棧規定

| 層級 | 技術 | 規定 |
|------|------|------|
| 前端 | HTML + Bootstrap 5 + Vanilla JS | CDN 引入，**禁止**使用打包工具 |
| 後端 | Google Apps Script (GAS) | 部署為 Web App，提供 REST-like API |
| 資料庫 | Google Spreadsheet | 工作表：`data`（資料）、`config`（設定） |
| 託管 | GitHub Pages | 發布來源固定為 `/docs` 目錄 |

Bootstrap 5 CDN（固定使用此版本）：
```html
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
```

---

## GAS 後端規則（`gas/Code.gs`）

### API 結構（必須遵守）

所有 GET 請求用 `?action=xxx` 路由，所有 POST 請求用 body 的 `action` 欄位路由。
所有回傳格式統一為 `{ success: true/false, data: ..., error: ... }`。

```javascript
// ===== 設定區（頂部宣告）=====
const SHEET_ID = 'YOUR_SPREADSHEET_ID'; // 使用者替換
const DATA_SHEET = 'data';
const CONFIG_SHEET = 'config';

// ===== 主路由 =====
function doGet(e) {
  const action = e.parameter.action;
  try {
    switch(action) {
      case 'getRecords': return createResponse(getRecords(e.parameter));
      default: return createResponse({ success: false, error: '未知的 action' });
    }
  } catch(err) {
    return createResponse({ success: false, error: err.message });
  }
}

function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  try {
    switch(payload.action) {
      case 'addRecord':    return createResponse(addRecord(payload));
      case 'updateRecord': return createResponse(updateRecord(payload));
      case 'deleteRecord': return createResponse(deleteRecord(payload));
      case 'verifyAdmin':  return createResponse(verifyAdmin(payload));
      default: return createResponse({ success: false, error: '未知的 action' });
    }
  } catch(err) {
    return createResponse({ success: false, error: err.message });
  }
}

// ===== CORS 回應包裝 =====
function createResponse(data) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
```

### GAS 程式碼規定
- 每個函式都必須有 `try/catch`，catch 回傳 `{ success: false, error: e.message }`
- 刪除一律「軟刪除」：將 `status` 欄位設為 `'deleted'`，絕對不刪除資料列
- ID 格式：`new Date().getTime() + Math.floor(Math.random()*900+100)`
- Spreadsheet ID 只能從頂部 `const SHEET_ID` 讀取，禁止 hardcode 在函式內

---

## 前端規則（`docs/` 目錄）

### config.js（結構固定）
```javascript
// 唯一需要使用者修改的設定檔
const CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec',
  SYSTEM_TITLE: '系統名稱',
};
```

### api.js（所有 fetch 必須經過這裡）
```javascript
const API = {
  // 取得資料（GET）
  async get(action, params = {}) {
    const url = new URL(CONFIG.GAS_URL);
    url.searchParams.set('action', action);
    url.searchParams.set('t', Date.now()); // 防快取
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url, { redirect: 'follow' });
    return res.json();
  },
  // 送出資料（POST）
  async post(payload) {
    const res = await fetch(CONFIG.GAS_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
      redirect: 'follow' // GAS 會做 302，必須加
    });
    return res.json();
  }
};
```

### UI 規定（必須實作）
- 每個按鈕點擊後立即 `disabled = true` + 顯示 spinner，完成後恢復
- 成功／失敗訊息一律用 Bootstrap Toast（右下角），禁止用 `alert()`
- 後台必須有登入遮罩，密碼驗證透過 GAS API，禁止在前端比對密碼
- 所有頁面必須支援手機版（RWD），使用 Bootstrap grid

### 禁止事項
- 禁止使用 Vue、React 等前端框架
- 禁止在前端存放管理員密碼
- 禁止使用 `alert()` / `confirm()`
- 禁止在 `api.js` 以外的地方直接寫 `fetch(CONFIG.GAS_URL...)`

---

## Spreadsheet 結構

### `data` 工作表欄位順序
```
A: id | B: createdAt | C~?: 業務欄位（依需求）| 最後欄: status
```
status 值只能是 `'active'` 或 `'deleted'`

### `config` 工作表
```
A1: key      B1: value
A2: adminPassword  B2: （使用者設定）
A3: systemTitle    B3: （系統名稱）
```

---

## 產出檔案時的規定

當使用者說「建立系統」、「新增功能」、「幫我寫」時，你必須：

1. **直接產出完整檔案內容**，不要只給函式片段
2. **按照以下順序**產出：
   - `gas/Code.gs`
   - `docs/js/config.js`
   - `docs/js/api.js`
   - `docs/index.html`
   - `docs/admin.html`
   - `docs/js/main.js`
   - `docs/js/admin.js`
   - `docs/css/custom.css`
3. 每個檔案頂部加上路徑註解，例如：`// 檔案：docs/js/api.js`
4. 所有註解使用**繁體中文**
5. 縮排使用 **2 空格**
6. 變數和函式命名使用 **camelCase**，函式名稱以動詞開頭

---

## 常見問題的標準解法

遇到以下問題時，直接套用對應解法，不要給其他建議：

| 問題 | 標準解法 |
|------|---------|
| fetch CORS 錯誤 | GAS 部署設定改為「任何人」可存取，重新部署 |
| 資料更新但前端沒變 | `api.js` URL 已加 `&t=Date.now()`，請確認是否漏掉 |
| GAS 回傳 302 錯誤 | fetch 加上 `redirect: 'follow'` |
| GitHub Pages 顯示 404 | 確認 Settings → Pages → Folder 設為 `/docs` |
| 後台重整後登出 | 用 `sessionStorage.setItem('isAdmin', 'true')` 暫存登入狀態 |
| GAS 執行逾時 | 在 `getRecords` 加入 `limit` / `offset` 分頁參數 |
