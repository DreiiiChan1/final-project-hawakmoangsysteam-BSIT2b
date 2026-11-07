# Quick Start Guide: Item Matching System

## What Was Added

✅ **Intelligent Matching Algorithm** - Automatically finds matches between lost and found items  
✅ **Auto-Notifications** - Both users get notified when a match is found  
✅ **Match Management** - Users can confirm or reject matches  
✅ **Admin Dashboard Support** - View all matches and statistics

## New Files Created

```
backend/
├── services/
│   └── matchingService.js      ← Core matching algorithm
├── controllers/
│   └── matchController.js      ← Match API endpoints
└── routes/
    └── matchRoutes.js          ← Match routes

docs/
├── MATCHING_SYSTEM.md          ← Full documentation
└── QUICK_START_MATCHING.md     ← This file
```

## Modified Files

```
backend/
├── server.js                    ← Added match routes
├── controllers/
│   ├── lostItemController.js   ← Auto-matching on create
│   └── foundItemController.js  ← Auto-matching on create
```

## How to Test

### 1. Start the Server

```bash
cd backend
npm run dev
```

### 2. Test with Sample Data

**Report a Lost Item:**
```bash
POST http://localhost:5000/api/lostItems
Content-Type: application/json

{
  "itemName": "Black Leather Wallet",
  "category": "Wallet",
  "description": "Black leather wallet with student ID and credit cards",
  "location": "Library 2nd Floor",
  "reportedBy": "John Doe",
  "contactNo": "09123456789",
  "dateLost": "2026-10-29"
}
```

**Report a Found Item:**
```bash
POST http://localhost:5000/api/foundItems
Content-Type: application/json

{
  "itemName": "Leather Wallet",
  "category": "Wallet",
  "description": "Black wallet containing ID cards and bank cards",
  "foundLocation": "University Library Floor 2",
  "reportedBy": "Jane Smith",
  "contactNo": "09198765432",
  "dateFound": "2026-10-29"
}
```

### 3. Check for Matches

```bash
# Get matches for the lost item
GET http://localhost:5000/api/matches/lost/{lostItemId}

# Get matches for the found item
GET http://localhost:5000/api/matches/found/{foundItemId}

# View all matches
GET http://localhost:5000/api/matches
```

### 4. View Console Logs

Watch the server console for automatic matching messages:
```
✅ Found 1 potential match(es) for lost item: Black Leather Wallet
✅ Found 1 potential match(es) for found item: Leather Wallet
```

## Frontend Integration

### Display Match Notification Badge

```javascript
// In your lost items list page
async function checkForMatches(lostItemId) {
  const response = await fetch(`/api/matches/lost/${lostItemId}`);
  const matches = await response.json();
  
  if (matches.length > 0) {
    // Show badge or notification
    document.getElementById('match-badge').textContent = matches.length;
    document.getElementById('match-badge').style.display = 'block';
  }
}
```

### Show Match Details

```html
<!-- Example match card -->
<div class="match-card">
  <div class="match-score">
    <span>Match: 85%</span>
  </div>
  <h3>Potential Match Found!</h3>
  <p class="item-name">Leather Wallet</p>
  <p class="found-location">Found at: University Library Floor 2</p>
  <p class="date">Found on: Oct 29, 2026</p>
  
  <div class="actions">
    <button onclick="viewMatch(matchId)">View Details</button>
    <button onclick="confirmMatch(matchId)" class="btn-confirm">
      Yes, This is Mine
    </button>
    <button onclick="rejectMatch(matchId)" class="btn-reject">
      Not Mine
    </button>
  </div>
</div>
```

### JavaScript Functions

```javascript
// View match details
async function viewMatch(matchId) {
  const response = await fetch(`/api/matches/${matchId}`);
  const match = await response.json();
  // Display full match details in modal
  showMatchModal(match);
}

// Confirm match
async function confirmMatch(matchId) {
  if (confirm('Are you sure this is your item?')) {
    const response = await fetch(`/api/matches/${matchId}/confirm`, {
      method: 'PATCH'
    });
    
    if (response.ok) {
      alert('Match confirmed! Proceed to claim your item.');
      location.reload();
    }
  }
}

// Reject match
async function rejectMatch(matchId) {
  const response = await fetch(`/api/matches/${matchId}/reject`, {
    method: 'PATCH'
  });
  
  if (response.ok) {
    alert('Match rejected');
    location.reload();
  }
}
```

## Testing Scenarios

### Scenario 1: High Match (Should Auto-Match)

**Lost Item:**
- Name: "iPhone 13 Pro"
- Category: "Electronics"
- Description: "Blue iPhone 13 Pro with cracked screen protector"
- Location: "Cafeteria"

**Found Item:**
- Name: "iPhone 13"
- Category: "Electronics"
- Description: "Blue iPhone with damaged screen protector"
- Location: "University Cafeteria"

**Expected:** Match score ~85%, auto-notification sent

### Scenario 2: Low Match (Should NOT Auto-Match)

**Lost Item:**
- Name: "Red Backpack"
- Category: "Bag"
- Description: "Large red backpack with laptop"

**Found Item:**
- Name: "Blue Wallet"
- Category: "Wallet"
- Description: "Small blue leather wallet"

**Expected:** Match score < 70%, no notification

### Scenario 3: Multiple Matches

Create 3 similar found items, then report one lost item. Should match with all 3 and create multiple notifications.

## API Quick Reference

```javascript
// Get all matches (with status filter)
GET /api/matches?status=pending

// Find matches manually
GET /api/matches/find/lost/:lostItemId?threshold=60

// Confirm/Reject
PATCH /api/matches/:matchId/confirm
PATCH /api/matches/:matchId/reject

// Statistics
GET /api/matches/statistics

// Create manual match
POST /api/matches/create
Body: { lostItemId, foundItemId }
```

## Common Issues

### Issue: Matches Not Being Created

**Check:**
1. Server console for errors
2. Items have descriptions
3. Categories are set
4. MongoDB connection is working

### Issue: No Notifications Appearing

**Check:**
1. Notification routes are working: `GET /api/notifications`
2. userId is set in LostItem model
3. Check notification controller logs

### Issue: Low Quality Matches

**Solution:** Adjust threshold in controllers:
```javascript
// In lostItemController.js
matchingService.autoMatchNewLostItem(saved._id, 75) // Increase from 70
```

## Next Steps

1. ✅ Test the API endpoints with Postman
2. ✅ Integrate match notifications in frontend
3. ✅ Add match badges to user dashboard
4. ✅ Create match detail view page
5. ✅ Add email notifications (optional)
6. ✅ Implement admin match management page

## Example: Complete User Flow

```
1. User A reports lost "iPhone 13"
   ↓
2. System saves item & runs auto-match
   ↓
3. Finds match with User B's found "iPhone 13 Pro" (82% match)
   ↓
4. Creates ItemMatch record
   ↓
5. Sends notification to User A: "Potential match found! 82%"
   ↓
6. Sends notification to User B: "Your found item may match"
   ↓
7. User A views match details
   ↓
8. User A confirms: "Yes, this is mine"
   ↓
9. System updates statuses & creates claim record
   ↓
10. Both users can coordinate item retrieval
```

## Performance Notes

- Matching runs **asynchronously** (non-blocking)
- Won't slow down item creation requests
- Handles multiple matches efficiently
- Suitable for databases with thousands of items

## Need Help?

- Full documentation: `docs/MATCHING_SYSTEM.md`
- Check server logs for detailed error messages
- Test with sample data first before using real data
- Review match statistics to monitor system health

---

**Quick Test Command:**
```bash
# Get match statistics to verify system is working
curl http://localhost:5000/api/matches/statistics
```

If you see statistics, the system is working! 🎉
