const express = require('express');
const router  = express.Router();
const {
  getAllUsers,
  loginUser,
  createUser,
  updateUser,
  deleteUser,
  updatePassword // <-- Added this
} = require('../controllers/userController');

router.get('/',       getAllUsers);
router.post('/login', loginUser);
router.post('/',      createUser);

// Added this route for setting a new password
router.put('/password', updatePassword); 

router.put('/:id',    updateUser);
router.delete('/:id', deleteUser);

module.exports = router;