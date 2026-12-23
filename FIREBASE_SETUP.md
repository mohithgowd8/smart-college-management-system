# Firebase Setup Guide (Cloud Firestore + Auth + Storage)

Out of the box, this application runs against a **real local Node.js + SQLite REST API server** (`server/index.mjs`) with scrypt password hashing, HMAC session tokens, server-side RBAC, department-level restrictions, and atomic ACID fee transactions—so all four portals work immediately without external cloud keys.

To connect the **Firebase Authentication + Cloud Firestore + Firebase Storage** backend (already fully implemented in `src/services/firebaseRepository.ts`, `firestore.rules`, and `storage.rules`):

## 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create a **Cloud Firestore** database (Production mode).
4. Enable **Firebase Storage** (optional, for syllabus PDFs/receipts).
5. Register a **Web App** under Project Settings and copy its config object.

## 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Firebase keys:

```env
VITE_DATA_PROVIDER=firebase
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## 3. Deploy Security Rules & Indexes
Install Firebase CLI (`npm install -g firebase-tools`), login, and deploy:

```bash
firebase login
firebase use <your_project_id>
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## 4. Seed Role Accounts & Initial Data
Download a Service Account JSON from **Project Settings → Service Accounts** (never commit it or expose it in frontend code!), then run:

```bash
npm install -D firebase-admin
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json npm run seed:firestore
```

This creates the 4 role users (`hod.cse@sicms.edu`, `faculty.cse@sicms.edu`, `ao@sicms.edu`, `placement@sicms.edu`) with password `Campus@2026` (or `SEED_DEFAULT_PASSWORD`) and sets their `users/{uid}` documents with `role` and `departmentId`.

## 5. Deploy Frontend
- **Firebase Hosting**: `npm run build && firebase deploy --only hosting`
- **Vercel**: Import repository, add the `VITE_FIREBASE_*` environment variables, deploy (`vercel.json` handles SPA rewrites).

## Using Firebase Local Emulators (Optional)
Since Java is installed, you can run the local emulators without touching production:
```env
VITE_DATA_PROVIDER=firebase
VITE_USE_FIREBASE_EMULATORS=true
```
Then start `firebase emulators:start` and seed against `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`.
