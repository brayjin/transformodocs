import express from 'express';
import { db } from '../config/firebase.js';
import { authenticateUser, requireAdmin, auditLog } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(authenticateUser);
router.use(requireAdmin);

/**
 * GET /api/admin/stats
 * Get system-wide statistics
 */
router.get('/stats', async (req, res) => {
  try {
    // Get user count
    const usersSnapshot = await db.collection('users').count().get();
    const userCount = usersSnapshot.data().count;

    // Get document count
    const documentsSnapshot = await db.collection('documents').count().get();
    const documentCount = documentsSnapshot.data().count;

    // Get processing statistics
    const processingStats = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0
    };

    const statusSnapshot = await db.collection('documents').get();
    statusSnapshot.forEach(doc => {
      const status = doc.data().status;
      if (processingStats.hasOwnProperty(status)) {
        processingStats[status]++;
      }
    });

    // Get recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentDocsSnapshot = await db.collection('documents')
      .where('createdAt', '>=', sevenDaysAgo.toISOString())
      .count()
      .get();
    
    const recentDocumentCount = recentDocsSnapshot.data().count;

    res.json({
      success: true,
      stats: {
        users: {
          total: userCount
        },
        documents: {
          total: documentCount,
          recent: recentDocumentCount,
          byStatus: processingStats
        }
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

/**
 * GET /api/admin/users
 * Get all users
 */
router.get('/users', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const snapshot = await db.collection('users')
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit))
      .get();

    const users = [];
    snapshot.forEach(doc => {
      users.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users',
      message: error.message
    });
  }
});

/**
 * PATCH /api/admin/users/:id/role
 * Update user role
 */
router.patch('/users/:id/role', auditLog('update_user_role'), async (req, res) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role',
        message: 'Role must be either "user" or "admin"'
      });
    }

    const userRef = db.collection('users').doc(req.params.id);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    await userRef.update({
      role: role,
      updatedAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'User role updated successfully'
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user role',
      message: error.message
    });
  }
});

/**
 * GET /api/admin/documents
 * Get all documents (admin view)
 */
router.get('/documents', async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;

    let query = db.collection('documents')
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit));

    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query.get();
    const documents = [];

    snapshot.forEach(doc => {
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
 * GET /api/admin/audit-logs
 * Get audit logs
 */
router.get('/audit-logs', async (req, res) => {
  try {
    const { limit = 100, userId } = req.query;

    let query = db.collection('audit_logs')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit));

    if (userId) {
      query = query.where('userId', '==', userId);
    }

    const snapshot = await query.get();
    const logs = [];

    snapshot.forEach(doc => {
      logs.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch audit logs',
      message: error.message
    });
  }
});

export default router;
