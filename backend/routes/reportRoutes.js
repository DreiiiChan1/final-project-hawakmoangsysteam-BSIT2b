const express = require('express');
const router  = express.Router();
const {
  getAllReports,
  generateReport,
  deleteReport,
  exportCSV
} = require('../controllers/reportController');

router.get('/',       getAllReports);
router.get('/export', exportCSV);
router.post('/',      generateReport);
router.delete('/:id', deleteReport);

module.exports = router;