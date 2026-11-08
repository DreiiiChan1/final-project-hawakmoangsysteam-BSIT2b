const express = require('express');
const router  = express.Router();
const {
  getAllUsers,
  loginUser,
  registerUser,
  createUser,
  updateUser,
  deleteUser,
  updatePassword,
  updateProfile
} = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');

// Public routes (no token needed)
router.post('/login', loginUser);
router.post('/register', registerUser);
router.put('/password', updatePassword); 

// Protected Admin routes (requires valid token + admin role)
router.get('/', protect, admin, getAllUsers);
router.post('/', protect, admin, createUser);
router.put('/profile/:id', protect, updateProfile); 
router.put('/:id', protect, admin, updateUser);
router.delete('/:id', protect, admin, deleteUser);

module.exports = router;