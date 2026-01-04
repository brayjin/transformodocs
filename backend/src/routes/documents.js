import express from 'express';
import { db } from '../config/firebase.js';
import { authenticateUser, auditLog } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/documents
 * Get all documents for the authenticated user
 */
router.get('/', authenticateUser, async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    
    let query = db.collection('documents')
      .where('userId', '==', req.user.uid)
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit));

    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query.get();
    const documents = [];

    snapshot.forEach((doc) => {
      documents.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      count: documents.length,
      documents
    });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch documents',
      message: error.message
    });
  }
});

/**
 * GET /api/documents/:id
 * Get a specific document by ID
 */
router.get('/:id', authenticateUser, async (req, res) => {
  try {
    const docRef = db.collection('documents').doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const data = doc.data();

    // Check if user owns the document
    if (data.userId !== req.user.uid) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      document: {
        id: doc.id,
        ...data
      }
    });
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch document',
      message: error.message
    });
  }
});

/**
 * GET /api/documents/:id/extracted-text
 * Get extracted text for a document
 */
router.get('/:id/extracted-text', authenticateUser, async (req, res) => {
  try {
    // First, verify document ownership
    const docRef = db.collection('documents').doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    if (doc.data().userId !== req.user.uid) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Get extracted text
    const extractedTextSnapshot = await db.collection('extracted_text')
      .where('documentId', '==', req.params.id)
      .limit(1)
      .get();

    if (extractedTextSnapshot.empty) {
      return res.status(404).json({
        success: false,
        error: 'Extracted text not found',
        message: 'Document may not have been processed yet'
      });
    }

    const extractedText = extractedTextSnapshot.docs[0].data();

    res.json({
      success: true,
      extractedText: {
        id: extractedTextSnapshot.docs[0].id,
        ...extractedText
      }
    });
  } catch (error) {
    console.error('Error fetching extracted text:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch extracted text',
      message: error.message
    });
  }
});

/**
 * DELETE /api/documents/:id
 * Delete a document
 */
router.delete('/:id', authenticateUser, auditLog('delete_document'), async (req, res) => {
  try {
    const docRef = db.collection('documents').doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const data = doc.data();

    // Check if user owns the document
    if (data.userId !== req.user.uid) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Delete from Firestore
    await docRef.delete();

    // Note: Storage deletion is handled by Storage rules and Cloud Functions

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete document',
      message: error.message
    });
  }
});

/**
 * PATCH /api/documents/:id
 * Update document metadata
 */
router.patch('/:id', authenticateUser, async (req, res) => {
  try {
    const docRef = db.collection('documents').doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const data = doc.data();

    // Check if user owns the document
    if (data.userId !== req.user.uid) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Only allow updating certain fields
    const allowedUpdates = ['fileName', 'tags', 'notes'];
    const updates = {};

    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    updates.updatedAt = new Date().toISOString();

    await docRef.update(updates);

    res.json({
      success: true,
      message: 'Document updated successfully',
      updates
    });
  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update document',
      message: error.message
    });
  }
});

export default router;
