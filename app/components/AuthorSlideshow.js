"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { db } from '../../firebase/config';

export default function AuthorSlideshow() {
  const [loading, setLoading] = useState(true);
  const [currentAuthorIndex, setCurrentAuthorIndex] = useState(0);
  const [shuffledAuthors, setShuffledAuthors] = useState([]);
  const [isNavigating, setIsNavigating] = useState(false);

  // Fetch and Shuffle Authors
  useEffect(() => {
    const fetchAuthors = async () => {
      setLoading(true);
      try {
        const snapshot = await db.collection('authors').limit(10).get(); 
        const fetchedAuthors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setShuffledAuthors([...fetchedAuthors].sort(() => Math.random() - 0.5));
      } catch (error) {
        console.error("Error fetching authors:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAuthors();
  }, []);

  // Auto-Rotation Timer
  useEffect(() => {
    if (shuffledAuthors.length === 0) return;

    const timer = setInterval(() => {
      setIsNavigating(false); 
      setCurrentAuthorIndex(prevIndex => (prevIndex + 1) % shuffledAuthors.length);
    }, 7000);
    
    return () => clearInterval(timer);
  }, [shuffledAuthors.length]);

  if (loading || shuffledAuthors.length === 0) return null;

  const currentAuthor = shuffledAuthors[currentAuthorIndex];
  
  const about = currentAuthor.about 
    ? currentAuthor.about.substring(0, 150) + (currentAuthor.about.length > 150 ? '...' : '')
    : 'কোন পরিচিতি উপলব্ধ নেই।';

  const handleNextSlide = () => {
    setIsNavigating(false);
    setCurrentAuthorIndex(prevIndex => (prevIndex + 1) % shuffledAuthors.length);
  };

  return (
    <section className="my-12 py-8 bg-stone-50 rounded-xl shadow-xl border border-orange-100">
      <div className="container mx-auto px-6 md:px-10">
        <h2 className="text-3xl font-bold mb-6 text-stone-800 text-center">
          জনপ্রিয় লেখক
        </h2>
        
        <div 
          className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start cursor-pointer"
          onClick={handleNextSlide}
        >
          {/* Left Side: Author Image (Col 1) */}
          <div className="col-span-1 flex justify-center pointer-events-none">
            <div className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-full overflow-hidden border-4 border-white shadow-md transition-all duration-300">
              {currentAuthor.authorImageUrl ? (
                <img 
                  src={currentAuthor.authorImageUrl}
                  alt={currentAuthor.name}
                  className="w-full h-full object-cover" 
                />
              ) : (
                <div className="w-full h-full bg-stone-200 flex items-center justify-center text-stone-400">
                  <i className="fas fa-user fa-3x"></i>
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Details (Col 2 & 3) */}
          {/* This is now a nested grid to split details and books */}
          <div className="col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
            {/* Nested Col 1: Author Info */}
            <div className="space-y-4 pointer-events-none">
              <h3 className="text-4xl font-serif font-extrabold text-orange-600">
                {currentAuthor.name}
              </h3>
              
			<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-700">
				{currentAuthor.dob && (
				  <p>
					<strong>জন্ম:</strong>{' '}
					{new Date(currentAuthor.dob).toLocaleDateString('en-GB', {
					  day: '2-digit',
					  month: '2-digit',
					  year: 'numeric',
					})}
				  </p>
				)}
			  </div>

              <p className="text-stone-600 leading-relaxed pt-2">
                **লেখক পরিচিতি:** {about}
              </p>

              {/* Styled Link/Button */}
              <Link
                href={`/authors/${currentAuthor.id}`}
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
                  <i className="fas fa-user"></i>
                )}
                <span>
                  {isNavigating ? 'লোড হচ্ছে...' : 'লেখক সম্পর্কে দেখুন'}
                </span>
              </Link>
            </div>

            {/* Nested Col 2: Book Matrix (The Red Box Area) */}
            <div className="pointer-events-none">
              {currentAuthor._books_ && currentAuthor._books_.length > 0 && (
                <div className="pt-2">
                  <h4 className="font-semibold text-stone-800 mb-2">এই লেখকের বই:</h4>
                  {/* The "Matrix" Grid */}
                  <div className="grid grid-cols-3 gap-3">
                    {/* Show first 6 books for a 3x2 matrix */}
                    {currentAuthor._books_.slice(0, 6).map((book, index) => (
                      <div key={index} className="flex flex-col items-center text-center">
                        <div className="w-full aspect-[2/3] relative rounded overflow-hidden shadow-sm bg-stone-200">
                          <img 
                            src={book.coverImageUrl || "/img/placeholder.jpg"} //
                            alt={book.title} //
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="text-xs text-stone-600 mt-1 truncate w-full">
                          {book.title} {/* */}
                        </span>
                      </div>
                    ))}
                    {currentAuthor._books_.length > 6 && (
                      <div className="flex items-center justify-center text-center pt-2">
                         <span className="text-xs text-stone-500">...আরও {currentAuthor._books_.length - 6}টি</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Navigation Dots */}
        <div className="flex justify-center mt-8 space-x-2">
          {shuffledAuthors.map((_, index) => (
            <button
              key={index}
              onClick={(e) => {
                  e.stopPropagation();
                  setIsNavigating(false);
                  setCurrentAuthorIndex(index);
              }}
              className={`w-3 h-3 rounded-full transition-colors ${
                index === currentAuthorIndex ? 'bg-orange-500' : 'bg-stone-300 hover:bg-stone-400'
              }`}
              aria-label={`Go to author ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}