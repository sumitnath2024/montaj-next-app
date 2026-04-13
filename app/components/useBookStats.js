// app/components/useBookStats.js
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { db, auth } from '../../firebase/config';
import firebase from 'firebase/compat/app';
import { onAuthStateChanged } from 'firebase/auth';

// --- MODIFIED: Added 'collectionName' parameter ---
const useBookStats = (bookId, collectionName) => {
    const [stats, setStats] = useState({
        views: 0,
        likes: 0,
        rating: 0,
        reviewCount: 0,
    });
    const [userHasLiked, setUserHasLiked] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const viewIncrementedRef = useRef(false);

    // This collectionPath will be either 'epub_library' or 'blog_posts'
    const collectionPath = collectionName || 'blog_posts'; // Default for safety

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
        });
        return () => unsubscribe();
    }, []);

    // Effect to listen for main document changes
    useEffect(() => {
        if (!bookId) return;
        // --- MODIFIED: Uses dynamic collectionPath ---
        const bookRef = db.collection(collectionPath).doc(bookId);
        const unsubscribe = bookRef.onSnapshot(doc => {
            if (doc.exists) {
                const data = doc.data();
                setStats({
                    // Check for both 'viewCount' (from epubs) and 'views' (from old blogs)
                    views: data.viewCount || data.views || 0,
                    likes: data.likeCount || data.likes || 0,
                    rating: data.rating || 0,
                    reviewCount: data.reviewCount || 0,
                });
            } else {
                // If doc doesn't exist, reset stats
                setStats({ views: 0, likes: 0, rating: 0, reviewCount: 0 });
                console.warn(`useBookStats: Document ${bookId} not found in ${collectionPath}.`);
            }
        });
        return () => unsubscribe();
    }, [bookId, collectionPath]);

    // Effect to listen for user's like status
    useEffect(() => {
        if (!bookId || !currentUser) {
            setUserHasLiked(false);
            return;
        }
        // --- MODIFIED: Uses dynamic collectionPath ---
        const likeRef = db.collection(collectionPath).doc(bookId).collection('likes').doc(currentUser.uid);
        const unsubscribe = likeRef.onSnapshot(doc => {
            setUserHasLiked(doc.exists);
        });
        return () => unsubscribe();
    }, [bookId, currentUser, collectionPath]);
    
    // incrementView function
    const incrementView = useCallback(async () => {
        if (!bookId || viewIncrementedRef.current) return;
        
        // --- MODIFIED: Uses dynamic collectionPath ---
        const bookRef = db.collection(collectionPath).doc(bookId);
        
        try {
            const doc = await bookRef.get();
            if (doc.exists) {
                // We will use 'viewCount' for all new stats
                await bookRef.update({ viewCount: firebase.firestore.FieldValue.increment(1) });
                viewIncrementedRef.current = true;
            } else {
                console.warn(`useBookStats: Tried to increment view on a non-existent document: ${bookId} in ${collectionPath}`);
            }
        } catch (error) {
            console.error("Error incrementing view count:", error.message);
        }
    }, [bookId, collectionPath]);

    // updateLikeStatus function
    const updateLikeStatus = useCallback(async (shouldBeLiked) => {
        if (!bookId || !currentUser) {
            alert("Please log in to update like status.");
            return;
        }

        // --- MODIFIED: Uses dynamic collectionPath ---
        const bookRef = db.collection(collectionPath).doc(bookId);
        const likeRef = bookRef.collection('likes').doc(currentUser.uid);

        try {
            await db.runTransaction(async (transaction) => {
                const bookDoc = await transaction.get(bookRef);
                if (!bookDoc.exists) {
                    // This is the error you are seeing!
                    throw new Error("Book does not exist!"); 
                }

                const likeDoc = await transaction.get(likeRef);
                
                if (shouldBeLiked && !likeDoc.exists) {
                    transaction.set(likeRef, { likedAt: firebase.firestore.FieldValue.serverTimestamp() });
                    // We will use 'likeCount' for all new stats
                    transaction.update(bookRef, { likeCount: firebase.firestore.FieldValue.increment(1) });
                } 
                else if (!shouldBeLiked && likeDoc.exists) {
                    transaction.delete(likeRef);
                    transaction.update(bookRef, { likeCount: firebase.firestore.FieldValue.increment(-1) });
                }
            });
            console.log("Like status updated successfully.");
        } catch (error) {
            // This will log "Error updating like status: Book does not exist!"
            console.error("Error updating like status: ", error.message);
        }
    }, [bookId, currentUser, collectionPath]);

    // submitFeedback function
    const submitFeedback = useCallback(async ({ rating, review }) => {
        if (!bookId || !currentUser) {
            alert("Please log in to leave a review.");
            return;
        }

        // --- MODIFIED: Uses dynamic collectionPath ---
        const bookRef = db.collection(collectionPath).doc(bookId);
        const reviewRef = bookRef.collection('reviews').doc(currentUser.uid);
        const userProfileRef = db.collection('users').doc(currentUser.uid);

        try {
            await db.runTransaction(async (transaction) => {
                const bookDoc = await transaction.get(bookRef);
                const userReviewDoc = await transaction.get(reviewRef);
                const userProfileDoc = await transaction.get(userProfileRef);

                if (!bookDoc.exists) throw new Error("Book does not exist!");
                if (!userProfileDoc.exists) throw new Error("User profile not found!");
                
                const currentData = bookDoc.data();
                let totalRating = currentData.totalRating || 0;
                let reviewCount = currentData.reviewCount || 0;
                const userName = userProfileDoc.data().name || 'Anonymous User';
                const oldRating = userReviewDoc.exists ? userReviewDoc.data().rating : 0;

                if (userReviewDoc.exists) {
                    totalRating = totalRating - oldRating + rating;
                } else {
                    totalRating = totalRating + rating;
                    reviewCount = reviewCount + 1;
                }
                
                const newAverageRating = reviewCount > 0 ? parseFloat((totalRating / reviewCount).toFixed(2)) : 0;

                transaction.set(reviewRef, {
                    userId: currentUser.uid,
                    userName: userName,
                    rating: rating,
                    reviewText: review.trim(),
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true });

                transaction.update(bookRef, {
                    totalRating: totalRating,
                    reviewCount: reviewCount,
                    rating: newAverageRating,
                });
            });

            console.log("Review transaction successfully committed!");
            alert("Thank you for your review!");

        } catch (error)
        {
            console.error("Review transaction failed: ", error.message);
            alert("Failed to submit review. Please try again.");
        }
    }, [bookId, currentUser, collectionPath]);

    return { stats, userHasLiked, incrementView, updateLikeStatus, submitFeedback };
};

export default useBookStats;