const OwnershipVerification = require('../models/OwnershipVerification');

exports.getAllVerifications = async (req, res) => {
  try {
    const list = await OwnershipVerification.find()
      .populate('claimId')
      .populate('adminId', 'name email')
      .sort({ verifiedAt: -1 });
    res.json(list.filter(v => v.claimId)); // drop orphans
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getVerificationsForClaim = async (req, res) => {
  try {
    const list = await OwnershipVerification.find({ claimId: req.params.claimId })
      .populate('adminId', 'name email')
      .sort({ verifiedAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteVerification = async (req, res) => {
  try {
    await OwnershipVerification.findByIdAndDelete(req.params.id);
    res.json({ message: 'Verification record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};