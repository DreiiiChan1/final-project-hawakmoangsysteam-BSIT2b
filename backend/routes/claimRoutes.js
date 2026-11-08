const express = require('express');
const router  = express.Router();
const { getAllClaims, getClaimById, createClaim, reviewClaim, updateClaim, deleteClaim } = require('../controllers/claimController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/',                protect, getAllClaims);
router.get('/:id',             protect, getClaimById);
router.post('/',               protect, createClaim);
router.put('/:id/review',      protect, admin, reviewClaim);
router.put('/:id',             protect, updateClaim);
router.delete('/:id',          protect, admin, deleteClaim);
module.exports = router;