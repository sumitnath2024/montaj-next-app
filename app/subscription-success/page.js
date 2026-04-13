"use client";

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { db } from '../../firebase/config';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';
import { sendEmail } from '../components/lib/email.js'; // <-- 1. IMPORT ADDED

// Helper component for different status messages
const StatusDisplay = ({ status, message }) => {
    switch (status) {
        case 'verifying':
            return (
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-t-transparent border-blue-500 rounded-full animate-spin mx-auto"></div>
                    <h2 className="text-2xl font-semibold mt-4">Verifying Subscription...</h2>
                    <p className="text-gray-600 mt-2">Please do not refresh or close this page.</p>
                </div>
            );
        case 'success':
            return (
                <div className="text-center">
                    <i className="fas fa-check-circle text-6xl text-green-500"></i>
                    <h2 className="text-2xl font-semibold mt-4">Subscription Activated!</h2>
                    <p className="text-gray-600 mt-2">{message}</p>
                    <Link href="/digital-library" className="mt-6 inline-block bg-purple-500 text-white font-semibold py-2 px-6 rounded-md hover:bg-purple-600 transition-all">
                        Start Reading
                    </Link>
                </div>
            );
        case 'failed':
            return (
                <div className="text-center">
                    <i className="fas fa-times-circle text-6xl text-red-500"></i>
                    <h2 className="text-2xl font-semibold mt-4">Subscription Failed</h2>
                    <p className="text-gray-600 mt-2">{message}</p>
                    <Link href="/subscribe" className="mt-6 inline-block bg-gray-500 text-white font-semibold py-2 px-6 rounded-md hover:bg-gray-600 transition-all">
                        Try Again
                    </Link>
                </div>
            );
        default:
            return null;
    }
};

export default function SubscriptionSuccessPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [status, setStatus] = useState('verifying'); // verifying, success, failed
    const [message, setMessage] = useState('');

    useEffect(() => {
        const transactionId = searchParams.get('txnId');
        if (!transactionId) {
            setStatus('failed');
            setMessage('No transaction ID found.');
            return;
        }
        
        if (authLoading) return; // Wait for user

        if (!user) {
            router.push(`/login?redirect=/subscription-success?txnId=${transactionId}`);
            return;
        }

        const verifySubscription = async () => {
            try {
                // 1. Check PhonePe's API for the status
                const statusResponse = await fetch(`https://us-central1-montaj-89fe5.cloudfunctions.net/api/check-payment-status/${transactionId}`);
                if (!statusResponse.ok) throw new Error('Failed to fetch payment status.');
                
                const statusData = await statusResponse.json();

                // 2. Get our internal transaction record
                const txnRef = doc(db, 'transactions', transactionId);
                const txnSnap = await getDoc(txnRef);
                if (!txnSnap.exists()) throw new Error('Transaction record not found.');
                
                const txnData = txnSnap.data();

                // 3. Check if user ID matches
                if (txnData.userId !== user.uid) {
                    throw new Error('Transaction user mismatch. Please contact support.');
                }
                
                // 4. Check if already processed
                if (txnData.status === 'SUCCESS') {
                    setStatus('success');
                    setMessage('Your subscription is already active.');
                    return;
                }

                // 5. Check payment success
                if (statusData.state === 'COMPLETED' || statusData.code === 'PAYMENT_SUCCESS') {
                    // --- PAYMENT IS SUCCESSFUL ---
                    
                    // 6. Grant entitlement: Update user's profile
                    const userRef = doc(db, 'users', user.uid);
                    const duration = txnData.durationDays || 30; // Default to 30 days
                    const expiryDate = new Date();
                    expiryDate.setDate(expiryDate.getDate() + duration);

                    await updateDoc(userRef, {
                        subscriptionStatus: 'active',
                        subscriptionExpiry: expiryDate, // Firestore will convert Date object to Timestamp
                        lastSubscriptionId: transactionId,
                        lastSubscribedAt: serverTimestamp()
                    });

                    // 7. Update our internal transaction record to 'SUCCESS'
                    await updateDoc(txnRef, {
                        status: 'SUCCESS',
                        phonePeResponse: statusData
                    });

                    // --- 8. SEND CONFIRMATION EMAIL (NEW LOGIC) ---
                    try {
                        const userEmail = user.email;
                        const subject = "আপনার মন্টাজ সাবস্ক্রিপশন সফল হয়েছে (Subscription Activated)";
                        const emailHtml = `
                            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                                <h2 style="color: #4A4A4A;">প্রিয় গ্রাহক,</h2>
                                <p>আপনার মন্টাজ প্রিমিয়াম সাবস্ক্রিপশন সফলভাবে সক্রিয় করা হয়েছে।</p>
                                <p>আপনি এখন আমাদের ডিজিটাল লাইব্রেরির সমস্ত প্রিমিয়াম কন্টেন্ট অ্যাক্সেস করতে পারবেন।</p>
                                
                                <h3 style="color: #4A4A4A;">সাবস্ক্রিপশনের বিবরণ:</h3>
                                <ul>
                                    <li><strong>প্ল্যান:</strong> মন্টাজ প্রিমিয়াম (${duration} দিন)</li>
                                    <li><strong>লেনদেন আইডি:</strong> ${transactionId}</li>
                                    <li><strong>মেয়াদ শেষ হবে:</strong> ${expiryDate.toLocaleDateString()}</li>
                                </ul>
                                
                                <a href="${window.location.origin}/digital-library" 
                                   style="display: inline-block; background-color: #6B46C1; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 5px; margin-top: 20px;">
                                   এখনই পড়া শুরু করুন
                                </a>
                                
                                <p style="margin-top: 30px; font-size: 0.9em; color: #777;">
                                    ধন্যবাদ,<br>মন্টাজ টিম
                                </p>
                            </div>
                        `;
                        
                        await sendEmail(userEmail, subject, emailHtml);
                        
                    } catch (emailError) {
                        console.error("Subscription was successful, but failed to send email:", emailError);
                        // We do not set status to 'failed' here because the subscription
                        // WAS successful, only the email failed.
                    }
                    // --- END OF EMAIL LOGIC ---

                    setStatus('success');
                    setMessage(`Your subscription is active for ${duration} days.`);

                } else {
                    // --- PAYMENT FAILED or PENDING ---
                    await updateDoc(txnRef, {
                        status: 'FAILED',
                        phonePeResponse: statusData
                    });
                    setStatus('failed');
                    setMessage(`Payment ${statusData.state}. ${statusData.message || ''}`);
                }

            } catch (err) {
                console.error("Verification failed:", err);
                setStatus('failed');
                setMessage(err.message || "An error occurred during verification.");
            }
        };

        verifySubscription();
    }, [searchParams, user, authLoading, router]);

    return (
        <div className="mx-auto max-w-lg px-4 py-20">
            <div className="bg-white shadow-lg rounded-lg p-8 md:p-12">
                <StatusDisplay status={status} message={message} />
            </div>
        </div>
    );
}