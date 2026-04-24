const mongoose = require('mongoose');

const foundItemSchema = new mongoose.Schema({
  itemName:      { type: String, required: true },
  category:      { type: String, required: true },
  description:   { type: String, required: true },
  foundLocation: { type: String, required: true },
  dateFound:     { type: Date, required: true },
  reportedBy:    { type: String, required: true },
  contactNo:     { type: String, required: true },
  imageUrl:      { type: String, default: null },
  status:        { type: String, enum: ['unclaimed','claimed'], default: 'unclaimed' },
  createdAt:     { type: Date, default: Date.now }
});

module.exports = mongoose.model('FoundItem', foundItemSchema);