"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../../firebase/config';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import IconMenu from '../components/layout/IconMenu'; // <-- 1. IMPORTED

// A single loading spinner for the whole page
const PageLoader = () => (
    <div className="flex justify-center items-center h-64">
        <div className="w-12 h-12 border-4 border-t-transparent border-blue-500 rounded-full animate-spin"></div>
        <p className="ml-4 text-lg text-gray-700">Loading Your Library...</p>
    </div>
);

// --- LibraryBookCard component (MODIFIED) ---
const LibraryBookCard = ({ book, entitlements, onRemove }) => {
    const { isSubscribed, purchasedIds } = entitlements;
    
    const hasPurchased = purchasedIds.includes(book.id); 
    const hasSubscriptionAccess = isSubscribed && (book.accessModel === 'subscription' || book.accessModel === 'both');
    const isFree = book.accessModel === 'free';
    
    const hasFullAccess = isFree || hasPurchased || hasSubscriptionAccess;

    return (
        <div className="bg-white shadow-lg rounded-lg overflow-hidden flex flex-col relative">
            
            {hasPurchased ? (
                <div className="absolute top-2 right-2 bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md z-10">
                    Purchased
                </div>
            ) : hasSubscriptionAccess ? (
                <div className="absolute top-2 right-2 bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md z-10">
                    Subscription
                </div>
            ) : null}

            <Link href={`/digital-library/${book.id}`}>
                <img 
                    src={book.coverUrl || 'https://placehold.co/300x400?text=No+Cover'} 
                    alt={book.name}
                    className="h-64 w-full object-contain bg-gray-100"
                />
            </Link>
            <div className="p-4 flex flex-col flex-grow">
                <h3 className="text-lg font-semibold text-gray-800 truncate" title={book.name}>{book.name}</h3>
                <p className="text-sm text-gray-600 truncate" title={book.author}>{book.author || 'Unknown Author'}</p>
                <div className="mt-auto pt-4">

                    {hasFullAccess && book.epubUrl ? (
                        <Link 
                            href={`/epub-reader?url=${encodeURIComponent(book.epubUrl)}&bookId=${book.id}`} 
                            className="block w-full text-center py-2 px-3 bg-orange-500 text-white font-semibold rounded-md hover:bg-orange-600 transition-all shadow-sm"
                        >
                            <i className="fas fa-book-open mr-2"></i>লেখাটি পড়ুন 
                        </Link>
                    ) : (
                        <Link 
                            href={`/digital-library/${book.id}`} 
                            className="block w-full text-center py-2 px-3 bg-blue-500 text-white font-semibold rounded-md hover:bg-blue-600 transition-all shadow-sm"
                        >
                            View Details
                        </Link>
                    )}

                    <button
                        onClick={() => onRemove(book.id)} // <-- MODIFIED: Only passes book.id
                        className={`block w-full text-center py-2 px-3 mt-2 text-white font-semibold rounded-md transition-all shadow-sm bg-red-500 hover:bg-red-600`} // <-- MODIFIED: Class is no longer conditional
                    >
                        {'অপসারণ করুন'} {/* <-- MODIFIED: Text is no longer conditional */}
                    </button>
                </div>
            </div>
        </div>
    );
};


export default function MyLibraryPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [libraryBooks, setLibraryBooks] = useState([]);
    const [loading, setLoading] = useState(true);

    const [entitlements, setEntitlements] =useState({
        isSubscribed: false,
        purchasedIds: [],
        isLoading: true,
    });

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login?redirect=/my-library');
            return;
        }

        const fetchLibraryAndEntitlements = async () => {
            setLoading(true);
            try {
                let userIsSubscribed = false;
                if (user.lastSubscribedAt) {
                    const startDate = user.lastSubscribedAt.toDate();
                    const expiryDate = new Date(startDate.getTime());
                    expiryDate.setDate(startDate.getDate() + 30);
                    if (new Date() < expiryDate) {
                        userIsSubscribed = true;
                    }
                }

                const purchasePromise = getDocs(collection(db, 'users', user.uid, 'purchasedEbooks'));
                const libraryPromise = getDocs(collection(db, 'users', user.uid, 'e-library'));
                const [purchaseSnap, librarySnap] = await Promise.all([purchasePromise, libraryPromise]);

                const userPurchasedIds = purchaseSnap.docs.map(doc => doc.id);
                
				setEntitlements({
                    isSubscribed: userIsSubscribed,
                    purchasedIds: userPurchasedIds,
                    isLoading: false,
                });

                const books = librarySnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setLibraryBooks(books);

            } catch (error) {
                console.error("Error fetching library and entitlements:", error);
                setEntitlements({ isSubscribed: false, purchasedIds: [], isLoading: false });
            } finally {
                setLoading(false);
            }
        };

        fetchLibraryAndEntitlements();
    }, [user, authLoading, router, user?.lastSubscribedAt]);

    // --- MODIFIED: handleRemoveBook function ---
    const handleRemoveBook = async (bookId) => {
        // Now shows the same simple confirmation for all books
        const confirmed = window.confirm(
            "Are you sure you want to remove this book from your library?"
        );

        if (confirmed) {
            try {
                // It ONLY deletes from the 'e-library' collection
                const bookRef = doc(db, 'users', user.uid, 'e-library', bookId);
                await deleteDoc(bookRef);
                setLibraryBooks(prevBooks => prevBooks.filter(book => book.id !== bookId));
                
                // --- REMOVED ---
                // The section that deleted from 'purchasedEbooks' is now gone.
                // Your purchase record is safe.
                
            } catch (error) {
                console.error("Error removing book from library:", error);
            }
        }
    };

    if (loading || authLoading || entitlements.isLoading) {
        return (
            // --- (Loading state unchanged) ---
            <div className="mx-auto max-w-6xl px-4 py-12">
                <IconMenu />
                <PageLoader />
            </div>
        );
    }

    return (
         <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            {/* --- (IconMenu unchanged) --- */}
            <IconMenu />
            
            <h1 className="text-4xl font-bold font-serif text-center mb-10">আমার লাইব্রেরি</h1>
            
            {libraryBooks.length === 0 ? (
                <div className="text-center text-gray-600">
                    <p className="text-xl">Your library is empty.</p>
                    <p className="mt-2">Books you add to your library will appear here.</p>
                    <Link href="/digital-library" className="mt-6 inline-block bg-blue-500 text-white font-semibold py-2 px-6 rounded-md hover:bg-blue-600 transition-all">
                        Browse Books
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
                    {libraryBooks.map(book => (
                        <LibraryBookCard 
                            key={book.id} 
                            book={book} 
                            entitlements={entitlements} 
                            onRemove={handleRemoveBook} 
                        />
                    ))}
                </div>
            )}
        </div>
    );
}