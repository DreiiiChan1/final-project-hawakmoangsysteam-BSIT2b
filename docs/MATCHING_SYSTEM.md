# Intelligent Item Matching System Documentation

## Overview

The Campus Lost & Found Management System now includes an **intelligent matching algorithm** that automatically detects potential matches between lost and found items. When a match is found, both users are automatically notified.

## How It Works

### Matching Algorithm

The system uses a multi-factor text-based similarity algorithm that analyzes:

1. **Item Name Similarity (30% weight)**
   - Compares item names using Levenshtein distance
   - Example: "iPhone 13" matches closely with "iphone 13 pro"

2. **Category Match (15% weight)**
   - Exact match between categories
   - Example: "Electronics" = "Electronics" → 100% match

3. **Description Similarity (35% weight)** - Most Important
   - Keyword extraction and comparison
   - Removes common stop words
   - Example: "black leather wallet with student ID" matches "leather wallet, black color, contains ID card"

4. **Location Similarity (10% weight)**
   - Compares where item was lost vs. found
   - Example: "Library 2nd Floor" matches "University Library Floor 2"

5. **Date Proximity (10% weight)**
   - Items lost/found on same day → 100%
   - Within 1 day → 90%
   - Within 3 days → 75%
   - Score decreases over time

### Match Score Calculation

- **Overall Score**: Weighted average of all factors
- **Threshold**: 70% for automatic matching (configurable)
- **Match Confidence**: 
  - 90-100% = Very High
  - 80-89% = High
  - 70-79% = Good
  - 60-69% = Moderate
  - Below 60% = Not shown automatically

## Automatic Matching Flow

```
User Reports Lost Item
        ↓
System Saves to Database
        ↓
Auto-Matching Service Runs
        ↓
Compares with All Unclaimed Found Items
        ↓
Finds Matches Above 70% Threshold
        ↓
Creates ItemMatch Records
        ↓
Sends Notifications to Both Users
        ↓
Users Review Match & Confirm/Reject
```

## API Endpoints

### 1. Get All Matches (Admin)
```http
GET /api/matches
GET /api/matches?status=pending
GET /api/matches?status=confirmed
GET /api/matches?status=rejected
```

**Response:**
```json
[
  {
    "_id": "match_id",
    "lostItemId": { /* full lost item object */ },
    "foundItemId": { /* full found item object */ },
    "matchScore": 85,
    "matchStatus": "pending",
    "matchedAt": "2026-10-30T08:40:13.179Z"
  }
]
```

### 2. Get Matches for Specific Lost Item
```http
GET /api/matches/lost/:lostItemId
```

**Example:**
```bash
GET /api/matches/lost/6720a1b2c3d4e5f6g7h8i9j0
```

### 3. Get Matches for Specific Found Item
```http
GET /api/matches/found/:foundItemId
```

### 4. Find Potential Matches (Manual Trigger)
```http
GET /api/matches/find/lost/:lostItemId?threshold=60
GET /api/matches/find/found/:foundItemId?threshold=60
```

**Response:**
```json
{
  "success": true,
  "count": 2,
  "matches": [
    {
      "foundItem": { /* item details */ },
      "matchScore": 85,
      "scoreBreakdown": {
        "itemName": 80,
        "category": 100,
        "description": 85,
        "location": 75,
        "date": 90
      }
    }
  ]
}
```

### 5. Confirm a Match
```http
PATCH /api/matches/:matchId/confirm
```

**Effect:**
- Sets match status to "confirmed"
- Updates lost item status to "found"
- Updates found item status to "claimed"

### 6. Reject a Match
```http
PATCH /api/matches/:matchId/reject
```

### 7. Create Manual Match
```http
POST /api/matches/create
Content-Type: application/json

{
  "lostItemId": "6720a1b2c3d4e5f6g7h8i9j0",
  "foundItemId": "6720b2c3d4e5f6g7h8i9j0k1"
}
```

### 8. Get Match Statistics
```http
GET /api/matches/statistics
```

**Response:**
```json
{
  "totalMatches": 45,
  "pendingMatches": 12,
  "confirmedMatches": 28,
  "rejectedMatches": 5,
  "averageMatchScore": 78.5
}
```

### 9. Delete a Match
```http
DELETE /api/matches/:matchId
```

## Integration Examples

### Frontend: Displaying Matches for a Lost Item

```javascript
// Fetch matches when user views their lost item
async function loadMatchesForLostItem(lostItemId) {
  try {
    const response = await fetch(`/api/matches/lost/${lostItemId}`);
    const matches = await response.json();

    if (matches.length > 0) {
      displayMatchNotification(matches);
    }
  } catch (error) {
    console.error('Error loading matches:', error);
  }
}

function displayMatchNotification(matches) {
  const highestMatch = matches[0];
  const confidence = highestMatch.matchScore >= 85 ? 'High' : 'Good';
  
  alert(`Potential match found! Confidence: ${confidence} (${highestMatch.matchScore}%)`);
}
```

### Frontend: Confirming a Match

```javascript
async function confirmMatch(matchId) {
  try {
    const response = await fetch(`/api/matches/${matchId}/confirm`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' }
    });

    const result = await response.json();
    
    if (result.success) {
      alert('Match confirmed! You can now proceed to claim your item.');
      // Redirect to claim process
      window.location.href = `/claim/${result.match._id}`;
    }
  } catch (error) {
    console.error('Error confirming match:', error);
  }
}
```

### Backend: Testing the Matching Service

```javascript
// Test the matching algorithm
const matchingService = require('./services/matchingService');

// Find matches for a specific lost item
const matches = await matchingService.findMatchesForLostItem('lostItemId', 60);

console.log(`Found ${matches.length} potential matches`);
matches.forEach(match => {
  console.log(`Match Score: ${match.matchScore}%`);
  console.log(`Item: ${match.foundItem.itemName}`);
  console.log(`Breakdown:`, match.scoreBreakdown);
});
```

## Notification System Integration

When a match is found, the system automatically creates notifications:

```javascript
// Notification for lost item owner
{
  userId: lostItem.userId,
  message: "Potential match found for your lost item: iPhone 13. Match confidence: 85%",
  type: "lost",
  relatedId: matchId
}

// Notification for found item reporter
{
  message: "Your found item 'iPhone 13' may match a lost item report. Match confidence: 85%",
  type: "found",
  relatedId: matchId
}
```

## Configuration

### Adjusting Match Threshold

In `lostItemController.js` and `foundItemController.js`:

```javascript
// Change threshold (default: 70)
matchingService.autoMatchNewLostItem(saved._id, 75) // Higher = stricter matching
```

### Modifying Score Weights

In `matchingService.js`, adjust the weights:

```javascript
scores.overall = (
  scores.itemName * 0.30 +      // Item name importance
  scores.category * 0.15 +      // Category importance
  scores.description * 0.35 +   // Description importance (highest)
  scores.location * 0.10 +      // Location importance
  scores.date * 0.10            // Date importance
);
```

## Database Models

### ItemMatch Schema
```javascript
{
  lostItemId: ObjectId (ref: 'LostItem'),
  foundItemId: ObjectId (ref: 'FoundItem'),
  matchScore: Number (0-100),
  matchStatus: String (pending/confirmed/rejected),
  matchedAt: Date
}
```

## Best Practices

### For Users

1. **Be Descriptive**: Include detailed descriptions (color, brand, unique features)
2. **Accurate Categories**: Choose the correct category
3. **Precise Location**: Specify exact location where lost/found
4. **Timely Reporting**: Report as soon as possible for better date matching

### For Administrators

1. **Monitor Match Quality**: Check match statistics regularly
2. **Adjust Threshold**: If too many false positives, increase threshold
3. **Review Rejected Matches**: Learn from patterns to improve algorithm
4. **Clean Old Matches**: Remove outdated pending matches periodically

## Troubleshooting

### Issue: Too Many False Matches

**Solution:** Increase the matching threshold
```javascript
matchingService.findMatchesForLostItem(itemId, 80); // Stricter
```

### Issue: Missing Obvious Matches

**Solution:** 
1. Check if items have proper descriptions
2. Lower the threshold temporarily
3. Verify categories match exactly

### Issue: Notifications Not Sending

**Solution:**
1. Verify Notification model is working
2. Check if userId is properly set in LostItem
3. Review console logs for errors

## Future Enhancements

Possible improvements for future versions:

1. **Image Matching**: Use computer vision to compare item images
2. **Color Detection**: Extract dominant colors from images
3. **Brand Recognition**: Detect brand names in text/images
4. **Location Clustering**: Group nearby locations intelligently
5. **Machine Learning**: Train model on confirmed matches
6. **Email Notifications**: Send email alerts for high-confidence matches
7. **SMS Alerts**: Text message notifications for urgent matches
8. **Match Feedback**: Allow users to rate match quality

## Testing Checklist

- [ ] Lost item reported → auto-matches with found items
- [ ] Found item reported → auto-matches with lost items
- [ ] Both users receive notifications
- [ ] Match score calculated correctly
- [ ] Can confirm match
- [ ] Can reject match
- [ ] Items status updated on confirmation
- [ ] Statistics endpoint working
- [ ] Manual matching works
- [ ] No duplicate matches created

## Support

For issues or questions about the matching system:
- Review server logs for matching errors
- Check match statistics for system health
- Test with sample data first
- Verify database connections

---

**Last Updated**: October 30, 2026  
**Version**: 1.0.0  
**System**: Campus Lost & Found Management System
