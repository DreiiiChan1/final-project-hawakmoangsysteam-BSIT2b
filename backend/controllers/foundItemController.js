const FoundItem = require('../models/FoundItem');
const matchingService = require('../services/matchingService');

exports.getAllFoundItems = async (req, res) => {
  try {
    const items = await FoundItem.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getFoundItemById = async (req, res) => {
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createFoundItem = async (req, res) => {
  try {
    const item  = new FoundItem(req.body);
    const saved = await item.save();

    // Auto-match with lost items in the background
    matchingService.autoMatchNewFoundItem(saved._id)
      .then(matches => {
        if (matches.length > 0) {
          console.log(`✅ Found ${matches.length} potential match(es) for found item: ${saved.itemName}`);
        }
      })
      .catch(err => {
        console.error('Error in auto-matching:', err.message);
      });

    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateFoundItem = async (req, res) => {
  try {
    const updated = await FoundItem.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteFoundItem = async (req, res) => {
  try {
    await FoundItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Found item deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};