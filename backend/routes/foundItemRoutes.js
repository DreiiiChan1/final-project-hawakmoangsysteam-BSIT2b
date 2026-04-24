const express = require('express');
const router  = express.Router();
const {
  getAllFoundItems,
  getFoundItemById,
  createFoundItem,
  updateFoundItem,
  deleteFoundItem
} = require('../controllers/foundItemController');

router.get('/',       getAllFoundItems);
router.get('/:id',    getFoundItemById);
router.post('/',      createFoundItem);
router.put('/:id',    updateFoundItem);
router.delete('/:id', deleteFoundItem);

module.exports = router;