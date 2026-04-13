// app/components/carousels/BookCarousel.js
"use client";

import { useRef } from 'react';
import BookCard from '../BookCard';

export default function BookCarousel({ title, books }) {
  const scrollContainerRef = useRef(null);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = scrollContainerRef.current.offsetWidth * 0.8;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (!books || books.length === 0) return null;

  return (
    <section className="my-16">
      <h2 className="text-3xl font-serif font-semibold text-stone-900 text-center mb-8">{title}</h2>
      <div className="relative group">
        <button 
          onClick={() => scroll('left')} 
          className="absolute top-1/2 -left-4 -translate-y-1/2 z-10 bg-white/80 backdrop-blur-sm w-12 h-12 rounded-full shadow-md flex items-center justify-center text-stone-600 hover:bg-white transition opacity-0 group-hover:opacity-100"
        >
          <i className="fas fa-chevron-left"></i>
        </button>
        
        <div ref={scrollContainerRef} className="flex overflow-x-auto space-x-6 py-4 scrollbar-hide">
          {books.map((book) => (
            <div key={book.id} className="flex-shrink-0 w-48 sm:w-56">
              <BookCard book={book} />
            </div>
          ))}
        </div>

        <button 
          onClick={() => scroll('right')} 
          className="absolute top-1/2 -right-4 -translate-y-1/2 z-10 bg-white/80 backdrop-blur-sm w-12 h-12 rounded-full shadow-md flex items-center justify-center text-stone-600 hover:bg-white transition opacity-0 group-hover:opacity-100"
        >
          <i className="fas fa-chevron-right"></i>
        </button>
      </div>
    </section>
  );
}