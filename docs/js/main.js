// 檔案：docs/js/main.js
// 前台邏輯

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('systemTitle').textContent = CONFIG.SYSTEM_TITLE;
  loadWords();

  const addForm = document.getElementById('addWordForm');
  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const wordInput = document.getElementById('wordInput');
    const meaningInput = document.getElementById('meaningInput');
    const addBtn = document.getElementById('addBtn');
    const addSpinner = document.getElementById('addSpinner');
    addBtn.disabled = true;
    addSpinner.classList.remove('d-none');
    const word = wordInput.value.trim();
    const meaning = meaningInput.value.trim();
    if (!word || !meaning) {
      showToast('請輸入單字與解釋', false);
      addBtn.disabled = false;
      addSpinner.classList.add('d-none');
      return;
    }
    const res = await API.post({
      action: 'addRecord',
      word,
      meaning
    });
    if (res.success) {
      showToast('新增成功', true);
      wordInput.value = '';
      meaningInput.value = '';
      loadWords();
    } else {
      showToast(res.error || '新增失敗', false);
    }
    addBtn.disabled = false;
    addSpinner.classList.add('d-none');
  });
});

async function loadWords() {
  const list = document.getElementById('wordsList');
  list.innerHTML = '<div class="text-center py-4"><div class="spinner-border" role="status"></div></div>';
  const res = await API.get('getRecords');
  if (res.success) {
    if (res.data.length === 0) {
      list.innerHTML = '<div class="alert alert-info">目前尚無單字，請新增！</div>';
      return;
    }
    let html = '<table class="table table-striped table-hover"><thead><tr><th>單字</th><th>中文解釋</th></tr></thead><tbody>';
    for (const row of res.data) {
      html += `<tr><td>${escapeHtml(row.word)}</td><td>${escapeHtml(row.meaning)}</td></tr>`;
    }
    html += '</tbody></table>';
    list.innerHTML = html;
  } else {
    list.innerHTML = `<div class="alert alert-danger">載入失敗：${res.error || ''}</div>`;
  }
}

function showToast(msg, success = true) {
  const container = document.getElementById('toastContainer');
  const id = 'toast' + Date.now();
  const toast = document.createElement('div');
  toast.className = `toast align-items-center text-bg-${success ? 'success' : 'danger'} border-0 mb-2`;
  toast.id = id;
  toast.role = 'alert';
  toast.ariaLive = 'assertive';
  toast.ariaAtomic = 'true';
  toast.innerHTML = `<div class="d-flex"><div class="toast-body">${msg}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  container.appendChild(toast);
  const bsToast = new bootstrap.Toast(toast, { delay: 2500 });
  bsToast.show();
  toast.addEventListener('hidden.bs.toast', () => toast.remove());
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, function (c) {
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'})[c];
  });
}
