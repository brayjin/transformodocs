# TransformoDocs - System Architecture

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                              │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │                    React Frontend                             │ │
│  │  • Authentication UI    • Document Upload                    │ │
│  │  • Document List        • Search Interface                   │ │
│  │  • Dashboard            • Admin Panel                        │ │
│  └──────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                              ↕ HTTPS
┌─────────────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION LAYER                             │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │              Firebase Authentication                          │ │
│  │  • Email/Password Login    • JWT Token Generation           │ │
│  │  • User Sessions           • Token Verification             │ │
│  └──────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                              │
│                                                                     │
│  ┌────────────────────┐              ┌────────────────────┐       │
│  │  Express Backend   │              │  Cloud Functions   │       │
│  │  (Node.js API)     │              │  (Serverless)      │       │
│  │                    │              │                    │       │
│  │  • REST API        │              │  • processDocument │       │
│  │  • Auth Middleware │              │  • cleanupFiles    │       │
│  │  • Search          │              │  • reprocessDoc    │       │
│  │  • Admin Ops       │              │                    │       │
│  └────────────────────┘              └────────────────────┘       │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                     PROCESSING LAYER                                │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │              Document Processing Pipeline                     │ │
│  │                                                               │ │
│  │  1. Upload Detection                                         │ │
│  │  2. File Validation                                          │ │
│  │  3. Machine-Readable Check                                   │ │
│  │  4. Text Extraction / OCR                                    │ │
│  │  5. JSON Generation                                          │ │
│  │  6. Metadata Update                                          │ │
│  └──────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                              │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │             Google Cloud Vision API                         │  │
│  │  • OCR Processing       • Language Detection                │  │
│  │  • Confidence Scoring   • Text Recognition                  │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                       DATA LAYER                                    │
│                                                                     │
│  ┌────────────────────┐              ┌────────────────────┐       │
│  │  Cloud Firestore   │              │  Cloud Storage     │       │
│  │  (Database)        │              │  (File Storage)    │       │
│  │                    │              │                    │       │
│  │  • users           │              │  • documents/      │       │
│  │  • documents       │              │  • processed/      │       │
│  │  • extracted_text  │              │  • temp/           │       │
│  │  • audit_logs      │              │                    │       │
│  └────────────────────┘              └────────────────────┘       │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                     SECURITY LAYER                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  • Firestore Rules     • Storage Rules                       │ │
│  │  • Rate Limiting       • CORS Policy                         │ │
│  │  • JWT Verification    • Role-Based Access                   │ │
│  └──────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## Document Processing Flow

```
┌─────────────┐
│   User      │
│  Uploads    │
│  Document   │
└──────┬──────┘
       ↓
┌──────────────────────────────────────────────┐
│  1. UPLOAD VALIDATION                        │
│     • Check file type                        │
│     • Check file size (<10MB)                │
│     • Verify user authentication             │
└──────┬───────────────────────────────────────┘
       ↓
┌──────────────────────────────────────────────┐
│  2. STORAGE                                  │
│     • Save to Cloud Storage                  │
│     • Path: documents/{userId}/{timestamp}/  │
│     • Generate download URL                  │
└──────┬───────────────────────────────────────┘
       ↓
┌──────────────────────────────────────────────┐
│  3. FIRESTORE RECORD                         │
│     • Create document record                 │
│     • Status: 'pending'                      │
│     • Save metadata                          │
└──────┬───────────────────────────────────────┘
       ↓
┌──────────────────────────────────────────────┐
│  4. CLOUD FUNCTION TRIGGER                   │
│     • Detect storage event                   │
│     • Download file                          │
│     • Update status: 'processing'            │
└──────┬───────────────────────────────────────┘
       ↓
       ┌─────────────────┐
       │  File Type?     │
       └────┬───┬────┬───┘
            │   │    │
     ┌──────┘   │    └──────┐
     ↓          ↓           ↓
┌─────────┐ ┌─────────┐ ┌─────────┐
│   PDF   │ │  WORD   │ │  IMAGE  │
└────┬────┘ └────┬────┘ └────┬────┘
     ↓           ↓           ↓
┌─────────────────────────────────┐
│  Try Text Extraction            │
└────┬────────────────────────────┘
     ↓
     ┌─────────────────┐
     │ Text Found?     │
     └────┬────────────┘
          │
    ┌─────┴─────┐
    ↓           ↓
┌────────┐  ┌────────────┐
│  YES   │  │     NO     │
│Machine-│  │  Apply OCR │
│Readable│  │  (Vision   │
│        │  │   API)     │
└───┬────┘  └─────┬──────┘
    │             │
    └──────┬──────┘
           ↓
┌──────────────────────────────────────────────┐
│  5. GENERATE OUTPUTS                         │
│     • Clean extracted text                   │
│     • Structured JSON                        │
│     • Metadata (language, confidence)        │
└──────┬───────────────────────────────────────┘
       ↓
┌──────────────────────────────────────────────┐
│  6. SAVE RESULTS                             │
│     • Store in extracted_text collection     │
│     • Save JSON to processed/ storage        │
│     • Update document status: 'completed'    │
└──────┬───────────────────────────────────────┘
       ↓
┌──────────────────────────────────────────────┐
│  7. AUDIT LOG                                │
│     • Record processing event                │
│     • Save metadata                          │
│     • Timestamp                              │
└──────┬───────────────────────────────────────┘
       ↓
┌──────────────┐
│   User Can   │
│   Access     │
│   Processed  │
│   Document   │
└──────────────┘
```

## Data Flow Diagram

```
                  ┌─────────────────┐
                  │  React Frontend │
                  └────────┬────────┘
                           │
            ┌──────────────┼──────────────┐
            │              │              │
            ↓              ↓              ↓
    ┌──────────────┐ ┌──────────┐ ┌──────────────┐
    │   Firebase   │ │ Express  │ │    Cloud     │
    │     Auth     │ │   API    │ │   Storage    │
    └──────┬───────┘ └────┬─────┘ └──────┬───────┘
           │              │              │
           ↓              ↓              ↓
    ┌──────────────────────────────────────────┐
    │         Cloud Firestore Database         │
    │  ┌──────────┐  ┌──────────────┐         │
    │  │  users   │  │  documents   │         │
    │  └──────────┘  └──────────────┘         │
    │  ┌──────────────┐  ┌──────────────┐    │
    │  │extracted_text│  │  audit_logs  │    │
    │  └──────────────┘  └──────────────┘    │
    └───────────────────────────────────────────┘
                           ↑
                           │
                  ┌────────┴────────┐
                  │ Cloud Functions │
                  │   (Processing)  │
                  └─────────────────┘
                           ↑
                           │
                  ┌────────┴────────┐
                  │  Vision API     │
                  │     (OCR)       │
                  └─────────────────┘
```

## Security Model

```
┌────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                         │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 1: AUTHENTICATION                                   │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Firebase Auth → JWT Token → Verify on every request │ │
│  └──────────────────────────────────────────────────────┘ │
│                          ↓                                 │
│  Layer 2: AUTHORIZATION                                    │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Role Check (user/admin) → Permission Validation     │ │
│  └──────────────────────────────────────────────────────┘ │
│                          ↓                                 │
│  Layer 3: FIRESTORE RULES                                  │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  • User can only access own data                     │ │
│  │  • Admin can access all data                         │ │
│  │  • Audit logs are immutable                          │ │
│  └──────────────────────────────────────────────────────┘ │
│                          ↓                                 │
│  Layer 4: STORAGE RULES                                    │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  • File type validation                              │ │
│  │  • Size limits (10MB)                                │ │
│  │  • Path-based isolation                              │ │
│  └──────────────────────────────────────────────────────┘ │
│                          ↓                                 │
│  Layer 5: API SECURITY                                     │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  • Rate limiting                                      │ │
│  │  • CORS policy                                        │ │
│  │  • Helmet headers                                     │ │
│  │  • Input validation                                   │ │
│  └──────────────────────────────────────────────────────┘ │
│                          ↓                                 │
│  Layer 6: AUDIT LOGGING                                    │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  All actions logged → Immutable → Admin review       │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## Role-Based Access Control

```
┌──────────────────────────────────────────────────────────┐
│                    USER ROLE                             │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ✓ Sign up / Login                                       │
│  ✓ Upload documents                                      │
│  ✓ View own documents                                    │
│  ✓ Search own documents                                  │
│  ✓ Download own documents                                │
│  ✓ Delete own documents                                  │
│  ✓ Update own document metadata                          │
│  ✗ Access other users' documents                         │
│  ✗ View system statistics                                │
│  ✗ Manage users                                          │
│  ✗ View audit logs                                       │
│                                                          │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│                   ADMIN ROLE                             │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ✓ All USER permissions                                  │
│  ✓ View all documents                                    │
│  ✓ View system statistics                                │
│  ✓ List all users                                        │
│  ✓ Assign/revoke admin roles                             │
│  ✓ View audit logs                                       │
│  ✓ Filter logs by user                                   │
│  ✓ Access admin dashboard                                │
│  ✗ Delete other users' documents (by design)             │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCTION DEPLOYMENT                    │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────┐
│  Firebase Hosting   │  ← Frontend (React)
│  (Global CDN)       │     • Static files
└──────────┬──────────┘     • Automatic SSL
           │                • Global distribution
           ↓
┌─────────────────────┐
│  Cloud Run          │  ← Backend API (Express)
│  (Managed Container)│     • Auto-scaling
└──────────┬──────────┘     • Pay-per-request
           │                • Zero maintenance
           ↓
┌─────────────────────┐
│  Cloud Functions    │  ← Document Processing
│  (Serverless)       │     • Event-triggered
└──────────┬──────────┘     • Auto-scaling
           │                • Built-in retry
           ↓
┌─────────────────────────────────────┐
│        Firebase Services            │
│  ┌───────────────────────────────┐ │
│  │  Authentication               │ │
│  │  Firestore Database           │ │
│  │  Cloud Storage                │ │
│  │  Cloud Functions Runtime      │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
           │
           ↓
┌─────────────────────┐
│  Google Cloud       │
│  Vision API         │  ← OCR Processing
└─────────────────────┘
```

## Technology Stack Overview

```
┌──────────────────────────────────────────────────────────────┐
│                      FRONTEND                                │
│                                                              │
│   React 18   │   Vite    │  React Router  │  Lucide Icons  │
│   Firebase   │   Axios   │     CSS3       │  Context API   │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                      BACKEND                                 │
│                                                              │
│   Node.js 18  │  Express   │  Firebase Admin  │   Helmet   │
│     CORS      │   Morgan   │  Rate Limiting   │   dotenv   │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                   CLOUD FUNCTIONS                            │
│                                                              │
│  TypeScript  │  Firebase Functions  │  Vision API  │  Axios │
│  pdf-parse   │      mammoth        │  Storage SDK  │        │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                    INFRASTRUCTURE                            │
│                                                              │
│  Firebase    │  Google Cloud  │  Docker  │  Cloud Run      │
│  Firestore   │     Storage    │  Git     │  CI/CD Ready    │
└──────────────────────────────────────────────────────────────┘
```

## Monitoring & Observability

```
┌────────────────────────────────────────────────────────────┐
│                   MONITORING STACK                         │
└────────────────────────────────────────────────────────────┘

Application Logs
    │
    ├─→ Cloud Functions Logs  (firebase functions:log)
    ├─→ Backend API Logs      (Morgan middleware)
    └─→ Frontend Errors       (Console, Sentry-ready)
    
Performance Monitoring
    │
    ├─→ Firebase Performance
    ├─→ Cloud Monitoring
    └─→ Custom metrics

Cost Monitoring
    │
    ├─→ Firebase Usage Dashboard
    ├─→ Cloud Billing Alerts
    └─→ Budget notifications

Security Monitoring
    │
    ├─→ Audit Logs (Firestore)
    ├─→ Failed Auth Attempts
    └─→ Unusual Activity Alerts
```

---

This architecture is designed for:
- **Scalability**: Auto-scales with demand
- **Reliability**: Built on Google Cloud infrastructure
- **Security**: Multiple layers of protection
- **Performance**: Global CDN, optimized queries
- **Maintainability**: Clean separation of concerns
- **Cost-effectiveness**: Pay only for what you use
