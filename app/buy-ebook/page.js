"use client";

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { db } from '../../firebase/config';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import IconMenu from '../components/layout/IconMenu'; // <-- 1. IMPORT ADDED

const ButtonSpinner = () => (
    <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
);

export default function BuyEbookPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    
    const [book, setBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState(null);

    const bookId = searchParams.get('bookId');

    // Effect to fetch book data
    useEffect(() => {
        if (authLoading) return; // Wait for auth to be ready
        if (!user) {
            router.push(`/login?redirect=/buy-ebook?bookId=${bookId}`);
            return;
        }

        if (!bookId) {
            setError("No book ID provided.");
            setLoading(false);
            return;
        }

        const fetchBook = async () => {
            try {
                const bookRef = doc(db, 'epub_library', bookId);
                const bookSnap = await getDoc(bookRef);

                if (bookSnap.exists()) {
                    setBook({ id: bookSnap.id, ...bookSnap.data() });
                } else {
                    setError("Book not found.");
                }
            } catch (err) {
                console.error("Error fetching book:", err);
                setError("Failed to load book details.");
            } finally {
                setLoading(false);
            }
        };

        fetchBook();
    }, [bookId, user, authLoading, router]);

    // Handle the payment initiation
    const handleBuyNow = async (finalPrice) => { // <-- Pass finalPrice here
        setProcessing(true);
        setError(null);

        if (!book) {
            setError("Book data is not loaded.");
            setProcessing(false);
            return;
        }

        // 1. Create a unique transaction ID
        const transactionId = `txn_${user.uid.substring(0, 5)}_${Date.now()}`;

        try {
            // 2. Create a 'PENDING' transaction document in Firestore
            const txnRef = doc(db, 'transactions', transactionId);
            await setDoc(txnRef, {
                userId: user.uid,
                bookId: book.id,
                bookName: book.name,
                amount: finalPrice, // <-- Use finalPrice
                originalAmount: book.sellPrice,
                discount: book.discount || 0,
                status: 'PENDING',
                type: 'ebook-purchase',
                createdAt: serverTimestamp()
            });

            // 3. Fetch PhonePe Auth Token from our backend
            const tokenResponse = await fetch('https://us-central1-montaj-89fe5.cloudfunctions.net/api/fetchAuthToken'); // Assuming your function is hosted
            if (!tokenResponse.ok) throw new Error('Failed to get auth token.');
            const { accessToken } = await tokenResponse.json();

            // 4. Call our backend to initiate the payment
            const paymentResponse = await fetch('https://us-central1-montaj-89fe5.cloudfunctions.net/api/initiate-payment-ebook', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: finalPrice, // <-- Use finalPrice
                    transactionId: transactionId,
                    authToken: accessToken
                }),
            });

            const paymentData = await paymentResponse.json();

            if (paymentData.success && paymentData.redirectUrl) {
                // 5. Redirect user to PhonePe payment page
                window.location.href = paymentData.redirectUrl;
            } else {
                throw new Error(paymentData.error || 'Failed to initiate payment.');
            }
        } catch (err) {
            console.error("Payment initiation failed:", err);
            setError(err.message || "An error occurred. Please try again.");
            setProcessing(false);
            // Optionally, update transaction doc to 'FAILED'
            try {
                await setDoc(doc(db, 'transactions', transactionId), { status: 'FAILED' }, { merge: true });
            } catch (e) { console.error("Failed to update transaction to FAILED", e)}
        }
    };

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><p>Loading book details...</p></div>;
    }

    if (error) {
        return <div className="flex justify-center items-center h-screen"><p className="text-red-500">{error}</p></div>;
    }

    if (!book) {
        return <div className="flex justify-center items-center h-screen"><p>Book not found.</p></div>;
    }

    // --- Price Calculation Logic ---
    const finalPrice = Math.round(book.sellPrice - (book.sellPrice * (book.discount || 0) / 100));
    const hasDiscount = book.discount > 0;
    // --- End of Price Calculation ---

    return (
        // <-- 2. ADDED PAGE WRAPPER for consistent layout
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-2 py-1">
            
            <IconMenu /> {/* <-- 3. ICON MENU COMPONENT ADDED */}

            {/* Changed "py-12" to "my-12" (margin) and removed "px-4" to fit inside wrapper */}
            <div className="mx-auto max-w-lg my-12">
                <h1 className="text-3xl font-bold text-center mb-8">আপনার ক্রয় নিশ্চিত করুন</h1>
                <div className="bg-white shadow-lg rounded-lg overflow-hidden">
                    <img 
                        src={book.coverUrl || 'https://placehold.co/600x400?text=No+Cover'} 
                        alt={book.name} 
                        className="w-full h-64 object-contain bg-gray-100"
                    />
                    <div className="p-6">
                        <h2 className="text-2xl font-semibold text-gray-800">{book.name}</h2>
                        <p className="text-lg text-gray-600 mt-1">by {book.author}</p>
                        
                        {/* --- Corrected Price Display --- */}
                        <div className="mt-4">
                            {hasDiscount ? (
                                <div className="flex items-baseline gap-3">
                                    <span className="text-4xl font-bold text-green-600">₹{finalPrice}</span>
                                    <span className="text-2xl line-through text-gray-500">₹{book.sellPrice}</span>
                                    <span className="px-2 py-1 bg-red-200 text-red-800 text-sm font-semibold rounded-md">
                                        {book.discount}% OFF
                                    </span>
                                </div>
                            ) : (
                                <p className="text-4xl font-bold text-gray-900">₹{book.sellPrice}</p>
                            )}
                        </div>
                        
                        <button
                            onClick={() => handleBuyNow(finalPrice)} // <-- Pass finalPrice
                            disabled={processing}
                            className="w-full text-center mt-6 py-3 px-4 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition-all shadow-sm disabled:bg-green-300 flex justify-center items-center"
                        >
                            {processing ? <ButtonSpinner /> : `Confirm & Pay ₹${finalPrice}`} 
                        </button>
                        {error && <p className="text-red-500 text-center mt-4">{error}</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}