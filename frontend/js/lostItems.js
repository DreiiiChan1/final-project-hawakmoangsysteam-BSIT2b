// ==========================================
// LOST & FOUND SYSTEM - CORE & TABLES
// ==========================================

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const BASE_URL = isLocal ? 'http://localhost:5000' : '';

const API        = `${BASE_URL}/api/lostItems`;
const API_FOUND  = `${BASE_URL}/api/foundItems`;
const API_USERS  = `${BASE_URL}/api/users`;
const API_CLAIMS = `${BASE_URL}/api/claims`;
const API_NOTIFS = `${BASE_URL}/api/notifications`;
const API_MATCHES= `${BASE_URL}/api/matches`;

// JWT Authentication Setup
let authToken = localStorage.getItem('token');

const authFetch = async (url, options = {}) => {
  options.headers = options.headers || {};
  if (authToken) {
    options.headers['Authorization'] = `Bearer ${authToken}`;
  }
  
  const res = await fetch(url, options);
  
  if (res.status === 401) {
    localStorage.removeItem('token');
    authToken = null;
    doLogout();
    showToast('Session expired. Please log in again.', 'danger');
    throw new Error('Unauthorized');
  }
  
  return res;
};

let currentUser = null;
let allItems = [], _allItemsCache = [], allClaims = [], allFound = [], allNotifs = [];
let cachedUsers = []; 
let currentItemType = 'lost';
let currentFilter = { lost: 'all', found: 'all' };
let currentNotifFilter = 'all';
let lastSubmittedFoundItemId = null;
let currentHandoverItemId = null; 

let myChart = null;
let locationsChart = null;
let trendChart = null;

function toggleMobileSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (sidebar && backdrop) {
    sidebar.classList.toggle('show');
    backdrop.classList.toggle('show');
  }
}

function toggleDesktopSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) sidebar.classList.toggle('collapsed');
}

function togglePass(inputId, iconId) {
  const e = document.getElementById(inputId), t = document.getElementById(iconId);
  if (e.type === 'password') {
    e.type = 'text';
    t.className = 'bi bi-eye-slash';
  } else {
    e.type = 'password';
    t.className = 'bi bi-eye';
  }
}

function toggleAuthView(view) {
  const loginView = document.getElementById('view-login');
  const registerView = document.getElementById('view-register');
  
  if (view === 'register') {
    loginView.style.display = 'none';
    registerView.style.display = 'block';
    document.getElementById('login-error').style.display = 'none';
    document.getElementById('register-error').style.display = 'none';
  } else {
    registerView.style.display = 'none';
    loginView.style.display = 'block';
    document.getElementById('login-error').style.display = 'none';
    document.getElementById('register-error').style.display = 'none';
  }
}

async function doLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pass = document.getElementById('l-pass').value;
  const errEl = document.getElementById('login-error');
  const errMsg = document.getElementById('login-error-msg');
  const loginBtn = document.querySelector('#view-login .btn-login');
  
  if (!email || !pass) {
    errEl.style.display = 'block';
    errMsg.textContent = 'Please enter both email and password.';
    return;
  }

  const originalBtnText = loginBtn.innerHTML;
  loginBtn.disabled = true;
  loginBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Signing in...';

  try {
    const res = await authFetch(`${API_USERS}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });
    
    if (res.ok) {
      const user = await res.json();
      
      errEl.style.display = 'none';
      currentUser = user;
      
      if (user.token) {
        authToken = user.token;
        localStorage.setItem('token', user.token);
      }
      
      const loginScreen = document.getElementById('login-screen');
      const appScreen = document.getElementById('app-screen');
      
      loginScreen.classList.remove('fade-out');
      loginScreen.style.display = 'none'; 
      
      appScreen.style.display = 'block';
      void appScreen.offsetWidth;
      appScreen.classList.add('fade-in');
      
      document.getElementById('nav-username').textContent = currentUser.name || 'User';
      document.getElementById('nav-role-badge').textContent = (currentUser.role || 'reporter').toUpperCase();
      document.getElementById('nav-avatar').textContent = currentUser.initials || 'U';
      
      applyRoleVisibility(currentUser.role || 'reporter');
      updateTopBarGreeting();
      loadAllData();
      navigateTo('dashboard');
    } else {
      errEl.style.display = 'block';
      errMsg.textContent = 'Invalid email or password.';
    }
  } catch (e) { 
    errEl.style.display = 'block';
    errMsg.textContent = 'Server error. Please try again.';
  } finally {
    loginBtn.disabled = false;
    loginBtn.innerHTML = originalBtnText;
  }
}

async function doRegister() {
  const name = document.getElementById('reg-name').value.trim();
  const studentId = document.getElementById('reg-student-id').value.trim();
  const course = document.getElementById('reg-course').value.trim();
  const contactNo = document.getElementById('reg-contact').value.trim();
  const socialMedia = document.getElementById('reg-social').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-pass').value;
  const confirm = document.getElementById('reg-confirm').value;

  const errEl = document.getElementById('register-error');
  const errMsg = document.getElementById('register-error-msg');
  const regBtn = document.querySelector('#view-register .btn-login');
  
  if (!name || !studentId || !course || !contactNo || !email || !password) {
    errEl.style.display = 'block';
    errMsg.textContent = 'Please fill in all required fields marked with *';
    return;
  }
  if (password !== confirm) { errEl.style.display = 'block'; errMsg.textContent = 'Passwords do not match.'; return; }
  if (password.length < 6) { errEl.style.display = 'block'; errMsg.textContent = 'Password must be at least 6 characters.'; return; }

  const originalBtnText = regBtn.innerHTML;
  regBtn.disabled = true;
  regBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Creating...';

  try {
    const res = await authFetch(`${API_USERS}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, studentId, course, contactNo, socialMedia })
    });

    const data = await res.json();

    if (res.ok) {
      errEl.style.display = 'none';
      showToast('Account created successfully! You can now log in.', 'success');
      document.getElementById('l-email').value = email;
      document.getElementById('l-pass').value = password;
      document.getElementById('register-form').reset();
      regBtn.disabled = false;
      regBtn.innerHTML = originalBtnText;
      toggleAuthView('login');
    } else {
      errEl.style.display = 'block';
      errMsg.textContent = data.message || 'Registration failed.';
      regBtn.disabled = false;
      regBtn.innerHTML = originalBtnText;
    }
  } catch (err) {
    errEl.style.display = 'block';
    errMsg.textContent = 'Server error. Please try again.';
    regBtn.disabled = false;
    regBtn.innerHTML = originalBtnText;
  }
}

function doLogout() {
  currentUser = null;
  authToken = null;
  localStorage.removeItem('token');
  
  const appScreen = document.getElementById('app-screen');
  const loginScreen = document.getElementById('login-screen');
  
  appScreen.classList.remove('fade-in');
  appScreen.style.display = 'none';
  loginScreen.style.display = 'flex';
  loginScreen.classList.remove('fade-out');
  
  toggleAuthView('login');
  document.getElementById('l-email').value = '';
  document.getElementById('l-pass').value = '';
  document.getElementById('register-form').reset();
}

function applyRoleVisibility(role) {
  const isReporter = role === 'reporter';
  // Changed to strictly check for 'admin'
  const isPrivileged = role === 'admin'; 
  
  document.querySelectorAll('.admin-only').forEach(e => e.style.display = isPrivileged ? '' : 'none');
  document.querySelectorAll('.write-only').forEach(e => e.style.display = '');
  
  const badge = document.getElementById('readonly-badge');
  if (badge) badge.style.display = 'none';
  
  const actHeader = document.querySelector('.actions-col-header');
  if (actHeader) actHeader.style.display = '';
  
  const foundActHeader = document.querySelector('.found-actions-col-header');
  if (foundActHeader) foundActHeader.style.display = isReporter ? 'none' : '';
  
  const newClaimBtn = document.getElementById('btn-new-claim');
  if (newClaimBtn) newClaimBtn.style.display = isPrivileged ? 'none' : '';
}

function navigateTo(page) {
  document.querySelectorAll('.page').forEach(e => e.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(e => e.classList.remove('active'));
  
  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');
  const navEl = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');
  
  if (page === 'lost') renderLostTable();
  if (page === 'found') renderFoundTable();
  if (page === 'claims' && typeof renderClaimsPage === 'function') renderClaimsPage();
  if (page === 'users') renderUsersTable();
  if (page === 'notifications') renderNotifications();
  if (page === 'settings') renderSettings();
  if (page === 'matches' && typeof loadMatches === 'function') loadMatches();
  if (page === 'reports' && typeof renderReports === 'function') renderReports();
}

async function loadAllData() {
  try {
    const notifUrl = currentUser?._id ? `${API_NOTIFS}?userId=${currentUser._id}` : API_NOTIFS;
    const [lostRes, foundRes, claimRes, notifRes] = await Promise.all([
      authFetch(API), authFetch(API_FOUND), authFetch(API_CLAIMS), authFetch(notifUrl)
    ]);
    allItems = await lostRes.json();
    _allItemsCache = [...allItems];
    allFound = await foundRes.json();
    allClaims = await claimRes.json();
    allNotifs = await notifRes.json();
    updateDashboard();
    updateNavBadges();
  } catch (e) { console.error(e); }
}

function updateDashboard() {
  const lostCount = allItems.filter(e => e.status === 'pending' || e.status === 'lost').length;
  const foundCount = allFound.filter(e => e.status === 'unclaimed').length;
  setEl('m-lost', allItems.length);
  setEl('m-found', foundCount);
  setEl('m-pending', lostCount);
  setEl('m-unclaimed', allClaims.length);
  renderDashActivity();
  renderDashRecent();
  renderDashboardChart();
  renderLocationsChart();
  renderTrendChart();
}

function renderDashboardChart() {
  const canvas = document.getElementById('dashboardChart');
  if (!canvas) return;
  if (myChart) myChart.destroy();
  const pendingCount = allItems.filter(e => e.status === 'pending' || e.status === 'lost').length;
  const acceptedCount = allItems.filter(e => e.status === 'accepted' || e.status === 'found').length;
  const claimedCount = allItems.filter(e => e.status === 'claimed').length;
  const unclaimedFound = allFound.filter(e => e.status === 'unclaimed').length;
  const ctx = canvas.getContext('2d');
  
  myChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Pending Review', 'Accepted', 'Claimed', 'Unclaimed Found'],
      datasets: [{ data: [pendingCount, acceptedCount, claimedCount, unclaimedFound], backgroundColor: ['#F59E0B', '#10B981', '#3B82F6', '#EF4444'], borderWidth: 0, hoverOffset: 6 }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8 } } } }
  });
}

function renderLocationsChart() {
  const canvas = document.getElementById('locationsChart');
  if (!canvas) return;
  if (locationsChart) locationsChart.destroy();
  const locCounts = {};
  allItems.forEach(i => { if(i.location) locCounts[i.location] = (locCounts[i.location] || 0) + 1; });
  allFound.forEach(i => { if(i.foundLocation) locCounts[i.foundLocation] = (locCounts[i.foundLocation] || 0) + 1; });
  const sortedLocs = Object.entries(locCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const ctx = canvas.getContext('2d');
  locationsChart = new Chart(ctx, {
    type: 'bar',
    data: { labels: sortedLocs.map(l => l[0]), datasets: [{ label: 'Items', data: sortedLocs.map(l => l[1]), backgroundColor: 'rgba(249, 115, 22, 0.8)', borderRadius: 6, barThickness: 20 }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
  });
}

function renderTrendChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;
  if (trendChart) trendChart.destroy();
  const labels = [], data = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    data.push([...allItems, ...allFound].filter(item => new Date(item.date || item.dateFound || item.createdAt).toDateString() === d.toDateString()).length);
  }
  const ctx = canvas.getContext('2d');
  trendChart = new Chart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: [{ label: 'Items', data: data, borderColor: '#2563EB', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderWidth: 3, fill: true, tension: 0.4 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
  });
}

function renderDashActivity() {
  const container = document.getElementById('dash-activity');
  if (!container) return;
  const recent = [...allItems].slice(0, 6);
  if (recent.length === 0) return void (container.innerHTML = '<p class="text-muted p-3 small">No recent activity.</p>');
  container.innerHTML = recent.map(e => `
    <div class="d-flex align-items-start gap-3 px-3 py-2 border-bottom">
      <div class="activity-dot ${e.status === 'accepted' || e.status === 'found' ? 'bg-success' : e.status === 'rejected' ? 'bg-danger' : 'bg-warning'}"></div>
      <div class="flex-grow-1"><div style="font-size:0.85rem;font-weight:600;color:#0f172a;">${e.itemName}</div><div style="font-size:0.78rem;color:#64748b;">${e.location} · ${e.reportedBy}</div></div>
      <span class="activity-time">${new Date(e.date).toLocaleDateString()}</span>
    </div>
  `).join('');
}

function renderDashRecent() {
  const tbody = document.getElementById('dash-recent');
  if (!tbody) return;
  tbody.innerHTML = [...allItems].slice(0, 6).map(e => {
    let displayStatus = e.status === 'lost' ? 'pending' : e.status;
    if (e.status === 'found') displayStatus = 'accepted';
    return `<tr><td class="ps-3" style="font-size:0.82rem;"><strong>${e.itemName}</strong><br><small>${e.location}</small></td><td>${statusBadge(displayStatus)}</td><td style="font-size:0.78rem;">${new Date(e.date).toLocaleDateString()}</td></tr>`;
  }).join('');
}

function setEl(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }

function updateNavBadges() {
  setEl('nb-lost', allItems.filter(e => e.status === 'pending' || e.status === 'lost').length);
  setEl('nb-found', allFound.filter(e => e.status === 'pending_handover' || e.status === 'unclaimed').length);
  setEl('nb-claims', allClaims.length);
  setEl('nb-activity', allNotifs.filter(e => !e.isRead).length);
}

function statusBadge(status) {
  const map = { pending: 'bg-warning text-dark', pending_handover: 'bg-info text-white', accepted: 'bg-success', rejected: 'bg-danger', lost: 'bg-danger', found: 'bg-success', unclaimed: 'bg-warning text-dark', claimed: 'bg-success', approved: 'bg-success' };
  return `<span class="badge ${map[status] || 'bg-secondary'}">${status === 'pending_handover' ? 'pending handover' : status}</span>`;
}

function setFilter(table, status, btn) {
  currentFilter[table] = status;
  document.querySelectorAll(`#${table}-filters .btn`).forEach(e => { e.classList.remove('active-filter', 'btn-primary'); e.classList.add('btn-outline-secondary'); });
  btn.classList.add('active-filter', 'btn-primary'); btn.classList.remove('btn-outline-secondary');
  if (table === 'lost') renderLostTable(); if (table === 'found') renderFoundTable();
}

function renderLostTable(sourceItems) {
  const tbody = document.getElementById('tbl-lost');
  if (!tbody) return;
  const isReporter = currentUser?.role === 'reporter';
  const isPrivileged = currentUser?.role === 'admin';
  let items = sourceItems ? [...sourceItems] : [...allItems];
  
  if (currentFilter.lost !== 'all') {
    if (currentFilter.lost === 'pending') items = items.filter(e => e.status === 'pending' || e.status === 'lost');
    else items = items.filter(e => e.status === currentFilter.lost);
  }
  
  if (items.length === 0) return void (tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No lost items found.</td></tr>');
  
  tbody.innerHTML = items.map(e => {
    const isOwner = e.reportedBy === currentUser?.name;
    let actionsCell = '<td><span class="text-muted small">—</span></td>';
    
    if (isPrivileged) {
      actionsCell = `<td><div class="d-flex align-items-center justify-content-center gap-1"><button class="btn btn-sm btn-outline-danger" onclick="deleteItem('${e._id}')" title="Delete"><i class="bi bi-trash"></i></button></div></td>`;
    } else if (isReporter && isOwner) {
      actionsCell = `<td><span class="text-muted small fw-bold">Awaiting Match</span></td>`;
    }
    
    let displayStatus = e.status === 'lost' ? 'pending' : e.status;
    if (e.status === 'found') displayStatus = 'accepted';

    return `<tr>
      <td class="ps-3"><strong>${e.itemName}</strong></td>
      <td><span class="text-muted">${e.category || '-'}</span></td>
      <td>${e.location}</td>
      <td><div style="font-weight:600;color:var(--navy);">${e.reportedBy}</div><div style="font-size:0.75rem;color:var(--slate-light);">${e.contactNo}</div></td>
      <td>${new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
      <td>${statusBadge(displayStatus)}</td>
      ${actionsCell}
    </tr>`;
  }).join('');
}

function renderFoundTable(sourceItems) {
  const tbody = document.getElementById('tbl-found');
  if (!tbody) return;
  const isReporter = currentUser?.role === 'reporter';
  let items = sourceItems ? [...sourceItems] : [...allFound];

  if (currentFilter.found !== 'all') items = items.filter(e => e.status === currentFilter.found);

  const banner = document.getElementById('found-handover-banner');
  const countEl = document.getElementById('found-handover-count');
  if (banner && countEl && !isReporter) {
    const pendingCount = allFound.filter(e => e.status === 'pending_handover').length;
    if (pendingCount > 0) { countEl.textContent = pendingCount; banner.style.display = 'block'; } else { banner.style.display = 'none'; }
  }

  if (items.length === 0) return void (tbody.innerHTML = `<tr><td colspan="${isReporter ? 6 : 7}" class="text-center text-muted py-4">No found items yet.</td></tr>`);

  tbody.innerHTML = items.map(e => {
    const isOwner = e.reportedBy === currentUser?.name;
    let actionsCell = '<td><span class="text-muted small">—</span></td>';

    if (!isReporter) {
      let primaryBtn = '';
      if (e.status === 'pending_handover') primaryBtn = `<button class="btn btn-sm btn-info text-white" onclick="confirmHandover('${e._id}')"><i class="bi bi-box-arrow-in-down me-1"></i> Receive Item</button>`;
      else if (e.status === 'unclaimed') primaryBtn = `<button class="btn btn-sm btn-success" onclick="markItemClaimed('${e._id}','found')"><i class="bi bi-check2-all me-1"></i> Claimed</button>`;
      
      actionsCell = `<td><div class="d-flex align-items-center justify-content-center gap-2">${primaryBtn}<button class="btn btn-sm btn-outline-danger" onclick="deleteFoundItem('${e._id}')"><i class="bi bi-trash"></i></button></div></td>`;
    } else if (isOwner) {
      if (e.status === 'pending_handover') {
        actionsCell = `<td><div class="d-flex align-items-center justify-content-center gap-2"><span class="text-info small fw-bold"><i class="bi bi-hourglass-split me-1"></i>Awaiting</span><button class="btn btn-sm btn-outline-info" onclick="showHandoverInfoFor('${e._id}')"><i class="bi bi-info-circle"></i></button></div></td>`;
      }
    }

    const displayLocation = e.custodyLocation || e.foundLocation;

    return `<tr>
      <td class="ps-3"><strong>${e.itemName}</strong></td>
      <td><span class="text-muted">${e.category || '-'}</span></td>
      <td>${displayLocation}</td>
      <td>${new Date(e.dateFound).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
      <td><div style="font-weight:600;color:var(--navy);">${e.reportedBy}</div><div style="font-size:0.75rem;color:var(--slate-light);">${e.contactNo}</div></td>
      <td>${statusBadge(e.status)}</td>
      ${actionsCell}
    </tr>`;
  }).join('');
  applyRoleVisibility(currentUser?.role || 'reporter');
}

async function renderUsersTable(sourceUsers) {
  const tbody = document.getElementById('tbl-users');
  if (!tbody) return;
  try {
    let users = sourceUsers || await (await authFetch(API_USERS)).json();
    cachedUsers = users; 
    tbody.innerHTML = users.map(e => `
      <tr onclick="showUserDetails('${e._id}')">
        <td class="ps-3"><div class="d-flex align-items-center gap-2"><div style="width:32px;height:32px;border-radius:50%;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;">${e.initials || e.name.slice(0, 2).toUpperCase()}</div>${e.name}</div></td>
        <td>${e.email}</td>
        <td><select class="form-select form-select-sm" style="width:auto;display:inline-block;" onclick="event.stopPropagation()" onchange="changeUserRole('${e._id}', this.value)"><option value="reporter" ${e.role === 'reporter' ? 'selected' : ''}>Reporter</option><option value="admin" ${e.role === 'admin' ? 'selected' : ''}>Admin</option></select></td>
        <td>${new Date(e.createdAt).toLocaleDateString()}</td>
        <td><button class="btn btn-sm btn-outline-danger" onclick="event.stopPropagation(); removeUser('${e._id}')"><i class="bi bi-trash"></i></button></td>
      </tr>
    `).join('');
  } catch (e) { showToast('Could not load users.', 'danger'); }
}

function showUserDetails(userId) {
  const user = cachedUsers.find(u => u._id === userId);
  if (!user) return;
  const html = `<div class="text-center mb-4"><div style="width: 64px; height: 64px; border-radius: 50%; background: var(--orange); color: white; display: inline-flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 700;">${user.initials || user.name.slice(0, 2).toUpperCase()}</div><h4 class="mt-3 mb-1 fw-bold">${user.name}</h4><div class="badge bg-primary">${user.role.toUpperCase()}</div></div><div class="p-3 rounded-3" style="background: var(--bg); border: 1px solid var(--border);"><div class="d-flex justify-content-between mb-2"><span class="text-muted">Email</span><span class="fw-bold">${user.email}</span></div><div class="d-flex justify-content-between mb-2"><span class="text-muted">Student ID</span><span class="fw-bold">${user.studentId || 'N/A'}</span></div><div class="d-flex justify-content-between mb-2"><span class="text-muted">Course</span><span class="fw-bold">${user.course || 'N/A'}</span></div><div class="d-flex justify-content-between mb-2"><span class="text-muted">Contact No</span><span class="fw-bold">${user.contactNo || 'N/A'}</span></div></div>`;
  document.getElementById('user-details-content').innerHTML = html;
  new bootstrap.Modal(document.getElementById('modal-user-details')).show();
}

function openModal(type, itemType) {
  if (type === 'add-item') {
    currentItemType = itemType || 'lost';
    const isLost = currentItemType === 'lost';
    document.getElementById('modal-item-header-lost').className = isLost ? 'modal-item-header-lost' : 'modal-item-header-found';
    document.getElementById('modal-item-title').textContent = isLost ? 'Report Lost Item' : 'Log Found Item';
    const submitBtn = document.getElementById('btn-submit-item');
    if (submitBtn) { submitBtn.className = isLost ? 'btn-submit-lost' : 'btn-submit-found'; submitBtn.textContent = isLost ? 'Submit Report' : 'Submit Found Item'; }
    ['fi-rep', 'fi-student-id', 'fi-name', 'fi-cat', 'fi-loc', 'fi-date', 'fi-desc'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    if (currentUser) { document.getElementById('fi-rep').value = currentUser.name; document.getElementById('fi-student-id').value = currentUser.contactNo || ''; }
    new bootstrap.Modal(document.getElementById('modal-add-item')).show();
  }
  if (type === 'add-claim') {
    const select = document.getElementById('fc-item');
    const claimable = allFound.filter(e => e.status === 'unclaimed');
    select.innerHTML = claimable.length === 0 ? '<option value="" disabled selected>No unclaimed items available</option>' : claimable.map(e => `<option value="${e._id}">${e.itemName} (${e.custodyLocation || e.foundLocation})</option>`).join('');
    ['fc-name', 'fc-contact', 'fc-proof'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    new bootstrap.Modal(document.getElementById('modal-add-claim')).show();
  }
  if (type === 'add-user') {
    ['fu-name', 'fu-email'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    new bootstrap.Modal(document.getElementById('modal-add-user')).show();
  }
}

async function submitItem() {
  const itemName = document.getElementById('fi-name').value.trim();
  const category = document.getElementById('fi-cat').value;
  const locValue = document.getElementById('fi-loc').value.trim();
  const reportedBy = document.getElementById('fi-rep').value.trim();
  const description = document.getElementById('fi-desc').value.trim();
  const contactNo = document.getElementById('fi-student-id').value.trim();
  const dateValue = document.getElementById('fi-date').value || new Date();
  
  if (!itemName || !category || !locValue || !reportedBy || !description || !contactNo) return void showToast('Please fill in all required fields.', 'danger');
  
  let endpoint, body;
  if (currentItemType === 'lost') {
    endpoint = API;
    body = {
      userId: currentUser?._id,
      itemName, category, description, location: locValue, reportedBy, contactNo,
      status: 'pending',
      date: dateValue
    };
  } else {
    endpoint = API_FOUND;
    body = {
      userId: currentUser?._id,
      itemName, category, description,
      foundLocation: locValue,
      reportedBy, contactNo,
      dateFound: dateValue,
      status: 'pending_handover'
    };
  }

  try {
    const res = await authFetch(endpoint, { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify(body) 
    });
    
    if (res.ok) {
      const created = await res.json();
      await authFetch(API_NOTIFS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `New ${currentItemType} item reported: ${itemName} at ${locValue}`, type: currentItemType }) });
      bootstrap.Modal.getInstance(document.getElementById('modal-add-item')).hide();

      showToast(
        currentItemType === 'lost'
          ? 'Lost item reported successfully!'
          : 'Found item logged! Please hand it over to the Lost & Found Office.',
        'success'
      );

      await loadAllData();
      navigateTo(currentItemType === 'lost' ? 'lost' : 'found');

      if (currentItemType === 'found' && created?._id) {
        lastSubmittedFoundItemId = created._id;
        new bootstrap.Modal(document.getElementById('modal-handover-instructions')).show();
      }
    } else {
      const err = await res.json();
      showToast(err.message || 'Failed to submit.', 'danger');
    }
  } catch (e) { 
    showToast('Server error. Make sure backend is running.', 'danger');
  }
}

async function deleteItem(id) { if (!confirm('Delete this item?')) return; try { await authFetch(`${API}/${id}`, { method: 'DELETE' }); showToast('Item deleted.', 'success'); await loadAllData(); renderLostTable(); } catch (e) { showToast('Error deleting.', 'danger'); } }
async function deleteFoundItem(id) { if (!confirm('Delete this item?')) return; try { await authFetch(`${API_FOUND}/${id}`, { method: 'DELETE' }); showToast('Item deleted.', 'success'); await loadAllData(); renderFoundTable(); } catch (e) { showToast('Error deleting.', 'danger'); } }

async function markItemClaimed(id, type) {
  if (!confirm('Mark as claimed?')) return;
  const endpoint = type === 'lost' ? `${API}/${id}` : `${API_FOUND}/${id}`;
  try {
    const res = await authFetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'claimed' }) });
    if (!res.ok) throw new Error();
    showToast('Item marked as claimed!', 'success');
    await loadAllData(); renderFoundTable(); if (typeof renderClaimsPage === 'function') renderClaimsPage();
  } catch { showToast('Error.', 'danger'); }
}

function confirmHandover(id) {
  const item = allFound.find(e => e._id === id);
  if (!item) return;
  currentHandoverItemId = id;
  document.getElementById('handover-item-name').textContent = `Item: ${item.itemName}`;
  document.getElementById('handover-location').value = 'Lost & Found Office';
  document.getElementById('handover-notes').value = '';
  new bootstrap.Modal(document.getElementById('modal-confirm-handover')).show();
}

async function submitHandover() {
  if (!currentHandoverItemId) return;
  const item = allFound.find(e => e._id === currentHandoverItemId);
  const btn = document.getElementById('btn-submit-handover');
  const originalText = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';
  try {
    const res = await authFetch(`${API_FOUND}/${currentHandoverItemId}/handover`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: currentUser?._id, custodyLocation: document.getElementById('handover-location').value.trim(), notes: document.getElementById('handover-notes').value.trim() })
    });
    btn.disabled = false; btn.innerHTML = originalText;
    if (!res.ok) return showToast('Handover failed.', 'danger');
    bootstrap.Modal.getInstance(document.getElementById('modal-confirm-handover')).hide();
    showToast(`Handover confirmed. "${item.itemName}" is now matchable.`, 'success');
    await loadAllData(); renderFoundTable(); if (typeof renderClaimsPage === 'function') renderClaimsPage();
  } catch { btn.disabled = false; btn.innerHTML = originalText; showToast('Server error.', 'danger'); }
}

async function markFinderHandedOver() {
  if (!lastSubmittedFoundItemId) return bootstrap.Modal.getInstance(document.getElementById('modal-handover-instructions')).hide();
  try {
    await authFetch(`${API_FOUND}/${lastSubmittedFoundItemId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ handoverNotes: 'Finder reported dropping off.' }) });
    bootstrap.Modal.getInstance(document.getElementById('modal-handover-instructions')).hide();
    showToast('Thanks! Office notified.', 'success'); await loadAllData(); renderFoundTable();
  } catch { showToast('Could not update.', 'danger'); }
}

function showHandoverInfoFor(itemId) { lastSubmittedFoundItemId = itemId; new bootstrap.Modal(document.getElementById('modal-handover-instructions')).show(); }

async function submitClaim() {
  const select = document.getElementById('fc-item');
  if (!select.value) return showToast('Select an item.', 'danger');
  try {
    const res = await authFetch(API_CLAIMS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itemId: select.value, userId: currentUser?._id, claimantName: document.getElementById('fc-name').value.trim(), contact: document.getElementById('fc-contact').value.trim(), proof: document.getElementById('fc-proof').value.trim() }) });
    if (res.ok) { bootstrap.Modal.getInstance(document.getElementById('modal-add-claim')).hide(); showToast('Claim submitted!', 'success'); await loadAllData(); } else { const data = await res.json(); showToast(data.message || 'Failed.', 'danger'); }
  } catch { showToast('Server error.', 'danger'); }
}

async function submitUser() {
  const name = document.getElementById('fu-name').value.trim(); const email = document.getElementById('fu-email').value.trim(); const role = document.getElementById('fu-role').value.toLowerCase(); const password = name.toLowerCase().replace(/\s+/g, '') + '123';
  try {
    const res = await authFetch(API_USERS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password, role }) });
    if (res.ok) { bootstrap.Modal.getInstance(document.getElementById('modal-add-user')).hide(); showToast(`User added! Password: ${password}`, 'success'); renderUsersTable(); } else { const err = await res.json(); showToast(err.message || 'Failed to add user.', 'danger'); }
  } catch { showToast('Server error.', 'danger'); }
}

async function removeUser(id) { if (!confirm('Remove this user?')) return; try { await authFetch(`${API_USERS}/${id}`, { method: 'DELETE' }); showToast('User removed.', 'success'); renderUsersTable(); } catch { showToast('Error.', 'danger'); } }
async function changeUserRole(id, newRole) { try { await authFetch(`${API_USERS}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: newRole }) }); showToast(`Role updated.`, 'success'); renderUsersTable(); } catch { showToast('Error.', 'danger'); } }

function renderSettings() { if (!currentUser) return; document.getElementById('edit-name').value = currentUser.name || ''; document.getElementById('edit-email').value = currentUser.email || ''; document.getElementById('edit-student-id').value = currentUser.studentId || ''; document.getElementById('edit-course').value = currentUser.course || ''; document.getElementById('edit-contact').value = currentUser.contactNo || ''; document.getElementById('edit-social').value = currentUser.socialMedia || ''; }

async function saveProfile() {
  const name = document.getElementById('edit-name').value.trim(); if (!name) return showToast('Name required.', 'danger');
  try {
    const res = await authFetch(`${API_USERS}/profile/${currentUser._id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, studentId: document.getElementById('edit-student-id').value.trim(), course: document.getElementById('edit-course').value.trim(), contactNo: document.getElementById('edit-contact').value.trim(), socialMedia: document.getElementById('edit-social').value.trim() }) });
    if (res.ok) { const u = await res.json(); currentUser.name = u.name; currentUser.initials = u.initials; currentUser.studentId = u.studentId; currentUser.course = u.course; currentUser.contactNo = u.contactNo; currentUser.socialMedia = u.socialMedia; document.getElementById('nav-username').textContent = currentUser.name; document.getElementById('nav-avatar').textContent = currentUser.initials; updateTopBarGreeting(); showToast('Profile updated!', 'success'); }
  } catch { showToast('Error.', 'danger'); }
}

async function savePassword() {
  const newPassword = document.getElementById('settings-new-password').value.trim(); if (newPassword.length < 6) return showToast('Min 6 chars.', 'danger');
  try { await authFetch(`${API_USERS}/password`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: currentUser.email, newPassword }) }); showToast('Password updated!', 'success'); document.getElementById('settings-new-password').value = ''; } catch { showToast('Error.', 'danger'); }
}

async function submitOnboardingPassword() {
  const pass = document.getElementById('onboard-new-password').value; 
  const confirmPass = document.getElementById('onboard-confirm-password').value;
  
  if (pass !== confirmPass || pass.length < 6) return showToast('Check passwords.', 'danger');
  
  try {
    const res = await authFetch(`${API_USERS}/password`, { 
      method: 'PUT', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ 
        email: currentUser.email, 
        newPassword: pass, 
        name: document.getElementById('onboard-name').value.trim(), 
        studentId: document.getElementById('onboard-student-id').value.trim(), 
        course: document.getElementById('onboard-course').value.trim(), 
        contactNo: document.getElementById('onboard-contact').value.trim(), 
        socialMedia: document.getElementById('onboard-social').value.trim() 
      }) 
    });
    
    if (res.ok) { 
      const data = await res.json(); 
      Object.assign(currentUser, data); 
      
      bootstrap.Modal.getInstance(document.getElementById('modal-set-password')).hide(); 
      document.getElementById('login-screen').style.display = 'none'; 
      
      const appScreen = document.getElementById('app-screen');
      appScreen.style.display = 'block'; 
      appScreen.classList.add('fade-in'); 
      
      document.getElementById('nav-username').textContent = currentUser.name || 'User';
      document.getElementById('nav-role-badge').textContent = (currentUser.role || 'reporter').toUpperCase();
      document.getElementById('nav-avatar').textContent = currentUser.initials || 'U';

      applyRoleVisibility(currentUser.role); 
      updateTopBarGreeting(); 
      
      loadAllData(); 
      navigateTo('dashboard'); 
      showToast('Welcome to the system!', 'success');
    }
  } catch { 
    showToast('Error.', 'danger'); 
  }
}

function setNotifFilter(status, btn) { currentNotifFilter = status; document.querySelectorAll('.notif-filter-btn').forEach(e => { e.classList.remove('active-filter', 'btn-primary'); e.classList.add('btn-outline-secondary'); }); btn.classList.add('active-filter', 'btn-primary'); renderNotifications(); }

function renderNotifications() {
  const list = document.getElementById('notif-list'); if (!list) return;
  let filtered = [...allNotifs]; if (currentNotifFilter === 'unread') filtered = filtered.filter(e => !e.isRead); if (currentNotifFilter === 'read') filtered = filtered.filter(e => e.isRead);
  if (filtered.length === 0) return void (list.innerHTML = '<div class="text-center text-muted py-5">No notifications.</div>');
  list.innerHTML = filtered.map(e => {
    const iconMap = { lost: 'search', found: 'box-seam', claim: 'file-earmark-check', system: 'info-circle' };
    return `<div class="notif-row ${e.isRead ? '' : 'unread'}"><div class="notif-icon ${e.type || 'system'}"><i class="bi bi-${iconMap[e.type] || 'bell'}"></i></div><div class="notif-body"><div class="notif-message">${e.message}</div><div class="notif-meta">${new Date(e.createdAt).toLocaleString()}</div></div><div class="notif-actions">${e.isRead ? '' : `<button class="btn btn-outline-secondary" onclick="markNotifRead('${e._id}')"><i class="bi bi-check2"></i></button>`}<button class="btn btn-outline-danger" onclick="deleteNotif('${e._id}')"><i class="bi bi-trash"></i></button></div></div>`;
  }).join('');
}

async function markNotifRead(id) { try { await authFetch(`${API_NOTIFS}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isRead: true }) }); await loadAllData(); renderNotifications(); } catch { } }
async function markAllNotifsRead() { const unread = allNotifs.filter(e => !e.isRead); if (unread.length === 0) return; await Promise.all(unread.map(e => authFetch(`${API_NOTIFS}/${e._id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isRead: true }) }))); await loadAllData(); renderNotifications(); showToast('All read.', 'success'); }
async function deleteNotif(id) { try { await authFetch(`${API_NOTIFS}/${id}`, { method: 'DELETE' }); await loadAllData(); renderNotifications(); } catch { } }

function showToast(msg, type = 'success') { const area = document.getElementById('toast-area'); if (!area) return; const colors = { success: '#22c55e', danger: '#ef4444', info: '#3b82f6' }; const toast = document.createElement('div'); toast.className = 'toast-item'; toast.style.cssText = `background:${colors[type] || colors.info};color:#fff;padding:12px 18px;border-radius:10px;margin-top:8px;font-size:0.88rem;font-weight:500;box-shadow:0 4px 12px rgba(0,0,0,0.15);`; toast.textContent = msg; area.appendChild(toast); setTimeout(() => toast.remove(), 3500); }

function updateTopBarGreeting() {
  const dateEl = document.getElementById('topbar-date'); const greetingEl = document.getElementById('topbar-greeting');
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  if (greetingEl && currentUser) { const hour = new Date().getHours(); let g = "Good evening"; if (hour < 12) g = "Good morning"; else if (hour < 18) g = "Good afternoon"; greetingEl.textContent = `${g}, ${currentUser.name.split(' ')[0]}`; }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-link[data-page]').forEach(e => { e.addEventListener('click', () => { navigateTo(e.dataset.page); if (window.innerWidth <= 991.98 && document.querySelector('.sidebar').classList.contains('show')) toggleMobileSidebar(); }); });
  
  const lostSearch = document.getElementById('lost-search');
  if (lostSearch) lostSearch.addEventListener('input', function() { const q = this.value.toLowerCase().trim(); renderLostTable(q === '' ? _allItemsCache : _allItemsCache.filter(t => t.itemName.toLowerCase().includes(q) || t.location.toLowerCase().includes(q))); });
  
  const foundSearch = document.getElementById('found-search');
  if (foundSearch) foundSearch.addEventListener('input', function() { const q = this.value.toLowerCase().trim(); renderFoundTable(q === '' ? [...allFound] : allFound.filter(t => t.itemName.toLowerCase().includes(q))); });
  
  const claimsSearch = document.getElementById('claims-search');
  if (claimsSearch) {
    claimsSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim(); const filtered = q === '' ? cachedClaims : cachedClaims.filter(c => (c.itemName || '').toLowerCase().includes(q) || c.claimantName.toLowerCase().includes(q));
      const tbody = document.getElementById('tbl-claims'); if (!tbody) return; const isAdmin = currentUser?.role === 'admin';
      tbody.innerHTML = filtered.map(c => `<tr><td class="ps-3"><strong>${c.itemName || '—'}</strong></td><td>${c.claimantName}</td><td>${c.contact}</td><td>${c.proof ? c.proof.slice(0, 40) : '—'}</td><td>${new Date(c.createdAt).toLocaleDateString()}</td><td>${statusBadge(c.status)}</td><td>${isAdmin && c.status === 'pending' ? `<button class="btn btn-sm btn-primary" onclick="openClaimReview('${c._id}')">Review</button>` : statusBadge(c.status)}</td></tr>`).join('');
    });
  }

  const usersSearch = document.getElementById('users-search');
  if (usersSearch) usersSearch.addEventListener('input', function() { const q = this.value.toLowerCase().trim(); authFetch(API_USERS).then(r => r.json()).then(users => renderUsersTable(q === '' ? users : users.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)))); });
});