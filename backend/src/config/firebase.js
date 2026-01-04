import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Firebase Admin SDK
let serviceAccount;

if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  // Use service account file
  serviceAccount = JSON.parse(
    await import('fs').then(fs => 
      fs.promises.readFile(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8')
    )
  );
} else {
  // Use environment variables
  serviceAccount = {
    type: 'service_account',
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
  };
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: `${process.env.FIREBASE_PROJECT_ID}.appspot.com`
});

export const db = admin.firestore();
export const auth = admin.auth();
export const storage = admin.storage();

export default admin;
