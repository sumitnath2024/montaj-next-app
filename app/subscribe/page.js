"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { db } from '../../firebase/config';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';
import IconMenu from '../components/layout/IconMenu'; // <-- 1. IMPORT ADDED

const ButtonSpinner = () => (
    <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
);

// Hardcoded subscription details (from your index.js)
const SUBSCRIPTION_PLAN = {
    name: "Montaj Premium Subscription",
    amount: 1,
    durationDays: 30,
    description: "Access all Subscription based e-books in our digital library."
};

export default function SubscribePage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    
    const [processing, setProcessing] =useState(false);
    const [error, setError] = useState(null);

    // Check if user is already subscribed
    const isSubscribed = user?.subscriptionStatus === 'active' && user?.subscriptionExpiry?.toDate() > new Date();

    const handleSubscribe = async () => {
        setProcessing(true);
        setError(null);

        if (!user) {
            router.push('/login?redirect=/subscribe');
            return;
        }

        // 1. Create a unique transaction ID
        const transactionId = `sub_${user.uid.substring(0, 5)}_${Date.now()}`;

        try {
            // 2. Create a 'PENDING' transaction document
            const txnRef = doc(db, 'transactions', transactionId);
            await setDoc(txnRef, {
                userId: user.uid,
                amount: SUBSCRIPTION_PLAN.amount,
                status: 'PENDING',
                type: 'subscription-purchase',
                durationDays: SUBSCRIPTION_PLAN.durationDays,
                createdAt: serverTimestamp()
            });

            // 3. Fetch PhonePe Auth Token
            const tokenResponse = await fetch('https://us-central1-montaj-89fe5.cloudfunctions.net/api/fetchAuthToken');
            if (!tokenResponse.ok) throw new Error('Failed to get auth token.');
            const { accessToken } = await tokenResponse.json();

            // 4. Call our backend to initiate the subscription payment
            const paymentResponse = await fetch('https://us-central1-montaj-89fe5.cloudfunctions.net/api/initiate-subscription-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    transactionId: transactionId,
                    authToken: accessToken
                }),
            });

            const paymentData = await paymentResponse.json();

            if (paymentData.success && paymentData.redirectUrl) {
                // 5. Redirect user to PhonePe
                window.location.href = paymentData.redirectUrl;
            } else {
                throw new Error(paymentData.error || 'Failed to initiate subscription.');
            }
        } catch (err) {
            console.error("Subscription initiation failed:", err);
            setError(err.message || "An error occurred. Please try again.");
            setProcessing(false);
            // Optionally update transaction to 'FAILED'
            try {
                await setDoc(doc(db, 'transactions', transactionId), { status: 'FAILED' }, { merge: true });
            } catch (e) { console.error("Failed to update transaction to FAILED", e)}
        }
    };

    if (authLoading) {
        return <div className="flex justify-center items-center h-screen"><p>Loading...</p></div>;
    }

    if (isSubscribed) {
        return (
            // <-- 2. WRAPPER ADDED
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-2 py-1">
                <IconMenu /> {/* <-- 3. ICON MENU ADDED */}
                
                {/* Changed "py-12" to "my-12" (margin) */}
                <div className="mx-auto max-w-lg px-4 my-12 text-center"> 
                    <div className="bg-white shadow-lg rounded-lg p-8">
                        <i className="fas fa-check-circle text-5xl text-green-500 mb-4"></i>
                        <h1 className="text-2xl font-bold">You are Already Subscribed!</h1>
                        <p className="text-gray-700 mt-2">
                            Your subscription is active until {user.subscriptionExpiry.toDate().toLocaleDateString()}.
                        </p>
                        <Link href="/digital-library" className="mt-6 inline-block bg-blue-500 text-white font-semibold py-2 px-6 rounded-md hover:bg-blue-600 transition-all">
                            Browse Library
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        // <-- 2. WRAPPER ADDED
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-2 py-1">
            <IconMenu /> {/* <-- 3. ICON MENU ADDED */}
            
             {/* Changed "py-12" to "my-12" (margin) */}
            <div className="mx-auto max-w-lg px-4 my-12">
                <div className="bg-white shadow-lg rounded-lg overflow-hidden">
                    <div className="p-8 md:p-10">
                        <h1 className="text-3xl font-bold text-center text-gray-900">মন্তাজ সদস্যতা</h1>
                        <p className="text-center text-gray-600 mt-2">{SUBSCRIPTION_PLAN.description}</p>
                        
                        <div className="text-center bg-gray-50 rounded-lg p-6 my-6">
                            <span className="text-5xl font-extrabold text-purple-600">₹{SUBSCRIPTION_PLAN.amount}</span>
                            <span className="text-lg text-gray-600"> / {SUBSCRIPTION_PLAN.durationDays} days</span>
                        </div>

                        <ul className="space-y-2 text-gray-700">
                            <li className="flex items-center">
                                <i className="fas fa-check text-green-500 mr-2"></i>
                                Access to all subscription-based books.
                            </li>
                            <li className="flex items-center">
                                <i className="fas fa-check text-green-500 mr-2"></i>
                                Read anytime, anywhere.
                            </li>
                            <li className="flex items-center">
                                <i className="fas fa-check text-green-500 mr-2"></i>
                                Support our authors and creators.
                            </li>
                        </ul>
                        
                        <button
                            onClick={handleSubscribe}
                            disabled={processing || !user}
                            className="w-full text-center mt-8 py-3 px-4 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 transition-all shadow-sm disabled:bg-purple-300 flex justify-center items-center"
                        >
                            {processing ? <ButtonSpinner /> : `Subscribe Now`}
                        </button>
                        {!user && !authLoading && (
                            <p className="text-center text-sm text-red-500 mt-3">
                                Please <Link href="/login?redirect=/subscribe" className="font-bold underline">log in</Link> to subscribe.
                            </p>
                        )}
                        {error && <p className="text-red-500 text-center mt-4">{error}</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}