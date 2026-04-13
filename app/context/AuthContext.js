// app/context/AuthContext.js
"use client";

import { createContext, useState, useEffect, useContext } from 'react';
import { auth, db, getMessagingInstance } from '../../firebase/config';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  sendPasswordResetEmail 
} from "firebase/auth";
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  arrayUnion, 
  onSnapshot // Import onSnapshot
} from "firebase/firestore";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Keep a reference to the user snapshot listener
    let unsubscribeFromUser = () => {};

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // Unsubscribe from the previous user's listener
      unsubscribeFromUser();

      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        
        // Use onSnapshot to listen for real-time changes
        unsubscribeFromUser = onSnapshot(userDocRef, (userDoc) => {
          if (userDoc.exists()) {
            setUser({ uid: firebaseUser.uid, email: firebaseUser.email, ...userDoc.data() });
          } else {
            // This case might happen if user doc creation failed during signup
            setUser({ uid: firebaseUser.uid, email: firebaseUser.email });
          }
          setLoading(false);
        }, (error) => {
          console.error("Error listening to user document:", error);
          setUser({ uid: firebaseUser.uid, email: firebaseUser.email }); // Set minimal user on error
          setLoading(false);
        });

      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe(); // Unsubscribe from auth state changes
      unsubscribeFromUser(); // Unsubscribe from user document snapshots
    };
  }, []);

  const signup = async (email, password, name, phone, address) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    // Create a user document in Firestore
    return setDoc(doc(db, 'users', cred.user.uid), {
      name,
      phone,
      address,
      role: 'customer',
      createdAt: new Date()
      // Note: subscription fields will be added upon purchase, not here.
    });
  };

  const login = async (email, password) => {
    // 1. Sign in the user
    const cred = await signInWithEmailAndPassword(auth, email, password);

    // 2. After login, try to get FCM token
    try {
      const messaging = getMessagingInstance();

      if (messaging) {
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
          const fcmToken = await messaging.getToken({
            vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
          });

          if (fcmToken) {
            // 3. Save the token to Firestore
            const userDocRef = doc(db, 'users', cred.user.uid);
            await updateDoc(userDocRef, {
              fcmTokens: arrayUnion(fcmToken) // arrayUnion prevents duplicates
            });
          } else {
            console.warn('No registration token available. Request permission to generate one.');
          }
        } else {
          console.warn('Notification permission was not granted.');
        }
      } else {
        console.warn('Firebase Messaging is not supported in this browser.');
      }
    } catch (error) {
      console.error('An error occurred during FCM token retrieval:', error);
    }

    // 4. Return the original login credential
    return cred;
  };

  const logout = () => {
    return signOut(auth);
  };

  const resetPassword = (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  // The value provided to consuming components
  const value = { 
    user, 
    loading, 
    signup, 
    login, 
    logout, 
    resetPassword 
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);