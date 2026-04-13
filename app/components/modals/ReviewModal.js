// app/components/modals/ReviewModal.js
import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { useAuth } from '../../context/AuthContext';

// Star component for reusability
const Stars = ({ rating, setRating }) => (
    <div className="flex text-3xl text-gray-300 cursor-pointer">
        {[1, 2, 3, 4, 5].map(star => (
            <span key={star} onMouseOver={() => setRating(star)} className={star <= rating ? 'text-yellow-400' : ''}>
                ★
            </span>
        ))}
    </div>
);

export default function ReviewModal({ modalData, closeModal }) {
    const { user } = useAuth();
    const { orderId, bookId, bookName, coverUrl } = modalData;
    
    const [rating, setRating] = useState(0);
    const [reviewText, setReviewText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Pre-fill with existing review (from review.js)
    useEffect(() => {
        if (user && bookId) {
            const reviewRef = db.collection('books').doc(bookId).collection('reviews').doc(user.uid);
            reviewRef.get().then(doc => {
                if (doc.exists) {
                    const data = doc.data();
                    setRating(data.rating || 0);
                    setReviewText(data.review || '');
                }
            });
        }
    }, [user, bookId]);

    const handleSubmit = async () => {
        if (rating === 0) {
            alert('Please select a star rating.');
            return;
        }
        setIsSubmitting(true);
        const reviewRef = db.collection('books').doc(bookId).collection('reviews').doc(user.uid);
        
        try {
            await reviewRef.set({
                rating: rating,
                review: reviewText,
                displayName: user.displayName || user.email,
                createdAt: new Date(),
                userId: user.uid,
                orderId
            }, { merge: true }); // Use merge to update or create
            
            alert('Thank you for your review!');
            closeModal();
        } catch (error) {
            console.error("Error saving review:", error);
            alert('Could not save review.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        // This is a basic modal structure. You'd style it with Tailwind CSS.
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-4">Review for {bookName}</h2>
            <div className="flex items-center mb-4">
                 <img src={coverUrl} alt={bookName} className="w-16 h-20 object-contain mr-4 rounded"/>
                 <Stars rating={rating} setRating={setRating} />
            </div>
            <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                className="w-full p-2 border rounded"
                rows="4"
                placeholder="Share your thoughts..."
            ></textarea>
            <div className="mt-4 flex justify-end space-x-2">
                <button onClick={closeModal} className="bg-gray-300 text-black py-2 px-4 rounded">Cancel</button>
                <button onClick={handleSubmit} disabled={isSubmitting} className="bg-blue-500 text-white py-2 px-4 rounded">
                    {isSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
            </div>
        </div>
    );
}