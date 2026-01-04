# TransformoDocs 📄

**Machine-Readable Document Management System**

A comprehensive web application that automatically converts all documents into machine-readable formats, preventing the use of non-machine-readable documents and ensuring accessibility and searchability.

## 🎯 Overview

TransformoDocs is a full-stack document management system built with React, Node.js, and Firebase that:

- **Blocks non-machine-readable documents** from direct use
- **Automatically processes** all uploaded documents through OCR and text extraction
- **Converts documents** to machine-readable formats (JSON, plain text)
- **Provides full-text search** across all processed documents
- **Ensures accessibility** with screen-reader friendly interfaces
- **Maintains audit logs** for compliance and security

## 🏗️ Architecture

```
TransformoDocs/
├── frontend/          # React application (Vite)
├── backend/           # Express API server
├── functions/         # Firebase Cloud Functions
├── firestore.rules    # Firestore security rules
├── storage.rules      # Cloud Storage security rules
└── firebase.json      # Firebase configuration
```

### Tech Stack

**Frontend:**
- React 18 with Vite
- Firebase SDK (Auth, Firestore, Storage)
- React Router for navigation
- Lucide React for icons

**Backend:**
- Node.js with Express
- Firebase Admin SDK
- Helmet for security
- Rate limiting and CORS

**Cloud Services:**
- Firebase Authentication (Email/Password)
- Cloud Firestore (NoSQL database)
- Cloud Storage (File storage)
- Cloud Functions (Serverless processing)
- Google Vision API (OCR)

## ✨ Features

### 1. Authentication & Authorization
- ✅ Firebase Authentication with email/password
- ✅ Role-based access control (Admin, User)
- ✅ Protected routes and API endpoints
- ✅ JWT token verification

### 2. Document Upload & Validation
- ✅ Drag-and-drop file upload interface
- ✅ Supported formats: PDF, DOC/DOCX, JPG, PNG, TIFF
- ✅ File type and size validation (max 10MB)
- ✅ Real-time upload progress tracking
- ✅ Automatic detection of machine-readability

### 3. Automatic Processing Pipeline
- ✅ Cloud Function triggers on file upload
- ✅ Text extraction from native PDFs and Word documents
- ✅ OCR for scanned PDFs and images using Google Vision API
- ✅ Machine-readable status detection
- ✅ Structured JSON output generation
- ✅ Metadata extraction (language, confidence, timestamps)

### 4. Document Management
- ✅ Real-time document list with status indicators
- ✅ Document search and filtering
- ✅ Download processed documents
- ✅ Delete documents with cascade cleanup
- ✅ Document metadata editing
- ✅ Status tracking (pending, processing, completed, failed)

### 5. Search Functionality
- ✅ Full-text search across extracted content
- ✅ Search suggestions and autocomplete
- ✅ Relevance scoring
- ✅ Context snippets in results

### 6. Admin Dashboard
- ✅ System-wide statistics
- ✅ User management
- ✅ Role assignment
- ✅ Document overview
- ✅ Audit log viewing

### 7. Security & Compliance
- ✅ Firestore security rules with role-based access
- ✅ Cloud Storage rules with file type validation
- ✅ Immutable audit logs
- ✅ Document versioning support
- ✅ Rate limiting and CORS protection
- ✅ Helmet security headers

## 📊 Database Schema

### Firestore Collections

#### `users`
```javascript
{
  email: string,
  displayName: string,
  role: 'user' | 'admin',
  createdAt: ISO8601 timestamp,
  updatedAt: ISO8601 timestamp
}
```

#### `documents`
```javascript
{
  userId: string,
  fileName: string,
  originalFileName: string,
  fileType: string,
  fileSize: number,
  storagePath: string,
  downloadURL: string,
  status: 'pending' | 'processing' | 'completed' | 'failed',
  isMachineReadable: boolean,
  createdAt: ISO8601 timestamp,
  updatedAt: ISO8601 timestamp,
  processedAt: ISO8601 timestamp,
  processing: {
    method: string,
    confidence: number,
    language: string,
    processedPath: string
  },
  metadata: object
}
```

#### `extracted_text`
```javascript
{
  documentId: string,
  userId: string,
  text: string,
  structuredData: {
    fileName: string,
    contentType: string,
    processingMethod: string,
    extractedText: string,
    wordCount: number,
    characterCount: number,
    detectedLanguage: string,
    confidence: number,
    timestamp: ISO8601 timestamp
  },
  metadata: {
    language: string,
    confidence: number,
    processingMethod: string,
    isMachineReadable: boolean
  },
  createdAt: ISO8601 timestamp
}
```

#### `audit_logs`
```javascript
{
  userId: string,
  action: string,
  documentId: string (optional),
  path: string,
  method: string,
  ip: string,
  userAgent: string,
  timestamp: ISO8601 timestamp,
  metadata: object
}
```

### Storage Structure

```
/documents/{userId}/{timestamp}/{fileName}     # Original uploads
/processed/{userId}/{timestamp}/{fileName}.json # Processed outputs
/temp/{userId}/{fileName}                       # Temporary files (24h TTL)
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Firebase account
- Google Cloud Platform account (for Vision API)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd hack
```

### 2. Firebase Setup

1. Create a new Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Create a Storage bucket
5. Enable Google Vision API in Google Cloud Console
6. Download the service account key

### 3. Install Dependencies

```bash
# Install root dependencies
npm install

# Install all workspace dependencies
npm run install:all
```

### 4. Configure Environment Variables

#### Frontend (.env)
```bash
cd frontend
cp .env.example .env
# Edit .env with your Firebase configuration
```

#### Backend (.env)
```bash
cd backend
cp .env.example .env
# Edit .env with your Firebase Admin SDK credentials
```

#### Functions (.env)
```bash
cd functions
cp .env.example .env
# Edit .env with your Firebase project ID
```

### 5. Deploy Firebase Rules

```bash
firebase deploy --only firestore:rules,storage:rules
```

### 6. Start Development Servers

Open three terminal windows:

**Terminal 1 - Frontend:**
```bash
npm run frontend
# Runs on http://localhost:3000
```

**Terminal 2 - Backend:**
```bash
npm run backend
# Runs on http://localhost:5000
```

**Terminal 3 - Cloud Functions (Optional for local testing):**
```bash
npm run functions
# Firebase emulator
```

### 7. Create First Admin User

1. Sign up through the web interface
2. Manually update the user's role in Firestore:
   ```javascript
   // In Firebase Console > Firestore
   users/{userId}
   role: "admin"
   ```

## 📱 Usage

### For Users

1. **Sign Up/Login**
   - Create an account or login with existing credentials

2. **Upload Documents**
   - Click "Upload" tab
   - Select or drag-and-drop a document
   - Supported: PDF, DOC, DOCX, JPG, PNG, TIFF
   - Maximum file size: 10MB

3. **Monitor Processing**
   - Documents show status: Pending → Processing → Completed
   - Machine-readable status is automatically detected
   - Processing typically takes 10-60 seconds

4. **Access Processed Documents**
   - View all documents in the "Documents" tab
   - Search across document content
   - Download original or processed versions
   - Delete unwanted documents

5. **Search Documents**
   - Use the search bar to find documents by content
   - Results show relevance score and context snippets

### For Admins

1. **Access Admin Panel**
   - Available only to users with admin role
   - View system-wide statistics

2. **Manage Users**
   - View all users
   - Assign/revoke admin roles
   - Monitor user activity

3. **View Audit Logs**
   - Track all system actions
   - Filter by user or date
   - Export for compliance

## 🔒 Security Features

### Authentication
- Firebase Authentication with JWT tokens
- Token verification on all API endpoints
- Role-based access control

### Firestore Rules
- User can only access their own documents
- Admin can access all documents
- Extracted text is read-only (written by Cloud Functions only)
- Audit logs are write-protected

### Storage Rules
- File type validation
- Size limits enforced
- User-based path isolation
- Processed files are write-protected

### API Security
- Helmet security headers
- Rate limiting (100 requests per 15 minutes)
- CORS with whitelist
- Input validation

## 🧪 Testing

### Manual Testing Checklist

- [ ] User signup and login
- [ ] Document upload (each file type)
- [ ] PDF with extractable text
- [ ] Scanned PDF requiring OCR
- [ ] Word document processing
- [ ] Image OCR processing
- [ ] Document list and filtering
- [ ] Search functionality
- [ ] Document deletion
- [ ] Admin dashboard access
- [ ] Role management
- [ ] Audit log viewing

### Test Documents

Create test documents for each scenario:
- Native text PDF
- Scanned PDF image
- Word document (.docx)
- JPG image with text
- Large file (>10MB) - should reject

## 🚢 Deployment

### Deploy to Firebase Hosting

```bash
# Build frontend
cd frontend
npm run build

# Deploy everything
cd ..
firebase deploy
```

### Deploy Backend to Cloud Run (Recommended)

```bash
cd backend

# Create Dockerfile (example provided below)
docker build -t transformodocs-backend .

# Push to Google Container Registry
docker tag transformodocs-backend gcr.io/YOUR_PROJECT_ID/transformodocs-backend
docker push gcr.io/YOUR_PROJECT_ID/transformodocs-backend

# Deploy to Cloud Run
gcloud run deploy transformodocs-backend \
  --image gcr.io/YOUR_PROJECT_ID/transformodocs-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Deploy Cloud Functions

```bash
cd functions
npm run deploy
```

## 🔧 Configuration

### Firebase Configuration

Update [firebase.json](firebase.json) for hosting, functions, and rules deployment.

### Firestore Indexes

Composite indexes are defined in [firestore.indexes.json](firestore.indexes.json). Deploy with:

```bash
firebase deploy --only firestore:indexes
```

### Environment Variables

**Required for Production:**

Frontend:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_API_URL`

Backend:
- `PORT`
- `NODE_ENV`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_CLIENT_EMAIL`
- `ALLOWED_ORIGINS`

Functions:
- Automatically configured by Firebase
- Service account permissions required for Vision API

## 📚 API Documentation

### Authentication

All API endpoints (except `/health`) require authentication via Bearer token:

```javascript
headers: {
  'Authorization': 'Bearer <firebase-id-token>'
}
```

### Endpoints

#### Documents

**GET /api/documents**
- Get all documents for authenticated user
- Query params: `status`, `limit`, `offset`

**GET /api/documents/:id**
- Get specific document details

**GET /api/documents/:id/extracted-text**
- Get extracted text and structured data

**DELETE /api/documents/:id**
- Delete a document

**PATCH /api/documents/:id**
- Update document metadata

#### Search

**POST /api/search**
- Full-text search across documents
- Body: `{ query: string, limit: number }`

**GET /api/search/suggestions**
- Get search suggestions
- Query param: `q`

#### Admin (Admin role required)

**GET /api/admin/stats**
- System-wide statistics

**GET /api/admin/users**
- List all users

**PATCH /api/admin/users/:id/role**
- Update user role
- Body: `{ role: 'user' | 'admin' }`

**GET /api/admin/documents**
- View all documents

**GET /api/admin/audit-logs**
- View audit logs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Troubleshooting

### Common Issues

**1. Firebase initialization error**
- Verify all environment variables are set correctly
- Check Firebase project configuration
- Ensure service account has proper permissions

**2. Cloud Functions not triggering**
- Check Cloud Functions logs: `firebase functions:log`
- Verify Storage bucket permissions
- Ensure Cloud Functions are deployed

**3. OCR not working**
- Enable Vision API in Google Cloud Console
- Check API quotas and billing
- Verify service account has Vision API permissions

**4. Upload fails**
- Check file size (<10MB)
- Verify file type is supported
- Check Storage rules and quotas
- Review browser console for errors

**5. Search returns no results**
- Ensure documents have been processed (status: completed)
- Check Firestore indexes are deployed
- Verify extracted_text collection has records

## 📞 Support

For issues and questions:
- Create an issue in the repository
- Check existing documentation
- Review Firebase and Google Cloud documentation

## 🎉 Acknowledgments

Built with:
- React
- Firebase
- Google Cloud Vision API
- Express
- TypeScript
- And many other amazing open-source libraries

---

**TransformoDocs** - Making documents machine-readable, one upload at a time! 🚀
