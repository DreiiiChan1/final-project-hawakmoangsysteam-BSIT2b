# MongoDB Connection Fix Guide

## Current Error
```
querySrv ENOTFOUND _mongodb._tcp.cluster0.gaetioq.mongodb.net
```

## Root Cause
This error means your computer cannot resolve the MongoDB Atlas DNS address. Common causes:
1. Network/DNS issues
2. Firewall blocking
3. MongoDB Atlas IP whitelist restrictions
4. Outdated connection string

## Solutions (Try in Order)

### ✅ Solution 1: Update MongoDB Connection String (Recommended)

Your current connection string uses `mongodb+srv://` which requires DNS SRV lookup.

**Option A: Use Standard Connection String (No DNS Required)**

Replace your `.env` MONGO_URI with:
```env
MONGO_URI=mongodb://Drei:Clfms1234@cluster0-shard-00-00.gaetioq.mongodb.net:27017,cluster0-shard-00-01.gaetioq.mongodb.net:27017,cluster0-shard-00-02.gaetioq.mongodb.net:27017/clfms?ssl=true&replicaSet=atlas-abc123-shard-0&authSource=admin&retryWrites=true&w=majority
```

**Option B: Get Fresh Connection String from MongoDB Atlas**

1. Go to https://cloud.mongodb.com/
2. Login to your account
3. Click on your cluster "Cluster0"
4. Click "Connect" button
5. Choose "Connect your application"
6. Select "Node.js" driver
7. Copy the new connection string
8. Replace `<password>` with: `Clfms1234`
9. Replace `<dbname>` with: `clfms`

### ✅ Solution 2: Check MongoDB Atlas IP Whitelist

Your IP address might not be whitelisted:

1. Go to MongoDB Atlas dashboard
2. Click "Network Access" (left sidebar)
3. Click "Add IP Address"
4. Choose "Allow Access from Anywhere" (0.0.0.0/0) - for development
5. Click "Confirm"
6. Wait 1-2 minutes for changes to apply

⚠️ **Security Note**: For production, whitelist only specific IPs.

### ✅ Solution 3: Improve DNS Resolution in Code

Update your `config/db.js` to handle DNS issues better:

```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    const conn = await mongoose.connect(process.env.MONGO_URI, options);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    console.error('💡 Check:');
    console.error('   1. Internet connection');
    console.error('   2. MongoDB Atlas IP whitelist');
    console.error('   3. Correct username/password');
    console.error('   4. Cluster is running');
    process.exit(1);
  }
};

module.exports = connectDB;
```

### ✅ Solution 4: Check Your Internet Connection

```bash
# Test DNS resolution
ping cluster0.gaetioq.mongodb.net

# If ping fails, try changing DNS servers
# Windows: Go to Network Settings → Change adapter options → Properties → IPv4 → DNS
# Use: 8.8.8.8 (Google) or 1.1.1.1 (Cloudflare)
```

### ✅ Solution 5: Check MongoDB Cluster Status

1. Login to MongoDB Atlas
2. Verify your cluster is **running** (not paused)
3. If paused, click "Resume" and wait 2-3 minutes

### ✅ Solution 6: Firewall/Antivirus Check

Sometimes firewall blocks MongoDB connections:

**Windows:**
1. Open Windows Defender Firewall
2. Click "Allow an app through firewall"
3. Find Node.js and make sure both Private and Public are checked

**Or temporarily disable to test:**
- Disable antivirus temporarily
- Test connection
- Re-enable if it works

### ✅ Solution 7: Use Alternative DNS Servers in Code

Update `config/db.js` DNS servers:

```javascript
const dns = require('dns');
const mongoose = require('mongoose');

// Try multiple DNS servers
dns.setServers([
  '8.8.8.8',      // Google Primary
  '8.8.4.4',      // Google Secondary
  '1.1.1.1',      // Cloudflare
  '1.0.0.1',      // Cloudflare Secondary
  '208.67.222.222' // OpenDNS
]);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
```

## Quick Test After Each Solution

```bash
# Restart your server
npm run dev

# You should see:
# ✅ MongoDB Connected: cluster0-shard-00-00.gaetioq.mongodb.net
```

## If Nothing Works: Use Local MongoDB

For development, you can use local MongoDB:

1. Install MongoDB locally: https://www.mongodb.com/try/download/community
2. Start MongoDB service
3. Update `.env`:
```env
MONGO_URI=mongodb://localhost:27017/clfms
```

## Verify MongoDB Atlas Setup Checklist

- [ ] Cluster is running (not paused)
- [ ] Username is correct: `Drei`
- [ ] Password is correct: `Clfms1234`
- [ ] Database name is correct: `clfms`
- [ ] IP whitelist includes your IP (or 0.0.0.0/0)
- [ ] Internet connection is working
- [ ] No firewall blocking port 27017

## Common Error Messages & Solutions

| Error | Solution |
|-------|----------|
| `querySrv ENOTFOUND` | DNS issue - use standard connection string or fix DNS |
| `Authentication failed` | Wrong username/password in connection string |
| `IP not whitelisted` | Add your IP to MongoDB Atlas whitelist |
| `Connection timeout` | Firewall blocking or cluster paused |

## Need More Help?

1. Check MongoDB Atlas status: https://status.mongodb.com/
2. Review MongoDB Atlas docs: https://www.mongodb.com/docs/atlas/
3. Share the exact error message for more specific help

---

**Most Common Fix**: Whitelist IP address (0.0.0.0/0) in MongoDB Atlas Network Access

**Quickest Test**: Try the standard (non-SRV) connection string first
