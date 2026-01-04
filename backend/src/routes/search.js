import express from 'express';
import { db } from '../config/firebase.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/search
 * Full-text search across extracted text
 */
router.post('/', authenticateUser, async (req, res) => {
  try {
    const { query, limit = 20 } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    // Get all documents for the user
    const documentsSnapshot = await db.collection('documents')
      .where('userId', '==', req.user.uid)
      .get();

    const documentIds = [];
    documentsSnapshot.forEach(doc => {
      documentIds.push(doc.id);
    });

    if (documentIds.length === 0) {
      return res.json({
        success: true,
        count: 0,
        results: []
      });
    }

    // Search in extracted_text collection
    // Note: For production, consider using Algolia or Elasticsearch for better search
    const extractedTextSnapshot = await db.collection('extracted_text')
      .where('documentId', 'in', documentIds.slice(0, 10)) // Firestore 'in' limit is 10
      .get();

    const results = [];
    const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 0);

    extractedTextSnapshot.forEach(doc => {
      const data = doc.data();
      const text = (data.text || '').toLowerCase();
      
      // Simple text matching
      const matches = searchTerms.filter(term => text.includes(term));
      
      if (matches.length > 0) {
        // Calculate relevance score
        const score = matches.length / searchTerms.length;
        
        // Find context snippet
        const firstMatchIndex = text.indexOf(matches[0]);
        const snippetStart = Math.max(0, firstMatchIndex - 50);
        const snippetEnd = Math.min(text.length, firstMatchIndex + 150);
        const snippet = data.text.substring(snippetStart, snippetEnd);

        results.push({
          documentId: data.documentId,
          extractedTextId: doc.id,
          score: score,
          snippet: snippetStart > 0 ? '...' + snippet : snippet,
          matchedTerms: matches,
          metadata: data.metadata
        });
      }
    });

    // Sort by relevance score
    results.sort((a, b) => b.score - a.score);

    // Limit results
    const limitedResults = results.slice(0, parseInt(limit));

    // Fetch document details for results
    const enrichedResults = await Promise.all(
      limitedResults.map(async (result) => {
        const docSnapshot = await db.collection('documents')
          .doc(result.documentId)
          .get();
        
        return {
          ...result,
          document: docSnapshot.exists ? {
            id: docSnapshot.id,
            ...docSnapshot.data()
          } : null
        };
      })
    );

    res.json({
      success: true,
      count: enrichedResults.length,
      query: query,
      results: enrichedResults
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

/**
 * GET /api/search/suggestions
 * Get search suggestions based on document content
 */
router.get('/suggestions', authenticateUser, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        suggestions: []
      });
    }

    // Get user's documents
    const documentsSnapshot = await db.collection('documents')
      .where('userId', '==', req.user.uid)
      .limit(50)
      .get();

    const suggestions = new Set();

    documentsSnapshot.forEach(doc => {
      const data = doc.data();
      const fileName = data.fileName || '';
      
      if (fileName.toLowerCase().includes(q.toLowerCase())) {
        suggestions.add(fileName);
      }
    });

    res.json({
      success: true,
      suggestions: Array.from(suggestions).slice(0, 10)
    });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get suggestions',
      message: error.message
    });
  }
});

export default router;
