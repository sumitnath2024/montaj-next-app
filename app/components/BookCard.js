// app/components/BookCard.js
"use client";

import { useState } from 'react'; 
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '../context/CartContext';

export default function BookCard({ book }) {
  const { addToCart } = useCart();
  const [isNavigating, setIsNavigating] = useState(false); 

  // 1. Language Detection Logic
  // This checks if the book name contains any Bengali Unicode characters
  const isBengali = /[\u0980-\u09FF]/.test(book.name || "");

  // 2. Translation Dictionary
  const labels = {
    discount: isBengali ? "% ছাড়" : "% Off",
    addToCart: isBengali ? "কার্টে যোগ করুন" : "Add to Cart",
    authorLabel: isBengali ? "লেখক:" : "Author:",
    placeholder: isBengali ? "বইটির কভার উপলব্ধ নেই" : "No cover available"
  };

  const price = parseFloat(book.sellPrice || 0);
  const discount = parseFloat(book.discount || 0);
  const finalPrice = discount > 0 ? price * (1 - discount / 100) : price;

  const handleAddToCart = (e) => {
    e.preventDefault(); // Prevents link navigation when clicking button
    addToCart(book, 1);
  };

  return (
    <div className="group relative flex flex-col h-full bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-orange-300">
      
      {isNavigating && (
        <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center rounded-lg z-20">
          <div className="w-10 h-10 border-4 border-dashed rounded-full animate-spin border-orange-500"></div>
        </div>
      )}

      {/* Discount Badge - Now Dynamic */}
      {discount > 0 && (
        <div className="absolute top-0 left-0 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-br-lg z-10">
          {discount}{labels.discount}
        </div>
      )}

      <Link 
        href={`/book/${book.id}`} 
        className="flex flex-col flex-grow"
        onClick={() => setIsNavigating(true)}
      >
        <div className="h-64 flex items-center justify-center bg-stone-50 overflow-hidden">
          <Image
            src={book.coverUrl || "/img/placeholder.jpg"}
            alt={book.name || labels.placeholder}
            width={400}
            height={600}
            className="w-auto h-full object-contain transition-transform duration-300 group-hover:scale-105 p-2"
          />
        </div>
        
        <div className="p-4 flex flex-col flex-grow">
          <h3 
            className="font-serif text-lg font-bold text-stone-800 group-hover:text-orange-600 transition-colors duration-300 line-clamp-2"
            title={book.name}
          >
            {book.name}
          </h3>
          
          {/* 3. Blank Field Check & Dynamic Label for Author */}
          {book.author && book.author.trim() !== "" && (
            <p className="text-sm text-stone-500 mt-1 truncate">
               <span className="font-semibold">{labels.authorLabel}</span> {book.author}
            </p>
          )}
          
          <div className="mt-auto pt-4">
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-extrabold text-stone-900">
                  ₹{finalPrice.toFixed(2)}
              </p>
              {discount > 0 && (
                <p className="text-sm text-stone-400 line-through">
                  ₹{price.toFixed(2)}
                </p>
              )}
            </div>
          </div>
        </div>
      </Link>

      {/* Action Button - Now Dynamic */}
      <div className="border-t border-stone-200 bg-stone-50/50 p-2 flex items-center justify-around gap-2">
        <button 
          onClick={handleAddToCart}
          disabled={isNavigating} 
          className="flex-1 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold py-2 px-3 rounded-md transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {labels.addToCart}
        </button>
      </div>
    </div>
  );
}