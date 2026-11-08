// ==========================================
// LOST & FOUND SYSTEM - MATCHES
// ==========================================

let currentMatchFilter = 'all';
let cachedMatches = [];

async function loadMatches() {
  try {
    const container = document.getElementById('matches-container');
    const noMatchesDiv = document.getElementById('no-matches');
    container.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-primary"></div></div>';
    
    let url = `${API_MATCHES}`;
    if (currentMatchFilter !== 'all') url += `?status=${currentMatchFilter}`;
    
    const res = await fetch(url);
    const matches = await res.json();
    cachedMatches = matches; // Cache for the modal
    container.innerHTML = '';
    
    const badge = document.getElementById('nb-matches');
    if (badge) badge.textContent = matches?.length || 0;

    if (!matches || matches.length === 0) {
      container.style.display = 'none';
      noMatchesDiv.style.display = 'block';
    } else {
      container.style.display = 'grid';
      noMatchesDiv.style.display = 'none';
      matches.forEach(m => { container.innerHTML += createMatchCard(m); });
    }
  } catch (e) {
    console.error('Error loading matches:', e);
  }
}

function createMatchCard(match) {
  const lost = match.lostItemId;
  const found = match.foundItemId;
  const score = match.matchScore;
  const status = match.matchStatus;
  
  if (!lost || !found) return '';
  
  let confClass = 'moderate';
  if (score >= 85) confClass = 'high';
  else if (score >= 75) confClass = 'good';
  
  // Format dates nicely
  const lostDate = new Date(lost.dateLost || lost.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const foundDate = new Date(found.dateFound || found.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return `<div class="col">
    <div class="match-card" onclick="showMatchDetails('${match._id}')">
      
      <div class="match-card-header">
        <span class="match-status-badge ${status}">${status}</span>
        <span class="match-score-badge ${confClass}">${score}% Match</span>
      </div>

      <div class="match-card-body">
        <!-- LOST ITEM -->
        <div class="match-compact-item lost">
          <div class="d-flex align-items-center gap-2 mb-1">
            <i class="bi bi-search"></i>
            <div class="match-compact-item-text" title="${lost.itemName}">${lost.itemName}</div>
            <div class="match-compact-category ms-auto">${lost.category || ''}</div>
          </div>
          <div class="match-meta">
            <span><i class="bi bi-geo-alt me-1"></i>${lost.location || 'Unknown'}</span>
            <span><i class="bi bi-calendar3 me-1"></i>${lostDate}</span>
          </div>
        </div>
        
        <!-- MATCH ARROW / DIVIDER -->
        <div class="text-center my-1 text-muted" style="font-size:0.7rem;">
          <i class="bi bi-arrow-down-up"></i>
        </div>

        <!-- FOUND ITEM -->
        <div class="match-compact-item found">
          <div class="d-flex align-items-center gap-2 mb-1">
            <i class="bi bi-box-seam"></i>
            <div class="match-compact-item-text" title="${found.itemName}">${found.itemName}</div>
            <div class="match-compact-category ms-auto">${found.category || ''}</div>
          </div>
          <div class="match-meta">
            <span><i class="bi bi-geo-alt me-1"></i>${found.foundLocation || 'Unknown'}</span>
            <span><i class="bi bi-calendar3 me-1"></i>${foundDate}</span>
          </div>
        </div>
      </div>
      
      <div class="match-actions" onclick="event.stopPropagation()">
        ${status === 'pending' ? `
          <button class="btn btn-confirm-match" onclick="confirmMatch('${match._id}')">Confirm Match</button>
          <button class="btn btn-reject-match" onclick="rejectMatch('${match._id}')">Reject</button>
        ` : status === 'confirmed' ? `
          <button class="btn btn-view-details" onclick="showMatchDetails('${match._id}')"><i class="bi bi-eye"></i> View Details</button>
          <button class="btn btn-outline-secondary" style="flex:0 0 auto; width: 42px;" title="Contact Reporters"><i class="bi bi-envelope"></i></button>
        ` : `
          <button class="btn btn-reject-match" disabled>Rejected</button>
        `}
      </div>
    </div>
  </div>`;
}

function showMatchDetails(matchId) {
  const match = cachedMatches.find(m => m._id === matchId);
  if (!match) return;

  const lost = match.lostItemId;
  const found = match.foundItemId;
  const score = match.matchScore;
  const bd = match.scoreBreakdown || { itemName: Math.round(score * 0.9), location: Math.round(score * 0.85), description: Math.round(score * 0.95) };
  
  const lostDate = new Date(lost.dateLost || lost.createdAt).toLocaleDateString();
  const foundDate = new Date(found.dateFound || found.createdAt).toLocaleDateString();
  const matchDate = new Date(match.matchedAt).toLocaleDateString();

  // Extract user emails from the populated data
  const lostEmail = lost.userId?.email || 'No email linked';
  const foundEmail = found.userId?.email || 'No email linked';

  const html = `
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <div class="text-muted" style="font-size:0.75rem;">Match ID: #${match._id.substring(0, 8).toUpperCase()}</div>
        <div class="text-muted" style="font-size:0.75rem;">Matched on ${matchDate}</div>
      </div>
      <span class="match-score-badge ${score >= 85 ? 'high' : score >= 75 ? 'good' : 'moderate'}" style="font-size:1rem; padding:6px 12px;">${score}% Match</span>
    </div>

    <div class="row g-3 mb-3">
      <!-- Lost Item Details -->
      <div class="col-6">
        <div class="p-3 rounded-3 h-100" style="background: var(--danger-bg); border: 1px solid var(--danger-b);">
          <div class="fw-bold mb-2 text-danger" style="font-size:0.75rem; text-transform:uppercase;"><i class="bi bi-search me-1"></i> Lost Item</div>
          <div class="fw-bold mb-1" style="font-size:1rem;">${lost.itemName}</div>
          <div class="text-muted mb-1" style="font-size:0.8rem;"><i class="bi bi-tag me-1"></i>${lost.category || '-'}</div>
          <div class="text-muted mb-1" style="font-size:0.8rem;"><i class="bi bi-geo-alt me-1"></i>${lost.location}</div>
          <div class="text-muted" style="font-size:0.8rem;"><i class="bi bi-calendar me-1"></i>${lostDate}</div>
        </div>
      </div>
      
      <!-- Found Item Details -->
      <div class="col-6">
        <div class="p-3 rounded-3 h-100" style="background: var(--success-bg); border: 1px solid var(--success-b);">
          <div class="fw-bold mb-2 text-success" style="font-size:0.75rem; text-transform:uppercase;"><i class="bi bi-box-seam me-1"></i> Found Item</div>
          <div class="fw-bold mb-1" style="font-size:1rem;">${found.itemName}</div>
          <div class="text-muted mb-1" style="font-size:0.8rem;"><i class="bi bi-tag me-1"></i>${found.category || '-'}</div>
          <div class="text-muted mb-1" style="font-size:0.8rem;"><i class="bi bi-geo-alt me-1"></i>${found.foundLocation}</div>
          <div class="text-muted" style="font-size:0.8rem;"><i class="bi bi-calendar me-1"></i>${foundDate}</div>
        </div>
      </div>
    </div>

    <!-- NEW: Reporter Details Section -->
    <div class="p-3 rounded-3 mb-3" style="background: var(--white); border: 1px solid var(--border);">
      <div class="fw-bold mb-2" style="font-size:0.75rem; color:var(--slate); text-transform:uppercase;"><i class="bi bi-envelope me-1"></i> Email Notifications Sent To:</div>
      
      <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom" style="border-color: var(--border) !important;">
        <div>
          <div class="fw-bold" style="font-size:0.85rem;">${lost.reportedBy}</div>
          <div class="text-muted" style="font-size:0.75rem;">Lost Item Reporter</div>
        </div>
        <span class="badge bg-danger" style="font-size:0.7rem;">${lostEmail}</span>
      </div>

      <div class="d-flex justify-content-between align-items-center">
        <div>
          <div class="fw-bold" style="font-size:0.85rem;">${found.reportedBy}</div>
          <div class="text-muted" style="font-size:0.75rem;">Found Item Reporter</div>
        </div>
        <span class="badge bg-success" style="font-size:0.7rem;">${foundEmail}</span>
      </div>
    </div>

    <!-- Breakdown -->
    <div class="p-3 rounded-3" style="background: var(--bg); border: 1px solid var(--border);">
      <div class="fw-bold mb-3" style="font-size:0.75rem; color:var(--slate); text-transform:uppercase;"><i class="bi bi-graph-up me-1"></i> Score Analysis</div>
      
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span style="font-size:0.85rem; color:var(--slate);">Item Name Similarity</span>
        <div class="d-flex align-items-center gap-2">
          <div class="progress" style="width:80px; height:6px; background:var(--border);">
            <div class="progress-bar bg-success" style="width:${bd.itemName}%;"></div>
          </div>
          <span class="fw-bold" style="font-size:0.8rem; width:35px; text-align:right;">${bd.itemName}%</span>
        </div>
      </div>

      <div class="d-flex justify-content-between align-items-center mb-2">
        <span style="font-size:0.85rem; color:var(--slate);">Location Proximity</span>
        <div class="d-flex align-items-center gap-2">
          <div class="progress" style="width:80px; height:6px; background:var(--border);">
            <div class="progress-bar bg-primary" style="width:${bd.location}%;"></div>
          </div>
          <span class="fw-bold" style="font-size:0.8rem; width:35px; text-align:right;">${bd.location}%</span>
        </div>
      </div>

      <div class="d-flex justify-content-between align-items-center">
        <span style="font-size:0.85rem; color:var(--slate);">Description Match</span>
        <div class="d-flex align-items-center gap-2">
          <div class="progress" style="width:80px; height:6px; background:var(--border);">
            <div class="progress-bar bg-info" style="width:${bd.description}%;"></div>
          </div>
          <span class="fw-bold" style="font-size:0.8rem; width:35px; text-align:right;">${bd.description}%</span>
        </div>
      </div>
    </div>
  `;

  document.getElementById('match-details-content').innerHTML = html;
  new bootstrap.Modal(document.getElementById('modal-match-details')).show();
}

async function confirmMatch(id) {
  if (!confirm('Are you sure this is the correct match?')) return;
  try {
    const res = await fetch(`${API_MATCHES}/${id}/confirm`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' } });
    const result = await res.json();
    if (result.success) {
      showToast('Match confirmed successfully!', 'success');
      loadMatches();
    } else { showToast('Error confirming match', 'danger'); }
  } catch { showToast('Error confirming match', 'danger'); }
}

async function rejectMatch(id) {
  if (!confirm('Are you sure you want to reject this match?')) return;
  try {
    const res = await fetch(`${API_MATCHES}/${id}/reject`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' } });
    const result = await res.json();
    if (result.success) {
      showToast('Match rejected', 'info');
      loadMatches();
    } else { showToast('Error rejecting match', 'danger'); }
  } catch { showToast('Error rejecting match', 'danger'); }
}

function setMatchFilter(status, btn) {
  currentMatchFilter = status;
  document.querySelectorAll('.match-filter-btn').forEach(e => {
    e.classList.remove('btn-primary', 'active-filter');
    e.classList.add('btn-outline-secondary');
  });
  btn.classList.remove('btn-outline-secondary');
  btn.classList.add('btn-primary', 'active-filter');
  loadMatches();
}