// app/components/BlogActionButtons.js
"use client";

import { useAuth } from "../context/AuthContext";
// ** ADDED FIREBASE IMPORTS FOR BOOKMARK LOGIC **
import { db } from "../../firebase/config"; // Assuming this is the correct path to your Firebase config
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useModal } from "../context/ModalContext";
import { toast } from "react-hot-toast";

// A placeholder for a loading skeleton
const LoadingSkeleton = () => (
    <div className="space-y-3">
        <div className="w-full h-12 bg-gray-200 rounded-md animate-pulse"></div>
    </div>
);

// ** CONSTANT FOR BOOKMARK COLLECTION NAME **
const BOOKMARKS_COLLECTION = "user_bookmarks";

export default function BlogActionButtons({ post }) {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { openModal } = useModal(); 

    // State for entitlements (what the user has access to)
    const [entitlements, setEntitlements] = useState({
        isSubscribed: false,
        isLoading: true, // Start in loading state
    });

    // ** NEW STATE FOR BOOKMARKING **
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [isBookmarkLoading, setIsBookmarkLoading] = useState(true);

    /**
     * useEffect to fetch user's subscription status.
     * (This logic is unchanged)
     */
    useEffect(() => {
        const fetchEntitlements = async () => {
            if (authLoading) {
                setEntitlements({ isSubscribed: false, isLoading: true });
                return;
            }
            if (!user) {
                setEntitlements({ isSubscribed: false, isLoading: false });
                return;
            }

            try {
                const now = new Date();
                // Assuming subscriptionExpiry is a Firebase Timestamp
                const expiry = user.subscriptionExpiry?.toDate();
                const userIsSubscribed = user.subscriptionStatus === 'active' && expiry > now;

                setEntitlements({
                    isSubscribed: userIsSubscribed,
                    isLoading: false,
                });
            } catch (error) {
                console.error("Error fetching user entitlements:", error);
                setEntitlements({ isSubscribed: false, isLoading: false });
            }
        };

        fetchEntitlements();
    }, [user, authLoading]);


    /**
     * ** NEW useEffect to fetch user's bookmark status. **
     */
    useEffect(() => {
        const checkBookmarkStatus = async () => {
            if (authLoading) {
                setIsBookmarkLoading(true);
                return;
            }
            if (!user) {
                setIsBookmarked(false);
                setIsBookmarkLoading(false);
                return;
            }

            try {
                // The document ID will be a composite of userId_postId
                const bookmarkDocRef = doc(db, BOOKMARKS_COLLECTION, `${user.uid}_${post.id}`);
                const docSnap = await getDoc(bookmarkDocRef);
                
                setIsBookmarked(docSnap.exists());
            } catch (error) {
                console.error("Error checking bookmark status:", error);
                toast.error("বুকমার্কের স্থিতি পরীক্ষা করতে ব্যর্থ।");
            } finally {
                setIsBookmarkLoading(false);
            }
        };

        checkBookmarkStatus();
    }, [user, authLoading, post.id]);


    /**
     * Handles the "Read" button click.
     * (This logic is unchanged)
     */
    const handleReadClick = () => {
        const epubUrl = post.contentEpubUrl;
        if (!epubUrl) {
            toast.error("দুঃখিত, এই পোস্টের জন্য কোনও EPUB ফাইল পাওয়া যায়নি।");
            return;
        }

        const params = new URLSearchParams({
            url: epubUrl,
            bookId: post.id,
            cover: post.featuredImageUrl || '',
            title: post.title || '',
            author: post.authorName || '',
            backUrl: `/blogs/${post.id}`
        });

        router.push(`/web-reader?${params.toString()}`);
    };

    /**
     * Handles the "Subscribe" action.
     * (Simplified to only handle 'subscribe')
     */
    const handleAction = (actionType) => {
        if (!user) {
            toast.error("অনুগ্রহ করে লগইন করুন।");
            openModal('login');
            return;
        }
        
        if (actionType === 'subscribe') {
            router.push('/subscribe');
        }
    };


    /**
     * ** NEW: Handles adding/removing the bookmark. **
     */
    const handleBookmarkToggle = async () => {
        if (!user) {
            toast.error("অনুগ্রহ করে লগইন করুন।");
            openModal('login');
            return;
        }

        setIsBookmarkLoading(true);

        try {
            const bookmarkDocRef = doc(db, BOOKMARKS_COLLECTION, `${user.uid}_${post.id}`);

            if (isBookmarked) {
                // Remove bookmark
                await deleteDoc(bookmarkDocRef);
                setIsBookmarked(false);
                toast.success("বুকমার্ক সরানো হয়েছে!");
            } else {
                // Add bookmark
                await setDoc(bookmarkDocRef, {
                    userId: user.uid,
                    postId: post.id,
                    title: post.title,
                    timestamp: new Date(),
                    // Add other necessary blog post details for a list view
                });
                setIsBookmarked(true);
                toast.success("বুকমার্ক করা হয়েছে!");
            }
        } catch (error) {
            console.error("Error toggling bookmark:", error);
            toast.error("বুকমার্ক সেভ করতে সমস্যা হয়েছে।");
        } finally {
            setIsBookmarkLoading(false);
        }
    };


    /**
     * MODIFIED: Renders the correct buttons, including Bookmark.
     */
    const renderActionButtons = () => {
        const { isSubscribed } = entitlements;
        
        const hasFullAccess = 
            post.accessModel === 'free' || 
            (isSubscribed && post.accessModel === 'subscription');
        
        const primaryButton = hasFullAccess ? (
            // Full Access: Show "Read"
            <button 
                onClick={handleReadClick}
                className="w-full text-center py-3 px-4 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition-all shadow-sm flex justify-center items-center"
            >
                <i className="fas fa-book-open mr-2"></i>এখন পড়ুন
            </button>
        ) : post.accessModel === 'subscription' && !hasFullAccess ? (
            // No Access to Subscription post: Show "Subscribe"
            <button 
                onClick={() => handleAction('subscribe')}
                className="w-full text-center py-3 px-4 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 transition-all shadow-sm"
            >
                <i className="fas fa-star mr-2"></i>সম্পূর্ণ পড়তে সাবস্ক্রাইব করুন
            </button>
        ) : null;

        const bookmarkButton = (
            <button 
                onClick={handleBookmarkToggle}
                disabled={isBookmarkLoading}
                className={`flex-shrink-0 p-3 rounded-md transition-colors shadow-sm ${
                    isBookmarked
                        ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                        : 'bg-white text-stone-600 border border-stone-300 hover:bg-stone-50'
                }`}
            >
                {isBookmarkLoading ? (
                    <i className="fas fa-spinner fa-spin"></i>
                ) : isBookmarked ? (
                    <i className="fas fa-bookmark h-6 w-6"></i> // Filled icon for bookmarked
                ) : (
                    <i className="far fa-bookmark h-6 w-6"></i> // Outline icon for not bookmarked
                )}
            </button>
        );

        // Render Primary button + Bookmark button in a flex container
        return (
            <div className="flex space-x-3">
                <div className="flex-grow">{primaryButton}</div>
                {user && bookmarkButton} {/* Only show bookmark if user is logged in */}
            </div>
        );
    };

    // Show loading skeleton if either auth or entitlements are loading
    if (authLoading || entitlements.isLoading) {
        return <LoadingSkeleton />;
    }

    // Render the buttons
    return (
        <div className="space-y-3">
            {renderActionButtons()}
        </div>
    );
}