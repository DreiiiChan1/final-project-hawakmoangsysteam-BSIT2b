const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/ownershipVerificationController');

router.get('/',                ctrl.getAllVerifications);
router.get('/claim/:claimId',  ctrl.getVerificationsForClaim);
router.delete('/:id',          ctrl.deleteVerification);

module.exports = router;