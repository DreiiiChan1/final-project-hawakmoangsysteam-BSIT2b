require('dotenv').config();
const mongoose = require('mongoose');
const ItemMatch = require('../models/ItemMatch');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');

/**
 * Clean up orphaned matches (matches that reference deleted items)
 * This utility can be run manually or scheduled as a maintenance task
 */
async function cleanupOrphanedMatches() {
  try {
    console.log('Starting orphaned matches cleanup...');

    // Get all matches
    const allMatches = await ItemMatch.find({});
    console.log(`Found ${allMatches.length} total matches`);

    const orphanedMatches = [];

    // Check each match for orphaned references
    for (const match of allMatches) {
      const lostItem = await LostItem.findById(match.lostItemId);
      const foundItem = await FoundItem.findById(match.foundItemId);

      if (!lostItem || !foundItem) {
        orphanedMatches.push(match._id);
        console.log(`Orphaned match found: ${match._id}`);
        console.log(`  - Lost Item exists: ${!!lostItem}`);
        console.log(`  - Found Item exists: ${!!foundItem}`);
      }
    }

    if (orphanedMatches.length > 0) {
      // Delete orphaned matches
      const result = await ItemMatch.deleteMany({ _id: { $in: orphanedMatches } });
      console.log(`✓ Deleted ${result.deletedCount} orphaned matches`);
    } else {
      console.log('✓ No orphaned matches found');
    }

    return {
      totalMatches: allMatches.length,
      orphanedMatches: orphanedMatches.length,
      cleanedUp: orphanedMatches.length
    };

  } catch (error) {
    console.error('Error during cleanup:', error);
    throw error;
  }
}

// If run directly (node cleanupOrphanedMatches.js)
if (require.main === module) {
  const dbURI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/lostandfound';

  console.log('Connecting to MongoDB...');

  mongoose.connect(dbURI)
  .then(async () => {
    console.log('Connected to MongoDB');
    const result = await cleanupOrphanedMatches();
    console.log('\nCleanup Summary:', result);
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  })
  .catch(err => {
    console.error('Database connection error:', err.message);
    console.error('\n💡 Make sure:');
    console.error('   1. Your .env file exists in the backend folder');
    console.error('   2. MONGO_URI is set correctly in .env');
    console.error('   3. Your MongoDB Atlas cluster is running');
    process.exit(1);
  });
}

module.exports = cleanupOrphanedMatches;
