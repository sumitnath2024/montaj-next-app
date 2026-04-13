// app/components/ReviewBanner.js
"use client";

import { useState, useEffect, useRef } from 'react';

const ReviewCard = ({ review }) => (
  <div className="h-40 flex flex-col justify-center">
    <div className="bg-white p-3 rounded-lg shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <i className="fas fa-user-circle text-blue-500"></i>
        <p className="font-semibold text-sm text-blue-500 truncate">{review.author_name}</p>
      </div>
      <p className="text-yellow-400 my-1">{'★'.repeat(Math.round(review.rating))}{'☆'.repeat(5 - Math.round(review.rating))}</p>
      <p className="text-sm text-stone-700 leading-snug line-clamp-2">{review.text}</p>
    </div>
  </div>
);

export default function ReviewBanner() {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const bannerRef = useRef(null); // Create a ref for the banner element

  // Effect to fetch reviews (remains the same)
  useEffect(() => {
    fetch("https://us-central1-montaj-89fe5.cloudfunctions.net/api/get-google-reviews")
      .then(res => res.json())
      .then(data => {
        if (data.reviews && data.reviews.length > 0) {
          setReviews([...data.reviews, ...data.reviews]);
        }
      })
      .catch(err => console.error("Failed to load reviews", err));
  }, []);

  // Effect for animation timer (remains the same)
  useEffect(() => {
    if (!isCollapsed && reviews.length > 0) {
      const timer = setInterval(() => {
        setCurrentIndex(prevIndex => (prevIndex + 1));
      }, 4000); 
      return () => clearInterval(timer);
    }
  }, [isCollapsed, reviews.length]);
  
  // Effect for infinite loop reset (remains the same)
  if (currentIndex >= reviews.length / 2 && reviews.length > 0) {
      setCurrentIndex(0);
  }

  // NEW: Effect to handle closing the banner
  useEffect(() => {
    // If the banner is closed, do nothing
    if (isCollapsed) return;

    // Function to handle clicks outside the banner
    function handleClickOutside(event) {
      if (bannerRef.current && !bannerRef.current.contains(event.target)) {
        setIsCollapsed(true);
      }
    }

    // Function to handle the 'Escape' key press
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsCollapsed(true);
      }
    }

    // Add event listeners
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    // Clean up event listeners when the component unmounts or banner closes
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCollapsed]);


  // Collapsed View (The Tab)
  if (isCollapsed) {
    return (
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40">
        <button 
          onClick={() => setIsCollapsed(false)}
          className="bg-amber-50 hover:bg-orange-100 text-orange-500 font-bold p-4 rounded-l-xl shadow-lg border-2 border-orange-400 transition-colors"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          ব্যঞ্জনবর্ণ ক্যাফে-রিভিউ
        </button>
      </div>
    );
  }

  // Expanded View (The Panel)
  return (
    // Attach the ref to the main banner element
    <div ref={bannerRef} className="fixed right-0 top-1/2 -translate-y-1/2 z-40 w-80 bg-amber-50 shadow-2xl rounded-l-2xl border-l-4 border-orange-400 p-4 transition-all duration-500">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-serif font-semibold text-lg text-orange-600 flex items-center gap-2">
          <i className="fa-solid fa-mug-hot"></i>
          ব্যঞ্জনবর্ণ বুক ক্যাফে – রিভিউ
        </h3>
        <button onClick={() => setIsCollapsed(true)} className="text-orange-400 hover:text-orange-600 text-2xl font-bold leading-none">&raquo;</button>
      </div>
      <div className="h-80 overflow-hidden relative">
        {reviews.length > 0 ? (
          <div 
            className="absolute top-0 left-0 w-full transition-transform duration-1000 ease-in-out"
            style={{ transform: `translateY(-${currentIndex * 160}px)` }}
          >
            {reviews.map((review, index) => (
              <ReviewCard key={index} review={review} />
            ))}
          </div>
        ) : (
          <p className="text-stone-500 text-sm pt-10 text-center">রিভিউ লোড হচ্ছে...</p>
        )}
      </div>
    </div>
  );
}