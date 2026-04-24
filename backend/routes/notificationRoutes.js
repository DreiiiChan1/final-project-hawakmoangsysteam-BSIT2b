const express = require('express');
const router  = express.Router();
const {
  getAllNotifications,
  createNotification,
  markAsRead,
  deleteNotification
} = require('../controllers/notificationController');

router.get('/',       getAllNotifications);
router.post('/',      createNotification);
router.put('/:id',    markAsRead);
router.delete('/:id', deleteNotification);

module.exports = router;