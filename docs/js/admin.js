// 檔案：docs/js/admin.js
// 後台（管理介面）邏輯

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('systemTitle').textContent = CONFIG.SYSTEM_TITLE;
  if (sessionStorage.getItem('isAdmin') === 'true') {
    showAdminPanel();
  } else {
    document.getElementById('adminMask').style.display = '';
  }

  document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pwdInput = document.getElementById('adminPassword');
    const loginBtn = document.getElementById('loginBtn');
    const loginSpinner = document.getElementById('loginSpinner');
    loginBtn.disabled = true;
    loginSpinner.classList.remove('d-none');
    const res = await API.post({ action: 'verifyAdmin', password: pwdInput.value });
    if (res.success) {
      sessionStorage.setItem('isAdmin', 'true');
      showToast('登入成功', true);
      showAdminPanel();
    } else {
      showToast(res.error || '登入失敗', false);
      pwdInput.value = '';
    }
    loginBtn.disabled = false;
    loginSpinner.classList.add('d-none');
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('isAdmin');
    location.reload();
  });
});

async function showAdminPanel() {
  document.getElementById('adminMask').style.display = 'none';
  document.getElementById('adminPanel').style.display = '';
  loadAdminWords();
}

async function loadAdminWords() {
  const list = document.getElementById('adminWordsList');
  list.innerHTML = '<div class="text-center py-4"><div class="spinner-border" role="status"></div></div>';
  const res = await API.get('getRecords');
  if (res.success) {
    if (res.data.length === 0) {
      list.innerHTML = '<div class="alert alert-info">目前尚無單字。</div>';
      return;
    }
    let html = '<table class="table table-striped table-hover"><thead><tr><th>單字</th><th>中文解釋</th><th>操作</th></tr></thead><tbody>';
    for (const row of res.data) {
      html += `<tr><td>${escapeHtml(row.word)}</td><td>${escapeHtml(row.meaning)}</td><td><button class="btn btn-sm btn-danger" onclick="deleteWord('${row.id}', this)">刪除</button></td></tr>`;
    }
    html += '</tbody></table>';
    list.innerHTML = html;
  } else {
    list.innerHTML = `<div class="alert alert-danger">載入失敗：${res.error || ''}</div>`;
  }
}

async function deleteWord(id, btn) {
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span>';
  const res = await API.post({ action: 'deleteRecord', id });
  if (res.success) {
    showToast('刪除成功', true);
    loadAdminWords();
  } else {
    showToast(res.error || '刪除失敗', false);
    btn.disabled = false;
    btn.innerHTML = '刪除';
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
