"use client";

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { db } from '../../firebase/config';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';
import { sendEmail } from '../components/lib/email.js'; // <-- 1. IMPORT ADDED
import IconMenu from '../components/layout/IconMenu';

// Helper component for different status messages
const StatusDisplay = ({ status, message, bookId, type }) => {
    // Determine the correct "success" link
    const successLink = type === 'ebook-purchase' ? `/digital-library/${bookId}` : '/digital-library';
    const successButtonText = type === 'ebook-purchase' ? 'Go to Your Book' : 'Browse Library';
    const failLink = type === 'ebook-purchase' ? `/digital-library/${bookId}` : '/subscribe';
    const failButtonText = 'Back';

    switch (status) {
        case 'verifying':
            return (
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-t-transparent border-blue-500 rounded-full animate-spin mx-auto"></div>
                    <h2 className="text-2xl font-semibold mt-4">Verifying Payment...</h2>
                    <p className="text-gray-600 mt-2">Please do not refresh or close this page.</p>
                </div>
            );
        case 'success':
            return (
                <div className="text-center">
                    <i className="fas fa-check-circle text-6xl text-green-500"></i>
                    <h2 className="text-2xl font-semibold mt-4">Payment Successful!</h2>
                    <p className="text-gray-600 mt-2">{message}</p>
                    <Link href={successLink} className="mt-6 inline-block bg-blue-500 text-white font-semibold py-2 px-6 rounded-md hover:bg-blue-600 transition-all">
                        {successButtonText}
                    </Link>
                </div>
            );
        case 'failed':
            return (
                <div className="text-center">
                    <i className="fas fa-times-circle text-6xl text-red-500"></i>
                    <h2 className="text-2xl font-semibold mt-4">Payment Failed</h2>
                    <p className="text-gray-600 mt-2">{message}</p>
                    <Link href={failLink} className="mt-6 inline-block bg-gray-500 text-white font-semibold py-2 px-6 rounded-md hover:bg-gray-600 transition-all">
                        {failButtonText}
                    </Link>
                </div>
            );
        default:
            return null;
    }
};

export default function PaymentSuccessEbookPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [status, setStatus] = useState('verifying'); // verifying, success, failed
    const [message, setMessage] = useState('');
    const [bookId, setBookId] = useState(null);
    const [purchaseType, setPurchaseType] = useState(null);

    useEffect(() => {
        const transactionId = searchParams.get('txnId');
        if (!transactionId) {
            setStatus('failed');
            setMessage('No transaction ID found.');
            return;
        }
        
        if (authLoading) return; // Wait for user to be loaded

        if (!user) {
            router.push(`/login?redirect=/payment-success-ebook?txnId=${transactionId}`);
            return;
        }

        const verifyPayment = async () => {
            try {
                // 1. Check PhonePe's API for the status
                // --- ⚠️ NOTE: Switched to cloud function URL from previous examples ---
                const statusResponse = await fetch(`https://us-central1-montaj-89fe5.cloudfunctions.net/api/check-payment-status/${transactionId}`);
                if (!statusResponse.ok) throw new Error('Failed to fetch payment status.');
                
                const statusData = await statusResponse.json();

                // 2. Get our internal transaction record
                const txnRef = doc(db, 'transactions', transactionId);
                const txnSnap = await getDoc(txnRef);
                if (!txnSnap.exists()) throw new Error('Transaction record not found.');
                
                const txnData = txnSnap.data();
                setBookId(txnData.bookId); // Set bookId (will be null for subscriptions, which is fine)
                setPurchaseType(txnData.type); // Set purchase type

                // 3. Check if user ID matches
                if (txnData.userId !== user.uid) {
                    throw new Error('Transaction user mismatch. Please contact support.');
                }
                
                // 4. Check if already processed
                if (txnData.status === 'SUCCESS') {
                    setStatus('success');
                    setMessage('This purchase has already been verified.');
                    return;
                }

                // 5. Check payment success
                if (statusData.state === 'COMPLETED' || statusData.code === 'PAYMENT_SUCCESS') {
                    // --- PAYMENT IS SUCCESSFUL ---
                    
                    // 6. GRANT ENTITLEMENTS (based on type)
                    if (txnData.type === 'ebook-purchase') {
                        const purchaseRef = doc(db, 'users', user.uid, 'purchasedEbooks', txnData.bookId);
                        await setDoc(purchaseRef, {
                            purchasedAt: serverTimestamp(),
                            amount: txnData.amount,
                            transactionId: transactionId,
                            bookName: txnData.bookName
                        });
                        setMessage('You have successfully purchased the book!');

                        // --- 2. SEND E-BOOK EMAIL (ENGLISH) ---
                        try {
                            const userEmail = user.email;
                            const subject = "Your Montaj E-book Purchase Confirmation"; // <-- ENGLISH
                            const emailHtml = `
                                <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                                    <h2 style="color: #4A4A4A;">Thank you for your purchase!</h2>
                                    <p>You have successfully purchased the following e-book:</p>
                                    
                                    <h3 style="color: #4A4A4A;">Order Details:</h3>
                                    <ul>
                                        <li><strong>Book:</strong> ${txnData.bookName}</li>
                                        <li><strong>Price:</strong> ₹${txnData.amount}</li>
                                        <li><strong>Transaction ID:</strong> ${transactionId}</li>
                                    </ul>
                                    
                                    <p>You can access your new e-book directly from your library.</p>
                                    
                                    <a href="${window.location.origin}/digital-library/${txnData.bookId}" 
                                       style="display: inline-block; background-color: #F97316; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 5px; margin-top: 20px;">
                                       Go to Your Book
                                    </a>
                                    
                                    <p style="margin-top: 30px; font-size: 0.9em; color: #777;">
                                        Thank you,<br>The Montaj Team
                                    </p>
                                </div>
                            `; // <-- END ENGLISH
                            await sendEmail(userEmail, subject, emailHtml);
                        } catch (emailError) {
                            console.error("Purchase was successful, but failed to send e-book email:", emailError);
                        }
                        // --- END E-BOOK EMAIL ---

                    } else if (txnData.type === 'subscription-purchase') {
                        const userRef = doc(db, 'users', user.uid);
                        const duration = txnData.durationDays || 30;
                        const expiryDate = new Date();
                        expiryDate.setDate(expiryDate.getDate() + duration);

                        await updateDoc(userRef, {
                            subscriptionStatus: 'active',
                            subscriptionExpiry: expiryDate,
                            lastSubscriptionId: transactionId,
                            lastSubscribedAt: serverTimestamp()
                        });
                        setMessage(`Your subscription is active for ${duration} days.`);

                        // --- 3. SEND SUBSCRIPTION EMAIL (ENGLISH) ---
                        try {
                            const userEmail = user.email;
                            const subject = "Your Montaj Subscription is Successful"; // <-- ENGLISH
                            const emailHtml = `
                                <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                                    <h2 style="color: #4A4A4A;">Dear Customer,</h2>
                                    <p>Your Montaj Premium subscription has been successfully activated.</p>
                                    
                                    <h3 style="color: #4A4A4A;">Subscription Details:</h3>
                                    <ul>
                                        <li><strong>Plan:</strong> Montaj Premium (${duration} days)</li>
                                        <li><strong>Transaction ID:</strong> ${transactionId}</li>
                                        <li><strong>Expires On:</strong> ${expiryDate.toLocaleDateString()}</li>
                                    </ul>
                                    
                                    <a href="${window.location.origin}/digital-library" 
                                       style="display: inline-block; background-color: #6B46C1; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 5px; margin-top: 20px;">
                                       Start Reading Now
                                    </a>
                                    
                                    <p style="margin-top: 30px; font-size: 0.9em; color: #777;">
                                        Thank you,<br>The Montaj Team
                                    </p>
                                </div>
                            `; // <-- END ENGLISH
                            await sendEmail(userEmail, subject, emailHtml);
                        } catch (emailError) {
                            console.error("Subscription was successful, but failed to send email:", emailError);
                        }
                        // --- END SUBSCRIPTION EMAIL ---
                    }

                    // 7. Update our internal transaction record to 'SUCCESS'
                    await updateDoc(txnRef, {
                        status: 'SUCCESS',
                        phonePeResponse: statusData
                    });

                    setStatus('success');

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

        verifyPayment();
    }, [searchParams, user, authLoading, router]);

    return (
        <div className="mx-auto max-w-lg px-4 py-20">
		<IconMenu />
            <div className="bg-white shadow-lg rounded-lg p-8 md:p-12">
                <StatusDisplay status={status} message={message} bookId={bookId} type={purchaseType} />
            </div>
        </div>
    );
}