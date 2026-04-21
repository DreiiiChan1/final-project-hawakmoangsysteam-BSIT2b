// ══════════════════════════════════════════════
//  CLFMS — script.js
//  Connects the UI to the Express/MongoDB backend
// ══════════════════════════════════════════════

const API = 'http://localhost:5000/api/lostItems';

// ── ACCOUNTS (demo users) ──────────────────────
const ACCOUNTS = [
  { email:'admin@lfms.com',   password:'admin123',  name:'Admin User',     role:'admin',    initials:'AU' },
  { email:'mcruz@mail.com',   password:'staff123',  name:'Maria Cruz',     role:'staff',    initials:'MC' },
  { email:'jsantos@mail.com', password:'report123', name:'Juan Santos',    role:'reporter', initials:'JS' },
];

let currentUser  = null;
let currentRole  = 'admin';
let allItems     = [];
let allClaims    = [];
let allUsers     = [...ACCOUNTS];
let currentItemType = 'lost';

// ── ROLE SELECTION ─────────────────────────────
function selectRole(role, el) {
  currentRole = role;
  document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}

// ── TOGGLE PASSWORD VISIBILITY ─────────────────
function togglePass() {
  const inp = document.getElementById('l-pass');
  const eye = document.getElementById('pass-eye');
  if (inp.type === 'password') {
    inp.type = 'text';
    eye.className = 'bi bi-eye-slash';
  } else {
    inp.type = 'password';
    eye.className = 'bi bi-eye';
  }
}

// ── LOGIN ──────────────────────────────────────
function doLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pass  = document.getElementById('l-pass').value;
  const errEl = document.getElementById('login-error');
  const errMsg = document.getElementById('login-error-msg');

  const user = ACCOUNTS.find(a => a.email === email && a.password === pass && a.role === currentRole);

  if (!user) {
    errEl.style.display = 'block';
    errMsg.textContent = 'Invalid credentials or wrong role selected.';
    return;
  }

  errEl.style.display = 'none';
  currentUser = user;

  // Show app screen
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app-screen').style.display   = 'block';

  // Set user info in topbar
  document.getElementById('nav-username').textContent  = user.name;
  document.getElementById('nav-role-badge').textContent = user.role.toUpperCase();
  document.getElementById('nav-avatar').textContent    = user.initials;

  // Apply role-based visibility
  applyRoleVisibility(user.role);

  // Load all data
  loadAllData();
  navigateTo('dashboard');
}

// ── LOGOUT ─────────────────────────────────────
function doLogout() {
  currentUser = null;
  document.getElementById('app-screen').style.display   = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('l-email').value = '';
  document.getElementById('l-pass').value  = '';
}

// ── ROLE VISIBILITY ────────────────────────────
function applyRoleVisibility(role) {
  // admin-only elements
  document.querySelectorAll('.admin-only').forEach(el => {
    el.style.display = (role === 'admin') ? '' : 'none';
  });
  // write-only (admin + staff)
  document.querySelectorAll('.write-only').forEach(el => {
    el.style.display = (role === 'reporter') ? 'none' : '';
  });
  // readonly badge for reporters
  const badge = document.getElementById('readonly-badge');
  if (badge) badge.style.display = (role === 'reporter') ? 'inline-block' : 'none';
}

// ── NAVIGATION ─────────────────────────────────
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');

  const navEl = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');

  if (page === 'lost')    renderLostTable();
  if (page === 'found')   renderFoundTable();
  if (page === 'claims')  renderClaimsTable();
  if (page === 'users')   renderUsersTable();
  if (page === 'recent')  renderRecentActivity();
}

// Wire up sidebar nav links
document.querySelectorAll('.nav-link[data-page]').forEach(link => {
  link.addEventListener('click', () => navigateTo(link.dataset.page));
});

// ── LOAD ALL DATA FROM API ─────────────────────
async function loadAllData() {
  try {
    const res = await fetch(API);
    allItems = await res.json();
    updateDashboard();
    updateNavBadges();
  } catch (err) {
    showToast('Could not connect to server.', 'danger');
  }
}

// ── DASHBOARD ──────────────────────────────────
function updateDashboard() {
  const lost    = allItems.filter(i => i.status === 'lost').length;
  const found   = allItems.filter(i => i.status === 'found').length;
  const claimed = allClaims.length;
  const total   = allItems.length;

  // Metric cards on dashboard
  setEl('m-lost',      lost);
  setEl('m-found',     found);
  setEl('m-pending',   lost);   // pending = still lost
  setEl('m-unclaimed', claimed);

  setEl('m-lost-sub',    `${total} total items`);
  setEl('m-found-sub',   `${found} recovered`);
  setEl('m-pending-sub', `${lost} unresolved`);
  setEl('m-claim-sub',   `${claimed} claims`);

  renderDashActivity();
  renderDashRecent();
}

function renderDashActivity() {
  const container = document.getElementById('dash-activity');
  if (!container) return;
  const recent = [...allItems].slice(0, 6);
  if (recent.length === 0) {
    container.innerHTML = '<p class="text-muted p-3 small">No recent activity.</p>';
    return;
  }
  container.innerHTML = recent.map(item => `
    <div class="d-flex align-items-start gap-3 px-3 py-2 border-bottom">
      <div class="activity-dot ${item.status==='lost'?'bg-danger':'bg-success'}"></div>
      <div class="flex-grow-1">
        <div style="font-size:0.85rem;font-weight:600;color:#0f172a;">${item.itemName}</div>
        <div style="font-size:0.78rem;color:#64748b;">${item.location} · ${item.reportedBy}</div>
      </div>
      <span class="activity-time">${new Date(item.date).toLocaleDateString()}</span>
    </div>
  `).join('');
}

function renderDashRecent() {
  const tbody = document.getElementById('dash-recent');
  if (!tbody) return;
  const recent = [...allItems].slice(0, 6);
  tbody.innerHTML = recent.map(item => `
    <tr>
      <td class="ps-3" style="font-size:0.82rem;"><strong>${item.itemName}</strong><br>
        <small class="text-muted">${item.location}</small>
      </td>
      <td><span class="badge ${item.status==='lost'?'bg-danger':'bg-success'}">${item.status}</span></td>
      <td style="font-size:0.78rem;">${new Date(item.date).toLocaleDateString()}</td>
      <td><span class="badge bg-secondary" style="font-size:0.68rem;">#${item._id.slice(-4).toUpperCase()}</span></td>
    </tr>
  `).join('');
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function updateNavBadges() {
  setEl('nb-lost',  allItems.filter(i => i.status === 'lost').length);
  setEl('nb-found', allItems.filter(i => i.status === 'found').length);
  setEl('nb-claims', allClaims.length);
}

// ── RECENT ACTIVITY ────────────────────────────
function renderRecentActivity() {
  const container = document.getElementById('recent-activity-list');
  if (!container) return;

  const recent = [...allItems].slice(0, 8);

  if (recent.length === 0) {
    container.innerHTML = '<p class="text-muted p-3">No recent activity.</p>';
    return;
  }

  container.innerHTML = recent.map(item => `
    <div class="d-flex align-items-start gap-3 px-3 py-2 border-bottom">
      <div class="activity-dot mt-1 ${item.status === 'lost' ? 'bg-danger' : 'bg-success'}"></div>
      <div class="flex-grow-1">
        <div style="font-size:0.85rem;font-weight:600;color:#0f172a;">${item.itemName}</div>
        <div style="font-size:0.78rem;color:#64748b;">${item.location} · Reported by ${item.reportedBy}</div>
      </div>
      <span class="activity-time">${new Date(item.date).toLocaleDateString()}</span>
    </div>
  `).join('');
}

// ── LOST ITEMS TABLE ───────────────────────────
function renderLostTable() {
  const tbody = document.getElementById('tbl-lost');
  if (!tbody) return;

  const items = allItems.filter(i => i.status === 'lost');

  if (items.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No lost items found.</td></tr>';
    return;
  }

  tbody.innerHTML = items.map(item => `
    <tr>
      <td class="ps-3"><span class="badge bg-secondary" style="font-size:0.7rem;">#${item._id.slice(-5).toUpperCase()}</span></td>
      <td><strong>${item.itemName}</strong></td>
      <td>${item.description}</td>
      <td>${item.location}</td>
      <td>${item.reportedBy}<br><small class="text-muted">${item.contactNo}</small></td>
      <td>${new Date(item.date).toLocaleDateString()}</td>
      <td>
        <button class="btn btn-sm btn-success write-only" onclick="markFound('${item._id}')" title="Mark as Found">
          <i class="bi bi-check-lg"></i>
        </button>
        <button class="btn btn-sm btn-danger ms-1 admin-only" onclick="deleteItem('${item._id}')" title="Delete">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');

  applyRoleVisibility(currentUser.role);
}

// ── FOUND ITEMS TABLE ──────────────────────────
function renderFoundTable() {
  const tbody = document.getElementById('tbl-found');
  if (!tbody) return;

  const items = allItems.filter(i => i.status === 'found');

  if (items.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No found items yet.</td></tr>';
    return;
  }

  tbody.innerHTML = items.map(item => `
    <tr>
      <td class="ps-3"><span class="badge bg-secondary" style="font-size:0.7rem;">#${item._id.slice(-5).toUpperCase()}</span></td>
      <td><strong>${item.itemName}</strong></td>
      <td>${item.description}</td>
      <td>${item.location}</td>
      <td>${item.reportedBy}<br><small class="text-muted">${item.contactNo}</small></td>
      <td>
        <span class="badge bg-success">Found</span>
        <button class="btn btn-sm btn-danger ms-2 admin-only" onclick="deleteItem('${item._id}')" title="Delete">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');

  applyRoleVisibility(currentUser.role);
}

// ── CLAIMS TABLE ───────────────────────────────
function renderClaimsTable() {
  const tbody = document.getElementById('tbl-claims');
  if (!tbody) return;

  if (allClaims.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No claims submitted yet.</td></tr>';
    return;
  }

  tbody.innerHTML = allClaims.map((c, i) => `
    <tr>
      <td class="ps-3"><span class="badge bg-secondary" style="font-size:0.7rem;">CLM-${String(i+1).padStart(3,'0')}</span></td>
      <td>${c.itemName}</td>
      <td>${c.claimantName}</td>
      <td>${c.contact}</td>
      <td>${new Date().toLocaleDateString()}</td>
      <td><span class="badge bg-warning text-dark">Pending</span></td>
      <td>
        <button class="btn btn-sm btn-success write-only" onclick="approveClaim(${i})">Approve</button>
        <button class="btn btn-sm btn-danger ms-1 write-only" onclick="rejectClaim(${i})">Reject</button>
      </td>
    </tr>
  `).join('');

  applyRoleVisibility(currentUser.role);
}

// ── USERS TABLE ────────────────────────────────
function renderUsersTable() {
  const tbody = document.getElementById('tbl-users');
  if (!tbody) return;

  tbody.innerHTML = allUsers.map(u => `
    <tr>
      <td class="ps-3">
        <div class="d-flex align-items-center gap-2">
          <div style="width:32px;height:32px;border-radius:50%;background:var(--primary);color:#fff;
            display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;">
            ${u.initials || u.name.slice(0,2).toUpperCase()}
          </div>
          ${u.name}
        </div>
      </td>
      <td>${u.email}</td>
      <td><span class="badge ${u.role==='admin'?'bg-danger':u.role==='staff'?'bg-primary':'bg-secondary'}">${u.role}</span></td>
      <td>${allItems.filter(i=>i.reportedBy===u.name).length}</td>
      <td>2024</td>
      <td>
        <button class="btn btn-sm btn-outline-danger" onclick="removeUser('${u.email}')">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

// ── SEARCH (top bar) ───────────────────────────
document.querySelector('.search-pill input').addEventListener('input', function() {
  const q = this.value.toLowerCase();
  const filtered = allItems.filter(i =>
    i.itemName.toLowerCase().includes(q) ||
    i.location.toLowerCase().includes(q) ||
    i.reportedBy.toLowerCase().includes(q)
  );
  allItems = filtered.length > 0 || q === '' ? filtered : allItems;
  if (q === '') loadAllData();
});

// ── OPEN MODAL ─────────────────────────────────
function openModal(type, itemType) {
  if (type === 'add-item') {
    currentItemType = itemType || 'lost';
    const isLost = currentItemType === 'lost';

    // Update modal header style
    const header = document.getElementById('modal-item-header-lost');
    if (header) {
      header.className = isLost ? 'modal-item-header-lost' : 'modal-item-header-found';
    }
    document.getElementById('modal-item-title').textContent = isLost ? 'Report Lost Item' : 'Log Found Item';
    document.getElementById('modal-item-sub').textContent   = isLost ? 'Fill in the details to report a Lost Item' : 'Fill in the details to log a Found Item';

    const submitBtn = document.getElementById('btn-submit-item');
    if (submitBtn) {
      submitBtn.className = isLost ? 'btn-submit-lost' : 'btn-submit-found';
      submitBtn.textContent = isLost ? 'Submit Report' : 'Submit Found Item';
    }

    // Clear fields
    ['fi-rep','fi-student-id','fi-name','fi-cat','fi-loc','fi-date','fi-time','fi-desc'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    // Pre-fill reporter name if logged in
    const repEl = document.getElementById('fi-rep');
    if (repEl && currentUser) repEl.value = currentUser.name;

    new bootstrap.Modal(document.getElementById('modal-add-item')).show();
  }

  if (type === 'add-claim') {
    // Populate items dropdown
    const select = document.getElementById('fc-item');
    select.innerHTML = allItems.map(i => `<option value="${i._id}">${i.itemName} (${i.status})</option>`).join('');
    ['fc-name','fc-contact','fc-proof'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    new bootstrap.Modal(document.getElementById('modal-add-claim')).show();
  }

  if (type === 'add-user') {
    ['fu-name','fu-email'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    new bootstrap.Modal(document.getElementById('modal-add-user')).show();
  }
}

// ── SUBMIT ITEM (Lost or Found) ────────────────
async function submitItem() {
  const itemName   = document.getElementById('fi-name').value.trim();
  const category   = document.getElementById('fi-cat').value;
  const location   = document.getElementById('fi-loc').value.trim();
  const reportedBy = document.getElementById('fi-rep').value.trim();
  const description= document.getElementById('fi-desc').value.trim();
  const contactNo  = document.getElementById('fi-student-id').value.trim();

  if (!itemName || !category || !location || !reportedBy || !description || !contactNo) {
    showToast('Please fill in all required fields.', 'danger');
    return;
  }

  const newItem = { itemName, description, location, reportedBy, contactNo, status: currentItemType };

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem)
    });

    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('modal-add-item')).hide();
      showToast(`${currentItemType === 'lost' ? 'Lost item reported' : 'Found item logged'} successfully!`, 'success');
      await loadAllData();
      navigateTo(currentItemType === 'lost' ? 'lost' : 'found');
    } else {
      showToast('Failed to submit. Check all fields.', 'danger');
    }
  } catch (err) {
    showToast('Server error. Make sure backend is running.', 'danger');
  }
}

// ── MARK AS FOUND ──────────────────────────────
async function markFound(id) {
  try {
    await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'found' })
    });
    showToast('Item marked as found!', 'success');
    await loadAllData();
    renderLostTable();
  } catch (err) {
    showToast('Error updating item.', 'danger');
  }
}

// ── DELETE ITEM ────────────────────────────────
async function deleteItem(id) {
  if (!confirm('Are you sure you want to delete this item?')) return;
  try {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
    showToast('Item deleted.', 'success');
    await loadAllData();
    renderLostTable();
    renderFoundTable();
  } catch (err) {
    showToast('Error deleting item.', 'danger');
  }
}

// ── SUBMIT CLAIM ───────────────────────────────
function submitClaim() {
  const itemId   = document.getElementById('fc-item').value;
  const name     = document.getElementById('fc-name').value.trim();
  const contact  = document.getElementById('fc-contact').value.trim();
  const proof    = document.getElementById('fc-proof').value.trim();

  if (!name || !contact) {
    showToast('Please fill in all required fields.', 'danger');
    return;
  }

  const item = allItems.find(i => i._id === itemId);
  allClaims.push({ itemName: item?.itemName || 'Unknown', claimantName: name, contact, proof });

  bootstrap.Modal.getInstance(document.getElementById('modal-add-claim')).hide();
  showToast('Claim submitted successfully!', 'success');
  updateDashboard();
  updateNavBadges();
}

function approveClaim(index) {
  allClaims[index].status = 'approved';
  showToast('Claim approved!', 'success');
  renderClaimsTable();
}

function rejectClaim(index) {
  allClaims.splice(index, 1);
  showToast('Claim rejected.', 'danger');
  renderClaimsTable();
  updateNavBadges();
}

// ── SUBMIT USER ────────────────────────────────
function submitUser() {
  const name  = document.getElementById('fu-name').value.trim();
  const email = document.getElementById('fu-email').value.trim();
  const role  = document.getElementById('fu-role').value;

  if (!name || !email) {
    showToast('Please fill in all fields.', 'danger');
    return;
  }

  allUsers.push({ name, email, role, initials: name.slice(0,2).toUpperCase(), password: 'pass123' });
  bootstrap.Modal.getInstance(document.getElementById('modal-add-user')).hide();
  showToast('User added successfully!', 'success');
  renderUsersTable();
}

function removeUser(email) {
  if (!confirm('Remove this user?')) return;
  allUsers = allUsers.filter(u => u.email !== email);
  showToast('User removed.', 'success');
  renderUsersTable();
}

// ── TOAST NOTIFICATIONS ────────────────────────
function showToast(msg, type = 'success') {
  const area = document.getElementById('toast-area');
  const colors = { success: '#22c55e', danger: '#ef4444', info: '#3b82f6' };
  const toast = document.createElement('div');
  toast.style.cssText = `
    background:${colors[type]||colors.info};color:#fff;padding:12px 18px;
    border-radius:10px;margin-top:8px;font-size:0.88rem;font-weight:500;
    box-shadow:0 4px 12px rgba(0,0,0,0.15);animation:fadeIn 0.3s ease;
  `;
  toast.textContent = msg;
  area.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}
