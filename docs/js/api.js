// 檔案：docs/js/api.js
// 所有對 GAS 的 fetch 呼叫統一由此處處理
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
