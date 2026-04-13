// app/components/BookReviews.js
'use client';

import { useState, useEffect } from 'react';
import { db } from '../../firebase/config'; // Make sure this path is correct

export default function BookReviews({ bookId }) {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!bookId) return;

        const fetchReviews = async () => {
            try {
                // This is the crucial query for the subcollection
                const reviewsCollection = db.collection('epub_library').doc(bookId).collection('reviews');
                const reviewsSnapshot = await reviewsCollection.orderBy('timestamp', 'desc').get();

                const reviewsData = reviewsSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                
                setReviews(reviewsData);
            } catch (error) {
                console.error("Error fetching reviews:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchReviews();
    }, [bookId]); // Re-run this effect if the bookId changes

    if (loading) {
        return <p>Loading reviews...</p>;
    }

    if (reviews.length === 0) {
        return <p></p>;
    }

    return (
        <div className="space-y-6">
            {reviews.map(review => (
                <div key={review.id} className="bg-stone-50 p-4 rounded-lg border border-stone-200">
                    <div className="flex items-center mb-2">
                        {/* You can display the rating as stars */}
                        <div className="text-yellow-500">
                            {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                        </div>
                        <p className="ml-4 font-semibold text-stone-800">{review.userName || 'Anonymous'}</p>
                    </div>
                    <p className="text-stone-700">{review.reviewText}</p>
                    {review.timestamp && (
                         <p className="text-xs text-stone-500 mt-2">
                            {/* Assuming timestamp is a Firestore Timestamp object or an ISO string */}
                            {new Date(review.timestamp?.toDate ? review.timestamp.toDate() : review.timestamp).toLocaleDateString()}
                         </p>
                    )}
                </div>
            ))}
        </div>
    );
}