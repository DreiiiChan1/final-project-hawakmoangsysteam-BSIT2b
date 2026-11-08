const FoundItem = require('../models/FoundItem');
const Notification = require('../models/Notification');
const User = require('../models/User');
const matchingService = require('../services/matchingService');
const cleanupMatchesForItem = require('../utils/cleanupMatchesForItem');

exports.getAllFoundItems = async (req, res) => {
  try {
    const items = await FoundItem.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getFoundItemById = async (req, res) => {
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createFoundItem = async (req, res) => {
  try {
    const item = new FoundItem({ ...req.body, status: 'pending_handover' });
    const saved = await item.save();

    try {
      const admins = await User.find({ role: 'admin' }).select('_id');
      if (admins.length) {
        await Notification.insertMany(admins.map(a => ({
          userId: a._id,
          message: `${saved.reportedBy} reported found item "${saved.itemName}". Awaiting handover at the office.`,
          type: 'found',
          relatedId: saved._id
        })));
      }
    } catch (nErr) { console.error('Handover notification failed:', nErr.message); }

    res.status(201).json(saved);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.confirmHandover = async (req, res) => {
  try {
    const { adminId, custodyLocation, notes } = req.body;
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Found item not found' });
    if (item.status !== 'pending_handover') return res.status(400).json({ message: `Item is already "${item.status}"` });

    item.status = 'unclaimed';
    item.custodyLocation = custodyLocation || 'Lost & Found Office';
    item.handoverConfirmedAt = new Date();
    item.handoverConfirmedBy = adminId || null;
    item.handoverNotes = notes || item.handoverNotes || null;
    await item.save();

    if (item.userId) {
      await Notification.create({
        userId: item.userId,
        message: `Handover confirmed for "${item.itemName}". It is now at ${item.custodyLocation}. Thank you for doing the right thing!`,
        type: 'found',
        relatedId: item._id
      });
    }

    matchingService.autoMatchNewFoundItem(item._id)
      .then(matches => { if (matches.length > 0) console.log(`✅ Handover confirmed — found ${matches.length} match(es) for "${item.itemName}"`); })
      .catch(err => console.error('Auto-match after handover failed:', err.message));

    res.json({ success: true, item });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateFoundItem = async (req, res) => {
  try {
    const { status, ...rest } = req.body;
    const updated = await FoundItem.findByIdAndUpdate(req.params.id, rest, { new: true });
    res.json(updated);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.deleteFoundItem = async (req, res) => {
  try {
    await cleanupMatchesForItem(req.params.id, 'found');
    await FoundItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Found item deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};