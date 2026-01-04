# TransformoDocs - Firestore Schema Documentation

Complete reference for all Firestore collections and their structure.

## Collections Overview

1. **users** - User profiles and roles
2. **documents** - Document metadata and tracking
3. **extracted_text** - OCR and extraction results
4. **audit_logs** - Immutable activity logs
5. **processing_queue** - Internal processing queue (system only)

---

## Collection: `users`

Stores user profile information and role assignments.

### Document Structure

```typescript
interface User {
  email: string;              // User's email address
  displayName: string;        // User's full name
  role: 'user' | 'admin';    // Access level
  createdAt: string;         // ISO8601 timestamp
  updatedAt: string;         // ISO8601 timestamp
  photoURL?: string;         // Optional profile picture URL
  preferences?: {            // Optional user preferences
    notifications: boolean;
    theme: 'light' | 'dark';
  };
}
```

### Example Document

```json
{
  "email": "user@example.com",
  "displayName": "John Doe",
  "role": "user",
  "createdAt": "2024-01-04T10:30:00.000Z",
  "updatedAt": "2024-01-04T10:30:00.000Z",
  "preferences": {
    "notifications": true,
    "theme": "light"
  }
}
```

### Indexes

- Primary: Document ID (userId from Firebase Auth)
- Composite: None required

### Security Rules

- Users can read/write their own document
- Admins can read all, write role field only
- New users can create their own document on signup

---

## Collection: `documents`

Stores metadata and tracking information for uploaded documents.

### Document Structure

```typescript
interface Document {
  userId: string;              // Owner's user ID
  fileName: string;            // Display name
  originalFileName: string;    // Original upload name
  fileType: string;           // MIME type
  fileSize: number;           // Bytes
  storagePath: string;        // Cloud Storage path
  downloadURL: string;        // Public download URL
  status: 'pending' | 'processing' | 'completed' | 'failed';
  isMachineReadable: boolean; // Detection result
  createdAt: string;          // ISO8601 timestamp
  updatedAt: string;          // ISO8601 timestamp
  processedAt?: string;       // When processing completed
  processing?: {              // Processing details
    method: string;           // 'ocr' | 'text-extraction'
    confidence: number;       // 0-1 score
    language: string;         // Detected language code
    processedPath: string;    // Path to JSON output
  };
  metadata: {                 // Additional metadata
    uploadedFrom: string;     // 'web' | 'mobile' | 'api'
    contentType: string;
    [key: string]: any;
  };
  tags?: string[];           // Optional user tags
  notes?: string;            // Optional user notes
  error?: string;            // Error message if failed
}
```

### Example Document

```json
{
  "userId": "abc123xyz",
  "fileName": "invoice_2024.pdf",
  "originalFileName": "invoice_2024.pdf",
  "fileType": "application/pdf",
  "fileSize": 245760,
  "storagePath": "documents/abc123xyz/1704362400000/invoice_2024.pdf",
  "downloadURL": "https://storage.googleapis.com/...",
  "status": "completed",
  "isMachineReadable": false,
  "createdAt": "2024-01-04T10:00:00.000Z",
  "updatedAt": "2024-01-04T10:01:30.000Z",
  "processedAt": "2024-01-04T10:01:30.000Z",
  "processing": {
    "method": "ocr",
    "confidence": 0.95,
    "language": "en",
    "processedPath": "processed/abc123xyz/1704362400000/processed_1704362400000_invoice_2024.pdf.json"
  },
  "metadata": {
    "uploadedFrom": "web",
    "contentType": "application/pdf"
  },
  "tags": ["invoice", "2024", "important"]
}
```

### Indexes

Required composite indexes (defined in firestore.indexes.json):

1. **User documents by date**
   - userId (Ascending)
   - createdAt (Descending)

2. **User documents by status and date**
   - userId (Ascending)
   - status (Ascending)
   - createdAt (Descending)

### Security Rules

- Users can CRUD their own documents
- Admins can read all documents
- Only users can create with their own userId
- System fields (processing, isMachineReadable) updated by Cloud Functions

---

## Collection: `extracted_text`

Stores extracted text and structured output from document processing.

### Document Structure

```typescript
interface ExtractedText {
  documentId: string;         // Reference to documents collection
  userId: string;             // Owner's user ID
  text: string;              // Full extracted text
  structuredData: {          // Structured output
    fileName: string;
    contentType: string;
    processingMethod: string;
    extractedText: string;   // Same as text field
    wordCount: number;
    characterCount: number;
    detectedLanguage: string;
    confidence: number;
    timestamp: string;
  };
  metadata: {                // Processing metadata
    language: string;
    confidence: number;
    processingMethod: string;
    isMachineReadable: boolean;
    pages?: number;          // For multi-page documents
    ocrEngine?: string;      // OCR engine used
  };
  createdAt: string;         // ISO8601 timestamp
}
```

### Example Document

```json
{
  "documentId": "doc_abc123",
  "userId": "abc123xyz",
  "text": "INVOICE\\n\\nDate: January 4, 2024\\nAmount: $1,234.56\\n...",
  "structuredData": {
    "fileName": "invoice_2024.pdf",
    "contentType": "application/pdf",
    "processingMethod": "ocr",
    "extractedText": "INVOICE\\n\\nDate: January 4, 2024\\n...",
    "wordCount": 156,
    "characterCount": 892,
    "detectedLanguage": "en",
    "confidence": 0.95,
    "timestamp": "2024-01-04T10:01:30.000Z"
  },
  "metadata": {
    "language": "en",
    "confidence": 0.95,
    "processingMethod": "ocr",
    "isMachineReadable": false,
    "pages": 1,
    "ocrEngine": "google-vision"
  },
  "createdAt": "2024-01-04T10:01:30.000Z"
}
```

### Indexes

- Primary: Document ID
- Query: documentId field for lookups

### Security Rules

- Read-only for document owner and admins
- Write-only for Cloud Functions
- No user writes allowed

---

## Collection: `audit_logs`

Immutable logs of all significant actions in the system.

### Document Structure

```typescript
interface AuditLog {
  userId: string;            // Actor (or 'system')
  action: string;            // Action performed
  documentId?: string;       // Related document (if applicable)
  path?: string;            // API path
  method?: string;          // HTTP method
  ip?: string;              // Client IP
  userAgent?: string;       // Client user agent
  timestamp: string;        // ISO8601 timestamp
  metadata?: {              // Additional context
    [key: string]: any;
  };
  result?: 'success' | 'failure';
  errorMessage?: string;
}
```

### Example Document

```json
{
  "userId": "abc123xyz",
  "action": "document_uploaded",
  "documentId": "doc_abc123",
  "path": "/api/documents",
  "method": "POST",
  "ip": "192.168.1.1",
  "userAgent": "Mozilla/5.0...",
  "timestamp": "2024-01-04T10:00:00.000Z",
  "metadata": {
    "fileName": "invoice_2024.pdf",
    "fileSize": 245760
  },
  "result": "success"
}
```

### Common Actions

- `user_signup` - New user registration
- `user_login` - User authentication
- `document_uploaded` - Document upload started
- `document_processed` - Processing completed
- `document_deleted` - Document removed
- `role_updated` - User role changed
- `search_performed` - Search query executed

### Indexes

Composite index (defined in firestore.indexes.json):

- userId (Ascending)
- timestamp (Descending)

### Security Rules

- Read-only for admins
- Write-only for Cloud Functions and backend
- Completely immutable (no updates or deletes)

---

## Collection: `processing_queue`

Internal queue for managing document processing (system use only).

### Document Structure

```typescript
interface ProcessingQueueItem {
  documentId: string;
  userId: string;
  storagePath: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  priority: number;          // Higher = more urgent
  attempts: number;          // Retry count
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  error?: string;
}
```

### Security Rules

- No direct access for users
- Cloud Functions and backend only

---

## Data Relationships

### Document → ExtractedText
- One-to-one relationship
- `documents.id` = `extracted_text.documentId`

### User → Documents
- One-to-many relationship
- `users.id` = `documents.userId`

### User → AuditLogs
- One-to-many relationship
- `users.id` = `audit_logs.userId`

### ER Diagram

```
users (1) ----< (*) documents
              |
              |
              v
       extracted_text (1)

users (1) ----< (*) audit_logs
```

---

## Query Examples

### Get user's documents by status

```javascript
db.collection('documents')
  .where('userId', '==', userId)
  .where('status', '==', 'completed')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .get()
```

### Get extracted text for document

```javascript
db.collection('extracted_text')
  .where('documentId', '==', documentId)
  .limit(1)
  .get()
```

### Get recent audit logs for user

```javascript
db.collection('audit_logs')
  .where('userId', '==', userId)
  .orderBy('timestamp', 'desc')
  .limit(50)
  .get()
```

### Count documents by status

```javascript
const snapshot = await db.collection('documents')
  .where('status', '==', 'completed')
  .count()
  .get();
  
console.log(snapshot.data().count);
```

---

## Best Practices

### Naming Conventions

- Collection names: lowercase, plural
- Field names: camelCase
- Timestamps: ISO8601 format
- IDs: Auto-generated or semantic

### Data Modeling

- Denormalize for read performance
- Keep documents under 1MB
- Use subcollections for large nested data
- Index frequently queried fields

### Security

- Always validate user ownership
- Use security rules as primary defense
- Audit sensitive operations
- Never trust client input

### Performance

- Batch reads when possible
- Use pagination for large lists
- Cache frequently accessed data
- Optimize query indexes

---

## Maintenance Tasks

### Weekly

- Review audit logs for anomalies
- Check storage usage
- Monitor processing queue

### Monthly

- Clean up old audit logs (optional)
- Review security rules
- Update indexes if needed

### Quarterly

- Backup Firestore data
- Review and optimize queries
- Update documentation

---

This schema is designed for:
- **Scalability**: Handles thousands of users and documents
- **Security**: Role-based access with audit trails
- **Performance**: Optimized indexes for common queries
- **Maintainability**: Clear structure and relationships
