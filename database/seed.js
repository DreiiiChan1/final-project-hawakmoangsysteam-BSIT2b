const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const lostItemSchema = new mongoose.Schema({
  itemName:    { type: String, required: true },
  description: { type: String, required: true },
  location:    { type: String, required: true },
  reportedBy:  { type: String, required: true },
  contactNo:   { type: String, required: true },
  status:      { type: String, default: 'lost' },
  date:        { type: Date, default: Date.now }
});

const LostItem = mongoose.model('LostItem', lostItemSchema);

const sampleItems = [
  {
    itemName: 'Black Wallet',
    description: 'Contains school ID and cash',
    location: 'Library 2nd Floor',
    reportedBy: 'John Andrei',
    contactNo: '09123456789',
    status: 'lost'
  },
  {
    itemName: 'Blue Umbrella',
    description: 'Medium size, has a broken handle',
    location: 'Canteen',
    reportedBy: 'Maria Santos',
    contactNo: '09987654321',
    status: 'lost'
  },
  {
    itemName: 'Scientific Calculator',
    description: 'Casio fx-991ES, has name written on back',
    location: 'Room 204',
    reportedBy: 'Carlo Reyes',
    contactNo: '09111222333',
    status: 'found'
  },
  {
    itemName: 'Water Bottle',
    description: 'Green tumbler with stickers',
    location: 'Gym',
    reportedBy: 'Ana Cruz',
    contactNo: '09444555666',
    status: 'lost'
  },
  {
    itemName: 'USB Flash Drive',
    description: '32GB Sandisk, black color',
    location: 'Computer Lab',
    reportedBy: 'Ben Torres',
    contactNo: '09777888999',
    status: 'lost'
  }
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected ✅');

    await LostItem.deleteMany({});
    console.log('Old data cleared 🗑️');

    await LostItem.insertMany(sampleItems);
    console.log('Sample data inserted ✅');

    mongoose.connection.close();
    console.log('Done! Database seeded successfully 🎉');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
};

seedDB();