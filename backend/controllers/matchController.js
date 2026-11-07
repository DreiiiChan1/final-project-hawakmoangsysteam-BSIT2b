const matchingService = require('../services/matchingService');
const ItemMatch = require('../models/ItemMatch');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const cleanupOrphanedMatches = require('../utils/cleanupOrphanedMatches');

/**
 * Get all matches for a specific lost item
 */
exports.getMatchesForLostItem = async (req, res) => {
  try {
    const { lostItemId } = req.params;
    const matches = await matchingService.getMatchesForItem(lostItemId, 'lost');
    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Get all matches for a specific found item
 */
exports.getMatchesForFoundItem = async (req, res) => {
  try {
    const { foundItemId } = req.params;
    const matches = await matchingService.getMatchesForItem(foundItemId, 'found');
    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Find potential matches for a lost item (manual trigger)
 */
exports.findMatchesForLostItem = async (req, res) => {
  try {
    const { lostItemId } = req.params;
    const threshold = req.query.threshold || 60;

    const matches = await matchingService.findMatchesForLostItem(lostItemId, threshold);

    res.json({
      success: true,
      count: matches.length,
      matches: matches
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Find potential matches for a found item (manual trigger)
 */
exports.findMatchesForFoundItem = async (req, res) => {
  try {
    const { foundItemId } = req.params;
    const threshold = req.query.threshold || 60;

    const matches = await matchingService.findMatchesForFoundItem(foundItemId, threshold);

    res.json({
      success: true,
      count: matches.length,
      matches: matches
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Confirm a match (both parties agree this is a match)
 */
exports.confirmMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await ItemMatch.findByIdAndUpdate(
      matchId,
      { matchStatus: 'confirmed' },
      { new: true }
    ).populate('lostItemId foundItemId');

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Optionally update item statuses
    await LostItem.findByIdAndUpdate(match.lostItemId._id, { status: 'found' });
    await FoundItem.findByIdAndUpdate(match.foundItemId._id, { status: 'claimed' });

    res.json({
      success: true,
      message: 'Match confirmed successfully',
      match
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Reject a match (not the correct item)
 */
exports.rejectMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await ItemMatch.findByIdAndUpdate(
      matchId,
      { matchStatus: 'rejected' },
      { new: true }
    ).populate('lostItemId foundItemId');

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    res.json({
      success: true,
      message: 'Match rejected',
      match
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Get all matches (admin view)
 */
exports.getAllMatches = async (req, res) => {
  try {
    const status = req.query.status; // pending, confirmed, rejected

    const query = status ? { matchStatus: status } : {};

    const matches = await ItemMatch.find(query)
      .populate('lostItemId')
      .populate('foundItemId')
      .sort({ matchScore: -1, matchedAt: -1 });

    // Filter out matches where items no longer exist
    const validMatches = matches.filter(match => match.lostItemId && match.foundItemId);

    res.json(validMatches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Delete a match
 */
exports.deleteMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    await ItemMatch.findByIdAndDelete(matchId);

    res.json({
      success: true,
      message: 'Match deleted successfully'
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Manually create a match between specific items
 */
exports.createManualMatch = async (req, res) => {
  try {
    const { lostItemId, foundItemId } = req.body;

    // Verify items exist
    const lostItem = await LostItem.findById(lostItemId);
    const foundItem = await FoundItem.findById(foundItemId);

    if (!lostItem || !foundItem) {
      return res.status(404).json({ message: 'Item not found' });
    }

    // Calculate match score
    const scores = matchingService.calculateMatchScore(lostItem, foundItem);

    // Create match and send notifications
    const result = await matchingService.createMatchAndNotify(
      lostItemId,
      foundItemId,
      Math.round(scores.overall),
      // ADDED: Pass the detailed breakdown to be saved
      {
        itemName: Math.round(scores.itemName),
        category: Math.round(scores.category),
        description: Math.round(scores.description),
        location: Math.round(scores.location),
        date: Math.round(scores.date)
      }
    );

    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

/**
 * Get match statistics
 */
exports.getMatchStatistics = async (req, res) => {
  try {
    const totalMatches = await ItemMatch.countDocuments();
    const pendingMatches = await ItemMatch.countDocuments({ matchStatus: 'pending' });
    const confirmedMatches = await ItemMatch.countDocuments({ matchStatus: 'confirmed' });
    const rejectedMatches = await ItemMatch.countDocuments({ matchStatus: 'rejected' });

    // Average match score
    const avgScoreResult = await ItemMatch.aggregate([
      { $group: { _id: null, avgScore: { $avg: '$matchScore' } } }
    ]);

    const avgMatchScore = avgScoreResult.length > 0 ? avgScoreResult[0].avgScore : 0;

    res.json({
      totalMatches,
      pendingMatches,
      confirmedMatches,
      rejectedMatches,
      averageMatchScore: Math.round(avgMatchScore * 100) / 100
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Cleanup orphaned matches
 */
exports.cleanupOrphanedMatches = async (req, res) => {
  try {
    const result = await cleanupOrphanedMatches();

    res.json({
      success: true,
      message: 'Cleanup completed successfully',
      ...result
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Cleanup failed',
      error: err.message
    });
  }
};