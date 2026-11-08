const LostItem = require('../models/LostItem');
const matchingService = require('../services/matchingService');
const cleanupMatchesForItem = require('../utils/cleanupMatchesForItem');

exports.getAllItems = async (req, res) => {
  try {
    const items = await LostItem.find().sort({ date: -1 });
    res.json(items);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getItemById = async (req, res) => {
  try {
    const item = await LostItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createItem = async (req, res) => {
  try {
    const item = new LostItem(req.body);
    const saved = await item.save();

    matchingService.autoMatchNewLostItem(saved._id)
      .then(matches => { if (matches.length > 0) console.log(`✅ Found ${matches.length} potential match(es) for lost item: ${saved.itemName}`); })
      .catch(err => console.error('Error in auto-matching:', err.message));

    res.status(201).json(saved);
  } catch (err) {
    console.error('Error creating item:', err.message);
    res.status(400).json({ message: err.message });
  }
};

exports.updateItem = async (req, res) => {
  try {
    const updated = await LostItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.deleteItem = async (req, res) => {
  try {
    await cleanupMatchesForItem(req.params.id, 'lost');
    await LostItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Item deleted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};