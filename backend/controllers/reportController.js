const Report   = require('../models/Report');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Claim    = require('../models/Claim');
const User     = require('../models/User');

exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find().sort({ generatedAt: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.generateReport = async (req, res) => {
  try {
    const { reportType, periodStart, periodEnd, adminId } = req.body;

    const start = new Date(periodStart);
    const end   = new Date(periodEnd);

    let summary = {};

    if (reportType === 'lost') {
      const items = await LostItem.find({ date: { $gte: start, $lte: end } });
      summary = {
        total:    items.length,
        resolved: items.filter(i => i.status === 'found').length,
        pending:  items.filter(i => i.status === 'lost').length
      };
    }

    if (reportType === 'found') {
      const items = await FoundItem.find({ createdAt: { $gte: start, $lte: end } });
      summary = {
        total:    items.length,
        claimed:  items.filter(i => i.status === 'claimed').length,
        unclaimed: items.filter(i => i.status === 'unclaimed').length
      };
    }

    if (reportType === 'claims') {
      const claims = await Claim.find({ createdAt: { $gte: start, $lte: end } });
      summary = {
        total:    claims.length,
        approved: claims.filter(c => c.status === 'approved').length,
        pending:  claims.filter(c => c.status === 'pending').length,
        rejected: claims.filter(c => c.status === 'rejected').length
      };
    }

    if (reportType === 'users') {
      const users = await User.find({ createdAt: { $gte: start, $lte: end } });
      summary = {
        total:    users.length,
        admins:   users.filter(u => u.role === 'admin').length,
        reporters: users.filter(u => u.role === 'reporter').length
      };
    }

    const report = new Report({ adminId, reportType, periodStart, periodEnd, summary });
    const saved  = await report.save();
    res.status(201).json(saved);

  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    await Report.findByIdAndDelete(req.params.id);
    res.json({ message: 'Report deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Export report data as CSV.
 * GET /api/reports/export?type=lost&start=2026-01-01&end=2026-12-31
 */
exports.exportCSV = async (req, res) => {
  try {
    const { type, start, end } = req.query;

    if (!type || !start || !end) {
      return res.status(400).json({ message: 'type, start, and end are required' });
    }

    const startDate = new Date(start);
    const endDate   = new Date(end);

    let rows = [];
    let headers = [];

    if (type === 'lost') {
      const items = await LostItem.find({ date: { $gte: startDate, $lte: endDate } }).lean();
      headers = ['Item Name', 'Category', 'Location', 'Reported By', 'Contact', 'Status', 'Date Lost'];
      rows = items.map(i => [
        i.itemName, i.category, i.location, i.reportedBy, i.contactNo, i.status,
        new Date(i.date).toISOString().split('T')[0]
      ]);
    } else if (type === 'found') {
      const items = await FoundItem.find({ dateFound: { $gte: startDate, $lte: endDate } }).lean();
      headers = ['Item Name', 'Category', 'Location', 'Reported By', 'Contact', 'Status', 'Date Found'];
      rows = items.map(i => [
        i.itemName, i.category, i.foundLocation, i.reportedBy, i.contactNo, i.status,
        new Date(i.dateFound).toISOString().split('T')[0]
      ]);
    } else if (type === 'claims') {
      const items = await Claim.find({ createdAt: { $gte: startDate, $lte: endDate } }).lean();
      headers = ['Item Name', 'Claimant', 'Contact', 'Status', 'Created'];
      rows = items.map(i => [
        i.itemName, i.claimantName, i.contact, i.status,
        new Date(i.createdAt).toISOString().split('T')[0]
      ]);
    } else if (type === 'users') {
      const items = await User.find({ createdAt: { $gte: startDate, $lte: endDate } }).lean();
      headers = ['Name', 'Email', 'Role', 'Joined'];
      rows = items.map(i => [
        i.name, i.email, i.role,
        new Date(i.createdAt).toISOString().split('T')[0]
      ]);
    } else {
      return res.status(400).json({ message: 'Invalid report type' });
    }

    const escape = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers, ...rows]
      .map(row => row.map(escape).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${Date.now()}.csv"`);
    res.send(csv);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};