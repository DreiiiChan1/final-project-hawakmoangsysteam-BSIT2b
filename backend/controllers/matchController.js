const matchingService = require('../services/matchingService');
const ItemMatch = require('../models/ItemMatch');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Notification = require('../models/Notification');
const User = require('../models/User');
const emailService = require('../utils/emailService');
const cleanupOrphanedMatches = require('../utils/cleanupOrphanedMatches');

exports.getMatchesForLostItem = async (req, res) => {
  try {
    const { lostItemId } = req.params;
    const matches = await matchingService.getMatchesForItem(lostItemId, 'lost');
    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMatchesForFoundItem = async (req, res) => {
  try {
    const { foundItemId } = req.params;
    const matches = await matchingService.getMatchesForItem(foundItemId, 'found');
    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.findMatchesForLostItem = async (req, res) => {
  try {
    const { lostItemId } = req.params;
    const threshold = req.query.threshold || 60;
    const matches = await matchingService.findMatchesForLostItem(lostItemId, threshold);
    res.json({ success: true, count: matches.length, matches });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.findMatchesForFoundItem = async (req, res) => {
  try {
    const { foundItemId } = req.params;
    const threshold = req.query.threshold || 60;
    const matches = await matchingService.findMatchesForFoundItem(foundItemId, threshold);
    res.json({ success: true, count: matches.length, matches });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.confirmMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await ItemMatch.findByIdAndUpdate(
      matchId,
      { matchStatus: 'confirmed' },
      { new: true }
    ).populate('lostItemId foundItemId');

    if (!match) return res.status(404).json({ message: 'Match not found' });

    // 🚨 CLEANUP: Removed the lines that forced items to 'claimed' and 'found'.
    // The items will remain 'unclaimed' until the claim is formally reviewed.

    // 2. Auto-reject other pending matches for either item
    await ItemMatch.updateMany(
      {
        _id: { $ne: match._id },
        matchStatus: 'pending',
        $or: [
          { lostItemId:  match.lostItemId._id },
          { foundItemId: match.foundItemId._id }
        ]
      },
      { matchStatus: 'rejected' }
    );

    // 3. Notify both parties in-app
    if (match.lostItemId.userId) {
      await Notification.create({
        userId: match.lostItemId.userId,
        message: `Great news — your lost item "${match.lostItemId.itemName}" has been matched and confirmed!`,
        type: 'lost',
        relatedId: match._id
      });
    }

    if (match.foundItemId.userId) {
      await Notification.create({
        userId: match.foundItemId.userId,
        message: `The match for your found item "${match.foundItemId.itemName}" has been confirmed.`,
        type: 'found',
        relatedId: match._id
      });
    }

    // 4. Fetch users and send automated emails
    const lostUser = match.lostItemId.userId ? await User.findById(match.lostItemId.userId) : null;
    const foundUser = match.foundItemId.userId ? await User.findById(match.foundItemId.userId) : null;
    
    emailService.sendMatchConfirmation(
      lostUser, 
      foundUser, 
      match.lostItemId, 
      match.foundItemId
    );

    res.json({ success: true, message: 'Match confirmed successfully and emails sent', match });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rejectMatch = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await ItemMatch.findByIdAndUpdate(
      matchId,
      { matchStatus: 'rejected' },
      { new: true }
    ).populate('lostItemId foundItemId');

    if (!match) return res.status(404).json({ message: 'Match not found' });

    res.json({ success: true, message: 'Match rejected', match });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllMatches = async (req, res) => {
  try {
    const status = req.query.status;
    const query = status ? { matchStatus: status } : {};

    const matches = await ItemMatch.find(query)
      .populate({ path: 'lostItemId', populate: { path: 'userId', select: 'name email' } })
      .populate({ path: 'foundItemId', populate: { path: 'userId', select: 'name email' } })
      .sort({ matchScore: -1, matchedAt: -1 });

    const validMatches = matches.filter(match => match.lostItemId && match.foundItemId);
    res.json(validMatches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteMatch = async (req, res) => {
  try {
    const { matchId } = req.params;
    await ItemMatch.findByIdAndDelete(matchId);
    res.json({ success: true, message: 'Match deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createManualMatch = async (req, res) => {
  try {
    const { lostItemId, foundItemId } = req.body;

    const lostItem = await LostItem.findById(lostItemId);
    const foundItem = await FoundItem.findById(foundItemId);

    if (!lostItem || !foundItem) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const scores = matchingService.calculateMatchScore(lostItem, foundItem);

    const result = await matchingService.createMatchAndNotify(
      lostItemId,
      foundItemId,
      Math.round(scores.overall),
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

exports.getMatchStatistics = async (req, res) => {
  try {
    const totalMatches     = await ItemMatch.countDocuments();
    const pendingMatches   = await ItemMatch.countDocuments({ matchStatus: 'pending' });
    const confirmedMatches = await ItemMatch.countDocuments({ matchStatus: 'confirmed' });
    const rejectedMatches  = await ItemMatch.countDocuments({ matchStatus: 'rejected' });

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

exports.cleanupOrphanedMatches = async (req, res) => {
  try {
    const result = await cleanupOrphanedMatches();
    res.json({ success: true, message: 'Cleanup completed successfully', ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Cleanup failed', error: err.message });
  }
};