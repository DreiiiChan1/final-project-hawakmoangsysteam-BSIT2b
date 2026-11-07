const dns = require('dns');
const mongoose = require('mongoose');

// Set multiple DNS servers for better reliability
dns.setServers([
  '8.8.8.8',      // Google Primary
  '8.8.4.4',      // Google Secondary
  '1.1.1.1',      // Cloudflare
  '1.0.0.1'       // Cloudflare Secondary
]);

const connectDB = async () => {
  try {
    const options = {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    const conn = await mongoose.connect(process.env.MONGO_URI, options);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    console.error('\n💡 Troubleshooting Steps:');
    console.error('   1. Check your internet connection');
    console.error('   2. Verify MongoDB Atlas IP whitelist (add 0.0.0.0/0 for testing)');
    console.error('   3. Confirm cluster is running (not paused)');
    console.error('   4. Check username/password in .env file');
    console.error('   5. Review: backend/MONGODB_FIX.md for detailed solutions\n');
    process.exit(1);
  }
};

module.exports = connectDB;