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
      const items = await LostItem.find({
        date: { $gte: start, $lte: end }
      });
      summary = {
        total:    items.length,
        resolved: items.filter(i => i.status === 'found').length,
        pending:  items.filter(i => i.status === 'lost').length
      };
    }

    if (reportType === 'found') {
      const items = await FoundItem.find({
        createdAt: { $gte: start, $lte: end }
      });
      summary = {
        total:    items.length,
        claimed:  items.filter(i => i.status === 'claimed').length,
        unclaimed: items.filter(i => i.status === 'unclaimed').length
      };
    }

    if (reportType === 'claims') {
      const claims = await Claim.find({
        createdAt: { $gte: start, $lte: end }
      });
      summary = {
        total:    claims.length,
        approved: claims.filter(c => c.status === 'approved').length,
        pending:  claims.filter(c => c.status === 'pending').length,
        rejected: claims.filter(c => c.status === 'rejected').length
      };
    }

    if (reportType === 'users') {
      const users = await User.find({
        createdAt: { $gte: start, $lte: end }
      });
      summary = {
        total:    users.length,
        admins:   users.filter(u => u.role === 'admin').length,
        staff:    users.filter(u => u.role === 'staff').length,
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
