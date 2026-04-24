const express = require('express');
const router  = express.Router();
const {
  getAllReports,
  generateReport,
  deleteReport
} = require('../controllers/reportController');

router.get('/',       getAllReports);
router.post('/',      generateReport);
router.delete('/:id', deleteReport);

module.exports = router;