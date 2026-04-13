// app/components/MontajFeaturedSlideshow.js
"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export default function MontajFeaturedSlideshow({ books }) {
  const [currentBookIndex, setCurrentBookIndex] = useState(0);
  const [shuffledBooks, setShuffledBooks] = useState([]);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    if (books && books.length > 0) {
      const shuffled = [...books].sort(() => Math.random() - 0.5);
      setShuffledBooks(shuffled);
    }
  }, [books]);

  useEffect(() => {
    if (shuffledBooks.length === 0) return;

    const timer = setInterval(() => {
      setIsNavigating(false); 
      setCurrentBookIndex(prevIndex => (prevIndex + 1) % shuffledBooks.length);
    }, 7000);
    
    return () => clearInterval(timer);
  }, [shuffledBooks.length]);

  if (shuffledBooks.length === 0) return null;

  const currentBook = shuffledBooks[currentBookIndex];

  // ==========================================
  // 1. LANGUAGE DETECTION LOGIC
  // ==========================================
  // Checks if the book name contains any Bengali Unicode characters
  const isBengali = /[\u0980-\u09FF]/.test(currentBook.name || "");

  // 2. DYNAMIC LABELS
  const labels = {
    header: isBengali ? "মন্তাজ প্রকাশনীর বই" : "Books from Montage Publication",
    authorLabel: isBengali ? "লেখক:" : "Author:",
    introLabel: isBengali ? "বই পরিচিতি:" : "About the Book:",
    btnDefault: isBengali ? "বইটি সম্পর্কে দেখুন" : "View Book Details",
    btnLoading: isBengali ? "লোড হচ্ছে..." : "Loading...",
  };

  // ==========================================
  // 3. BLANK FIELD LOGIC (Description)
  // ==========================================
  const description = currentBook.description 
    ? currentBook.description.substring(0, 300) + (currentBook.description.length > 300 ? '...' : '')
    : null;

  const handleNextSlide = () => {
    setIsNavigating(false);
    setCurrentBookIndex(prevIndex => (prevIndex + 1) % shuffledBooks.length);
  };

  return (
    <div className="relative my-16 bg-white shadow-xl rounded-xl p-6 md:p-10 border border-orange-100">
      {/* Dynamic Header */}
      <h2 className="text-3xl font-bold mb-6 text-stone-800 text-center">
        {labels.header}
      </h2>
      
      <div 
        className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start cursor-pointer"
        onClick={handleNextSlide}
      >
        <div className="col-span-1 flex justify-center pointer-events-none">
          <div className="relative w-48 sm:w-64 aspect-[2/3] transition-transform duration-500 ease-in-out">
            <Image
              src={currentBook.coverUrl || "/img/placeholder.jpg"}
              alt={currentBook.name}
              fill
              className="object-contain"
              sizes="(max-width: 768px) 50vw, 33vw"
            />
          </div>
        </div>

        <div className="col-span-2 space-y-4 pointer-events-none">
          <h3 className="text-4xl font-serif font-extrabold text-orange-600">
            {currentBook.name}
          </h3>
          
          {/* BLANK FIELD LOGIC: Only show author if it exists */}
          {currentBook.author && currentBook.author.trim() !== "" && (
            <p className="text-xl font-semibold text-stone-700">
              {labels.authorLabel} <span className="text-stone-900">{currentBook.author}</span>
            </p>
          )}
          
          {/* BLANK FIELD LOGIC: Only show description if it exists */}
          {description && (
            <p className="text-stone-600 leading-relaxed pt-2">
              <strong>{labels.introLabel}</strong> {description}
            </p>
          )}

          <Link
            href={`/book/${currentBook.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (isNavigating) {
                e.preventDefault();
                return;
              }
              setIsNavigating(true);
            }}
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
              {isNavigating ? labels.btnLoading : labels.btnDefault}
            </span>
          </Link>
        </div>
      </div>
      
      <div className="flex justify-center mt-8 space-x-2">
        {shuffledBooks.map((_, index) => (
          <button
            key={index}
            onClick={(e) => {
                e.stopPropagation();
                setIsNavigating(false);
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