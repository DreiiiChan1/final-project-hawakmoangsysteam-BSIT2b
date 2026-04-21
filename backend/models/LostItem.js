const mongoose = require('mongoose');

const lostItemSchema = new mongoose.Schema({
  itemName:    { type: String, required: true },
  description: { type: String, required: true },
  location:    { type: String, required: true },
  reportedBy:  { type: String, required: true },
  contactNo:   { type: String, required: true },
  status:      { type: String, default: 'lost' },
  date:        { type: Date, default: Date.now }
});

module.exports = mongoose.model('LostItem', lostItemSchema);