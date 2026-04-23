const express = require('express');
const router  = express.Router();
const {
  getAllUsers,
  loginUser,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');

router.get('/',       getAllUsers);
router.post('/login', loginUser);
router.post('/',      createUser);
router.put('/:id',    updateUser);
router.delete('/:id', deleteUser);

module.exports = router;

