// ==========================================
// LOST & FOUND SYSTEM - CORE & TABLES
// ==========================================

const BASE_URL   = 'http://localhost:5000';
const API        = `${BASE_URL}/api/lostItems`;
const API_FOUND  = `${BASE_URL}/api/foundItems`;
const API_USERS  = `${BASE_URL}/api/users`;
const API_CLAIMS = `${BASE_URL}/api/claims`;
const API_NOTIFS = `${BASE_URL}/api/notifications`;
const API_MATCHES= `${BASE_URL}/api/matches`; 

const ACCOUNTS = [
  { email:'admin@lfms.com',   password:'admin123',  name:'Admin User',  role:'admin',    initials:'AU' },
  { email:'jsantos@mail.com', password:'report123', name:'Juan Santos', role:'reporter', initials:'JS' }
];

let currentUser = null;
let allItems = [], _allItemsCache = [], allClaims = [], allFound = [], allNotifs = [];
let currentItemType = 'lost';
let currentFilter = { lost: 'all', found: 'all' };
let currentNotifFilter = 'all';

// Global variables for Chart.js instances
let myChart = null;
let locationsChart = null;
let trendChart = null;

// ── AUTHENTICATION ──
function togglePass() {
  const e = document.getElementById('l-pass'), t = document.getElementById('pass-eye');
  if (e.type === 'password') {
    e.type = 'text';
    t.className = 'bi bi-eye-slash';
  } else {
    e.type = 'password';
    t.className = 'bi bi-eye';
  }
}

async function doLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pass = document.getElementById('l-pass').value;
  const errEl = document.getElementById('login-error');
  const errMsg = document.getElementById('login-error-msg');
  
  let user = ACCOUNTS.find(a => a.email === email && a.password === pass);

  if (!user) {
    try {
      const res = await fetch(`${API_USERS}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      });
      if (res.ok) user = await res.json();
    } catch (e) { console.error("Login error", e); }
  }

  if (!user) {
    errEl.style.display = 'block';
    errMsg.textContent = 'Invalid email or password.';
    return;
  }
  
  errEl.style.display = 'none';
  currentUser = user;
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app-screen').style.display = 'block';
  document.getElementById('nav-username').textContent = currentUser.name;
  document.getElementById('nav-role-badge').textContent = currentUser.role.toUpperCase();
  document.getElementById('nav-avatar').textContent = currentUser.initials;
  
  applyRoleVisibility(currentUser.role);
  updateTopBarGreeting();
  loadAllData();
  navigateTo('dashboard');
}

function doLogout() {
  currentUser = null;
  document.getElementById('app-screen').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('l-email').value = '';
  document.getElementById('l-pass').value = '';
}

function applyRoleVisibility(role) {
  const isReporter = role === 'reporter';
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

// ── NAVIGATION & DATA LOADING ──
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(e => e.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(e => e.classList.remove('active'));
  
  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');
  
  const navEl = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');
  
  if (page === 'lost') renderLostTable();
  if (page === 'found') renderFoundTable();
  if (page === 'claims') renderClaimsTable();
  if (page === 'users') renderUsersTable();
  if (page === 'notifications') renderNotifications();
  if (page === 'settings') renderSettings();
  if (page === 'matches' && typeof loadMatches === 'function') loadMatches();
}

async function loadAllData() {
  try {
    const [lostRes, foundRes, claimRes, notifRes] = await Promise.all([
      fetch(API), fetch(API_FOUND), fetch(API_CLAIMS), fetch(API_NOTIFS)
    ]);
    allItems = await lostRes.json();
    _allItemsCache = [...allItems];
    allFound = await foundRes.json();
    allClaims = await claimRes.json();
    allNotifs = await notifRes.json();
    updateDashboard();
    updateNavBadges();
  } catch (e) {
    showToast('Could not connect to server.', 'danger');
  }
}

// ── DASHBOARD ──
function updateDashboard() {
  const lostCount = allItems.filter(e => e.status === 'pending' || e.status === 'lost').length;
  const foundCount = allFound.filter(e => e.status === 'unclaimed').length;
  const claimCount = allClaims.length;
  
  setEl('m-lost', allItems.length);
  setEl('m-found', foundCount);
  setEl('m-pending', lostCount);
  setEl('m-unclaimed', claimCount);
  
  renderDashActivity();
  renderDashRecent();
  
  // Call all three charts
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
      datasets: [{
        data: [pendingCount, acceptedCount, claimedCount, unclaimedFound],
        backgroundColor: ['#F59E0B', '#10B981', '#3B82F6', '#EF4444'],
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%', 
      plugins: {
        legend: { 
          position: 'right',
          labels: { padding: 20, font: { family: 'Inter', size: 12, weight: '500' }, usePointStyle: true, boxWidth: 8 }
        }
      }
    }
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
  const labels = sortedLocs.map(l => l[0]);
  const data = sortedLocs.map(l => l[1]);

  const ctx = canvas.getContext('2d');
  locationsChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Items Reported',
        data: data,
        backgroundColor: 'rgba(249, 115, 22, 0.8)',
        borderRadius: 6,
        barThickness: 20
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, grid: { color: '#E2E8F0' }, ticks: { precision: 0 } },
        y: { grid: { display: false } }
      }
    }
  });
}

function renderTrendChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;
  if (trendChart) trendChart.destroy();

  const labels = [];
  const data = [];
  
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateString = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    labels.push(dateString);
    
    const count = [...allItems, ...allFound].filter(item => {
      const itemDate = new Date(item.date || item.dateFound || item.createdAt);
      return itemDate.toDateString() === d.toDateString();
    }).length;
    data.push(count);
  }

  const ctx = canvas.getContext('2d');
  trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Items Reported',
        data: data,
        borderColor: '#2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        borderWidth: 3,
        pointBackgroundColor: '#2563EB',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#E2E8F0' }, ticks: { precision: 0 } },
        x: { grid: { display: false } }
      }
    }
  });
}

function renderDashActivity() {
  const container = document.getElementById('dash-activity');
  if (!container) return;
  const recent = [...allItems].slice(0, 6);
  if (recent.length === 0) {
    container.innerHTML = '<p class="text-muted p-3 small">No recent activity.</p>';
    return;
  }
  container.innerHTML = recent.map(e => `
    <div class="d-flex align-items-start gap-3 px-3 py-2 border-bottom">
      <div class="activity-dot ${e.status === 'accepted' || e.status === 'found' ? 'bg-success' : e.status === 'rejected' ? 'bg-danger' : 'bg-warning'}"></div>
      <div class="flex-grow-1">
        <div style="font-size:0.85rem;font-weight:600;color:#0f172a;">${e.itemName}</div>
        <div style="font-size:0.78rem;color:#64748b;">${e.location} · ${e.reportedBy}</div>
      </div>
      <span class="activity-time">${new Date(e.date).toLocaleDateString()}</span>
    </div>
  `).join('');
}

function renderDashRecent() {
  const tbody = document.getElementById('dash-recent');
  if (!tbody) return;
  const recent = [...allItems].slice(0, 6);
  tbody.innerHTML = recent.map(e => {
    let displayStatus = e.status === 'lost' ? 'pending' : e.status;
    if (e.status === 'found') displayStatus = 'accepted';
    return `
    <tr>
      <td class="ps-3" style="font-size:0.82rem;">
        <strong>${e.itemName}</strong><br><small class="text-muted">${e.location}</small>
      </td>
      <td>${statusBadge(displayStatus)}</td>
      <td style="font-size:0.78rem;">${new Date(e.date).toLocaleDateString()}</td>
    </tr>
  `}).join('');
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function updateNavBadges() {
  setEl('nb-lost', allItems.filter(e => e.status === 'pending' || e.status === 'lost').length);
  setEl('nb-found', allFound.filter(e => e.status === 'unclaimed').length);
  setEl('nb-claims', allClaims.length);
  setEl('nb-activity', allNotifs.filter(e => !e.isRead).length);
}

function statusBadge(status) {
  const map = { pending: 'bg-warning text-dark', accepted: 'bg-success', rejected: 'bg-danger', lost: 'bg-danger', found: 'bg-success', unclaimed: 'bg-warning text-dark', claimed: 'bg-success', approved: 'bg-success' };
  const cls = map[status] || 'bg-secondary';
  return `<span class="badge ${cls}">${status}</span>`;
}

// ── TABLES ──
function setFilter(table, status, btn) {
  currentFilter[table] = status;
  document.querySelectorAll(`#${table}-filters .btn`).forEach(e => {
    e.classList.remove('active-filter', 'btn-primary');
    e.classList.add('btn-outline-secondary');
  });
  btn.classList.add('active-filter', 'btn-primary');
  btn.classList.remove('btn-outline-secondary');
  if (table === 'lost') renderLostTable();
  if (table === 'found') renderFoundTable();
}

function renderLostTable(sourceItems) {
  const tbody = document.getElementById('tbl-lost');
  if (!tbody) return;
  const isReporter = currentUser?.role === 'reporter';
  const isPrivileged = currentUser?.role === 'admin';
  let items = sourceItems ? [...sourceItems] : [...allItems];
  
  if (currentFilter.lost !== 'all') {
    if (currentFilter.lost === 'pending') {
      items = items.filter(e => e.status === 'pending' || e.status === 'lost');
    } else {
      items = items.filter(e => e.status === currentFilter.lost);
    }
  }
  
  if (items.length === 0) return void (tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No lost items found.</td></tr>');
  
  tbody.innerHTML = items.map(e => {
    const isOwner = e.reportedBy === currentUser?.name;
    let actionsCell = '<td></td>';
    
    if (isPrivileged) {
      actionsCell = `<td>
        <div class="d-flex align-items-center gap-1">
          ${(e.status === 'pending' || e.status === 'lost') ? `
            <button class="btn btn-sm btn-success" onclick="acceptLostItem('${e._id}')" title="Accept"><i class="bi bi-check-lg"></i> Accept</button>
            <button class="btn btn-sm btn-outline-danger" onclick="rejectLostItem('${e._id}')" title="Reject"><i class="bi bi-x-lg"></i></button>` : ''}
          ${(e.status === 'accepted' || e.status === 'found') ? `
            <button class="btn btn-sm btn-primary" onclick="markItemClaimed('${e._id}','lost')" title="Claimed"><i class="bi bi-check2-all"></i> Claimed</button>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('${e._id}')" title="Delete"><i class="bi bi-trash"></i></button>` : ''}
          ${e.status === 'rejected' ? `
            <button class="btn btn-sm btn-outline-secondary" onclick="acceptLostItem('${e._id}')" title="Re-accept"><i class="bi bi-arrow-counterclockwise"></i></button>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('${e._id}')" title="Delete"><i class="bi bi-trash"></i></button>` : ''}
          ${e.status === 'claimed' ? '<span class="badge bg-success"><i class="bi bi-check-circle-fill"></i> Claimed</span>' : ''}
        </div>
      </td>`;
    } else if (isReporter && isOwner) {
      actionsCell = `<td>
        <div class="d-flex align-items-center gap-1">
          ${(e.status === 'accepted' || e.status === 'found') ? `<button class="btn btn-sm btn-primary" onclick="markItemClaimed('${e._id}','lost')"><i class="bi bi-check2-all"></i> Mark Claimed</button>` : ''}
          ${e.status === 'claimed' ? '<span class="badge bg-success"><i class="bi bi-check-circle-fill"></i> Claimed</span>' : ''}
          ${(e.status === 'pending' || e.status === 'lost') ? '<span class="text-muted small fw-bold">Awaiting review</span>' : ''}
          ${e.status === 'rejected' ? '<span class="text-danger small fw-bold">Rejected</span>' : ''}
        </div>
      </td>`;
    } else {
      actionsCell = '<td><span class="text-muted small">—</span></td>';
    }
    
    let displayStatus = e.status === 'lost' ? 'pending' : e.status;
    if (e.status === 'found') displayStatus = 'accepted';

    return `<tr>
      <td class="ps-3"><strong>${e.itemName}</strong></td>
      <td><span class="text-muted">${e.category || '-'}</span></td>
      <td>${e.location}</td>
      <td>
        <div style="font-weight:600;color:var(--navy);">${e.reportedBy}</div>
        <div style="font-size:0.75rem;color:var(--slate-light);">${e.contactNo}</div>
      </td>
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
  if (items.length === 0) return void (tbody.innerHTML = `<tr><td colspan="${isReporter ? 6 : 7}" class="text-center text-muted py-4">No found items yet.</td></tr>`);
  
  tbody.innerHTML = items.map(e => {
    const isOwner = e.reportedBy === currentUser?.name;
    let actionsCell = '';
    
    if (!isReporter) {
      actionsCell = `<td>
        <div class="d-flex align-items-center gap-1">
          ${e.status !== 'claimed' ? 
            `<button class="btn btn-sm btn-success" onclick="markItemClaimed('${e._id}','found')" title="Claimed"><i class="bi bi-check2-all"></i> Claimed</button>` : 
            `<span class="badge bg-success"><i class="bi bi-check-circle-fill"></i> Claimed</span>`}
          <button class="btn btn-sm btn-outline-danger" onclick="deleteFoundItem('${e._id}')" title="Delete"><i class="bi bi-trash"></i></button>
        </div>
      </td>`;
    } else if (isOwner && e.status !== 'claimed') {
      actionsCell = `<td><button class="btn btn-sm btn-success" onclick="markItemClaimed('${e._id}','found')"><i class="bi bi-check2-all"></i> Mark Claimed</button></td>`;
    } else if (isOwner && e.status === 'claimed') {
      actionsCell = `<td><span class="badge bg-success"><i class="bi bi-check-circle-fill"></i> Claimed</span></td>`;
    }
    
    return `<tr>
      <td class="ps-3"><strong>${e.itemName}</strong></td>
      <td><span class="text-muted">${e.category || '-'}</span></td>
      <td>${e.foundLocation}</td>
      <td>
        <div style="font-weight:600;color:var(--navy);">${e.reportedBy}</div>
        <div style="font-size:0.75rem;color:var(--slate-light);">${e.contactNo}</div>
      </td>
      <td>${new Date(e.dateFound).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
      <td>${statusBadge(e.status)}</td>
      ${actionsCell}
    </tr>`;
  }).join('');
  applyRoleVisibility(currentUser?.role || 'reporter');
}

function renderClaimsTable(sourceItems) {
  const tbody = document.getElementById('tbl-claims');
  if (!tbody) return;
  const isPrivileged = currentUser?.role === 'admin';
  let allItemsCombined = [
    ...allItems.map(e => ({ ...e, _type: 'lost', _displayLoc: e.location })),
    ...allFound.map(e => ({ ...e, _type: 'found', _displayLoc: e.foundLocation }))
  ];
  
  if (sourceItems) allItemsCombined = sourceItems;
  if (allItemsCombined.length === 0) return void (tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No items found.</td></tr>');
  
  tbody.innerHTML = allItemsCombined.map(e => {
    const isOwner = e.reportedBy === currentUser?.name;
    let claimStatus = e.status;
    
    if (claimStatus === 'lost' || claimStatus === 'found' || claimStatus === 'unclaimed') {
      claimStatus = 'pending';
    }
    
    let actionsCell = '<td><span class="text-muted small">—</span></td>';
    
    if (isOwner || isPrivileged) {
      if (claimStatus !== 'claimed' && claimStatus !== 'rejected') {
        actionsCell = `<td>
          <div class="d-flex align-items-center gap-1">
            <button class="btn btn-sm btn-primary" onclick="markItemClaimed('${e._id}','${e._type}')"><i class="bi bi-check2-all"></i> Claimed</button>
            ${isPrivileged ? `<button class="btn btn-sm btn-outline-danger" onclick="rejectClaimedItem('${e._id}','${e._type}')" title="Reject"><i class="bi bi-x-lg"></i></button>` : ''}
          </div>
        </td>`;
      } else if (claimStatus === 'claimed') {
        actionsCell = `<td><span class="badge bg-success"><i class="bi bi-check-circle-fill"></i> Claimed</span></td>`;
      } else if (claimStatus === 'rejected' && isPrivileged) {
        actionsCell = `<td><button class="btn btn-sm btn-outline-secondary" onclick="markItemClaimed('${e._id}','${e._type}')"><i class="bi bi-arrow-counterclockwise"></i></button></td>`;
      }
    }
    
    return `<tr>
      <td class="ps-3"><strong>${e.itemName}</strong></td>
      <td><span class="badge ${e._type === 'lost' ? 'bg-danger' : 'bg-success'}">${e._type}</span></td>
      <td>${e._displayLoc || '-'}</td>
      <td>
        <div style="font-weight:600;color:var(--navy);">${e.reportedBy}</div>
        <div style="font-size:0.75rem;color:var(--slate-light);">${e.contactNo || ''}</div>
      </td>
      <td>${new Date(e.date || e.dateFound).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
      <td>${statusBadge(claimStatus)}</td>
      ${actionsCell}
    </tr>`;
  }).join('');
}

async function renderUsersTable(sourceUsers) {
  const tbody = document.getElementById('tbl-users');
  if (!tbody) return;
  try {
    let users = sourceUsers || await (await fetch(API_USERS)).json();
    tbody.innerHTML = users.map(e => `
      <tr>
        <td class="ps-3">
          <div class="d-flex align-items-center gap-2">
            <div style="width:32px;height:32px;border-radius:50%;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;">${e.initials || e.name.slice(0, 2).toUpperCase()}</div>
            ${e.name}
          </div>
        </td>
        <td>${e.email}</td>
        <td>
          <select class="form-select form-select-sm" style="width:auto;display:inline-block;" onchange="changeUserRole('${e._id}', this.value)">
            <option value="reporter" ${e.role === 'reporter' ? 'selected' : ''}>Reporter</option>
            <option value="admin" ${e.role === 'admin' ? 'selected' : ''}>Admin</option>
          </select>
        </td>
        <td>${new Date(e.createdAt).toLocaleDateString()}</td>
        <td><button class="btn btn-sm btn-outline-danger" onclick="removeUser('${e._id}')"><i class="bi bi-trash"></i></button></td>
      </tr>
    `).join('');
  } catch (e) {
    showToast('Could not load users.', 'danger');
  }
}

// ── MODALS & SUBMISSIONS ──
function openModal(type, itemType) {
  if (type === 'add-item') {
    currentItemType = itemType || 'lost';
    const isLost = currentItemType === 'lost';
    document.getElementById('modal-item-header-lost').className = isLost ? 'modal-item-header-lost' : 'modal-item-header-found';
    document.getElementById('modal-item-title').textContent = isLost ? 'Report Lost Item' : 'Log Found Item';
    document.getElementById('modal-item-sub').textContent = isLost ? 'Fill in the details to report a Lost Item' : 'Fill in the details to log a Found Item';
    
    const submitBtn = document.getElementById('btn-submit-item');
    if (submitBtn) {
      submitBtn.className = isLost ? 'btn-submit-lost' : 'btn-submit-found';
      submitBtn.textContent = isLost ? 'Submit Report' : 'Submit Found Item';
    }
    
    ['fi-rep', 'fi-student-id', 'fi-name', 'fi-cat', 'fi-loc', 'fi-date', 'fi-time', 'fi-desc'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    
    const repEl = document.getElementById('fi-rep');
    if (repEl && currentUser) repEl.value = currentUser.name;
    new bootstrap.Modal(document.getElementById('modal-add-item')).show();
  }
  
  if (type === 'add-claim') {
    const select = document.getElementById('fc-item');
    const claimable = allFound.filter(e => e.status === 'unclaimed');
    select.innerHTML = claimable.length === 0 ? '<option value="" disabled selected>No unclaimed items available</option>' : claimable.map(e => `<option value="${e._id}" data-name="${e.itemName}">${e.itemName} (${e.foundLocation})</option>`).join('');
    ['fc-name', 'fc-contact', 'fc-proof'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    new bootstrap.Modal(document.getElementById('modal-add-claim')).show();
  }
  
  if (type === 'add-user') {
    ['fu-name', 'fu-email'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    new bootstrap.Modal(document.getElementById('modal-add-user')).show();
  }
}

async function submitItem() {
  const itemName = document.getElementById('fi-name').value.trim();
  const category = document.getElementById('fi-cat').value;
  const location = document.getElementById('fi-loc').value.trim();
  const reportedBy = document.getElementById('fi-rep').value.trim();
  const description = document.getElementById('fi-desc').value.trim();
  const contactNo = document.getElementById('fi-student-id').value.trim();
  const dateVal = document.getElementById('fi-date').value;
  
  if (!itemName || !category || !location || !reportedBy || !description || !contactNo) {
    return void showToast('Please fill in all required fields.', 'danger');
  }
  
  let endpoint, body;
  if (currentItemType === 'lost') {
    endpoint = API;
    body = { itemName, category, description, location, reportedBy, contactNo, status: 'pending', date: dateVal || new Date() };
  } else {
    endpoint = API_FOUND;
    body = { itemName, category, description, foundLocation: location, reportedBy, contactNo, dateFound: dateVal || new Date(), status: 'unclaimed' };
  }
  
  try {
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) {
      await fetch(API_NOTIFS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `New ${currentItemType} item reported: ${itemName} at ${location}`, type: currentItemType }) });
      bootstrap.Modal.getInstance(document.getElementById('modal-add-item')).hide();
      showToast(`${currentItemType === 'lost' ? 'Lost item reported' : 'Found item logged'} successfully!`, 'success');
      await loadAllData();
      navigateTo(currentItemType === 'lost' ? 'lost' : 'found');
    } else {
      const err = await res.json();
      showToast(err.message || 'Failed to submit.', 'danger');
    }
  } catch (e) {
    showToast('Server error. Make sure backend is running.', 'danger');
  }
}

async function deleteItem(id) {
  if (!confirm('Are you sure you want to delete this item?')) return;
  try {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
    showToast('Item deleted.', 'success');
    await loadAllData();
    renderLostTable();
  } catch (e) { showToast('Error deleting item.', 'danger'); }
}

async function deleteFoundItem(id) {
  if (!confirm('Delete this found item?')) return;
  try {
    await fetch(`${API_FOUND}/${id}`, { method: 'DELETE' });
    showToast('Found item deleted.', 'success');
    await loadAllData();
    renderFoundTable();
  } catch (e) { showToast('Error deleting item.', 'danger'); }
}

async function acceptLostItem(id) {
  try {
    const res = await fetch(`${API}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'accepted' }) });
    if (!res.ok) throw new Error();
    showToast('Item accepted!', 'success');
    await loadAllData();
    renderLostTable();
  } catch { showToast('Error accepting item.', 'danger'); }
}

async function rejectLostItem(id) {
  if (!confirm('Reject this lost item report?')) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'rejected' }) });
    if (!res.ok) throw new Error();
    showToast('Item rejected.', 'danger');
    await loadAllData();
    renderLostTable();
  } catch { showToast('Error rejecting item.', 'danger'); }
}

async function markItemClaimed(id, type) {
  if (!confirm('Mark this item as claimed?')) return;
  const endpoint = type === 'lost' ? `${API}/${id}` : `${API_FOUND}/${id}`;
  try {
    const res = await fetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'claimed' }) });
    if (!res.ok) throw new Error();
    showToast('Item marked as claimed!', 'success');
    await loadAllData();
    if (type === 'lost') renderLostTable(); else renderFoundTable();
    renderClaimsTable();
  } catch { showToast('Error marking item as claimed.', 'danger'); }
}

async function rejectClaimedItem(id, type) {
  if (!confirm('Reject this item claim?')) return;
  const endpoint = type === 'lost' ? `${API}/${id}` : `${API_FOUND}/${id}`;
  try {
    const res = await fetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'rejected' }) });
    if (!res.ok) throw new Error();
    showToast('Claim rejected.', 'danger');
    await loadAllData();
    renderClaimsTable();
  } catch { showToast('Error rejecting claim.', 'danger'); }
}

async function submitClaim() {
  const select = document.getElementById('fc-item');
  const itemId = select.value;
  const itemName = select.options[select.selectedIndex]?.dataset?.name || 'Unknown';
  const name = document.getElementById('fc-name').value.trim();
  const contact = document.getElementById('fc-contact').value.trim();
  const proof = document.getElementById('fc-proof').value.trim();
  
  if (!name || !contact) return void showToast('Please fill in all required fields.', 'danger');
  
  try {
    const res = await fetch(API_CLAIMS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itemId, itemName, claimantName: name, contact, proof }) });
    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('modal-add-claim')).hide();
      showToast('Claim submitted successfully!', 'success');
      await loadAllData();
    } else {
      showToast('Failed to submit claim.', 'danger');
    }
  } catch (e) { showToast('Server error.', 'danger'); }
}

async function submitUser() {
  const name = document.getElementById('fu-name').value.trim();
  const email = document.getElementById('fu-email').value.trim();
  const role = document.getElementById('fu-role').value.toLowerCase();
  const password = name.toLowerCase().replace(/\s+/g, '') + '123';
  
  if (!name || !email) return void showToast('Please fill in all fields.', 'danger');
  
  try {
    const res = await fetch(API_USERS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password, role }) });
    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('modal-add-user')).hide();
      showToast(`User added! Default password: ${password}`, 'success');
      renderUsersTable();
    } else {
      const err = await res.json();
      showToast(err.message || 'Failed to add user.', 'danger');
    }
  } catch { showToast('Server error.', 'danger'); }
}

async function removeUser(id) {
  if (!confirm('Remove this user?')) return;
  try {
    await fetch(`${API_USERS}/${id}`, { method: 'DELETE' });
    showToast('User removed.', 'success');
    renderUsersTable();
  } catch { showToast('Error removing user.', 'danger'); }
}

async function changeUserRole(id, newRole) {
  try {
    const res = await fetch(`${API_USERS}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: newRole }) });
    if (!res.ok) throw new Error();
    showToast(`Role updated to ${newRole}.`, 'success');
    renderUsersTable();
  } catch { showToast('Error updating role.', 'danger'); }
}

// ── SETTINGS & NOTIFICATIONS ──
function renderSettings() {
  if (!currentUser) return;
  document.getElementById('settings-name').textContent = currentUser.name;
  document.getElementById('settings-email').textContent = currentUser.email;
  document.getElementById('settings-role').textContent = currentUser.role.toUpperCase();
}

async function savePassword() {
  const newPassword = document.getElementById('settings-new-password').value.trim();
  
  if (!newPassword || newPassword.length < 6) {
    return showToast('Password must be at least 6 characters long.', 'danger');
  }

  try {
    const res = await fetch(`${API_USERS}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email, newPassword: newPassword })
    });

    if (res.ok) {
      showToast('Password saved successfully! You can now use the standard login form.', 'success');
      document.getElementById('settings-new-password').value = '';
    } else {
      showToast('Failed to update password.', 'danger');
    }
  } catch (err) {
    showToast('Server error.', 'danger');
  }
}

async function submitOnboardingPassword() {
  const pass = document.getElementById('onboard-new-password').value;
  const confirmPass = document.getElementById('onboard-confirm-password').value;

  if (!pass || pass.length < 6) {
    return showToast('Password must be at least 6 characters long.', 'danger');
  }
  
  if (pass !== confirmPass) {
    return showToast('Passwords do not match.', 'danger');
  }

  try {
    const res = await fetch(`${API_USERS}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUser.email, newPassword: pass })
    });

    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('modal-set-password')).hide();
      
      document.getElementById('app-screen').style.display = 'block';
      document.getElementById('nav-username').textContent = currentUser.name;
      document.getElementById('nav-role-badge').textContent = currentUser.role.toUpperCase();
      document.getElementById('nav-avatar').textContent = currentUser.initials;
      
      applyRoleVisibility(currentUser.role);
      updateTopBarGreeting(); 
      
      loadAllData();
      navigateTo('dashboard');
      showToast('Password created successfully! Welcome to the system.', 'success');
    } else {
      showToast('Failed to save password.', 'danger');
    }
  } catch (err) {
    showToast('Server error.', 'danger');
  }
}

function setNotifFilter(status, btn) {
  currentNotifFilter = status;
  document.querySelectorAll('.notif-filter-btn').forEach(e => {
    e.classList.remove('active-filter', 'btn-primary');
    e.classList.add('btn-outline-secondary');
  });
  btn.classList.add('active-filter', 'btn-primary');
  btn.classList.remove('btn-outline-secondary');
  renderNotifications();
}

function renderNotifications() {
  const list = document.getElementById('notif-list');
  if (!list) return;
  let filtered = [...allNotifs];
  if (currentNotifFilter === 'unread') filtered = filtered.filter(e => !e.isRead);
  if (currentNotifFilter === 'read') filtered = filtered.filter(e => e.isRead);
  
  if (filtered.length === 0) {
    list.innerHTML = '<div class="text-center text-muted py-5"><i class="bi bi-bell-slash" style="font-size:3rem; opacity:0.3;"></i><p class="mt-3">No notifications found.</p></div>';
    return;
  }
  
  list.innerHTML = filtered.map(e => {
    const iconMap = { lost: 'search', found: 'box-seam', claim: 'file-earmark-check', system: 'info-circle' };
    const iconClass = e.type || 'system';
    return `<div class="notif-row ${e.isRead ? '' : 'unread'}">
      <div class="notif-icon ${iconClass}"><i class="bi bi-${iconMap[iconClass] || 'bell'}"></i></div>
      <div class="notif-body">
        <div class="notif-message">${e.message}</div>
        <div class="notif-meta">${new Date(e.createdAt).toLocaleString()}</div>
      </div>
      <div class="notif-actions">
        ${e.isRead ? '' : `<button class="btn btn-outline-secondary" onclick="markNotifRead('${e._id}')"><i class="bi bi-check2"></i></button>`}
        <button class="btn btn-outline-danger" onclick="deleteNotif('${e._id}')"><i class="bi bi-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}

async function markNotifRead(id) {
  try {
    await fetch(`${API_NOTIFS}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isRead: true }) });
    await loadAllData();
    renderNotifications();
  } catch { showToast('Error marking notification.', 'danger'); }
}

async function markAllNotifsRead() {
  const unread = allNotifs.filter(e => !e.isRead);
  if (unread.length === 0) return;
  try {
    await Promise.all(unread.map(e => fetch(`${API_NOTIFS}/${e._id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isRead: true }) })));
    await loadAllData();
    renderNotifications();
    showToast('All notifications marked as read.', 'success');
  } catch { showToast('Error updating notifications.', 'danger'); }
}

async function deleteNotif(id) {
  try {
    await fetch(`${API_NOTIFS}/${id}`, { method: 'DELETE' });
    await loadAllData();
    renderNotifications();
    showToast('Notification deleted.', 'success');
  } catch { showToast('Error deleting notification.', 'danger'); }
}

// ── UTILS ──
function showToast(msg, type = 'success') {
  const area = document.getElementById('toast-area');
  if (!area) return;
  const colors = { success: '#22c55e', danger: '#ef4444', info: '#3b82f6' };
  const toast = document.createElement('div');
  toast.style.cssText = `background:${colors[type] || colors.info};color:#fff;padding:12px 18px;border-radius:10px;margin-top:8px;font-size:0.88rem;font-weight:500;box-shadow:0 4px 12px rgba(0,0,0,0.15);animation:fadeIn 0.3s ease;`;
  toast.textContent = msg;
  area.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function updateTopBarGreeting() {
  const dateEl = document.getElementById('topbar-date');
  const greetingEl = document.getElementById('topbar-greeting');

  if (dateEl) {
    const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    dateEl.textContent = new Date().toLocaleDateString('en-US', options);
  }

  if (greetingEl && currentUser) {
    const hour = new Date().getHours();
    let timeGreeting = "Good evening";
    
    if (hour < 12) timeGreeting = "Good morning";
    else if (hour < 18) timeGreeting = "Good afternoon";

    const firstName = currentUser.name.split(' ')[0];
    greetingEl.textContent = `${timeGreeting}, ${firstName}`;
  }
}

// ── EVENT LISTENERS ──
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-link[data-page]').forEach(e => {
    e.addEventListener('click', () => navigateTo(e.dataset.page));
  });
  
  const lostSearch = document.getElementById('lost-search');
  if (lostSearch) {
    lostSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const filtered = q === '' ? _allItemsCache : _allItemsCache.filter(t => t.itemName.toLowerCase().includes(q) || t.location.toLowerCase().includes(q) || t.reportedBy.toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q));
      renderLostTable(filtered);
    });
  }
  
  const foundSearch = document.getElementById('found-search');
  if (foundSearch) {
    foundSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const filtered = q === '' ? [...allFound] : allFound.filter(t => t.itemName.toLowerCase().includes(q) || (t.foundLocation || '').toLowerCase().includes(q) || t.reportedBy.toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q));
      renderFoundTable(filtered);
    });
  }
  
  const claimsSearch = document.getElementById('claims-search');
  if (claimsSearch) {
    claimsSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const combined = [...allItems.map(e => ({ ...e, _type: 'lost', _displayLoc: e.location })), ...allFound.map(e => ({ ...e, _type: 'found', _displayLoc: e.foundLocation }))];
      const filtered = q === '' ? combined : combined.filter(t => t.itemName.toLowerCase().includes(q) || (t._displayLoc || '').toLowerCase().includes(q) || t.reportedBy.toLowerCase().includes(q) || t._type.includes(q));
      renderClaimsTable(filtered);
    });
  }
  
  const usersSearch = document.getElementById('users-search');
  if (usersSearch) {
    usersSearch.addEventListener('input', async function() {
      const q = this.value.toLowerCase().trim();
      try {
        const res = await fetch(API_USERS);
        const users = await res.json();
        const filtered = q === '' ? users : users.filter(t => t.name.toLowerCase().includes(q) || t.email.toLowerCase().includes(q) || t.role.toLowerCase().includes(q));
        renderUsersTable(filtered);
      } catch (e) {}
    });
  }
});

if (new URLSearchParams(location.search).get('demo') === '1') {
  const el = document.getElementById('demo-hint');
  if (el) el.style.display = 'block';
}