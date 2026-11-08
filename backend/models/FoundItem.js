const mongoose = require('mongoose');

const foundItemSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  itemName:      { type: String, required: true },
  category:      { type: String, required: true },
  description:   { type: String, required: true },

  // Where the item was FOUND (used for matching)
  foundLocation: { type: String, required: true },
  dateFound:     { type: Date, required: true },
  reportedBy:    { type: String, required: true },
  contactNo:     { type: String, required: true },
  imageUrl:      { type: String, default: null },

  // ── CHAIN OF CUSTODY ─────────────────────────────────────
  status: {
    type: String,
    enum: ['pending_handover', 'unclaimed', 'claimed'],
    default: 'pending_handover'
  },
  custodyLocation:     { type: String, default: null },
  handoverConfirmedAt: { type: Date, default: null },
  handoverConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  handoverNotes:       { type: String, default: null },

  createdAt:     { type: Date, default: Date.now }
});

module.exports = mongoose.model('FoundItem', foundItemSchema);