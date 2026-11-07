const express = require('express');
const router = express.Router();
const { firebaseLogin } = require('../controllers/authController');

router.post('/firebase', firebaseLogin);

module.exports = router;