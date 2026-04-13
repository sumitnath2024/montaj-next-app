// app/components/DigitalLibraryFeaturedSlideshow.js
"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function DigitalLibraryFeaturedSlideshow({ books }) {
  const [currentBookIndex, setCurrentBookIndex] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const router = useRouter(); 

  // We don't need to shuffle; we'll operate directly on the 'books' prop.
  useEffect(() => {
    if (!books || books.length === 0) return;

    const timer = setInterval(() => {
      // Reset navigation state on auto-slide change
      setIsNavigating(false); 
      setCurrentBookIndex(prevIndex => (prevIndex + 1) % books.length);
    }, 7000); // 7 second timer
    
    return () => clearInterval(timer);
  }, [books.length]); // Depend on books.length

  if (!books || books.length === 0) return null;

  const currentBook = books[currentBookIndex];
  
  // Conditionally set the description, ensuring we only show the substring if description exists.
  const description = currentBook.description 
    ? currentBook.description.substring(0, 300) + (currentBook.description.length > 300 ? '...' : '')
    : null; // Set to null if no description

  // Only display rating if it's greater than 0
  const displayRating = currentBook.rating && currentBook.rating > 0 ? currentBook.rating : null;
  const displayLikeCount = currentBook.likeCount > 0 ? currentBook.likeCount : null;
  const displayViewCount = currentBook.viewCount > 0 ? currentBook.viewCount : null;


  // This handler is for the main div click
  const handleNextSlide = () => {
    setIsNavigating(false); // Reset on slide change
    setCurrentBookIndex(prevIndex => (prevIndex + 1) % books.length);
  };

  // This handler is for the link click
  const handleLinkClick = (e) => {
    e.stopPropagation(); // Don't trigger handleNextSlide
    if (isNavigating) {
      e.preventDefault();
      return;
    }
    setIsNavigating(true);
    // Let the Link component handle the navigation
  };

  return (
    <div className="relative my-16 bg-white shadow-xl rounded-xl p-6 md:p-10 border border-orange-100">
      {/* --- 1. TITLE --- */}
      <h2 className="text-3xl font-bold mb-6 text-stone-800 text-center">
        নতুন সংযোজন
      </h2>
      
      <div 
        className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start cursor-pointer"
        onClick={handleNextSlide} // Click anywhere to go to next slide
      >
        {/* Left Side: Book Cover */}
        <div className="col-span-1 flex justify-center pointer-events-none">
          <div className="relative w-48 sm:w-64 aspect-[2/3] transition-transform duration-500 ease-in-out">
            <Image
              src={currentBook.coverUrl || "/img/placeholder.jpg"}
              alt={currentBook.name}
              fill
              className="object-contain" // Use contain to avoid cropping
              sizes="(max-width: 768px) 50vw, 33vw"
            />
          </div>
        </div>

        {/* Right Side: Details */}
        <div className="col-span-2 space-y-4 pointer-events-none">
          <h3 className="text-4xl font-serif font-extrabold text-orange-600">
            {currentBook.name}
          </h3>
          
          {/* CONDITIONALLY RENDER AUTHOR */}
          {currentBook.author && (
            <p className="text-xl font-semibold text-stone-700">
              লেখক: <span className="text-stone-900">{currentBook.author}</span>
            </p>
          )}
          
          {/* --- 2. UPDATED RATING/STATS (CONDITIONAL) --- */}
          {(displayRating || displayLikeCount || displayViewCount) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {displayRating && (
                    <span className="flex items-center text-amber-500 font-bold text-lg" title="Rating">
                        <i className="fas fa-star mr-2"></i> {displayRating}
                    </span>
                )}
                {displayLikeCount && (
                    <span className="flex items-center text-stone-500 text-lg" title="Likes">
                        <i className="fas fa-thumbs-up mr-2 text-blue-500"></i> {displayLikeCount}
                    </span>
                )}
                {displayViewCount && (
                    <span className="flex items-center text-stone-500 text-lg" title="Views">
                        <i className="fas fa-eye mr-2 text-gray-500"></i> {displayViewCount}
                    </span>
                )}
              </div>
          )}

          {/* CONDITIONALLY RENDER DESCRIPTION */}
          {description && (
            <p className="text-stone-600 leading-relaxed pt-2">
              <strong>বই পরিচিতি:</strong> {description}
            </p>
          )}

          {/* --- 3. LINK --- */}
          <Link
            href={`/digital-library/${currentBook.id}`} 
            onClick={handleLinkClick}
            className={`inline-flex items-center gap-3 mt-4 px-6 py-3 bg-orange-500 text-white font-bold rounded-full shadow-md hover:bg-orange-600 transition-colors transform hover:scale-105 pointer-events-auto ${
              isNavigating ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            {isNavigating ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              <i className="fas fa-book-open"></i>
            )}
            <span>
              {isNavigating ? 'লোড হচ্ছে...' : 'বইটি সম্পর্কে দেখুন'}
            </span>
          </Link>
        </div>
      </div>
      
      {/* Navigation Dots */}
      <div className="flex justify-center mt-8 space-x-2">
        {books.map((_, index) => (
          <button
            key={index}
            onClick={(e) => {
                e.stopPropagation(); // Prevents handleNextSlide
                setIsNavigating(false); // Reset on dot click
                setCurrentBookIndex(index);
            }}
            className={`w-3 h-3 rounded-full transition-colors ${
              index === currentBookIndex ? 'bg-orange-500' : 'bg-stone-300 hover:bg-stone-400'
            }`}
            aria-label={`Go to book ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}