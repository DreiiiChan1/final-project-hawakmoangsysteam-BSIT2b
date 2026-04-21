const express = require('express');
const router  = express.Router();
const {
  getAllClaims,
  createClaim,
  updateClaim,
  deleteClaim
} = require('../controllers/claimController');

router.get('/',       getAllClaims);
router.post('/',      createClaim);
router.put('/:id',    updateClaim);
router.delete('/:id', deleteClaim);

module.exports = router;