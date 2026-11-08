const express = require('express');
const router  = express.Router();
const { getAllFoundItems, getFoundItemById, createFoundItem, confirmHandover, updateFoundItem, deleteFoundItem } = require('../controllers/foundItemController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/',                 getAllFoundItems);
router.get('/:id',              getFoundItemById);
router.post('/',                protect, createFoundItem);
router.patch('/:id/handover',   protect, admin, confirmHandover);
router.put('/:id',              protect, updateFoundItem);
router.delete('/:id',           protect, admin, deleteFoundItem);

module.exports = router;