# TransformoDocs - Visual Quick Reference

## 🎨 Feature Matrix

| Feature | Status | Technology | Location |
|---------|--------|------------|----------|
| **Authentication** | ✅ Complete | Firebase Auth | `frontend/src/components/Login.jsx` |
| **User Registration** | ✅ Complete | Firebase Auth | `frontend/src/components/Signup.jsx` |
| **Document Upload** | ✅ Complete | React + Storage | `frontend/src/components/DocumentUpload.jsx` |
| **Document List** | ✅ Complete | React + Firestore | `frontend/src/components/DocumentList.jsx` |
| **Document Search** | ✅ Complete | Express API | `backend/src/routes/search.js` |
| **Admin Dashboard** | ✅ Complete | React + API | `frontend/src/pages/Dashboard.jsx` |
| **OCR Processing** | ✅ Complete | Vision API | `functions/src/index.ts` |
| **Text Extraction** | ✅ Complete | pdf-parse, mammoth | `functions/src/index.ts` |
| **Security Rules** | ✅ Complete | Firestore | `firestore.rules` |
| **Storage Rules** | ✅ Complete | Cloud Storage | `storage.rules` |
| **API Endpoints** | ✅ Complete | Express | `backend/src/routes/` |
| **Audit Logging** | ✅ Complete | Firestore | `backend/src/middleware/auth.js` |

---

## 📊 Component Dependency Map

```
App.jsx
 ├─ AuthContext.jsx
 │   └─ firebase.js
 ├─ Router
 │   ├─ Login.jsx
 │   │   └─ AuthContext
 │   ├─ Signup.jsx
 │   │   └─ AuthContext
 │   └─ Dashboard.jsx (Protected)
 │       ├─ DocumentUpload.jsx
 │       │   ├─ AuthContext
 │       │   ├─ Firebase Storage
 │       │   └─ Firestore
 │       └─ DocumentList.jsx
 │           ├─ AuthContext
 │           └─ Firestore (realtime)
 └─ PrivateRoute.jsx
     └─ AuthContext
```

---

## 🔄 API Endpoint Map

```
Backend Server (Express)
├─ /health
│   └─ GET - Health check (public)
│
├─ /api/documents
│   ├─ GET - List user documents
│   ├─ GET /:id - Get document details
│   ├─ GET /:id/extracted-text - Get processed text
│   ├─ DELETE /:id - Delete document
│   └─ PATCH /:id - Update metadata
│
├─ /api/search
│   ├─ POST / - Full-text search
│   └─ GET /suggestions - Search suggestions
│
└─ /api/admin (Admin only)
    ├─ GET /stats - System statistics
    ├─ GET /users - List all users
    ├─ PATCH /users/:id/role - Update role
    ├─ GET /documents - List all documents
    └─ GET /audit-logs - View logs

All require: Authorization: Bearer <token>
```

---

## 💾 Database Collections

```
Firestore Database
├─ users/
│   └─ {userId}
│       ├─ email: string
│       ├─ displayName: string
│       ├─ role: "user" | "admin"
│       ├─ createdAt: timestamp
│       └─ updatedAt: timestamp
│
├─ documents/
│   └─ {documentId}
│       ├─ userId: string
│       ├─ fileName: string
│       ├─ fileType: string
│       ├─ fileSize: number
│       ├─ status: "pending" | "processing" | "completed" | "failed"
│       ├─ isMachineReadable: boolean
│       ├─ storagePath: string
│       ├─ downloadURL: string
│       ├─ processing: object
│       ├─ createdAt: timestamp
│       └─ updatedAt: timestamp
│
├─ extracted_text/
│   └─ {textId}
│       ├─ documentId: string
│       ├─ userId: string
│       ├─ text: string
│       ├─ structuredData: object
│       ├─ metadata: object
│       └─ createdAt: timestamp
│
└─ audit_logs/
    └─ {logId}
        ├─ userId: string
        ├─ action: string
        ├─ timestamp: timestamp
        └─ metadata: object
```

---

## 📁 Storage Structure

```
Cloud Storage Bucket
├─ documents/
│   └─ {userId}/
│       └─ {timestamp}/
│           └─ {fileName}  (original uploads)
│
├─ processed/
│   └─ {userId}/
│       └─ {timestamp}/
│           └─ processed_{fileName}.json  (processed outputs)
│
└─ temp/
    └─ {userId}/
        └─ {fileName}  (temporary files, auto-delete 24h)
```

---

## 🔐 Security Rule Flow

```
User Request
    ↓
┌─────────────────────┐
│ Firebase Auth Check │
└──────────┬──────────┘
           │
     ┌─────┴─────┐
     │ Has Token? │
     └─────┬─────┘
           │
     ┌─────┴─────┐
     │ Valid?     │
     └─────┬─────┘
           │
┌──────────┴──────────┐
│  Role Check         │
│  (from Firestore)   │
└──────────┬──────────┘
           │
     ┌─────┴──────┐
     │ user/admin? │
     └─────┬──────┘
           │
┌──────────┴───────────┐
│  Resource Check      │
│  (ownership/access)  │
└──────────┬───────────┘
           │
     ┌─────┴──────┐
     │  Allowed?  │
     └─────┬──────┘
           │
   ┌───────┴────────┐
   │ Grant Access   │
   │ or Deny (403)  │
   └────────────────┘
```

---

## ⚡ Processing States

```
Document Lifecycle

UPLOAD
  │
  ├─ Validation Pass → PENDING
  │                        │
  └─ Validation Fail → REJECTED
                             │
                      PROCESSING
                             │
                  ┌──────────┴──────────┐
                  │                     │
               SUCCESS               FAILURE
                  │                     │
              COMPLETED              FAILED
                  │                     │
            [Can Download]      [Error Message]
```

---

## 🎯 User Journey Maps

### New User Journey

```
1. Visit App
   ↓
2. Click "Sign Up"
   ↓
3. Fill Registration Form
   ↓
4. Create Account (Firebase)
   ↓
5. Auto-Login
   ↓
6. Redirect to Dashboard
   ↓
7. See Upload Interface
   ↓
8. Upload First Document
   ↓
9. Watch Processing Status
   ↓
10. View Processed Document
```

### Document Upload Journey

```
1. Click "Upload" Tab
   ↓
2. Select File (drag/drop or click)
   ↓
3. Validate File (type, size)
   ↓
4. Upload to Storage
   ↓
5. Create Firestore Record
   ↓
6. Cloud Function Triggered
   ↓
7. Processing (extract/OCR)
   ↓
8. Results Saved
   ↓
9. Status Updated to "Completed"
   ↓
10. User Notified (real-time update)
```

### Search Journey

```
1. Type Search Query
   ↓
2. API Request Sent
   ↓
3. Backend Searches extracted_text
   ↓
4. Calculate Relevance Scores
   ↓
5. Return Ranked Results
   ↓
6. Display with Snippets
   ↓
7. Click Result
   ↓
8. View Document Details
```

---

## 🔧 Configuration Matrix

| Component | Config File | Environment Variables | Notes |
|-----------|-------------|----------------------|-------|
| **Frontend** | `vite.config.js` | `frontend/.env` | Firebase config, API URL |
| **Backend** | - | `backend/.env` | Service account, CORS |
| **Functions** | `tsconfig.json` | `functions/.env` | Auto-configured by Firebase |
| **Firebase** | `firebase.json` | - | Project-wide settings |
| **Firestore** | `firestore.rules` | - | Security rules |
| **Storage** | `storage.rules` | - | Security rules |

---

## 📈 Performance Benchmarks

| Operation | Expected Time | Notes |
|-----------|--------------|-------|
| **User Login** | < 1 second | Firebase Auth |
| **File Upload** | 1-5 seconds | Depends on file size |
| **PDF Text Extract** | 2-10 seconds | Native PDF |
| **OCR Processing** | 10-60 seconds | Vision API, depends on size |
| **Document Search** | < 500ms | Firestore query |
| **Page Load** | < 2 seconds | With CDN |
| **API Response** | < 200ms | Most endpoints |

---

## 🌍 Deployment Environments

| Environment | Frontend | Backend | Functions | Database |
|-------------|----------|---------|-----------|----------|
| **Development** | localhost:3000 | localhost:5000 | Emulator | Firestore (test mode) |
| **Staging** | Firebase Hosting | Cloud Run | Firebase | Firestore (staging) |
| **Production** | Firebase Hosting | Cloud Run | Firebase | Firestore (prod) |

---

## 📊 Cost Estimation (Firebase Free Tier)

| Service | Free Tier | Typical Usage | Notes |
|---------|-----------|---------------|-------|
| **Authentication** | Unlimited | All users | Always free |
| **Firestore Reads** | 50K/day | High | Monitor usage |
| **Firestore Writes** | 20K/day | Medium | Auto-scales |
| **Storage** | 5GB | Varies | Delete old files |
| **Functions** | 2M invocations | Per upload | Watch limits |
| **Vision API** | 1K/month | Per OCR | Requires billing |

**Recommendation**: Monitor usage in Firebase Console → Usage and Billing

---

## 🚨 Common Error Codes

| Code | Message | Cause | Solution |
|------|---------|-------|----------|
| **401** | Unauthorized | Missing/invalid token | Re-authenticate |
| **403** | Forbidden | Insufficient permissions | Check role |
| **404** | Not Found | Invalid document ID | Verify ID |
| **429** | Too Many Requests | Rate limit exceeded | Wait 15 min |
| **500** | Internal Error | Server/function error | Check logs |

---

## 🎨 Status Color Coding

```
Document Status Colors:

🟡 PENDING     - Yellow  - Waiting to process
🔵 PROCESSING  - Blue    - Currently processing
🟢 COMPLETED   - Green   - Successfully processed
🔴 FAILED      - Red     - Processing error

Machine Readable Status:

✅ TRUE  - Green  - Machine-readable (native text)
⚠️  FALSE - Orange - Requires OCR (scanned)
```

---

## 📱 Responsive Breakpoints

```css
/* Mobile First Design */

/* Mobile (< 768px) */
- Single column layout
- Stacked navigation
- Full-width cards

/* Tablet (768px - 1024px) */
- Two column grid
- Sidebar navigation
- Responsive cards

/* Desktop (> 1024px) */
- Multi-column grid
- Fixed sidebar
- Optimized layout
```

---

## 🔄 Update Frequency

| Data | Update Method | Frequency |
|------|--------------|-----------|
| **Document List** | Real-time (onSnapshot) | Instant |
| **User Profile** | On auth state change | On login |
| **Search Results** | On-demand (API call) | Per search |
| **Statistics** | On-demand (API call) | On page load |
| **Audit Logs** | Append-only | On action |

---

## 🎯 Testing Checklist

### ✅ Functional Tests

- [ ] User can sign up
- [ ] User can login
- [ ] User can upload PDF
- [ ] User can upload Word doc
- [ ] User can upload image
- [ ] Document processes correctly
- [ ] User can view documents
- [ ] User can search documents
- [ ] User can download documents
- [ ] User can delete documents
- [ ] Admin can view stats
- [ ] Admin can manage users
- [ ] Admin can view logs

### ✅ Security Tests

- [ ] Unauthenticated requests blocked
- [ ] Users can't access other's documents
- [ ] Non-admins can't access admin API
- [ ] File type validation works
- [ ] File size limits enforced
- [ ] Rate limiting works
- [ ] CORS policy enforced

### ✅ Performance Tests

- [ ] Page loads < 2 seconds
- [ ] API responses < 500ms
- [ ] File upload handles 10MB
- [ ] Search returns results quickly
- [ ] Real-time updates work
- [ ] Multiple concurrent uploads

---

This visual reference provides a quick overview of the entire system at a glance! 🎨📊
