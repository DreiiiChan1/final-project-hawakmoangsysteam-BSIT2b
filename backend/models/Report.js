const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  adminId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reportType:  { type: String, enum: ['lost','found','claims','users'], required: true },
  periodStart: { type: Date, required: true },
  periodEnd:   { type: Date, required: true },
  generatedAt: { type: Date, default: Date.now },
  summary:     { type: Object }
});

module.exports = mongoose.model('Report', reportSchema);