const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchController');

/**
 * Match Routes
 * Handles item matching operations between lost and found items
 */

// Get all matches (admin/overview)
router.get('/', matchController.getAllMatches);

// Get match statistics
router.get('/statistics', matchController.getMatchStatistics);

// Cleanup orphaned matches
router.post('/cleanup', matchController.cleanupOrphanedMatches);

// Get matches for a specific lost item
router.get('/lost/:lostItemId', matchController.getMatchesForLostItem);

// Get matches for a specific found item
router.get('/found/:foundItemId', matchController.getMatchesForFoundItem);

// Find potential matches for a lost item (manual trigger)
router.get('/find/lost/:lostItemId', matchController.findMatchesForLostItem);

// Find potential matches for a found item (manual trigger)
router.get('/find/found/:foundItemId', matchController.findMatchesForFoundItem);

// Create a manual match
router.post('/create', matchController.createManualMatch);

// Confirm a match
router.patch('/:matchId/confirm', matchController.confirmMatch);

// Reject a match
router.patch('/:matchId/reject', matchController.rejectMatch);

// Delete a match
router.delete('/:matchId', matchController.deleteMatch);

module.exports = router;
