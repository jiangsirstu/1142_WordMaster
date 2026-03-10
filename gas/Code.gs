// 檔案：gas/Code.gs
// WordMaster 背單字系統 - Google Apps Script 後端
// 依據 .github/copilot-instructions.md 技術規範實作

// ===== 設定區（頂部宣告）=====
const SHEET_ID = 'YOUR_SPREADSHEET_ID'; // 請填入你的 Spreadsheet ID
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

// ===== 取得單字紀錄 =====
function getRecords(params) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(DATA_SHEET);
    const values = sheet.getDataRange().getValues();
    const headers = values[0];
    const records = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (row[headers.length - 1] !== 'active') continue; // 只取 active
      const record = {};
      for (let j = 0; j < headers.length; j++) {
        record[headers[j]] = row[j];
      }
      records.push(record);
    }
    return { success: true, data: records };
  } catch(e) {
    return { success: false, error: e.message };
  }
}

// ===== 新增單字紀錄 =====
function addRecord(payload) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(DATA_SHEET);
    const headers = sheet.getDataRange().getValues()[0];
    const now = new Date();
    const id = now.getTime() + Math.floor(Math.random()*900+100);
    const row = [];
    for (let i = 0; i < headers.length; i++) {
      switch(headers[i]) {
        case 'id': row.push(id); break;
        case 'createdAt': row.push(now.toISOString()); break;
        case 'status': row.push('active'); break;
        default: row.push(payload[headers[i]] || '');
      }
    }
    sheet.appendRow(row);
    return { success: true, data: { id } };
  } catch(e) {
    return { success: false, error: e.message };
  }
}

// ===== 更新單字紀錄 =====
function updateRecord(payload) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(DATA_SHEET);
    const values = sheet.getDataRange().getValues();
    const headers = values[0];
    let updated = false;
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] == payload.id && values[i][headers.length-1] === 'active') {
        for (let j = 0; j < headers.length; j++) {
          if (headers[j] === 'id' || headers[j] === 'createdAt' || headers[j] === 'status') continue;
          if (payload[headers[j]] !== undefined) {
            sheet.getRange(i+1, j+1).setValue(payload[headers[j]]);
          }
        }
        updated = true;
        break;
      }
    }
    return updated ? { success: true } : { success: false, error: '找不到資料' };
  } catch(e) {
    return { success: false, error: e.message };
  }
}

// ===== 軟刪除單字紀錄 =====
function deleteRecord(payload) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(DATA_SHEET);
    const values = sheet.getDataRange().getValues();
    const headers = values[0];
    let deleted = false;
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] == payload.id && values[i][headers.length-1] === 'active') {
        sheet.getRange(i+1, headers.length).setValue('deleted');
        deleted = true;
        break;
      }
    }
    return deleted ? { success: true } : { success: false, error: '找不到資料' };
  } catch(e) {
    return { success: false, error: e.message };
  }
}

// ===== 驗證管理員密碼 =====
function verifyAdmin(payload) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(CONFIG_SHEET);
    const values = sheet.getDataRange().getValues();
    let adminPassword = '';
    for (let i = 0; i < values.length; i++) {
      if (values[i][0] === 'adminPassword') {
        adminPassword = values[i][1];
        break;
      }
    }
    if (payload.password === adminPassword) {
      return { success: true };
    } else {
      return { success: false, error: '密碼錯誤' };
    }
  } catch(e) {
    return { success: false, error: e.message };
  }
}
