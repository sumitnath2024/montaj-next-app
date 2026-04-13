// firebase/config.js

import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import 'firebase/compat/auth';
import 'firebase/compat/storage';
import 'firebase/compat/functions';
import 'firebase/compat/messaging'; // Keep this import

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();
const auth = firebase.auth();
const storage = firebase.storage();
const functions = firebase.functions();

// ✅ NEW: Create a getter function for messaging
// This function will only be called on the client
const getMessagingInstance = () => {
  // Check for browser environment AND support
  if (typeof window !== 'undefined' && firebase.messaging.isSupported()) {
    return firebase.messaging();
  }
  return null;
};

// ✅ MODIFIED: Export the 'getMessagingInstance' function
export { db, auth, storage, functions, firebase, getMessagingInstance };