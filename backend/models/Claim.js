const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
  itemId:       { type: mongoose.Schema.Types.ObjectId, ref: 'LostItem', required: true },
  itemName:     { type: String, required: true },
  claimantName: { type: String, required: true },
  contact:      { type: String, required: true },
  proof:        { type: String },
  status:       { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  createdAt:    { type: Date, default: Date.now }
});

module.exports = mongoose.model('Claim', claimSchema);