const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:           { type: String, required: true },
  email:          { type: String, required: true, unique: true },
  password:       { type: String, required: true },
  // Only allow exact matches
  role:           { type: String, enum: ['admin', 'reporter'], default: 'reporter' },
  studentId:      { type: String },
  course:         { type: String },
  contactNo:      { type: String },
  socialMedia:    { type: String },
  department:     { type: String },
  initials:       { type: String },
  createdAt:      { type: Date, default: Date.now }
});

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  if (this.password === 'firebase-oauth-user') return; 
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);