require('dotenv').config();
const mongoose = require('mongoose');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const ItemMatch = require('../models/ItemMatch');
const matchingService = require('../services/matchingService');

/**
 * Seed database with test data
 * This will create matching lost and found items for testing
 */

const lostItems = [
  {
    itemName: 'Gold Earring',
    category: 'Jewelry',
    description: 'Small gold hoop earring with diamond accent. Lost near the cafeteria.',
    location: 'University Cafeteria',
    reportedBy: 'Sarah Johnson',
    contactNo: '555-0101',
    dateLost: new Date('2026-10-28'),
    status: 'lost'
  },
  {
    itemName: 'Blue Backpack',
    category: 'Bags',
    description: 'Navy blue JanSport backpack with laptop compartment. Contains textbooks.',
    location: 'Library 3rd Floor',
    reportedBy: 'Michael Chen',
    contactNo: '555-0102',
    dateLost: new Date('2026-10-30'),
    status: 'lost'
  },
  {
    itemName: 'iPhone 13',
    category: 'Electronics',
    description: 'Black iPhone 13 with cracked screen protector. Blue case with initials "RW".',
    location: 'Student Lounge',
    reportedBy: 'Rachel Williams',
    contactNo: '555-0103',
    dateLost: new Date('2026-10-29'),
    status: 'lost'
  },
  {
    itemName: 'Silver Watch',
    category: 'Accessories',
    description: 'Casio silver digital watch with leather strap. Engraved with "Dad 2020" on back.',
    location: 'Gym Locker Room',
    reportedBy: 'David Brown',
    contactNo: '555-0104',
    dateLost: new Date('2026-10-27'),
    status: 'lost'
  },
  {
    itemName: 'Black Wallet',
    category: 'Accessories',
    description: 'Leather wallet containing student ID and some cash. Tommy Hilfiger brand.',
    location: 'Parking Lot B',
    reportedBy: 'Emma Davis',
    contactNo: '555-0105',
    dateLost: new Date('2026-10-26'),
    status: 'lost'
  }
];

const foundItems = [
  {
    itemName: 'Gold Earring',
    category: 'Jewelry',
    description: 'Small gold hoop earring found near the cafeteria entrance. Has a small diamond.',
    foundLocation: 'Cafeteria Entrance',
    dateFound: new Date('2026-10-28'),
    reportedBy: 'Campus Security',
    contactNo: '555-9999',
    status: 'unclaimed'
  },
  {
    itemName: 'Blue Backpack',
    category: 'Bags',
    description: 'Navy blue backpack found in the library. Contains notebooks and pens.',
    foundLocation: 'Library 3rd Floor Study Room',
    dateFound: new Date('2026-10-30'),
    reportedBy: 'Library Staff',
    contactNo: '555-9998',
    status: 'unclaimed'
  },
  {
    itemName: 'iPhone',
    category: 'Electronics',
    description: 'Black iPhone found in student lounge. Screen protector is cracked. Blue case.',
    foundLocation: 'Student Lounge Couch Area',
    dateFound: new Date('2026-10-29'),
    reportedBy: 'Janitorial Staff',
    contactNo: '555-9997',
    status: 'unclaimed'
  },
  {
    itemName: 'Silver Watch',
    category: 'Accessories',
    description: 'Digital watch with leather strap found in gym. Has an engraving on the back.',
    foundLocation: 'Gym Shower Area',
    dateFound: new Date('2026-10-27'),
    reportedBy: 'Gym Staff',
    contactNo: '555-9996',
    status: 'unclaimed'
  },
  {
    itemName: 'Leather Wallet',
    category: 'Accessories',
    description: 'Black leather wallet found in parking lot. Contains ID cards.',
    foundLocation: 'Parking Lot B Near Exit',
    dateFound: new Date('2026-10-26'),
    reportedBy: 'Security Guard',
    contactNo: '555-9995',
    status: 'unclaimed'
  },
  {
    itemName: 'Red Umbrella',
    category: 'Others',
    description: 'Large red umbrella left at bus stop. Automatic open/close.',
    foundLocation: 'Bus Stop Main Entrance',
    dateFound: new Date('2026-10-25'),
    reportedBy: 'Bus Driver',
    contactNo: '555-9994',
    status: 'unclaimed'
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding process...\n');

    // Connect to database
    const dbURI = process.env.MONGO_URI || process.env.MONGODB_URI;
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(dbURI);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await ItemMatch.deleteMany({});
    console.log('   ✓ Cleared matches');
    await LostItem.deleteMany({});
    console.log('   ✓ Cleared lost items');
    await FoundItem.deleteMany({});
    console.log('   ✓ Cleared found items\n');

    // Insert lost items
    console.log('📝 Inserting lost items...');
    const createdLostItems = await LostItem.insertMany(lostItems);
    console.log(`   ✓ Created ${createdLostItems.length} lost items\n`);

    // Insert found items
    console.log('📝 Inserting found items...');
    const createdFoundItems = await FoundItem.insertMany(foundItems);
    console.log(`   ✓ Created ${createdFoundItems.length} found items\n`);

    // Generate matches
    console.log('🔍 Generating matches...');
    let matchCount = 0;

    for (const lostItem of createdLostItems) {
      try {
        const potentialMatches = await matchingService.findMatchesForLostItem(lostItem._id, 60);

        if (potentialMatches && potentialMatches.length > 0) {
          console.log(`   Found ${potentialMatches.length} potential match(es) for "${lostItem.itemName}"`);

          // Create match records for each potential match
          for (const match of potentialMatches) {
            try {
              const result = await matchingService.createMatchAndNotify(
                lostItem._id,
                match.foundItem._id,
                match.matchScore
              );

              if (result.success) {
                matchCount++;
                console.log(`   ✓ Created match: "${lostItem.itemName}" <-> "${match.foundItem.itemName}" (${match.matchScore}%)`);
              }
            } catch (err) {
              console.log(`   ⚠ Could not create match: ${err.message}`);
            }
          }
        } else {
          console.log(`   ℹ No matches found for "${lostItem.itemName}"`);
        }
      } catch (error) {
        console.log(`   ⚠ Error matching "${lostItem.itemName}": ${error.message}`);
      }
    }

    console.log(`\n✨ Total matches created: ${matchCount}\n`);

    // Summary
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 SEEDING SUMMARY');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`✓ Lost Items:   ${createdLostItems.length}`);
    console.log(`✓ Found Items:  ${createdFoundItems.length}`);
    console.log(`✓ Matches:      ${matchCount}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    console.log('🎉 Database seeding completed successfully!');

    // Disconnect
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seeding
seedDatabase();
