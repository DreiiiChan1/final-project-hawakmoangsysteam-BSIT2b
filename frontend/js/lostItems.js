// ══════════════════════════════════════════════
//  CLFMS — lostItems.js
//  Connects the UI to the Express/MongoDB backend
// ══════════════════════════════════════════════

const BASE_URL      = 'http://localhost:5000';
const API           = `${BASE_URL}/api/lostItems`;
const API_FOUND     = `${BASE_URL}/api/foundItems`;
const API_USERS     = `${BASE_URL}/api/users`;
const API_CLAIMS    = `${BASE_URL}/api/claims`;
const API_NOTIFS    = `${BASE_URL}/api/notifications`;
const API_REPORTS   = `${BASE_URL}/api/reports`;

// ── ACCOUNTS (demo users — remove in production) ──
const ACCOUNTS = [
  { email:'admin@lfms.com',   password:'admin123',  name:'Admin User',  role:'admin',    initials:'AU' },
  { email:'mcruz@mail.com',   password:'staff123',  name:'Maria Cruz',  role:'staff',    initials:'MC' },
  { email:'jsantos@mail.com', password:'report123', name:'Juan Santos', role:'reporter', initials:'JS' },
];

let currentUser     = null;
let allItems        = [];   // all lost items from DB
let _allItemsCache  = [];   // untouched cache for search restore
let allClaims       = [];
let allUsers        = [...ACCOUNTS];
let currentItemType = 'lost';
let allFound        = [];
let allNotifs       = [];
let lostFilter      = 'all';
let foundFilter     = 'all';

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
// Role is now detected automatically from the account — no tab needed.
function doLogin() {
  const email  = document.getElementById('l-email').value.trim();
  const pass   = document.getElementById('l-pass').value;
  const errEl  = document.getElementById('login-error');
  const errMsg = document.getElementById('login-error-msg');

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
// admin     → full access
// staff     → full access (same as admin)
// reporter  → can post items; cannot approve/reject/delete others' items
//             Actions col in Lost: only own items get a "Mark Claimed" btn (via renderLostTable)
//             Actions col in Found: fully hidden
//             Actions col in Claims: visible but only own items get Mark Claimed
function applyRoleVisibility(role) {
  const isReporter   = role === 'reporter';
  const isPrivileged = role === 'admin' || role === 'staff';

  // admin-only elements — visible only to admin/staff
  document.querySelectorAll('.admin-only').forEach(el => {
    el.style.display = isPrivileged ? '' : 'none';
  });

  // write-only elements: reporters CAN post, so these stay visible for all
  // (the class is now only used to hide privileged-only actions, not the post buttons)
  document.querySelectorAll('.write-only').forEach(el => {
    el.style.display = '';
  });

  // privileged-only elements (approve/reject/delete) — hidden from reporters
  document.querySelectorAll('.privileged-only').forEach(el => {
    el.style.display = isPrivileged ? '' : 'none';
  });

  // reporter-post elements — show to reporters too (already default visible)
  const badge = document.getElementById('readonly-badge');
  if (badge) badge.style.display = 'none'; // reporter is no longer read-only

  // Actions column header in lost items — always shown (reporter sees their own actions)
  const actHeader = document.querySelector('.actions-col-header');
  if (actHeader) actHeader.style.display = '';

  // Actions column in Found Items — hidden from reporters entirely
  const foundActHeader = document.querySelector('.found-actions-col-header');
  if (foundActHeader) foundActHeader.style.display = isReporter ? 'none' : '';

  // "New Claim" button — hidden from admin/staff
  const newClaimBtn = document.getElementById('btn-new-claim');
  if (newClaimBtn) newClaimBtn.style.display = isPrivileged ? 'none' : '';
}

// ── NAVIGATION ─────────────────────────────────
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');

  const navEl = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');

  if (page === 'lost')   renderLostTable();
  if (page === 'found')  renderFoundTable();
  if (page === 'claims') renderClaimsTable();
  if (page === 'users')  renderUsersTable();
  if (page === 'recent') renderRecentActivity();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-link[data-page]').forEach(link => {
    link.addEventListener('click', () => navigateTo(link.dataset.page));
  });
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

    allItems        = await lostRes.json();
    _allItemsCache  = [...allItems];   // keep an untouched copy for search
    allFound        = await foundRes.json();
    allClaims       = await claimRes.json();
    allNotifs       = await notifRes.json();

    updateDashboard();
    updateNavBadges();
    updateNotificationBell();
  } catch (err) {
    showToast('Could not connect to server.', 'danger');
  }
}

// ── DASHBOARD ──────────────────────────────────
function updateDashboard() {
  const lostCount   = allItems.filter(i => i.status === 'pending').length;
  const foundCount  = allFound.filter(i => i.status === 'unclaimed').length;
  const claimCount  = allClaims.length;
  const total       = allItems.length + allFound.length;

  setEl('m-lost',      allItems.length);
  setEl('m-found',     foundCount);
  setEl('m-pending',   lostCount);
  setEl('m-unclaimed', claimCount);

  setEl('m-lost-sub',    `${total} total items`);
  setEl('m-found-sub',   `${allFound.length} found items`);
  setEl('m-pending-sub', `${lostCount} unresolved`);
  setEl('m-claim-sub',   `${claimCount} claims`);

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
  container.innerHTML = recent.map(item => {
    const dotColor = item.status === 'accepted' ? 'bg-success'
                   : item.status === 'rejected' ? 'bg-danger'
                   : 'bg-warning';
    return `
      <div class="d-flex align-items-start gap-3 px-3 py-2 border-bottom">
        <div class="activity-dot ${dotColor}"></div>
        <div class="flex-grow-1">
          <div style="font-size:0.85rem;font-weight:600;color:#0f172a;">${item.itemName}</div>
          <div style="font-size:0.78rem;color:#64748b;">${item.location} · ${item.reportedBy}</div>
        </div>
        <span class="activity-time">${new Date(item.date).toLocaleDateString()}</span>
      </div>`;
  }).join('');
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
      <td>${statusBadge(item.status)}</td>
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
  setEl('nb-lost',     allItems.filter(i => i.status === 'pending').length);
  setEl('nb-found',    allFound.filter(i => i.status === 'unclaimed').length);
  setEl('nb-claims',   allClaims.length);
  setEl('nb-activity', allNotifs.filter(n => !n.isRead).length);
}

// ── STATUS BADGE HELPER ────────────────────────
// Shared by all tables — returns a coloured badge for any status value.
function statusBadge(status) {
  const map = {
    pending:   'bg-warning text-dark',
    accepted:  'bg-success',
    rejected:  'bg-danger',
    lost:      'bg-danger',
    found:     'bg-success',
    unclaimed: 'bg-warning text-dark',
    claimed:   'bg-success',
    approved:  'bg-success',
  };
  const cls = map[status] || 'bg-secondary';
  return `<span class="badge ${cls}">${status}</span>`;
}

// ── FILTER ─────────────────────────────────────
let currentFilter = { lost: 'all', found: 'all' };

function setFilter(table, status, btn) {
  currentFilter[table] = status;
  document.querySelectorAll(`#${table}-filters .btn`).forEach(b => {
    b.classList.remove('active-filter', 'btn-primary');
    b.classList.add('btn-outline-secondary');
  });
  btn.classList.add('active-filter', 'btn-primary');
  btn.classList.remove('btn-outline-secondary');
  if (table === 'lost')  renderLostTable();
  if (table === 'found') renderFoundTable();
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
// Status values: pending | accepted | rejected | claimed
// Admin/Staff : full actions (Accept / Reject / Delete / Mark Claimed)
// Reporter    : only sees "Mark Claimed" on their own items (when accepted)
function renderLostTable(sourceItems) {
  const tbody = document.getElementById('tbl-lost');
  if (!tbody) return;

  const isReporter   = currentUser?.role === 'reporter';
  const isPrivileged = currentUser?.role === 'admin' || currentUser?.role === 'staff';

  // Apply active filter + optional passed-in source (for search)
  let items = sourceItems ? [...sourceItems] : [...allItems];
  if (currentFilter.lost !== 'all') {
    items = items.filter(i => i.status === currentFilter.lost);
  }

  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No lost items found.</td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(item => {
    const isOwner = item.reportedBy === currentUser?.name;
    let actionsCell = '<td></td>';

    if (isPrivileged) {
      actionsCell = `<td>
        ${item.status === 'pending' ? `
          <button class="btn btn-sm btn-success me-1" onclick="acceptLostItem('${item._id}')" title="Accept">
            <i class="bi bi-check-lg"></i> Accept
          </button>
          <button class="btn btn-sm btn-danger" onclick="rejectLostItem('${item._id}')" title="Reject">
            <i class="bi bi-x-lg"></i> Reject
          </button>` : ''}
        ${item.status === 'accepted' ? `
          <button class="btn btn-sm btn-primary me-1" onclick="markItemClaimed('${item._id}','lost')" title="Mark Claimed">
            <i class="bi bi-check2-all"></i> Claimed
          </button>
          <button class="btn btn-sm btn-outline-danger ms-1" onclick="deleteItem('${item._id}')" title="Delete">
            <i class="bi bi-trash"></i>
          </button>` : ''}
        ${item.status === 'rejected' ? `
          <button class="btn btn-sm btn-outline-secondary me-1" onclick="acceptLostItem('${item._id}')" title="Re-accept">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('${item._id}')" title="Delete">
            <i class="bi bi-trash"></i>
          </button>` : ''}
        ${item.status === 'claimed' ? `<span class="text-success small"><i class="bi bi-check-circle-fill"></i> Claimed</span>` : ''}
      </td>`;
    } else if (isReporter && isOwner) {
      actionsCell = `<td>
        ${item.status === 'accepted' ? `
          <button class="btn btn-sm btn-primary" onclick="markItemClaimed('${item._id}','lost')" title="Mark as Claimed">
            <i class="bi bi-check2-all"></i> Mark Claimed
          </button>` : ''}
        ${item.status === 'claimed' ? `<span class="text-success small"><i class="bi bi-check-circle-fill"></i> Claimed</span>` : ''}
        ${item.status === 'pending' ? `<span class="text-muted small">Awaiting review</span>` : ''}
        ${item.status === 'rejected' ? `<span class="text-danger small">Rejected</span>` : ''}
      </td>`;
    } else {
      actionsCell = `<td><span class="text-muted small">—</span></td>`;
    }

    return `
      <tr>
        <td class="ps-3"><span class="badge bg-secondary" style="font-size:0.7rem;">#${item._id.slice(-5).toUpperCase()}</span></td>
        <td><strong>${item.itemName}</strong></td>
        <td>${item.category || '-'}</td>
        <td>${item.location}</td>
        <td>${item.reportedBy}<br><small class="text-muted">${item.contactNo}</small></td>
        <td>${new Date(item.date).toLocaleDateString()}</td>
        <td>${statusBadge(item.status || 'pending')}</td>
        ${actionsCell}
      </tr>`;
  }).join('');
}

// ── ACCEPT / REJECT LOST ITEM ──────────────────
async function acceptLostItem(id) {
  try {
    const res = await fetch(`${API}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'accepted' })
    });
    if (!res.ok) throw new Error();
    showToast('Item accepted!', 'success');
    await loadAllData();
    renderLostTable();
  } catch {
    showToast('Error accepting item.', 'danger');
  }
}

// ── MARK ITEM AS CLAIMED ───────────────────────
// Called by the poster of an item OR admin/staff.
// type = 'lost' | 'found'
async function markItemClaimed(id, type) {
  if (!confirm('Mark this item as claimed?')) return;
  const endpoint = type === 'lost' ? `${API}/${id}` : `${API_FOUND}/${id}`;
  try {
    const res = await fetch(endpoint, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'claimed' })
    });
    if (!res.ok) throw new Error();
    showToast('Item marked as claimed!', 'success');
    await loadAllData();
    if (type === 'lost')  renderLostTable();
    else                  renderFoundTable();
    renderClaimsTable();
  } catch {
    showToast('Error marking item as claimed.', 'danger');
  }
}

// ── REJECT LOST ITEM ───────────────────────────
async function rejectLostItem(id) {
  if (!confirm('Reject this lost item report?')) return;
  try {
    const res = await fetch(`${API}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'rejected' })
    });
    if (!res.ok) throw new Error();
    showToast('Item rejected.', 'danger');
    await loadAllData();
    renderLostTable();
  } catch {
    showToast('Error rejecting item.', 'danger');
  }
}

// ── FOUND ITEMS TABLE ──────────────────────────
// Admin/Staff : Delete + Mark Claimed buttons visible
// Reporter    : Actions column fully hidden
function renderFoundTable(sourceItems) {
  const tbody = document.getElementById('tbl-found');
  if (!tbody) return;

  const isReporter   = currentUser?.role === 'reporter';
  const isPrivileged = currentUser?.role === 'admin' || currentUser?.role === 'staff';

  let items = sourceItems ? [...sourceItems] : [...allFound];
  if (currentFilter.found !== 'all') {
    items = items.filter(i => i.status === currentFilter.found);
  }

  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${isReporter ? 7 : 8}" class="text-center text-muted py-4">No found items yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(item => {
    const isOwner = item.reportedBy === currentUser?.name;
    let actionsCell = '';

    if (!isReporter) {
      actionsCell = `<td>
        ${item.status !== 'claimed' ? `
          <button class="btn btn-sm btn-primary me-1" onclick="markItemClaimed('${item._id}','found')" title="Mark Claimed">
            <i class="bi bi-check2-all"></i> Claimed
          </button>` : `<span class="text-success small"><i class="bi bi-check-circle-fill"></i> Claimed</span>`}
        <button class="btn btn-sm btn-outline-danger" onclick="deleteFoundItem('${item._id}')" title="Delete">
          <i class="bi bi-trash"></i>
        </button>
      </td>`;
    } else if (isOwner && item.status !== 'claimed') {
      // Reporter who posted can also mark it claimed
      actionsCell = `<td>
        <button class="btn btn-sm btn-primary" onclick="markItemClaimed('${item._id}','found')" title="Mark Claimed">
          <i class="bi bi-check2-all"></i> Mark Claimed
        </button>
      </td>`;
    } else if (isOwner && item.status === 'claimed') {
      actionsCell = `<td><span class="text-success small"><i class="bi bi-check-circle-fill"></i> Claimed</span></td>`;
    }
    // reporters who didn't post: no actions cell rendered (col hidden)

    return `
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
        <td>${statusBadge(item.status)}</td>
        ${actionsCell}
      </tr>`;
  }).join('');

  applyRoleVisibility(currentUser.role);
}

// ── CLAIMS TABLE ───────────────────────────────
// Shows ALL lost + found items combined.
// Status column: claimed | pending | rejected (maps from item status)
// Actions: "Mark Claimed" visible only to the item poster OR admin/staff
// Admin/Staff: "New Claim" button is hidden (set in applyRoleVisibility)
function renderClaimsTable(sourceItems) {
  const tbody = document.getElementById('tbl-claims');
  if (!tbody) return;

  const isPrivileged = currentUser?.role === 'admin' || currentUser?.role === 'staff';

  // Merge lost + found with a type tag
  let allItemsCombined = [
    ...allItems.map(i => ({ ...i, _type: 'lost',  _displayLoc: i.location })),
    ...allFound.map(i => ({ ...i, _type: 'found', _displayLoc: i.foundLocation }))
  ];

  if (sourceItems) allItemsCombined = sourceItems;

  if (allItemsCombined.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">No items found.</td></tr>';
    return;
  }

  tbody.innerHTML = allItemsCombined.map(item => {
    const isOwner = item.reportedBy === currentUser?.name;
    const canAct  = isPrivileged || isOwner;

    // Determine display status for the claims page
    // lost items: pending/accepted/rejected/claimed
    // found items: unclaimed/claimed
    let claimStatus = item.status;
    if (item._type === 'found' && claimStatus === 'unclaimed') claimStatus = 'pending';

    let actionsCell = `<td><span class="text-muted small">—</span></td>`;
    if (canAct) {
      if (claimStatus !== 'claimed' && claimStatus !== 'rejected') {
        actionsCell = `<td>
          <button class="btn btn-sm btn-primary me-1"
            onclick="markItemClaimed('${item._id}','${item._type}')"
            title="Mark as Claimed">
            <i class="bi bi-check2-all"></i> Mark Claimed
          </button>
          ${isPrivileged ? `
          <button class="btn btn-sm btn-outline-danger"
            onclick="rejectClaimedItem('${item._id}','${item._type}')"
            title="Reject">
            <i class="bi bi-x-lg"></i> Reject
          </button>` : ''}
        </td>`;
      } else if (claimStatus === 'claimed') {
        actionsCell = `<td><span class="text-success small"><i class="bi bi-check-circle-fill"></i> Claimed</span></td>`;
      } else if (claimStatus === 'rejected' && isPrivileged) {
        actionsCell = `<td>
          <button class="btn btn-sm btn-outline-secondary"
            onclick="markItemClaimed('${item._id}','${item._type}')"
            title="Re-open">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </td>`;
      }
    }

    return `
      <tr>
        <td class="ps-3">
          <span class="badge bg-secondary" style="font-size:0.7rem;">
            #${item._id.slice(-5).toUpperCase()}
          </span>
        </td>
        <td><strong>${item.itemName}</strong></td>
        <td>
          <span class="badge ${item._type === 'lost' ? 'bg-danger' : 'bg-success'}">
            ${item._type}
          </span>
        </td>
        <td>${item._displayLoc || '-'}</td>
        <td>${item.reportedBy}<br>
          <small class="text-muted">${item.contactNo || ''}</small>
        </td>
        <td>${new Date(item.date || item.dateFound).toLocaleDateString()}</td>
        <td>${statusBadge(claimStatus)}</td>
        ${actionsCell}
      </tr>`;
  }).join('');
}

// ── REJECT CLAIMED ITEM (admin/staff only) ─────
async function rejectClaimedItem(id, type) {
  if (!confirm('Reject this item claim?')) return;
  const endpoint = type === 'lost' ? `${API}/${id}` : `${API_FOUND}/${id}`;
  try {
    const res = await fetch(endpoint, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'rejected' })
    });
    if (!res.ok) throw new Error();
    showToast('Claim rejected.', 'danger');
    await loadAllData();
    renderClaimsTable();
  } catch {
    showToast('Error rejecting claim.', 'danger');
  }
}



// ── USERS TABLE ────────────────────────────────
async function renderUsersTable(sourceUsers) {
  const tbody = document.getElementById('tbl-users');
  if (!tbody) return;

  try {
    let users = sourceUsers;
    if (!users) {
      const res = await fetch(API_USERS);
      users = await res.json();
    }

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
          <select class="form-select form-select-sm"
            style="width:auto;display:inline-block;"
            onchange="changeUserRole('${u._id}', this.value)">
            <option value="reporter" ${u.role==='reporter'?'selected':''}>Reporter</option>
            <option value="staff"    ${u.role==='staff'   ?'selected':''}>Staff</option>
            <option value="admin"    ${u.role==='admin'   ?'selected':''}>Admin</option>
          </select>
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

// ── CHANGE USER ROLE ────────────────────────────
async function changeUserRole(id, newRole) {
  try {
    const res = await fetch(`${API_USERS}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ role: newRole })
    });
    if (!res.ok) throw new Error();
    showToast(`Role updated to ${newRole}.`, 'success');
    renderUsersTable();
  } catch {
    showToast('Error updating role.', 'danger');
  }
}


// ── SEARCH BARS ────────────────────────────────
// Global top-bar search (searches lost items by default on lost page,
// or whatever the current active page is)
document.addEventListener('DOMContentLoaded', () => {
  // Global search (top bar) — searches lost items
  const globalSearch = document.getElementById('global-search');
  if (globalSearch) {
    globalSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const filtered = q === '' ? _allItemsCache : _allItemsCache.filter(i =>
        i.itemName.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q)
      );
      renderLostTable(filtered);
    });
  }

  // Lost items page search
  const lostSearch = document.getElementById('lost-search');
  if (lostSearch) {
    lostSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const filtered = q === '' ? _allItemsCache : _allItemsCache.filter(i =>
        i.itemName.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q) ||
        (i.category || '').toLowerCase().includes(q)
      );
      renderLostTable(filtered);
    });
  }

  // Found items page search
  const foundSearch = document.getElementById('found-search');
  if (foundSearch) {
    foundSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const filtered = q === '' ? [...allFound] : allFound.filter(i =>
        i.itemName.toLowerCase().includes(q) ||
        (i.foundLocation || '').toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q) ||
        (i.category || '').toLowerCase().includes(q)
      );
      renderFoundTable(filtered);
    });
  }

  // Claims page search — searches across merged lost+found
  const claimsSearch = document.getElementById('claims-search');
  if (claimsSearch) {
    claimsSearch.addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      const combined = [
        ...allItems.map(i => ({ ...i, _type: 'lost',  _displayLoc: i.location })),
        ...allFound.map(i => ({ ...i, _type: 'found', _displayLoc: i.foundLocation }))
      ];
      const filtered = q === '' ? combined : combined.filter(i =>
        i.itemName.toLowerCase().includes(q) ||
        (i._displayLoc || '').toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q) ||
        i._type.includes(q)
      );
      renderClaimsTable(filtered);
    });
  }

  // Users page search
  const usersSearch = document.getElementById('users-search');
  if (usersSearch) {
    usersSearch.addEventListener('input', async function() {
      const q = this.value.toLowerCase().trim();
      try {
        const res   = await fetch(API_USERS);
        const users = await res.json();
        const filtered = q === '' ? users : users.filter(u =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
        );
        renderUsersTable(filtered);
      } catch { /* silent */ }
    });
  }
});


// ── OPEN MODAL ─────────────────────────────────
function openModal(type, itemType) {
  if (type === 'add-item') {
    currentItemType = itemType || 'lost';
    const isLost = currentItemType === 'lost';

    const header = document.getElementById('modal-item-header-lost');
    if (header) {
      header.className = isLost ? 'modal-item-header-lost' : 'modal-item-header-found';
    }
    document.getElementById('modal-item-title').textContent = isLost ? 'Report Lost Item' : 'Log Found Item';
    document.getElementById('modal-item-sub').textContent   = isLost ? 'Fill in the details to report a Lost Item' : 'Fill in the details to log a Found Item';

    const submitBtn = document.getElementById('btn-submit-item');
    if (submitBtn) {
      submitBtn.className   = isLost ? 'btn-submit-lost' : 'btn-submit-found';
      submitBtn.textContent = isLost ? 'Submit Report' : 'Submit Found Item';
    }

    ['fi-rep','fi-student-id','fi-name','fi-cat','fi-loc','fi-date','fi-time','fi-desc'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    const repEl = document.getElementById('fi-rep');
    if (repEl && currentUser) repEl.value = currentUser.name;

    new bootstrap.Modal(document.getElementById('modal-add-item')).show();
  }

  if (type === 'add-claim') {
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

  let endpoint, body;

  if (currentItemType === 'lost') {
    endpoint = API;
    // New lost items start as 'pending' — awaiting admin/staff review
    body = { itemName, category, description, location, reportedBy, contactNo, status: 'pending' };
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
      await fetch(API_NOTIFS, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `New ${currentItemType} item reported: ${itemName} at ${location}`,
          type:    currentItemType,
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

// ── DELETE ITEM ────────────────────────────────
async function deleteItem(id) {
  if (!confirm('Are you sure you want to delete this item?')) return;
  try {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
    showToast('Item deleted.', 'success');
    await loadAllData();
    renderLostTable();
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
  try {
    const res = await fetch(`${API_CLAIMS}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'approved' })
    });
    if (!res.ok) throw new Error();
    showToast('Claim approved!', 'success');
    await loadAllData();
    renderClaimsTable();
  } catch {
    showToast('Error approving claim.', 'danger');
  }
}

async function rejectClaim(id) {
  if (!confirm('Reject this claim?')) return;
  try {
    const res = await fetch(`${API_CLAIMS}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'rejected' })
    });
    if (!res.ok) throw new Error();
    showToast('Claim rejected.', 'danger');
    await loadAllData();
    renderClaimsTable();
  } catch {
    showToast('Error rejecting claim.', 'danger');
  }
}

// ── SUBMIT USER ────────────────────────────────
async function submitUser() {
  const name     = document.getElementById('fu-name').value.trim();
  const email    = document.getElementById('fu-email').value.trim();
  const role     = document.getElementById('fu-role').value.toLowerCase();
  const password = name.toLowerCase().replace(/\s+/g, '') + '123';

  if (!name || !email) {
    showToast('Please fill in all fields.', 'danger');
    return;
  }

  try {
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
  } catch {
    showToast('Server error.', 'danger');
  }
}

async function removeUser(id) {
  if (!confirm('Remove this user?')) return;
  try {
    await fetch(`${API_USERS}/${id}`, { method: 'DELETE' });
    showToast('User removed.', 'success');
    renderUsersTable();
  } catch {
    showToast('Error removing user.', 'danger');
  }
}

// ── TOAST NOTIFICATIONS ────────────────────────
function showToast(msg, type = 'success') {
  const area   = document.getElementById('toast-area');
  const colors = { success: '#22c55e', danger: '#ef4444', info: '#3b82f6' };
  const toast  = document.createElement('div');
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
  try {
    await fetch(`${API_NOTIFS}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ isRead: true })
    });
    await loadAllData();
    renderRecentActivity();
  } catch {
    showToast('Error marking notification.', 'danger');
  }
}