const Claim                 = require('../models/Claim');
const FoundItem             = require('../models/FoundItem');
const Notification          = require('../models/Notification');
const OwnershipVerification = require('../models/OwnershipVerification');
const User                  = require('../models/User');
const emailService          = require('../utils/emailService');

exports.getAllClaims = async (req, res) => {
  try {
    const { status, itemId, userId } = req.query;
    const query = {};
    if (status) query.status = status;
    if (itemId) query.itemId = itemId;
    if (userId) query.userId = userId;
    const claims = await Claim.find(query).populate('itemId', 'itemName foundLocation status reportedBy contactNo userId custodyLocation').populate('userId', 'name email contactNo').sort({ createdAt: -1 });
    res.json(claims.filter(c => c.itemId));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getClaimById = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id).populate('itemId').populate('userId', 'name email contactNo');
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    res.json(claim);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createClaim = async (req, res) => {
  try {
    const { itemId, userId, claimantName, contact, proof, proofImageUrl } = req.body;
    if (!itemId || !claimantName || !contact) return res.status(400).json({ message: 'itemId, claimantName and contact are required' });
    const foundItem = await FoundItem.findById(itemId);
    if (!foundItem) return res.status(404).json({ message: 'Found item not found' });
    if (foundItem.status === 'pending_handover') return res.status(400).json({ message: 'Item not at office yet.' });
    if (foundItem.status === 'claimed') return res.status(400).json({ message: 'Item already claimed.' });
    if (userId && foundItem.userId && String(foundItem.userId) === String(userId)) return res.status(400).json({ message: 'You cannot claim your own found item' });
    
    const claim = new Claim({ itemId, userId: userId || null, itemName: foundItem.itemName, claimantName, contact, proof: proof || undefined, proofImageUrl: proofImageUrl || undefined });
    const saved = await claim.save();

    const admins  = await User.find({ role: 'admin' }).select('_id email');
    const targets = new Set();
    if (foundItem.userId) targets.add(String(foundItem.userId));
    admins.forEach(a => targets.add(String(a._id)));

    if (targets.size > 0) {
      await Notification.insertMany([...targets].map(uid => ({ userId: uid, message: `New claim submitted for "${saved.itemName}" by ${claimantName}.`, type: 'claim', relatedId: saved._id })));
    }

    if (admins.length > 0) {
      admins.forEach(admin => emailService.sendClaimNotification(admin.email, claimantName, saved.itemName));
    }

    res.status(201).json(saved);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.reviewClaim = async (req, res) => {
  try {
    const { decision, remarks, adminId } = req.body;
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ message: "decision must be 'approved' or 'rejected'" });
    
    const claim = await Claim.findById(req.params.id).populate('userId', 'name email');
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (claim.status !== 'pending') return res.status(400).json({ message: `Claim already ${claim.status}` });

    const verification = await OwnershipVerification.create({ claimId: claim._id, adminId, remarks: remarks || '', decision, verifiedAt: new Date() });
    claim.status = decision;
    claim.resolvedAt = new Date();
    await claim.save();

    const foundItem = await FoundItem.findById(claim.itemId);

    if (decision === 'approved') {
      if (foundItem) { foundItem.status = 'claimed'; await foundItem.save(); }
      await Claim.updateMany({ itemId: claim.itemId, _id: { $ne: claim._id }, status: 'pending' }, { status: 'rejected', resolvedAt: new Date() });
      if (claim.userId) {
        const pickupLine = foundItem?.custodyLocation ? `Pick it up at ${foundItem.custodyLocation}.` : `Coordinate with the finder.`;
        await Notification.create({ userId: claim.userId._id, message: `Your claim for "${claim.itemName}" was APPROVED. ${pickupLine}`, type: 'claim', relatedId: claim._id });
      }
    } else {
      if (claim.userId) {
        await Notification.create({ userId: claim.userId._id, message: `Your claim for "${claim.itemName}" was rejected.${remarks ? ' Reason: ' + remarks : ''}`, type: 'claim', relatedId: claim._id });
      }
    }

    if (claim.userId && claim.userId.email) {
      emailService.sendClaimStatusUpdate(claim.userId.email, claim.userId.name, claim.itemName, decision, remarks, foundItem?.custodyLocation);
    }

    res.json({ success: true, claim, verification });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateClaim = async (req, res) => res.status(403).json({ message: 'Use /review endpoint.' });

exports.deleteClaim = async (req, res) => {
  try { await OwnershipVerification.deleteMany({ claimId: req.params.id }); await Claim.findByIdAndDelete(req.params.id); res.json({ message: 'Claim deleted' }); } catch (err) { res.status(500).json({ message: err.message }); }
};