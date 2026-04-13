// app/components/orders/OrderItemCard.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config'; // Assuming this is your firebase config path
import { doc, getDoc } from "firebase/firestore"; 

// This component now fetches its own book cover
export default function OrderItemCard({ item }) {
  
  const [coverUrl, setCoverUrl] = useState(null); // State to hold the fetched cover URL

  // This calculation is still correct
  const itemPrice = item.finalPrice 
    ? item.finalPrice.toFixed(2)
    : (item.price * item.orderplacedquantity * (1 - (item.discount || 0) / 100)).toFixed(2);

  // Fetch the book cover URL from book_inventory when the component mounts
  useEffect(() => {
    const fetchBookCover = async () => {
      if (item.bookId) {
        try {
          const bookRef = doc(db, "book_inventory", item.bookId);
          const bookSnap = await getDoc(bookRef);

          if (bookSnap.exists()) {
            // Set the coverUrl from the fetched document
            setCoverUrl(bookSnap.data().coverUrl);
          } else {
            console.warn(`Book document ${item.bookId} not found.`);
            setCoverUrl(null); // Explicitly set to null if not found
          }
        } catch (error) {
          console.error("Error fetching book cover:", error);
          setCoverUrl(null); // Set to null on error
        }
      }
    };

    fetchBookCover();
  }, [item.bookId]); // Re-run effect if the bookId changes

  return (
    // Main container now uses flex to align image and details
    <div className="flex gap-4 bg-white p-3 rounded-md border">
      
      {/* --- 1. Book Cover Image --- */}
      {/* This now uses the 'coverUrl' from our state */}
      <div className="flex-shrink-0 w-16 h-20 bg-stone-100 rounded-md overflow-hidden">
        <img
          src={coverUrl || "https://placehold.co/64x80/e5e7eb/a3a3a3?text=No+Img"} // Use placeholder if no cover
          alt={item.name}
          className="object-cover w-full h-full" 
          // Add an error handler for the main image URL as well
          onError={(e) => { e.currentTarget.src = "https://placehold.co/64x80/e5e7eb/a3a3a3?text=No+Img"; }}
        />
      </div>

      {/* --- 2. Item Details --- */}
      <div className="flex-grow flex justify-between items-start">
        {/* Left side: Name, Qty, GST */}
        <div>
          <p className="font-semibold text-stone-800">{item.name}</p>
          <p className="text-sm text-stone-500">
            Qty: {item.orderplacedquantity}
            {item.discount > 0 && (
              <span className="ml-2 text-green-600">({item.discount}% off)</span>
            )}
          </p>
          
          {/* --- 3. NEW: GST Details --- */}
          <p className="text-xs text-stone-500 mt-1">
            <span className="font-medium">CGST:</span> {item.cgst || 0}% | 
            <span className="font-medium ml-2">IGST:</span> {item.igst || 0}%
          </p>
        </div>

        {/* Right side: Price */}
        <p className="font-semibold text-stone-800 text-lg flex-shrink-0 ml-4">
          ₹{itemPrice}
        </p>
      </div>
    </div>
  );
}

