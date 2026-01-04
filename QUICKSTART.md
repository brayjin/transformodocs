# TransformoDocs - Quick Start Guide

Get TransformoDocs running locally in 10 minutes!

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- Firebase account (free tier works)
- Git

## Step 1: Clone and Install (2 minutes)

```bash
# Navigate to your project
cd hack

# Install all dependencies
npm run install:all
```

This installs dependencies for frontend, backend, and functions.

## Step 2: Firebase Setup (3 minutes)

### Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project"
3. Enter project name: "transformodocs"
4. Disable Google Analytics (optional)
5. Click "Create project"

### Enable Services

1. **Authentication**:
   - Click Authentication → Get Started
   - Enable "Email/Password"

2. **Firestore**:
   - Click Firestore Database → Create Database
   - Start in **test mode** for now
   - Choose location closest to you

3. **Storage**:
   - Click Storage → Get Started
   - Start in **test mode** for now

### Get Configuration

1. Project Settings (gear icon) → General
2. Scroll to "Your apps" → Web app
3. Click "Add app" if no web app exists
4. Copy the config object

## Step 3: Configure Environment (2 minutes)

### Frontend Configuration

Create `frontend/.env`:

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env` and paste your Firebase config:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=transformodocs.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=transformodocs
VITE_FIREBASE_STORAGE_BUCKET=transformodocs.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
VITE_API_URL=http://localhost:5000/api
```

### Backend Configuration

Create `backend/.env`:

```bash
cd ../backend
cp .env.example .env
```

Download service account key:
1. Firebase Console → Project Settings → Service Accounts
2. Click "Generate new private key"
3. Save as `backend/serviceAccountKey.json`

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

## Step 4: Deploy Security Rules (1 minute)

```bash
cd ..

# Login to Firebase
firebase login

# Initialize project
firebase use --add
# Select your project

# Deploy rules
firebase deploy --only firestore:rules,storage:rules
```

## Step 5: Start Development Servers (2 minutes)

Open **three terminal windows**:

### Terminal 1 - Frontend

```bash
npm run frontend
```

Runs on: http://localhost:3000

### Terminal 2 - Backend

```bash
npm run backend
```

Runs on: http://localhost:5000

### Terminal 3 - Functions (Optional)

```bash
cd functions
npm install
npm run build
firebase emulators:start --only functions
```

> **Note**: For quick testing, you can skip Functions emulator. Cloud Functions will work when deployed.

## Step 6: Test the Application

1. Open http://localhost:3000
2. Click "Sign Up"
3. Create an account
4. Upload a test document (PDF, image, or Word doc)
5. Watch it process!

## Common Issues & Solutions

### Issue: "Firebase not configured"

**Solution**: Check that `.env` file exists in `frontend/` and has all required variables.

### Issue: "Cannot connect to backend"

**Solution**: 
- Ensure backend is running on port 5000
- Check `VITE_API_URL` in `frontend/.env`

### Issue: "Permission denied" on document upload

**Solution**: Deploy Firestore and Storage rules:
```bash
firebase deploy --only firestore:rules,storage:rules
```

### Issue: "Document stuck in 'pending' status"

**Solution**: This is normal in local dev without Cloud Functions emulator. To test processing:

1. Deploy functions: `firebase deploy --only functions`
2. Or run emulator: `cd functions && firebase emulators:start --only functions`

### Issue: Service account errors

**Solution**: 
1. Verify `serviceAccountKey.json` exists in `backend/`
2. Check it's in `.gitignore`
3. Verify path in `backend/.env`

## Next Steps

### Make Yourself Admin

1. Sign up through the UI
2. Go to Firebase Console → Firestore
3. Find your user document in `users` collection
4. Edit the document and change `role` to `"admin"`
5. Refresh the app

### Deploy to Production

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete deployment guide.

### Add Test Documents

Test with different file types:
- ✅ PDF with text (machine-readable)
- ✅ Scanned PDF (requires OCR)
- ✅ Word document (.docx)
- ✅ Image with text (.jpg, .png)

### Enable Google Vision API (for OCR)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable "Cloud Vision API"
3. Note: Requires billing enabled (free tier: 1000 requests/month)

Without Vision API, scanned documents won't be processed. Native PDFs and Word docs will still work!

## Project Structure

```
hack/
├── frontend/          # React app (Port 3000)
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── contexts/     # Auth context
│   │   ├── pages/        # Page components
│   │   └── config/       # Firebase config
│   └── .env           # Frontend environment
│
├── backend/           # Express API (Port 5000)
│   ├── src/
│   │   ├── routes/      # API routes
│   │   ├── middleware/  # Auth middleware
│   │   └── config/      # Firebase admin
│   └── .env           # Backend environment
│
├── functions/         # Cloud Functions
│   └── src/
│       └── index.ts     # Document processing
│
├── firestore.rules    # Firestore security
├── storage.rules      # Storage security
└── firebase.json      # Firebase config
```

## Development Workflow

### Adding a Feature

1. Create React component in `frontend/src/components/`
2. Add API endpoint in `backend/src/routes/`
3. Update security rules if needed
4. Test locally
5. Commit and deploy

### Debugging

**Frontend**:
- Browser DevTools console
- React DevTools extension
- Network tab for API calls

**Backend**:
- Server logs in terminal
- Add `console.log()` statements
- Check Firestore Console for data

**Functions**:
- `firebase functions:log`
- Emulator UI: http://localhost:4000

## Useful Commands

```bash
# Install everything
npm run install:all

# Start frontend only
npm run frontend

# Start backend only
npm run backend

# Build frontend
cd frontend && npm run build

# Deploy to Firebase
firebase deploy

# View Firebase logs
firebase functions:log

# Open Firestore Console
firebase open firestore

# Open Firebase Console
firebase open
```

## Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [React Documentation](https://react.dev)
- [Express Documentation](https://expressjs.com)
- [Google Vision API](https://cloud.google.com/vision/docs)

## Getting Help

If you encounter issues:

1. Check this guide
2. Review [README.md](README.md) for detailed docs
3. Check Firebase Console for errors
4. Review browser console for frontend errors
5. Check server terminal for backend errors

## Success Checklist

- [ ] Node.js 18+ installed
- [ ] Firebase project created
- [ ] Authentication enabled
- [ ] Firestore created (test mode OK)
- [ ] Storage created (test mode OK)
- [ ] Frontend `.env` configured
- [ ] Backend `.env` configured
- [ ] Service account key downloaded
- [ ] Security rules deployed
- [ ] Frontend running on port 3000
- [ ] Backend running on port 5000
- [ ] Can sign up new user
- [ ] Can upload document
- [ ] Document shows in list

---

**You're all set!** 🎉

Start building with TransformoDocs!
