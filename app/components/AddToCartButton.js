// app/components/AddToCartButton.js
"use client";

import { useCart } from '../context/CartContext';

export default function AddToCartButton({ book, label }) {
  const { addToCart } = useCart();

  const handleAddToCart = () => {
    addToCart(book, 1);
  };

  return (
    <button 
      onClick={handleAddToCart}
      className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
    >
      <i className="fas fa-shopping-cart mr-2"></i>
      {label} {/* Dynamic Label */}
    </button>
  );
}