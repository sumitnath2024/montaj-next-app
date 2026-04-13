// app/subscription-status/page.js
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { db } from '../../firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import IconMenu from '../components/layout/IconMenu';

export default function SubscriptionStatusPage() {
  const { user, loading: authLoading } = useAuth();
  // State holds subscription status and the calculated/found end date
  const [subscription, setSubscription] = useState({
    status: 'loading', // 'loading', 'active', 'expired', 'none', 'error'
    endDate: null
  });
  const [errorMessage, setErrorMessage] = useState("");

  // --- THIS IS THE MAIN LOGIC CHANGE ---
  useEffect(() => {
    if (authLoading) {
      return; // Wait for user to be loaded
    }

    if (!user) {
      setSubscription({ status: 'error', endDate: null });
      setErrorMessage("Please log in to view your subscription status.");
      return;
    }

    const fetchSubscription = async () => {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const userData = userDoc.data();
          const lastSubscribedTimestamp = userData.lastSubscribedAt;

          if (lastSubscribedTimestamp) {
            // User has subscribed at least once. Now, check if it's active.
            const subscriptionStartDate = lastSubscribedTimestamp.toDate();
            
            // --- Assumption: Subscription is for 1 year (365 days) ---
            const SUBSCRIPTION_DURATION_DAYS = 30;
            
            const expirationDate = new Date(subscriptionStartDate.getTime());
            expirationDate.setDate(expirationDate.getDate() + SUBSCRIPTION_DURATION_DAYS);

            const currentDate = new Date();

            if (currentDate < expirationDate) {
              // --- ACTIVE ---
              setSubscription({
                status: 'active',
                endDate: expirationDate // Pass the calculated JS Date
              });
            } else {
              // --- EXPIRED ---
              setSubscription({
                status: 'expired',
                endDate: expirationDate // Pass the expired date
              });
            }
          } else {
            // --- NEVER SUBSCRIBED ---
            setSubscription({ status: 'none', endDate: null });
          }
        } else {
          setSubscription({ status: 'error', endDate: null });
          setErrorMessage("Could not find your user details.");
        }
      } catch (err) {
        console.error("Error fetching subscription status:", err);
        setSubscription({ status: 'error', endDate: null });
        setErrorMessage("An error occurred while fetching your status.");
      }
    };

    fetchSubscription();

  }, [user, authLoading]);

  // Helper function to format the date
  // This now handles both JS Date objects and Firestore Timestamps
  const formatDate = (dateObject) => {
    if (!dateObject) return "N/A";

    let dateToFormat = dateObject;
    
    // Convert Firestore Timestamp to JS Date if needed
    if (dateObject.toDate) { 
      dateToFormat = dateObject.toDate();
    }

    // Format the JS Date
    if (dateToFormat instanceof Date) {
      return dateToFormat.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
    
    return "N/A";
  };

  // --- Render Functions for each state ---

  const renderLoading = () => (
    <div className="text-center">
      <i className="fas fa-spinner fa-spin text-4xl text-orange-500"></i>
      <p className="mt-4 text-stone-600">Loading Subscription Status...</p>
    </div>
  );

  const renderError = () => (
    <div className="text-center bg-red-50 border border-red-200 p-8 rounded-lg">
      <i className="fas fa-exclamation-triangle text-5xl text-red-500 mb-4"></i>
      <h2 className="text-2xl font-serif font-semibold text-red-800">Error</h2>
      <p className="mt-2 text-red-700">{errorMessage}</p>
    </div>
  );

  const renderActive = () => (
    <div className="text-center bg-green-50 border border-green-200 p-8 rounded-lg">
      <i className="fas fa-check-circle text-5xl text-green-500 mb-4"></i>
      <h2 className="text-2xl font-serif font-semibold text-green-800">Subscription Active</h2>
      <p className="mt-2 text-stone-700 text-lg">
        Thank you for being a subscriber!
      </p>
      <div className="mt-6 bg-white p-4 rounded-md shadow-sm border">
        <p className="text-sm text-stone-600">Your access is valid until:</p>
        <p className="text-2xl font-bold text-stone-800">
          {formatDate(subscription.endDate)}
        </p>
      </div>
    </div>
  );

  const renderExpired = () => (
    <div className="text-center bg-yellow-50 border border-yellow-200 p-8 rounded-lg">
      <i className="fas fa-star text-5xl text-yellow-500 mb-4"></i>
      <h2 className="text-2xl font-serif font-semibold text-stone-800">Subscription Expired</h2>
      <p className="mt-2 text-stone-600 text-lg">
        Your last subscription expired on {formatDate(subscription.endDate)}.
      </p>
      <Link 
        href="/subscribe" 
        className="mt-8 inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg shadow-lg transition-colors"
      >
        Renew Subscription
      </Link>
    </div>
  );
  
  const renderNone = () => (
    <div className="text-center bg-stone-50 border border-stone-200 p-8 rounded-lg">
      <i className="fas fa-star text-5xl text-stone-400 mb-4"></i>
      <h2 className="text-2xl font-serif font-semibold text-stone-800">No Active Subscription</h2>
      <p className="mt-2 text-stone-600 text-lg">
        Get access to our premium content by subscribing.
      </p>
      <Link 
        href="/subscribe" 
        className="mt-8 inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg shadow-lg transition-colors"
      >
        Subscribe Now
      </Link>
    </div>
  );

  // Main render logic
  const renderStatus = () => {
    switch(subscription.status) {
      case 'loading':
        return renderLoading();
      case 'active':
        return renderActive();
      case 'expired':
        return renderExpired();
      case 'none':
        return renderNone();
      case 'error':
        return renderError();
      default:
        return renderLoading();
    }
  };

  return (
    <div className="bg-stone-50 min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <IconMenu />
        
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-md">
          {renderStatus()}
        </div>

      </div>
    </div>
  );
}