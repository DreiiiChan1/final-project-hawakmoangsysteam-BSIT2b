const ItemMatch = require('../models/ItemMatch');

/**
 * Delete all ItemMatch records that reference a specific lost/found item.
 * Called when an item is deleted so no orphaned matches remain.
 *
 * @param {string} itemId   - MongoDB ObjectId as string
 * @param {'lost'|'found'} itemType
 * @returns {Promise<number>} count of deleted matches
 */
async function cleanupMatchesForItem(itemId, itemType) {
  const query = itemType === 'lost'
    ? { lostItemId: itemId }
    : { foundItemId: itemId };

  const result = await ItemMatch.deleteMany(query);

  if (result.deletedCount > 0) {
    console.log(`🧹 Cleaned up ${result.deletedCount} match(es) for deleted ${itemType} item ${itemId}`);
  }

  return result.deletedCount;
}

module.exports = cleanupMatchesForItem;