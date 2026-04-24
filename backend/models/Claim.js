const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  itemId:        { type: mongoose.Schema.Types.ObjectId, ref: 'FoundItem', required: true },
  itemName:      { type: String, required: true },
  claimantName:  { type: String, required: true },
  contact:       { type: String, required: true },
  proof:         { type: String },
  proofImageUrl: { type: String },
  status:        { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  createdAt:     { type: Date, default: Date.now },
  resolvedAt:    { type: Date }
});

module.exports = mongoose.model('Claim', claimSchema);