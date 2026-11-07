const mongoose = require('mongoose');

const itemMatchSchema = new mongoose.Schema({
  lostItemId:  { type: mongoose.Schema.Types.ObjectId, ref: 'LostItem', required: true },
  foundItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoundItem', required: true },
  matchScore:  { type: Number, default: 0 },
  scoreBreakdown: { type: Object }, // <--- ADD THIS LINE
  matchStatus: { type: String, enum: ['pending','confirmed','rejected'], default: 'pending' },
  matchedAt:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('ItemMatch', itemMatchSchema);