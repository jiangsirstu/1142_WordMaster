// 檔案：gas/Code.gs
// WordMaster 背單字系統 - Google Apps Script 後端
// 依據 .github/copilot-instructions.md 技術規範實作

// ===== 設定區（頂部宣告）=====
const SHEET_ID = '1EUPVT7-UjuHo1pxZy7W3XZeSBUkU0YDZoKpp1Vbl7ZM'; // 請填入你的 Spreadsheet ID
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

// ===== 初始化設定（在試算表選單執行）=====

// 建立自訂選單
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('⚙️ WordMaster 系統')
    .addItem('🚀 初始化資料表', 'setupSheets')
    .addItem('📊 查看資料筆數', 'showStats')
    .addToUi();
}

// 自動建立所需工作表與欄位
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();

  // ===== 建立 data 工作表 =====
  let dataSheet = ss.getSheetByName(DATA_SHEET);
  if (dataSheet) {
    const confirm = ui.alert(
      '⚠️ 注意',
      '「data」工作表已存在，要清空並重新建立嗎？（現有資料將刪除）',
      ui.ButtonSet.YES_NO
    );
    if (confirm !== ui.Button.YES) {
      ui.alert('已取消，保留現有資料表。');
      setupConfigSheet(ss, ui); // 繼續建立 config
      return;
    }
    ss.deleteSheet(dataSheet);
  }

  dataSheet = ss.insertSheet(DATA_SHEET);
  // 設定欄位標題
  const dataHeaders = ['id', 'createdAt', 'word', 'meaning', 'sentence', 'level', 'status'];
  dataSheet.getRange(1, 1, 1, dataHeaders.length).setValues([dataHeaders]);

  // 美化標題列
  const headerRange = dataSheet.getRange(1, 1, 1, dataHeaders.length);
  headerRange.setBackground('#4a86e8');
  headerRange.setFontColor('#ffffff');
  headerRange.setFontWeight('bold');
  headerRange.setHorizontalAlignment('center');

  // 設定欄寬
  dataSheet.setColumnWidth(1, 160); // id
  dataSheet.setColumnWidth(2, 180); // createdAt
  dataSheet.setColumnWidth(3, 120); // word
  dataSheet.setColumnWidth(4, 150); // meaning
  dataSheet.setColumnWidth(5, 250); // sentence
  dataSheet.setColumnWidth(6, 60);  // level
  dataSheet.setColumnWidth(7, 80);  // status

  // 凍結第一列
  dataSheet.setFrozenRows(1);

  // ===== 建立 config 工作表 =====
  setupConfigSheet(ss, ui);

  // 把 data 工作表移到最前面
  ss.setActiveSheet(dataSheet);
  ss.moveActiveSheet(1);

  ui.alert(
    '✅ 初始化完成！',
    '已建立：\n\n' +
    '📋 data 工作表（7 個欄位）\n' +
    '⚙️ config 工作表（系統設定）\n\n' +
    '請記得到 config 工作表設定管理員密碼！',
    ui.ButtonSet.OK
  );
}

// 建立 config 工作表
function setupConfigSheet(ss, ui) {
  let configSheet = ss.getSheetByName(CONFIG_SHEET);

  if (configSheet) {
    // config 已存在就不覆蓋，保留設定
    return;
  }

  configSheet = ss.insertSheet(CONFIG_SHEET);

  // 填入預設設定
  const configData = [
    ['key', 'value', '說明'],
    ['adminPassword', 'admin1234', '⚠️ 請修改此密碼'],
    ['systemTitle', 'WordMaster 背單字系統', '系統名稱'],
  ];
  configSheet.getRange(1, 1, configData.length, 3).setValues(configData);

  // 美化標題列
  const headerRange = configSheet.getRange(1, 1, 1, 3);
  headerRange.setBackground('#e67c73');
  headerRange.setFontColor('#ffffff');
  headerRange.setFontWeight('bold');

  // 提醒密碼列
  configSheet.getRange(2, 2).setBackground('#fff2cc');
  configSheet.getRange(2, 3).setFontColor('#cc0000');

  // 設定欄寬
  configSheet.setColumnWidth(1, 150);
  configSheet.setColumnWidth(2, 220);
  configSheet.setColumnWidth(3, 200);
  configSheet.setFrozenRows(1);
}

// 查看資料筆數
function showStats() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();

  try {
    const dataSheet = ss.getSheetByName(DATA_SHEET);
    if (!dataSheet) {
      ui.alert('❌ 尚未初始化，請先執行「初始化資料表」。');
      return;
    }
    const values = dataSheet.getDataRange().getValues();
    const headers = values[0];
    const statusIdx = headers.indexOf('status');
    const rows = values.slice(1);
    const active = rows.filter(r => r[statusIdx] === 'active').length;
    const deleted = rows.filter(r => r[statusIdx] === 'deleted').length;

    ui.alert(
      '📊 資料統計',
      `有效單字：${active} 筆\n已刪除：${deleted} 筆\n合計：${rows.length} 筆`,
      ui.ButtonSet.OK
    );
  } catch(e) {
    ui.alert('❌ 發生錯誤：' + e.message);
  }
}