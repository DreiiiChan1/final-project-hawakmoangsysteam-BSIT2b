const mongoose = require('mongoose');

const ownershipVerificationSchema = new mongoose.Schema({
  claimId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', required: true },
  adminId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  remarks:    { type: String },
  decision:   { type: String, enum: ['approved','rejected','pending'], default: 'pending' },
  verifiedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('OwnershipVerification', ownershipVerificationSchema);
