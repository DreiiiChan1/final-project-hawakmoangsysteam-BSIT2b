// ==========================================
// LOST & FOUND SYSTEM - MATCHES
// ==========================================

let currentMatchFilter = 'all';

async function loadMatches() {
  try {
    const container = document.getElementById('matches-container');
    const noMatchesDiv = document.getElementById('no-matches');
    container.innerHTML = '<div class="col-12 matches-loading"><i class="bi bi-arrow-repeat"></i><p>Loading matches...</p></div>';
    
    let url = `${API_MATCHES}`;
    if (currentMatchFilter !== 'all') url += `?status=${currentMatchFilter}`;
    
    const res = await fetch(url);
    const matches = await res.json();
    container.innerHTML = '';
    
    if (!matches || matches.length === 0) {
      container.style.display = 'none';
      noMatchesDiv.style.display = 'block';
    } else {
      container.style.display = 'grid';
      noMatchesDiv.style.display = 'none';
      matches.forEach(m => { container.innerHTML += createMatchCard(m); });
      document.getElementById('nb-matches').textContent = matches.length;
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
  
  let confClass = 'moderate', confText = 'Moderate Match';
  if (score >= 85) { confClass = 'high'; confText = 'High Confidence'; }
  else if (score >= 75) { confClass = 'good'; confText = 'Good Match'; }
  
  const lostDate = new Date(lost.dateLost || lost.createdAt).toLocaleDateString();
  const foundDate = new Date(found.dateFound || found.createdAt).toLocaleDateString();
  const matchDate = new Date(match.matchedAt).toLocaleDateString();
  const bd = match.scoreBreakdown || { itemName: Math.round(score * 0.9), location: Math.round(score * 0.85), description: Math.round(score * 0.95) };
  
  return `<div class="col">
    <div class="match-card">
      <div class="match-score-badge ${confClass}">${score}%</div>
      <div class="match-status-badge ${status}"><i class="bi bi-${status === 'pending' ? 'hourglass-split' : status === 'confirmed' ? 'check-circle' : 'x-circle'}"></i> ${status}</div>
      
      <div style="margin-bottom:16px;">
        <h6 style="color:#64748b; font-size:0.75rem; font-weight:600; margin-bottom:4px;">Match ID: #${match._id.substring(0, 8).toUpperCase()}</h6>
        <p style="font-size:0.8rem; color:#94a3b8; margin:0;">Matched on ${matchDate} • ${confText}</p>
      </div>
      
      <div class="match-items-container">
        <div class="match-item-box">
          <div class="match-item-label lost"><i class="bi bi-search"></i> Lost Item</div>
          <div class="match-item-name">${lost.itemName}</div>
          <div class="match-item-detail"><i class="bi bi-tag"></i> ${lost.category || 'No category'}</div>
          <div class="match-item-detail"><i class="bi bi-geo-alt"></i> ${lost.location}</div>
          <div class="match-item-detail"><i class="bi bi-calendar"></i> ${lostDate}</div>
        </div>
        <div class="match-connector"><i class="bi bi-arrow-left-right"></i></div>
        <div class="match-item-box">
          <div class="match-item-label found"><i class="bi bi-box-seam"></i> Found Item</div>
          <div class="match-item-name">${found.itemName}</div>
          <div class="match-item-detail"><i class="bi bi-tag"></i> ${found.category || 'No category'}</div>
          <div class="match-item-detail"><i class="bi bi-geo-alt"></i> ${found.foundLocation}</div>
          <div class="match-item-detail"><i class="bi bi-calendar"></i> ${foundDate}</div>
        </div>
      </div>
      
      ${status === 'pending' ? `
      <div class="match-breakdown">
        <div class="match-breakdown-title"><i class="bi bi-graph-up"></i> Match Analysis</div>
        <div class="match-breakdown-item"><span class="match-breakdown-label">Item Name</span><div class="match-breakdown-value"><div class="match-breakdown-bar"><div class="match-breakdown-bar-fill" style="width:${bd.itemName}%"></div></div><span>${bd.itemName}%</span></div></div>
        <div class="match-breakdown-item"><span class="match-breakdown-label">Location</span><div class="match-breakdown-value"><div class="match-breakdown-bar"><div class="match-breakdown-bar-fill" style="width:${bd.location}%"></div></div><span>${bd.location}%</span></div></div>
        <div class="match-breakdown-item"><span class="match-breakdown-label">Description</span><div class="match-breakdown-value"><div class="match-breakdown-bar"><div class="match-breakdown-bar-fill" style="width:${bd.description}%"></div></div><span>${bd.description}%</span></div></div>
      </div>
      ` : ''}
      
      <div class="match-actions">
        ${status === 'pending' ? `
          <button class="btn btn-confirm-match" onclick="confirmMatch('${match._id}')"><i class="bi bi-check-circle"></i> Confirm</button>
          <button class="btn btn-reject-match" onclick="rejectMatch('${match._id}')"><i class="bi bi-x-circle"></i> Reject</button>
        ` : status === 'confirmed' ? `
          <button class="btn btn-view-details" onclick="showToast('Details coming soon','info')"><i class="bi bi-eye"></i> View Details</button>
        ` : `
          <button class="btn btn-reject-match" disabled><i class="bi bi-x-circle"></i> Rejected</button>
        `}
      </div>
    </div>
  </div>`;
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