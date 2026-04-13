// app/components/FeedbackModal.js
"use client";

import { useState } from 'react';

// Export the component as the default
export default function FeedbackModal({ bookTitle, userHasAlreadyLiked, onSubmit, onClose }) {
    // Use the passed-in prop to set the INITIAL state of the modal.
    const [isLiked, setIsLiked] = useState(userHasAlreadyLiked);
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [review, setReview] = useState('');

    const handleSubmit = () => {
        onSubmit({ isLiked, rating, review });
    };
    
    return (
        <div className="fixed inset-0 z-[100] bg-black bg-opacity-70 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-md text-gray-800 animate-fade-in">
               <h2 className="text-2xl font-bold mb-2 text-center">You&apos;ve finished!</h2>
              <p className="text-center text-gray-600 mb-4 line-clamp-2">What did you think of &quot;{bookTitle}&quot;?</p>

                <div className="flex justify-center items-center my-6 space-x-2">
                    {[1, 2, 3, 4, 5].map(star => (
                        <button
                            key={star}
                            className="bg-transparent border-none text-4xl cursor-pointer transition-transform duration-200 hover:scale-125"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                        >
                            <i
                                className={`fas fa-star ${
                                    (hoverRating || rating) >= star ? 'text-yellow-400' : 'text-gray-300'
                                }`}
                            />
                        </button>
                    ))}
                </div>

                <textarea
                    className="w-full p-3 border border-gray-300 rounded-md h-28 resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    placeholder="Write an optional review..."
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                />

                <div className="flex items-center justify-between mt-6">
                    <button 
                        onClick={() => setIsLiked(prev => !prev)}
                        title={isLiked ? "Unlike" : "Like this book"}
                        className={`flex items-center space-x-2 py-2 px-4 rounded-lg transition border ${isLiked ? 'bg-red-500 text-white border-red-500' : 'bg-gray-200 text-gray-700 border-gray-200 hover:bg-gray-300'}`}
                    >
                        <i className={`fas fa-heart ${isLiked ? 'text-white' : 'text-gray-500'}`}></i>
                        <span>{isLiked ? 'Liked' : 'Like'}</span>
                    </button>
                    
                    <div className="space-x-3">
                         <button onClick={onClose} className="py-2 px-5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition font-semibold">
                            Later
                        </button>
                        <button onClick={handleSubmit} className="py-2 px-5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition font-semibold">
                            Submit
                        </button>
                    </div>
                </div>
            </div>
            <style jsx>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
                .animate-fade-in {
                    animation: fade-in 0.3s ease-out forwards;
                }
            `}</style>
        </div>
    );
};