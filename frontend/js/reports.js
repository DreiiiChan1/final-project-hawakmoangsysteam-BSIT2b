// ==========================================
// LOST & FOUND SYSTEM - REPORTS
// ==========================================

const API_REPORTS = `${BASE_URL}/api/reports`;

async function renderReports() {
  // Pre-fill dates on first view (first of month → today)
  const startEl = document.getElementById('report-start');
  const endEl   = document.getElementById('report-end');

  if (startEl && !startEl.value) {
    const d = new Date();
    d.setDate(1);
    startEl.value = d.toISOString().split('T')[0];
  }
  if (endEl && !endEl.value) {
    endEl.value = new Date().toISOString().split('T')[0];
  }

  const tbody = document.getElementById('tbl-reports');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Loading…</td></tr>';

  try {
    const reports = await (await fetch(API_REPORTS)).json();
    if (!reports.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No reports yet.</td></tr>';
      return;
    }

    tbody.innerHTML = reports.map(r => {
      const start = new Date(r.periodStart).toLocaleDateString();
      const end   = new Date(r.periodEnd).toLocaleDateString();
      const gen   = new Date(r.generatedAt).toLocaleString();

      const summaryText = Object.entries(r.summary || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join(' · ');

      return `<tr>
        <td class="ps-3"><span class="badge bg-primary">${r.reportType}</span></td>
        <td style="font-size:0.82rem;">${start} → ${end}</td>
        <td style="font-size:0.8rem; color:var(--slate);">${summaryText || '—'}</td>
        <td style="font-size:0.78rem;">${gen}</td>
        <td class="text-end pe-3">
          <button class="btn btn-sm btn-outline-danger" onclick="deleteReport('${r._id}')">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`;
    }).join('');
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-4">Failed to load reports.</td></tr>';
  }
}

async function generateReport() {
  const type  = document.getElementById('report-type').value;
  const start = document.getElementById('report-start').value;
  const end   = document.getElementById('report-end').value;

  if (!start || !end) return showToast('Please select both dates.', 'danger');
  if (new Date(start) > new Date(end)) return showToast('Start date must be before end date.', 'danger');

  try {
    const res = await fetch(API_REPORTS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reportType: type,
        periodStart: start,
        periodEnd: end,
        adminId: currentUser?._id
      })
    });

    if (!res.ok) throw new Error();
    showToast('Report generated!', 'success');
    renderReports();
  } catch {
    showToast('Failed to generate report.', 'danger');
  }
}

async function deleteReport(id) {
  if (!confirm('Delete this report?')) return;
  try {
    await fetch(`${API_REPORTS}/${id}`, { method: 'DELETE' });
    showToast('Report deleted.', 'success');
    renderReports();
  } catch {
    showToast('Failed to delete.', 'danger');
  }
}

function exportReportCSV() {
  const type  = document.getElementById('report-type').value;
  const start = document.getElementById('report-start').value;
  const end   = document.getElementById('report-end').value;

  if (!start || !end) return showToast('Select both dates first.', 'danger');

  window.open(`${API_REPORTS}/export?type=${type}&start=${start}&end=${end}`, '_blank');
  showToast('CSV download started.', 'success');
}