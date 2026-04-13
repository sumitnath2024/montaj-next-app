// EbookActionButtons.js

"use client";

import { useAuth } from "../context/AuthContext";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useModal } from "../context/ModalContext";
import { toast } from "react-hot-toast"; // <-- 1. IMPORT ADDED

// A simple loading spinner component
const ButtonSpinner = () => (
    <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
);

// A placeholder for a loading skeleton
const LoadingSkeleton = () => (
    <div className="space-y-3">
        <div className="w-full h-12 bg-gray-200 rounded-md animate-pulse"></div>
        <div className="w-full h-12 bg-gray-200 rounded-md animate-pulse"></div>
    </div>
);

export default function EbookActionButtons({ book }) {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { openModal } = useModal(); 

    // State for entitlements (what the user has access to)
    const [entitlements, setEntitlements] = useState({
        isSubscribed: false,
        hasPurchased: false,
        isLoading: true, // Start in loading state
    });

    // State for button actions (e.g., adding to library)
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [feedback, setFeedback] = useState('');

    /**
     * useEffect to fetch user's entitlements (subscription status and purchase history for this book)
     * This runs whenever the user or authentication loading state changes.
     */
    useEffect(() => {
        const fetchEntitlements = async () => {
            if (authLoading) {
                setEntitlements({ isSubscribed: false, hasPurchased: false, isLoading: true });
                return;
            }
            if (!user) {
                setEntitlements({ isSubscribed: false, hasPurchased: false, isLoading: false });
                return;
            }

            try {
                // 1. Check Subscription Status from the user object
                const now = new Date();
                const expiry = user.subscriptionExpiry?.toDate(); // Convert Firestore Timestamp to Date
                const userIsSubscribed = user.subscriptionStatus === 'active' && expiry > now;

                // --- ADD THIS CONSOLE LOG ---
                console.log(
                    "EbookActionButtons: User Subscription Check", 
                    { 
                        isSubscribed: userIsSubscribed, 
                        status: user.subscriptionStatus, 
                        expiryDate: expiry, 
                        isExpired: expiry ? expiry <= now : 'N/A' 
                    }
                );
                // --- END OF CONSOLE LOG ---

                // 2. Check if this specific book has been purchased
                const purchaseRef = doc(db, 'users', user.uid, 'purchasedEbooks', book.id);
                const purchaseSnap = await getDoc(purchaseRef);
                const userHasPurchased = purchaseSnap.exists();

                // 3. Update state with the fetched entitlements
                setEntitlements({
                    isSubscribed: userIsSubscribed,
                    hasPurchased: userHasPurchased,
                    isLoading: false,
                });
            } catch (error) {
                console.error("Error fetching user entitlements:", error);
                setEntitlements({ isSubscribed: false, hasPurchased: false, isLoading: false });
            }
        };

        fetchEntitlements();
    }, [user, authLoading, book.id]);

    /**
     * Handles all button clicks
     */
    const handleAction = async (actionType) => {
        setFeedback('');
        
        // --- Actions that require login ---
        // FIX APPLIED HERE: Do not require login if action is not 'readSample' AND user is not logged in AND book is NOT free.
        if (actionType !== 'readSample' && !user && book.accessModel !== 'free') { 
            // <-- 2. TOAST MESSAGE ADDED (Bengali)
            toast.error("অনুগ্রহ করে লগইন করুন।"); 
            
            openModal('login'); // <-- 3. MODAL OPENS AFTER TOAST
            return;
        }

        switch (actionType) {
            case 'readFullBook':
                if (book.fullUrl) {
                    router.push(`/epub-reader?url=${encodeURIComponent(book.fullUrl)}&bookId=${book.id}`);
                }
                break;

            case 'readSample':
                if (book.sampleUrl) {
                    router.push(`/epub-reader?url=${encodeURIComponent(book.sampleUrl)}&bookId=${book.id}`);
                }
                break;
            
            case 'addToLibrary':
                setIsActionLoading(true);

                // --- THIS IS THE FIX ---
                // The logic is now simplified. Since this button is ONLY
                // rendered if the user has full access, we can safely
                // add the fullUrl.
                try {
                    const libraryRef = doc(db, 'users', user.uid, 'e-library', book.id);
                    await setDoc(libraryRef, {
                        name: book.name,
                        author: book.author,
                        coverUrl: book.coverUrl,
                        
                        // Always save the full epubUrl because user has access
                        epubUrl: book.fullUrl, 
                        
                        accessModel: book.accessModel,
                        addedDate: serverTimestamp()
                    });
                    
                    // Always show the simple success message
                    setFeedback("Successfully added to your library!");

                } catch (error) {
                    console.error("Error adding book to library: ", error);
                    setFeedback("Failed to add book. Please try again.");
                } finally {
                    setIsActionLoading(false);
                }
                break;
                // --- END OF FIX ---

            case 'buyNow':
                // Redirect to a dedicated payment page.
                // This page will handle the API call to `index.js`
                router.push(`/buy-ebook?bookId=${book.id}&amount=${book.sellPrice}`);
                break;

            case 'subscribe':
                // Redirect to the subscription page
                router.push('/subscribe');
                break;
            
            default:
                break;
        }
    };

    /**
     * Renders the correct set of buttons based on entitlements and book access model
     */
    const renderActionButtons = () => {
        const { isSubscribed, hasPurchased } = entitlements;
        
        // --- Condition 1: User has full access ---
        // Access is granted if:
        // 1. The book is free
        // 2. The user has purchased it
        // 3. The user is subscribed AND the book is 'subscription' or 'both'
        const hasFullAccess = 
            book.accessModel === 'free' || 
            hasPurchased || 
            (isSubscribed && (book.accessModel === 'subscription' || book.accessModel === 'both'));

        if (hasFullAccess) {
            return (
                <>
                    {book.fullUrl && (
                        <button 
                            onClick={() => handleAction('readFullBook')}
                            className="w-full text-center py-3 px-4 bg-orange-500 text-white font-semibold rounded-md hover:bg-orange-600 transition-all shadow-sm"
                        >
                            <i className="fas fa-book-open mr-2"></i>লেখাটি পড়ুন
                        </button>
                    )}
                    {/* The Add to Library button should only be available if the user is logged in, regardless of access model being 'free' */}
                    {user && (
                        <button 
                            onClick={() => handleAction('addToLibrary')}
                            disabled={isActionLoading}
                            className="w-full text-center py-3 px-4 bg-blue-500 text-white font-semibold rounded-md hover:bg-blue-600 transition-all shadow-sm disabled:bg-blue-300 flex justify-center items-center"
                        >
                            {isActionLoading ? <ButtonSpinner /> : "লাইব্রেরিতে সংগ্রহ করুন"}
                        </button>
                    )}
                </>
            );
        }

        // --- Condition 2: User does NOT have full access ---
        // Show purchase/subscription options
        return (
            <>
                {/* Show "Buy Now" button if model is 'payment' or 'both' */}
                {(book.accessModel === 'payment' || book.accessModel === 'both') && (
                    <button 
                        onClick={() => handleAction('buyNow')}
                        className="w-full text-center py-3 px-4 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition-all shadow-sm"
                    >
                        <i className="fas fa-shopping-cart mr-2"></i>এখনই কিনুন (₹{book.sellPrice || 0})
                    </button>
                )}

                {/* Show "Subscribe" button if model is 'subscription' or 'both' */}
                {(book.accessModel === 'subscription' || book.accessModel === 'both') && (
                    <button 
                        onClick={() => handleAction('subscribe')}
                        className="w-full text-center py-3 px-4 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 transition-all shadow-sm"
                    >
                        <i className="fas fa-star mr-2"></i>সাবস্ক্রিপশন-এর সাথে পড়ুন
                    </button>
                )}

                {/* Show "Read Sample" button if a sample exists */}
                {book.sampleUrl && (
                    <button 
                        onClick={() => handleAction('readSample')}
                        className="w-full text-center py-3 px-4 bg-stone-800 text-white font-semibold rounded-md hover:bg-stone-900 transition-all shadow-sm"
                    >
                        নমুনা পড়ুন
                    </button>
                )}
            </>
        );
    };

    // Show loading skeleton while checking auth or entitlements
    if (authLoading || entitlements.isLoading) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="space-y-3">
            {renderActionButtons()}
            {feedback && <p className="text-center text-sm mt-3 font-medium text-green-600">{feedback}</p>}
        </div>
    );
}