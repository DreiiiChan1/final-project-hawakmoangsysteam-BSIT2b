const cron = require('node-cron');
const FoundItem = require('../models/FoundItem');
const Notification = require('../models/Notification');
const User = require('../models/User');

const startCronJobs = () => {
  cron.schedule('0 8 * * *', async () => {
    try {
      const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
      const stuckItems = await FoundItem.find({ status: 'pending_handover', createdAt: { $lte: twoDaysAgo } });
      if (stuckItems.length === 0) return;

      const admins = await User.find({ role: 'admin' }).select('_id');
      for (const item of stuckItems) {
        for (const admin of admins) {
          await Notification.create({ userId: admin._id, message: `REMINDER: "${item.itemName}" waiting for handover > 48 hours.`, type: 'system', relatedId: item._id });
        }
      }
      console.log(`✅ Cron: Sent reminders for ${stuckItems.length} items.`);
    } catch (error) { console.error('❌ Cron Error:', error); }
  });
};

module.exports = startCronJobs;