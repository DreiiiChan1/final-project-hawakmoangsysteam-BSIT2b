const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret_fallback_key', { expiresIn: '30d' });
};

exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id, name: user.name, email: user.email, role: user.role,
        initials: user.initials, studentId: user.studentId, course: user.course,
        contactNo: user.contactNo, socialMedia: user.socialMedia,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, studentId, course, contactNo, socialMedia } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already exists' });

    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
    const user = new User({ name, email, password, role: 'reporter', initials, studentId, course, contactNo, socialMedia });
    const saved = await user.save();
    
    res.status(201).json({
      _id: saved._id, name: saved.name, email: saved.email, role: saved.role,
      initials: saved.initials, token: generateToken(saved._id)
    });
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.getAllUsers = async (req, res) => {
  try { const users = await User.find().select('-password'); res.json(users); } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, studentId, course, contactNo, socialMedia } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already exists' });
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
    const user = new User({ name, email, password, role, initials, studentId, course, contactNo, socialMedia });
    const saved = await user.save();
    res.status(201).json(saved);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.updateUser = async (req, res) => {
  try {
    const updated = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select('-password');
    res.json(updated);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, studentId, course, contactNo, socialMedia } = req.body;
    let updateData = { studentId, course, contactNo, socialMedia };
    if (name) {
      updateData.name = name;
      updateData.initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    const updated = await User.findByIdAndUpdate(req.params.id, updateData, { new: true }).select('-password');
    res.json(updated);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.deleteUser = async (req, res) => {
  try { await User.findByIdAndDelete(req.params.id); res.json({ message: 'User deleted' }); } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updatePassword = async (req, res) => {
  try {
    const { email, newPassword, name, studentId, course, contactNo, socialMedia } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.password = newPassword;
    if (name) { user.name = name; user.initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2); }
    if (studentId) user.studentId = studentId;
    if (course) user.course = course;
    if (contactNo) user.contactNo = contactNo;
    if (socialMedia) user.socialMedia = socialMedia;

    await user.save();
    res.json({ message: 'Password and details updated successfully', name: user.name, initials: user.initials, studentId: user.studentId, course: user.course, contactNo: user.contactNo, socialMedia: user.socialMedia });
  } catch (err) { res.status(500).json({ message: err.message }); }
};