// ==========================================
// LOST & FOUND SYSTEM — CLAIMS PAGE
// ==========================================

let cachedClaims = [];
let currentClaimFilter = 'all';

async function renderClaimsPage() {
  const tbody = document.getElementById('tbl-claims');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Loading claims…</td></tr>';

  try {
    let url = API_CLAIMS;
    if (currentClaimFilter !== 'all') url += `?status=${currentClaimFilter}`;

    // 🚨 FIX: Using authFetch to securely send the JWT token
    const res = await authFetch(url);
    
    // 🚨 FIX: Check if the response is OK (prevents "No claims yet" on errors)
    if (!res.ok) {
      throw new Error('Failed to fetch claims');
    }

    const claims = await res.json();
    cachedClaims = claims;

    if (!claims.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No claims yet.</td></tr>';
      return;
    }

    const isAdmin = currentUser?.role === 'admin';

    tbody.innerHTML = claims.map(c => {
      const proof = c.proof || c.proofImageUrl
        ? `<span class="text-truncate d-inline-block" style="max-width:160px;" title="${(c.proof || '').replace(/"/g, '&quot;')}">${
            c.proof
              ? c.proof.slice(0, 40) + (c.proof.length > 40 ? '…' : '')
              : 'Image'
          }</span>`
        : '<span class="text-muted small">—</span>';

      const actions = isAdmin && c.status === 'pending'
        ? `<button class="btn btn-sm btn-primary" onclick="openClaimReview('${c._id}')"><i class="bi bi-shield-check"></i> Review</button>`
        : `<span class="badge ${
            c.status === 'approved' ? 'bg-success'
            : c.status === 'rejected' ? 'bg-danger'
            : 'bg-warning text-dark'
          }">${c.status}</span>`;

      return `<tr>
        <td class="ps-3"><strong>${c.itemName || c.itemId?.itemName || '—'}</strong></td>
        <td>${c.claimantName}</td>
        <td>${c.contact}</td>
        <td>${proof}</td>
        <td>${new Date(c.createdAt).toLocaleDateString()}</td>
        <td>${statusBadge(c.status)}</td>
        <td>${actions}</td>
      </tr>`;
    }).join('');
  } catch (err) {
    console.error('Claims Page Error:', err);
    // 🚨 FIX: Show a proper error message if the token is invalid
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">Failed to load claims. Please ensure you are logged in.</td></tr>';
  }
}

function setClaimFilter(status, btn) {
  currentClaimFilter = status;
  document.querySelectorAll('.claim-filter-btn').forEach(e => {
    e.classList.remove('active-filter', 'btn-primary');
    e.classList.add('btn-outline-secondary');
  });
  btn.classList.remove('btn-outline-secondary');
  btn.classList.add('btn-primary', 'active-filter');
  renderClaimsPage();
}

function openClaimReview(claimId) {
  const claim = cachedClaims.find(c => c._id === claimId);
  if (!claim) return;

  const html = `
    <div class="d-flex justify-content-between align-items-start mb-3">
      <div>
        <div class="text-muted" style="font-size:0.75rem;">Claim #${claim._id.substring(0, 8).toUpperCase()}</div>
        <div class="fw-bold" style="font-size:1.05rem;">${claim.itemName || claim.itemId?.itemName || '—'}</div>
      </div>
      <span class="badge bg-warning text-dark">${claim.status}</span>
    </div>

    <div class="p-3 rounded-3 mb-3" style="background: var(--bg); border: 1px solid var(--border);">
      <div class="fw-bold mb-2" style="font-size:0.75rem; color:var(--slate); text-transform:uppercase;">Claimant</div>
      <div><strong>${claim.claimantName}</strong></div>
      <div class="text-muted" style="font-size:0.85rem;">${claim.contact}</div>
    </div>

    <div class="p-3 rounded-3 mb-3" style="background: var(--bg); border: 1px solid var(--border);">
      <div class="fw-bold mb-2" style="font-size:0.75rem; color:var(--slate); text-transform:uppercase;">Proof of Ownership</div>
      <div style="font-size:0.85rem; white-space:pre-wrap;">${claim.proof || '—'}</div>
      ${claim.proofImageUrl ? `<img src="${claim.proofImageUrl}" style="max-width:100%; margin-top:8px; border-radius:8px;" alt="proof">` : ''}
    </div>

    <div class="p-3 rounded-3 mb-3" style="background: var(--bg); border: 1px solid var(--border);">
      <label class="form-label" style="font-size:0.75rem; font-weight:600;">Decision</label>
      <div class="d-flex gap-3 mb-3">
        <label class="d-flex align-items-center gap-2" style="font-size:0.9rem;">
          <input type="radio" name="claim-decision" value="approved" checked> Approve
        </label>
        <label class="d-flex align-items-center gap-2" style="font-size:0.9rem;">
          <input type="radio" name="claim-decision" value="rejected"> Reject
        </label>
      </div>
      <label class="form-label" style="font-size:0.75rem; font-weight:600;">Admin remarks (optional)</label>
      <textarea id="claim-remarks" class="form-control" rows="2" placeholder="e.g. Verified via student ID photo"></textarea>
    </div>

    <div class="d-flex justify-content-end gap-2">
      <button class="btn-cancel-modal" data-bs-dismiss="modal">Cancel</button>
      <button class="btn btn-primary" onclick="submitClaimReview('${claim._id}')">
        <i class="bi bi-check2-circle me-1"></i>Submit Decision
      </button>
    </div>
  `;

  document.getElementById('claim-review-content').innerHTML = html;
  new bootstrap.Modal(document.getElementById('modal-claim-review')).show();
}

async function submitClaimReview(claimId) {
  const decision = document.querySelector('input[name="claim-decision"]:checked')?.value;
  const remarks  = document.getElementById('claim-remarks').value.trim();

  if (!decision) return showToast('Please choose a decision.', 'danger');

  try {
    // 🚨 FIX: Using authFetch here too
    const res = await authFetch(`${API_CLAIMS}/${claimId}/review`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, remarks, adminId: currentUser?._id })
    });

    const data = await res.json();
    if (!res.ok) return showToast(data.message || 'Failed to review claim.', 'danger');

    bootstrap.Modal.getInstance(document.getElementById('modal-claim-review')).hide();
    showToast(`Claim ${decision}.`, decision === 'approved' ? 'success' : 'info');

    await loadAllData();
    renderClaimsPage();
  } catch (error) {
    console.error(error);
    showToast('Server error. Please try again.', 'danger');
  }
}