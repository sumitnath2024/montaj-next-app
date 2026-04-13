// app/components/useBlogStats.js
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
// Assuming 'db' and 'auth' are correctly exported from this path
import { db, auth } from '../../firebase/config'; 
import firebase from 'firebase/compat/app';
import { onAuthStateChanged } from 'firebase/auth';

// Hardcode the collection path for blog posts
const COLLECTION_PATH = 'blog_posts'; 

const useBlogStats = (postId) => {
    const [stats, setStats] = useState({
        views: 0,
        likes: 0,
        rating: 0,
        reviewCount: 0,
    });
    const [userHasLiked, setUserHasLiked] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const viewIncrementedRef = useRef(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
        });
        return () => unsubscribe();
    }, []);

    // Effect to listen for main document changes (The failing query area)
    useEffect(() => {
        if (!postId) return;
        
        // This is the collection reference that must be allowed by security rules
        const postRef = db.collection(COLLECTION_PATH).doc(postId);
        
        const unsubscribe = postRef.onSnapshot(doc => {
            if (doc.exists) {
                const data = doc.data();
                setStats({
                    views: data.viewCount || data.views || 0,
                    likes: data.likeCount || data.likes || 0,
                    rating: data.rating || 0,
                    reviewCount: data.reviewCount || 0,
                });
            } else {
                setStats({ views: 0, likes: 0, rating: 0, reviewCount: 0 });
                console.warn(`useBlogStats: Document ${postId} not found in ${COLLECTION_PATH}.`);
            }
        });
        return () => unsubscribe();
    }, [postId]);

    // Effect to listen for user's like status
    useEffect(() => {
        if (!postId || !currentUser) {
            setUserHasLiked(false);
            return;
        }
        
        // The subcollection reference that must be allowed by security rules
        const likeRef = db.collection(COLLECTION_PATH).doc(postId).collection('likes').doc(currentUser.uid);
        
        const unsubscribe = likeRef.onSnapshot(doc => {
            setUserHasLiked(doc.exists);
        });
        return () => unsubscribe();
    }, [postId, currentUser]);
    
    // incrementView function
    const incrementView = useCallback(async () => {
        if (!postId || viewIncrementedRef.current) return;
        
        const postRef = db.collection(COLLECTION_PATH).doc(postId);
        
        try {
            const doc = await postRef.get();
            if (doc.exists) {
                await postRef.update({ viewCount: firebase.firestore.FieldValue.increment(1) });
                viewIncrementedRef.current = true;
            } else {
                console.warn(`useBlogStats: Tried to increment view on a non-existent document: ${postId} in ${COLLECTION_PATH}`);
            }
        } catch (error) {
            // Check security rules for 'allow update' on 'viewCount' here
            console.error("Error incrementing view count:", error.message);
        }
    }, [postId]);

    // updateLikeStatus function
    const updateLikeStatus = useCallback(async (shouldBeLiked) => {
        if (!postId || !currentUser) {
            // Note: Use a modal/toast instead of alert in production React/Next.js
            alert("Please log in to update like status.");
            return;
        }

        const postRef = db.collection(COLLECTION_PATH).doc(postId);
        const likeRef = postRef.collection('likes').doc(currentUser.uid);

        try {
            await db.runTransaction(async (transaction) => {
                const postDoc = await transaction.get(postRef);
                if (!postDoc.exists) {
                    throw new Error("Post does not exist!"); 
                }

                const likeDoc = await transaction.get(likeRef);
                
                if (shouldBeLiked && !likeDoc.exists) {
                    // Requires 'allow write' on the likes subcollection and 'allow update' on the post document
                    transaction.set(likeRef, { likedAt: firebase.firestore.FieldValue.serverTimestamp() });
                    transaction.update(postRef, { likeCount: firebase.firestore.FieldValue.increment(1) });
                } 
                else if (!shouldBeLiked && likeDoc.exists) {
                    // Requires 'allow delete' on the likes subcollection and 'allow update' on the post document
                    transaction.delete(likeRef);
                    transaction.update(postRef, { likeCount: firebase.firestore.FieldValue.increment(-1) });
                }
            });
            console.log("Like status updated successfully.");
        } catch (error) {
            console.error("Error updating like status: ", error.message);
        }
    }, [postId, currentUser]);

    // submitFeedback function (renamed for context, though implementation is the same)
    const submitFeedback = useCallback(async ({ rating, review }) => {
        if (!postId || !currentUser) {
            alert("Please log in to leave a review.");
            return;
        }

        const postRef = db.collection(COLLECTION_PATH).doc(postId);
        const reviewRef = postRef.collection('reviews').doc(currentUser.uid);
        const userProfileRef = db.collection('users').doc(currentUser.uid);

        try {
            await db.runTransaction(async (transaction) => {
                const postDoc = await transaction.get(postRef);
                const userReviewDoc = await transaction.get(reviewRef);
                const userProfileDoc = await transaction.get(userProfileRef);

                if (!postDoc.exists) throw new Error("Post does not exist!");
                // Requires 'allow read' on the /users/{userId} document
                if (!userProfileDoc.exists) throw new Error("User profile not found!");
                
                const currentData = postDoc.data();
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

                // Requires 'allow write' on the reviews subcollection
                transaction.set(reviewRef, {
                    userId: currentUser.uid,
                    userName: userName,
                    rating: rating,
                    reviewText: review.trim(),
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true });

                // Requires 'allow update' on the post document
                transaction.update(postRef, {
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
    }, [postId, currentUser]);

    return { stats, userHasLiked, incrementView, updateLikeStatus, submitFeedback };
};

export default useBlogStats;