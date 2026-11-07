const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const ItemMatch = require('../models/ItemMatch');
const Notification = require('../models/Notification');

/**
 * Text Similarity Matching Service
 * Uses multiple algorithms to find potential matches between lost and found items
 */

class MatchingService {

  /**
   * Calculate Levenshtein distance between two strings
   * Measures the minimum number of edits needed to transform one string into another
   */
  levenshteinDistance(str1, str2) {
    str1 = str1.toLowerCase();
    str2 = str2.toLowerCase();

    const matrix = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Calculate similarity percentage between two strings
   */
  calculateStringSimilarity(str1, str2) {
    if (!str1 || !str2) return 0;

    const distance = this.levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);

    if (maxLength === 0) return 100;

    return ((maxLength - distance) / maxLength) * 100;
  }

  /**
   * Extract keywords from text (simple tokenization)
   */
  extractKeywords(text) {
    if (!text) return [];

    // Common words to ignore
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
                       'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during',
                       'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had', 'do',
                       'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might'];

    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.includes(word));
  }

  /**
   * Calculate keyword overlap between two texts
   */
  calculateKeywordSimilarity(text1, text2) {
    const keywords1 = this.extractKeywords(text1);
    const keywords2 = this.extractKeywords(text2);

    if (keywords1.length === 0 || keywords2.length === 0) return 0;

    const commonKeywords = keywords1.filter(word => keywords2.includes(word));
    const totalUniqueKeywords = new Set([...keywords1, ...keywords2]).size;

    return (commonKeywords.length / totalUniqueKeywords) * 100;
  }

  /**
   * Calculate date proximity score
   */
  calculateDateSimilarity(date1, date2) {
    if (!date1 || !date2) return 50; // Neutral score if dates missing

    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffDays = Math.abs((d1 - d2) / (1000 * 60 * 60 * 24));

    // Perfect match if same day, decreasing score over time
    if (diffDays === 0) return 100;
    if (diffDays <= 1) return 90;
    if (diffDays <= 3) return 75;
    if (diffDays <= 7) return 60;
    if (diffDays <= 14) return 40;
    if (diffDays <= 30) return 20;
    return 0;
  }

  /**
   * Calculate location similarity
   */
  calculateLocationSimilarity(loc1, loc2) {
    if (!loc1 || !loc2) return 0;

    const similarity = this.calculateStringSimilarity(loc1, loc2);

    // Also check for keyword matches (e.g., "library" in both)
    const keywordSimilarity = this.calculateKeywordSimilarity(loc1, loc2);

    return Math.max(similarity, keywordSimilarity);
  }

  /**
   * Main matching algorithm - calculates overall match score
   */
  calculateMatchScore(lostItem, foundItem) {
    const scores = {
      itemName: 0,
      category: 0,
      description: 0,
      location: 0,
      date: 0,
      overall: 0
    };

    // 1. Item Name Similarity (30% weight)
    scores.itemName = this.calculateStringSimilarity(
      lostItem.itemName || '',
      foundItem.itemName || ''
    );

    // 2. Category Match (15% weight)
    if (lostItem.category && foundItem.category) {
      scores.category = lostItem.category.toLowerCase() === foundItem.category.toLowerCase() ? 100 : 0;
    }

    // 3. Description Similarity (35% weight) - Most important
    const descKeywordScore = this.calculateKeywordSimilarity(
      lostItem.description || '',
      foundItem.description || ''
    );

    const descStringScore = this.calculateStringSimilarity(
      lostItem.description || '',
      foundItem.description || ''
    );

    scores.description = Math.max(descKeywordScore, descStringScore);

    // 4. Location Similarity (10% weight)
    scores.location = this.calculateLocationSimilarity(
      lostItem.location || '',
      foundItem.foundLocation || ''
    );

    // 5. Date Proximity (10% weight)
    scores.date = this.calculateDateSimilarity(
      lostItem.dateLost || lostItem.createdAt,
      foundItem.dateFound || foundItem.createdAt
    );

    // Calculate weighted overall score
    scores.overall = (
      scores.itemName * 0.30 +
      scores.category * 0.15 +
      scores.description * 0.35 +
      scores.location * 0.10 +
      scores.date * 0.10
    );

    return scores;
  }

  /**
   * Find potential matches for a lost item
   */
  async findMatchesForLostItem(lostItemId, threshold = 60) {
    const lostItem = await LostItem.findById(lostItemId);
    if (!lostItem) throw new Error('Lost item not found');

    // Get all unclaimed found items
    const foundItems = await FoundItem.find({ status: 'unclaimed' });

    const potentialMatches = [];

    for (const foundItem of foundItems) {
      const scores = this.calculateMatchScore(lostItem, foundItem);

      if (scores.overall >= threshold) {
        potentialMatches.push({
          foundItem,
          matchScore: Math.round(scores.overall),
          scoreBreakdown: {
            itemName: Math.round(scores.itemName),
            category: Math.round(scores.category),
            description: Math.round(scores.description),
            location: Math.round(scores.location),
            date: Math.round(scores.date)
          }
        });
      }
    }

    // Sort by match score (highest first)
    potentialMatches.sort((a, b) => b.matchScore - a.matchScore);

    return potentialMatches;
  }

  /**
   * Find potential matches for a found item
   */
  async findMatchesForFoundItem(foundItemId, threshold = 60) {
    const foundItem = await FoundItem.findById(foundItemId);
    if (!foundItem) throw new Error('Found item not found');

    // Get all lost items that are still lost
    const lostItems = await LostItem.find({ status: 'lost' });

    const potentialMatches = [];

    for (const lostItem of lostItems) {
      const scores = this.calculateMatchScore(lostItem, foundItem);

      if (scores.overall >= threshold) {
        potentialMatches.push({
          lostItem,
          matchScore: Math.round(scores.overall),
          scoreBreakdown: {
            itemName: Math.round(scores.itemName),
            category: Math.round(scores.category),
            description: Math.round(scores.description),
            location: Math.round(scores.location),
            date: Math.round(scores.date)
          }
        });
      }
    }

    // Sort by match score (highest first)
    potentialMatches.sort((a, b) => b.matchScore - a.matchScore);

    return potentialMatches;
  }

  /**
   * Create match records and send notifications
   */
  async createMatchAndNotify(lostItemId, foundItemId, matchScore) {
    try {
      // Check if match already exists
      const existingMatch = await ItemMatch.findOne({
        lostItemId,
        foundItemId
      });

      if (existingMatch) {
        return { success: false, message: 'Match already exists' };
      }

      // Create new match record
      const newMatch = new ItemMatch({
        lostItemId,
        foundItemId,
        matchScore,
        scoreBreakdown,
        matchStatus: 'pending'
      });

      await newMatch.save();

      // Get item details for notifications
      const lostItem = await LostItem.findById(lostItemId);
      const foundItem = await FoundItem.findById(foundItemId);

      // Send notification to lost item reporter
      if (lostItem.userId) {
        await Notification.create({
          userId: lostItem.userId,
          message: `Potential match found for your lost item: ${lostItem.itemName}. Match confidence: ${matchScore}%`,
          type: 'lost',
          relatedId: newMatch._id
        });
      }

      // Send notification to found item reporter (if they have a userId)
      // Note: Your current FoundItem model doesn't have userId, you might want to add it
      const foundItemReporterMessage = `Your found item "${foundItem.itemName}" may match a lost item report. Match confidence: ${matchScore}%`;

      await Notification.create({
        message: foundItemReporterMessage,
        type: 'found',
        relatedId: newMatch._id
      });

      return {
        success: true,
        match: newMatch,
        message: 'Match created and notifications sent'
      };

    } catch (error) {
      console.error('Error creating match and notification:', error);
      throw error;
    }
  }

  /**
   * Auto-match system - runs when new items are created
   */
  async autoMatchNewLostItem(lostItemId) {
    const matches = await this.findMatchesForLostItem(lostItemId, 70); // Higher threshold for auto-matching

    const notifications = [];

    for (const match of matches) {
      const result = await this.createMatchAndNotify(
        lostItemId,
        match.foundItem._id,
        match.matchScore,
        match.scoreBreakdown
      );

      if (result.success) {
        notifications.push(result);
      }
    }

    return notifications;
  }

  /**
   * Auto-match system - runs when new found items are created
   */
  async autoMatchNewFoundItem(foundItemId) {
    const matches = await this.findMatchesForFoundItem(foundItemId, 70); // Higher threshold for auto-matching

    const notifications = [];

    for (const match of matches) {
      const result = await this.createMatchAndNotify(
        match.lostItem._id,
        foundItemId,
        match.matchScore,
        match.scoreBreakdown
      );

      if (result.success) {
        notifications.push(result);
      }
    }

    return notifications;
  }

  /**
   * Get all matches for a specific lost or found item
   */
  async getMatchesForItem(itemId, itemType = 'lost') {
    const query = itemType === 'lost'
      ? { lostItemId: itemId }
      : { foundItemId: itemId };

    const matches = await ItemMatch.find(query)
      .populate('lostItemId')
      .populate('foundItemId')
      .sort({ matchScore: -1 });

    return matches;
  }
}

module.exports = new MatchingService();
