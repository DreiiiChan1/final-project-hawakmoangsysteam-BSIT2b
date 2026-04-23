const mongoose = require('mongoose');

const lostItemSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  itemName:    { type: String, required: true },
  category:    { type: String },
  description: { type: String, required: true },
  location:    { type: String, required: true },
  reportedBy:  { type: String, required: true },
  contactNo:   { type: String, required: true },
  dateLost:    { type: Date },
  image:       { type: String, default: null },
  status:      { type: String, default: 'lost' },
  createdAt:   { type: Date, default: Date.now },
  date:        { type: Date, default: Date.now }
});

module.exports = mongoose.model('LostItem', lostItemSchema);