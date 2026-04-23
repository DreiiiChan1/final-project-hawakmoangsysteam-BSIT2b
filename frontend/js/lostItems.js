// ══════════════════════════════════════════════
//  CLFMS — script.js
//  Connects the UI to the Express/MongoDB backend
// ══════════════════════════════════════════════

const API           = 'http://localhost:5000/api/lostItems';
const API_FOUND     = 'http://localhost:5000/api/foundItems';
const API_USERS     = 'http://localhost:5000/api/users';
const API_CLAIMS    = 'http://localhost:5000/api/claims';
const API_NOTIFS    = 'http://localhost:5000/api/notifications';
const API_REPORTS   = 'http://localhost:5000/api/reports';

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
let allFound  = [];
let allNotifs = [];


// ── AUTH TAB SWITCHING ──────────────────────────
function switchAuthTab(tab) {
  const isSignin = tab === 'signin';
  document.getElementById('panel-signin').style.display = isSignin ? '' : 'none';
  document.getElementById('panel-signup').style.display = isSignin ? 'none' : '';
  document.getElementById('tab-signin').classList.toggle('active', isSignin);
  document.getElementById('tab-signup').classList.toggle('active', !isSignin);
  // Clear errors/success when switching
  document.getElementById('login-error').style.display  = 'none';
  document.getElementById('signup-error').style.display = 'none';
  document.getElementById('signup-success').style.display = 'none';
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

function togglePassSignup() {
  const inp = document.getElementById('su-pass');
  const eye = document.getElementById('su-pass-eye');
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
  const email  = document.getElementById('l-email').value.trim();
  const pass   = document.getElementById('l-pass').value;
  const errEl  = document.getElementById('login-error');
  const errMsg = document.getElementById('login-error-msg');

  // Match against any role (no role tab needed)
  const user = ACCOUNTS.find(a => a.email === email && a.password === pass);

  if (!user) {
    errEl.style.display = 'block';
    errMsg.textContent  = 'Invalid email or password.';
    return;
  }

  errEl.style.display = 'none';
  currentUser = user;

  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app-screen').style.display   = 'block';

  document.getElementById('nav-username').textContent   = user.name;
  document.getElementById('nav-role-badge').textContent = user.role.toUpperCase();
  document.getElementById('nav-avatar').textContent     = user.initials;

  applyRoleVisibility(user.role);
  loadAllData();
  navigateTo('dashboard');
}

// ── SIGN UP ────────────────────────────────────
function doSignup() {
  const name    = document.getElementById('su-name').value.trim();
  const email   = document.getElementById('su-email').value.trim();
  const pass    = document.getElementById('su-pass').value;
  const errEl   = document.getElementById('signup-error');
  const errMsg  = document.getElementById('signup-error-msg');
  const succEl  = document.getElementById('signup-success');
  const succMsg = document.getElementById('signup-success-msg');

  errEl.style.display  = 'none';
  succEl.style.display = 'none';

  if (!name || !email || !pass) {
    errEl.style.display = 'block';
    errMsg.textContent  = 'Please fill in all fields.';
    return;
  }
  if (pass.length < 6) {
    errEl.style.display = 'block';
    errMsg.textContent  = 'Password must be at least 6 characters.';
    return;
  }
  if (ACCOUNTS.find(a => a.email === email)) {
    errEl.style.display = 'block';
    errMsg.textContent  = 'An account with that email already exists.';
    return;
  }

  // Build initials from name
  const parts    = name.trim().split(' ');
  const initials = (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();

  // New users default to 'reporter' role
  const newUser = { email, password: pass, name, role: 'reporter', initials };
  ACCOUNTS.push(newUser);
  allUsers.push(newUser);

  succEl.style.display = 'block';
  succMsg.textContent  = 'Account created! You can now sign in.';

  // Clear form & switch to sign in after a moment
  document.getElementById('signup-form').reset();
  setTimeout(() => switchAuthTab('signin'), 1800);
}

// ── LOGOUT ─────────────────────────────────────
function doLogout() {
  currentUser = null;
  document.getElementById('app-screen').style.display   = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('l-email').value = '';
  document.getElementById('l-pass').value  = '';
  switchAuthTab('signin');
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
  if (page === 'recent') renderRecentActivity();
}

// Wire up sidebar nav links
document.querySelectorAll('.nav-link[data-page]').forEach(link => {
  link.addEventListener('click', () => navigateTo(link.dataset.page));
});

// ── LOAD ALL DATA FROM API ─────────────────────
async function loadAllData() {
  try {
    const [lostRes, foundRes, claimRes, notifRes] = await Promise.all([
      fetch(API),
      fetch(API_FOUND),
      fetch(API_CLAIMS),
      fetch(API_NOTIFS)
    ]);

    allItems  = await lostRes.json();
    allFound  = await foundRes.json();
    allClaims = await claimRes.json();
    allNotifs = await notifRes.json();

    updateDashboard();
    updateNavBadges();
    updateNotificationBell();
  } catch (err) {
    showToast('Could not connect to server.', 'danger');
  }
}

// ── DASHBOARD ──────────────────────────────────
function updateDashboard() {
  const lost    = allItems.filter(i => i.status === 'lost').length;
  const found   = allFound.filter(i => i.status === 'unclaimed').length;
  const claimed = allClaims.length;
  const total   = allItems.length + allFound.length;

  setEl('m-lost',      lost);
  setEl('m-found',     found);
  setEl('m-pending',   lost);
  setEl('m-unclaimed', claimed);

  setEl('m-lost-sub',    `${total} total items`);
  setEl('m-found-sub',   `${allFound.length} found items`);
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
  setEl('nb-lost',     allItems.filter(i => i.status === 'lost').length);
  setEl('nb-found',    allFound.filter(i => i.status === 'unclaimed').length);
  setEl('nb-claims',   allClaims.length);
  setEl('nb-activity', allNotifs.filter(n => !n.isRead).length);
}

// ── RECENT ACTIVITY ────────────────────────────
function renderRecentActivity() {
  const container = document.getElementById('page-activity-content');
  if (!container) return;

  if (allNotifs.length === 0) {
    container.innerHTML = '<p class="text-muted p-3">No recent activity.</p>';
    return;
  }

  container.innerHTML = allNotifs.map(n => `
    <div class="d-flex align-items-start gap-3 px-3 py-2 border-bottom 
      ${n.isRead ? '' : 'bg-light'}">
      <div class="activity-dot mt-1 
        ${n.type==='lost'?'bg-danger':n.type==='found'?'bg-success':'bg-primary'}">
      </div>
      <div class="flex-grow-1">
        <div style="font-size:0.85rem;font-weight:${n.isRead?'400':'600'};color:#0f172a;">
          ${n.message}
        </div>
        <div style="font-size:0.78rem;color:#64748b;">
          ${new Date(n.createdAt).toLocaleString()}
        </div>
      </div>
      ${!n.isRead ? `
        <button class="btn btn-sm btn-outline-secondary" 
          onclick="markNotifRead('${n._id}')">
          Mark read
        </button>` : ''}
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

  if (allFound.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No found items yet.</td></tr>';
    return;
  }

  tbody.innerHTML = allFound.map(item => `
    <tr>
      <td class="ps-3">
        <span class="badge bg-secondary" style="font-size:0.7rem;">
          #${item._id.slice(-5).toUpperCase()}
        </span>
      </td>
      <td><strong>${item.itemName}</strong></td>
      <td>${item.category || '-'}</td>
      <td>${item.foundLocation}</td>
      <td>${new Date(item.dateFound).toLocaleDateString()}</td>
      <td>${item.reportedBy}<br>
        <small class="text-muted">${item.contactNo}</small>
      </td>
      <td>
        <span class="badge ${item.status === 'unclaimed' ? 'bg-warning text-dark' : 'bg-success'}">
          ${item.status}
        </span>
        <button class="btn btn-sm btn-danger ms-2 admin-only" 
          onclick="deleteFoundItem('${item._id}')" title="Delete">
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

  tbody.innerHTML = allClaims.map(c => `
    <tr>
      <td class="ps-3">
        <span class="badge bg-secondary" style="font-size:0.7rem;">
          #${c._id.slice(-5).toUpperCase()}
        </span>
      </td>
      <td>${c.itemName}</td>
      <td>${c.claimantName}</td>
      <td>${c.contact}</td>
      <td>${new Date(c.createdAt).toLocaleDateString()}</td>
      <td>
        <span class="badge ${
          c.status === 'approved' ? 'bg-success' :
          c.status === 'rejected' ? 'bg-danger' :
          'bg-warning text-dark'
        }">${c.status}</span>
      </td>
      <td>
        ${c.status === 'pending' ? `
          <button class="btn btn-sm btn-success write-only" onclick="approveClaim('${c._id}')">Approve</button>
          <button class="btn btn-sm btn-danger ms-1 write-only" onclick="rejectClaim('${c._id}')">Reject</button>
        ` : ''}
      </td>
    </tr>
  `).join('');

  applyRoleVisibility(currentUser.role);
}

// ── USERS TABLE ────────────────────────────────
async function renderUsersTable() {
  const tbody = document.getElementById('tbl-users');
  if (!tbody) return;

  try {
    const res   = await fetch(API_USERS);
    const users = await res.json();

    tbody.innerHTML = users.map(u => `
      <tr>
        <td class="ps-3">
          <div class="d-flex align-items-center gap-2">
            <div style="width:32px;height:32px;border-radius:50%;
              background:var(--primary);color:#fff;display:flex;
              align-items:center;justify-content:center;
              font-size:0.75rem;font-weight:700;">
              ${u.initials || u.name.slice(0,2).toUpperCase()}
            </div>
            ${u.name}
          </div>
        </td>
        <td>${u.email}</td>
        <td>
          <span class="badge ${
            u.role==='admin'?'bg-danger':
            u.role==='staff'?'bg-primary':'bg-secondary'
          }">${u.role}</span>
        </td>
        <td>${new Date(u.createdAt).toLocaleDateString()}</td>
        <td>
          <button class="btn btn-sm btn-outline-danger" onclick="removeUser('${u._id}')">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    showToast('Could not load users.', 'danger');
  }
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
  const itemName    = document.getElementById('fi-name').value.trim();
  const category    = document.getElementById('fi-cat').value;
  const location    = document.getElementById('fi-loc').value.trim();
  const reportedBy  = document.getElementById('fi-rep').value.trim();
  const description = document.getElementById('fi-desc').value.trim();
  const contactNo   = document.getElementById('fi-student-id').value.trim();
  const dateVal     = document.getElementById('fi-date').value;

  if (!itemName || !category || !location || !reportedBy || !description || !contactNo) {
    showToast('Please fill in all required fields.', 'danger');
    return;
  }

  let endpoint = API;
  let body     = {};

  if (currentItemType === 'lost') {
    endpoint = API;
    body = { itemName, category, description, location, reportedBy, contactNo, status: 'lost' };
  } else {
    endpoint = API_FOUND;
    body = {
      itemName, category, description,
      foundLocation: location,
      reportedBy,    contactNo,
      dateFound:     dateVal || new Date(),
      status:        'unclaimed'
    };
  }

  try {
    const res = await fetch(endpoint, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body)
    });

    if (res.ok) {
      // Auto-create notification
      await fetch(API_NOTIFS, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message:  `New ${currentItemType} item reported: ${itemName} at ${location}`,
          type:     currentItemType,
        })
      });

      bootstrap.Modal.getInstance(document.getElementById('modal-add-item')).hide();
      showToast(`${currentItemType === 'lost' ? 'Lost item reported' : 'Found item logged'} successfully!`, 'success');
      await loadAllData();
      navigateTo(currentItemType === 'lost' ? 'lost' : 'found');
    } else {
      const err = await res.json();
      showToast(err.message || 'Failed to submit.', 'danger');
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
async function submitClaim() {
  const itemId  = document.getElementById('fc-item').value;
  const name    = document.getElementById('fc-name').value.trim();
  const contact = document.getElementById('fc-contact').value.trim();
  const proof   = document.getElementById('fc-proof').value.trim();

  if (!name || !contact) {
    showToast('Please fill in all required fields.', 'danger');
    return;
  }

  const item = allFound.find(i => i._id === itemId) || allItems.find(i => i._id === itemId);

  try {
    const res = await fetch(API_CLAIMS, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId,
        itemName:     item?.itemName || 'Unknown',
        claimantName: name,
        contact,
        proof
      })
    });

    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('modal-add-claim')).hide();
      showToast('Claim submitted successfully!', 'success');
      await loadAllData();
    } else {
      showToast('Failed to submit claim.', 'danger');
    }
  } catch (err) {
    showToast('Server error.', 'danger');
  }
}

async function approveClaim(id) {
  await fetch(`${API_CLAIMS}/${id}`, {
    method:  'PUT',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ status: 'approved' })
  });
  showToast('Claim approved!', 'success');
  await loadAllData();
  renderClaimsTable();
}

async function rejectClaim(id) {
  if (!confirm('Reject this claim?')) return;
  await fetch(`${API_CLAIMS}/${id}`, {
    method:  'PUT',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ status: 'rejected' })
  });
  showToast('Claim rejected.', 'danger');
  await loadAllData();
  renderClaimsTable();
}

// ── SUBMIT USER ────────────────────────────────
async function submitUser() {
  const name     = document.getElementById('fu-name').value.trim();
  const email    = document.getElementById('fu-email').value.trim();
  const role     = document.getElementById('fu-role').value.toLowerCase();
  const password = name.toLowerCase().replace(' ', '') + '123';

  if (!name || !email) {
    showToast('Please fill in all fields.', 'danger');
    return;
  }

  const res = await fetch(API_USERS, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ name, email, password, role })
  });

  if (res.ok) {
    bootstrap.Modal.getInstance(document.getElementById('modal-add-user')).hide();
    showToast(`User added! Default password: ${password}`, 'success');
    renderUsersTable();
  } else {
    const err = await res.json();
    showToast(err.message || 'Failed to add user.', 'danger');
  }
}

async function removeUser(id) {
  if (!confirm('Remove this user?')) return;
  await fetch(`${API_USERS}/${id}`, { method: 'DELETE' });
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

function updateNotificationBell() {
  const unread = allNotifs.filter(n => !n.isRead).length;
  const bell   = document.querySelector('.topbar-bell');
  if (bell) {
    bell.innerHTML = `
      <i class="bi bi-bell"></i>
      ${unread > 0 ? `<span style="position:absolute;top:2px;right:2px;
        width:8px;height:8px;background:#ef4444;border-radius:50%;"></span>` : ''}
    `;
    bell.style.position = 'relative';
  }
}

async function deleteFoundItem(id) {
  if (!confirm('Delete this found item?')) return;
  try {
    await fetch(`${API_FOUND}/${id}`, { method: 'DELETE' });
    showToast('Found item deleted.', 'success');
    await loadAllData();
    renderFoundTable();
  } catch (err) {
    showToast('Error deleting item.', 'danger');
  }
}

async function markNotifRead(id) {
  await fetch(`${API_NOTIFS}/${id}`, {
    method:  'PUT',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ isRead: true })
  });
  await loadAllData();
  renderRecentActivity();
}