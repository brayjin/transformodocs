# TransformoDocs Deployment Guide

Complete step-by-step guide to deploy TransformoDocs to production.

## Prerequisites

- Firebase CLI installed: `npm install -g firebase-tools`
- Google Cloud SDK installed (for Cloud Run deployment)
- Firebase project created
- Billing enabled on Google Cloud Platform
- Domain name (optional)

## Part 1: Firebase Setup

### 1. Create Firebase Project

```bash
# Login to Firebase
firebase login

# Initialize Firebase in project
firebase init

# Select:
# - Firestore
# - Functions
# - Hosting
# - Storage
```

### 2. Enable Services

In Firebase Console (console.firebase.google.com):

1. **Authentication**
   - Go to Authentication > Sign-in method
   - Enable "Email/Password"

2. **Firestore Database**
   - Go to Firestore Database
   - Click "Create database"
   - Start in production mode
   - Choose location (e.g., us-central)

3. **Storage**
   - Go to Storage
   - Click "Get started"
   - Start in production mode

4. **Google Vision API**
   - Go to Google Cloud Console
   - Enable "Cloud Vision API"
   - Note: Requires billing enabled

### 3. Configure Firebase

Create `.firebaserc` file:

```json
{
  "projects": {
    "default": "your-project-id"
  }
}
```

## Part 2: Environment Configuration

### Frontend Environment

Create `frontend/.env`:

```bash
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_API_URL=https://your-backend-url.com/api
```

Get these values from Firebase Console > Project Settings > General.

### Backend Environment

Create `backend/.env`:

```bash
PORT=5000
NODE_ENV=production

# Get from Firebase Console > Project Settings > Service Accounts
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com

# Or use service account file
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json

# CORS - add your frontend URLs
ALLOWED_ORIGINS=https://your-domain.com,https://your-project.web.app

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Download Service Account Key

1. Go to Firebase Console > Project Settings > Service Accounts
2. Click "Generate new private key"
3. Save as `backend/serviceAccountKey.json`
4. **IMPORTANT**: Add to `.gitignore` - never commit this file!

## Part 3: Deploy Security Rules

### Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

Verify rules in Firebase Console > Firestore Database > Rules.

### Deploy Storage Rules

```bash
firebase deploy --only storage:rules
```

Verify rules in Firebase Console > Storage > Rules.

### Deploy Firestore Indexes

```bash
firebase deploy --only firestore:indexes
```

## Part 4: Deploy Cloud Functions

### Build and Deploy

```bash
cd functions

# Install dependencies
npm install

# Build TypeScript
npm run build

# Deploy to Firebase
npm run deploy

# Or deploy from root
cd ..
firebase deploy --only functions
```

### Verify Functions

1. Go to Firebase Console > Functions
2. Check that functions are deployed:
   - `processDocument`
   - `cleanupTempFiles`
   - `reprocessDocument`

### Test Functions

Upload a test document through the UI and monitor:

```bash
firebase functions:log --only processDocument
```

## Part 5: Deploy Frontend

### Build Frontend

```bash
cd frontend

# Install dependencies
npm install

# Build for production
npm run build
```

This creates `frontend/dist/` directory.

### Deploy to Firebase Hosting

```bash
cd ..
firebase deploy --only hosting
```

Your app will be available at: `https://your-project.web.app`

### Configure Custom Domain (Optional)

1. Go to Firebase Console > Hosting
2. Click "Add custom domain"
3. Follow DNS configuration steps
4. Wait for SSL certificate provisioning (can take hours)

## Part 6: Deploy Backend API

### Option A: Deploy to Google Cloud Run (Recommended)

#### 1. Create Dockerfile

Create `backend/Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 5000

CMD ["node", "src/server.js"]
```

#### 2. Build and Push Container

```bash
cd backend

# Set your project ID
export PROJECT_ID=your-project-id

# Build container
docker build -t gcr.io/$PROJECT_ID/transformodocs-backend .

# Push to Google Container Registry
docker push gcr.io/$PROJECT_ID/transformodocs-backend
```

#### 3. Deploy to Cloud Run

```bash
gcloud run deploy transformodocs-backend \
  --image gcr.io/$PROJECT_ID/transformodocs-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,FIREBASE_PROJECT_ID=$PROJECT_ID \
  --set-secrets FIREBASE_PRIVATE_KEY=firebase_private_key:latest,FIREBASE_CLIENT_EMAIL=firebase_client_email:latest
```

Note: For secrets, use Google Secret Manager.

#### 4. Update Frontend API URL

Update `frontend/.env`:
```bash
VITE_API_URL=https://your-cloud-run-url.run.app/api
```

Rebuild and redeploy frontend.

### Option B: Deploy to Firebase Hosting + Functions

If you want backend as Firebase Functions instead:

1. Convert Express routes to Firebase Functions
2. Update `functions/src/index.ts` to export HTTP functions
3. Deploy: `firebase deploy --only functions`
4. Access at: `https://us-central1-your-project.cloudfunctions.net/api`

## Part 7: Post-Deployment Tasks

### 1. Create Admin User

1. Sign up through the web interface
2. Get user ID from Firebase Console > Authentication
3. Update user in Firestore:

```javascript
// In Firestore Console
users/{userId}
{
  role: "admin"
}
```

Or use Firebase CLI:

```bash
firebase firestore:write users/{userId} '{"role":"admin"}'
```

### 2. Configure CORS

Update backend environment variable:

```bash
ALLOWED_ORIGINS=https://your-project.web.app,https://your-custom-domain.com
```

Redeploy backend.

### 3. Set Up Monitoring

#### Enable Firebase Monitoring

1. Go to Firebase Console > Performance
2. Enable Performance Monitoring

#### Enable Cloud Logging

```bash
gcloud logging read "resource.type=cloud_function" --limit 50
```

#### Set Up Alerts

1. Go to Google Cloud Console > Monitoring
2. Create alert policies for:
   - Function errors
   - High latency
   - Storage quota
   - Firestore operations

### 4. Configure Backups

#### Firestore Backups

```bash
gcloud firestore export gs://your-project-backups/firestore/$(date +%Y%m%d)
```

Set up scheduled backups with Cloud Scheduler.

#### Storage Backups

Enable versioning in Cloud Storage:

```bash
gsutil versioning set on gs://your-project.appspot.com
```

## Part 8: Testing Production

### Smoke Tests

1. **Authentication**
   - [ ] Sign up new user
   - [ ] Login
   - [ ] Logout

2. **Document Upload**
   - [ ] Upload PDF with text
   - [ ] Upload scanned image
   - [ ] Upload Word document
   - [ ] Verify processing completes

3. **Document Management**
   - [ ] List documents
   - [ ] Search documents
   - [ ] Download document
   - [ ] Delete document

4. **Admin Functions**
   - [ ] Access admin dashboard
   - [ ] View statistics
   - [ ] Manage users
   - [ ] View audit logs

### Load Testing

Use tools like Apache Bench or Artillery:

```bash
# Install Artillery
npm install -g artillery

# Create test script
artillery quick --count 10 --num 50 https://your-api-url.com/health
```

## Part 9: Ongoing Maintenance

### Monitor Costs

1. Firebase Console > Usage and Billing
2. Google Cloud Console > Billing
3. Set budget alerts

### Update Dependencies

```bash
# Check for updates
npm outdated

# Update packages
npm update

# For major versions
npm install package@latest
```

### Review Security

- Check Firestore rules regularly
- Review Storage rules
- Update dependencies for security patches
- Monitor audit logs for suspicious activity

### Performance Optimization

1. **CDN**: Firebase Hosting includes global CDN
2. **Caching**: Add appropriate cache headers
3. **Image Optimization**: Compress images before upload
4. **Function Cold Starts**: Consider min instances for critical functions

## Troubleshooting

### Functions Not Triggering

```bash
# Check function logs
firebase functions:log

# Check storage events
gcloud logging read "resource.type=cloud_function" --limit 10
```

### CORS Errors

- Verify `ALLOWED_ORIGINS` includes your frontend URL
- Check browser console for specific error
- Test with curl:

```bash
curl -H "Origin: https://your-frontend.com" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     https://your-backend.com/api/documents
```

### Authentication Errors

- Verify Firebase config in frontend
- Check token expiration
- Review Firestore security rules

### OCR Not Working

- Verify Vision API is enabled
- Check billing is active
- Review service account permissions
- Check function logs for errors

## Rollback Procedure

If deployment fails:

### Rollback Functions

```bash
# List deployments
firebase functions:list

# Delete failed function
firebase functions:delete functionName
```

### Rollback Hosting

```bash
# View releases
firebase hosting:channel:list

# Deploy previous version
firebase hosting:rollback
```

### Rollback Rules

```bash
# Keep previous rules in git
git checkout HEAD~1 firestore.rules
firebase deploy --only firestore:rules
```

## Security Checklist

- [ ] Service account key not in git
- [ ] Environment variables secured
- [ ] Firestore rules deployed
- [ ] Storage rules deployed
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] HTTPS enforced
- [ ] Admin role assigned carefully
- [ ] Audit logs enabled
- [ ] Monitoring alerts configured

## Performance Checklist

- [ ] Frontend assets minified
- [ ] Images optimized
- [ ] Firestore indexes deployed
- [ ] Function memory optimized
- [ ] CDN enabled (automatic with Firebase)
- [ ] Caching headers configured
- [ ] Database queries optimized

## Cost Optimization

1. **Functions**: Set appropriate timeout and memory
2. **Storage**: Enable lifecycle policies for old files
3. **Firestore**: Optimize queries to reduce reads
4. **Vision API**: Cache results when possible
5. **Monitoring**: Review usage regularly

---

## Quick Reference

### Useful Commands

```bash
# Deploy everything
firebase deploy

# Deploy specific services
firebase deploy --only functions
firebase deploy --only hosting
firebase deploy --only firestore:rules

# View logs
firebase functions:log
gcloud logging read "resource.type=cloud_function"

# Backup Firestore
gcloud firestore export gs://backup-bucket

# Monitor costs
gcloud billing accounts list
```

### Important URLs

- Firebase Console: https://console.firebase.google.com
- Google Cloud Console: https://console.cloud.google.com
- Your App: https://your-project.web.app
- API Health: https://your-backend.com/health

---

**Deployment Complete!** 🎉

Your TransformoDocs application is now live in production. Monitor the system closely for the first few days and be ready to address any issues that arise.
