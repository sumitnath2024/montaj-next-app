// app/components/BlogReviews.js
'use client';

import { useState, useEffect } from 'react';
import { db } from '../../firebase/config'; // Make sure this path is correct

/**
 * Fetches and displays reviews specifically for a Blog Post.
 * It queries the 'reviews' subcollection under /blog_posts/{postId}.
 */
export default function BlogReviews({ postId }) {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!postId) return;

        const fetchReviews = async () => {
            try {
                // --- MODIFIED: Target the 'blog_posts' collection ---
                const reviewsCollection = db.collection('blog_posts').doc(postId).collection('reviews');
                
                // Note: Security rules for this subcollection must allow 'read' 
                // access for the user making this query (usually the logged-in user).
                const reviewsSnapshot = await reviewsCollection.orderBy('timestamp', 'desc').get();

                const reviewsData = reviewsSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                
                setReviews(reviewsData);
            } catch (error) {
                console.error("Error fetching blog reviews:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchReviews();
    }, [postId]); // Re-run this effect if the postId changes

    if (loading) {
        return <p className="text-stone-500">Loading reviews...</p>;
    }

    if (reviews.length === 0) {
        // This is the message that will be displayed when no reviews exist
        return <p className="text-stone-500 italic mt-4">No reviews yet. Be the first to leave one!</p>;
    }

    return (
        <div className="space-y-6">
            {reviews.map(review => (
                <div key={review.id} className="bg-stone-50 p-4 rounded-lg border border-stone-200">
                    <div className="flex items-center mb-2">
                        {/* Display the rating as stars */}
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