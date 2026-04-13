// app/components/modals/CartModal.js
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useModal } from '../../context/ModalContext';
import { useCart } from '../../context/CartContext';

export default function CartModal() {
  const { modalType, closeModal } = useModal(); 
  const { cartItems, updateQuantity, removeFromCart, loading } = useCart();
  
  if (modalType !== 'cart') return null;

  // Calculate subtotal with discounts applied
  const subtotal = cartItems.reduce((total, item) => {
    const price = item.sellPrice * (1 - (item.discount / 100));
    return total + (price * item.quantityInCart);
  }, 0);

  // Calculate total *before* any discounts to check for the special offer
  const totalWithoutDiscount = cartItems.reduce((total, item) => {
    return total + (item.sellPrice * item.quantityInCart);
  }, 0);

  return (
    <div onClick={closeModal} className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl shadow-2xl w-full max-w-2xl transform transition-all animate-in slide-in-from-top-10 duration-300">
        <div className="flex items-center justify-between p-5 border-b border-stone-200">
          <h2 className="font-serif text-2xl font-semibold text-stone-800 flex items-center gap-3">
            <i className="fas fa-shopping-cart text-orange-500"></i>
            <span>Shopping Cart</span>
          </h2>
          <button onClick={closeModal} className="text-stone-400 hover:text-stone-800 transition-colors">
            <i className="fas fa-times text-2xl"></i>
          </button>
        </div>
        
        <div className="p-4 sm:p-6 max-h-[60vh] overflow-y-auto">
          {loading ? (
             <p className="text-center text-stone-500 py-8">Loading cart...</p>
          ) : cartItems.length === 0 ? (
            <div className="text-center py-12">
                <i className="fas fa-dolly text-4xl text-stone-300 mb-4"></i>
                <p className="text-center text-stone-500">Your cart is empty.</p>
                <button
                  onClick={closeModal}
                  className="mt-4 inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-5 rounded-lg transition-colors"
                >
                    Continue Shopping
                </button>
            </div>
          ) : (
            <div className="space-y-5">
              {cartItems.map(item => {
                  const originalPrice = parseFloat(item.sellPrice);
                  const discount = parseFloat(item.discount || 0);
                  const finalPrice = originalPrice * (1 - (discount / 100));

                  return (
                    <div key={item.id} className="flex items-start justify-between gap-4">
                      <div className="relative h-28 w-20 flex-shrink-0 bg-stone-100 rounded-md">
                          <Image
                              src={item.coverUrl || "/img/placeholder.jpg"}
                              alt={item.name}
                              fill
                              className="object-contain"
                          />
                      </div>
                      
                      <div className="flex-grow">
                        <p className="font-semibold text-stone-800 leading-tight">{item.name}</p>
                        <div className="flex items-baseline gap-2 mt-1">
                          <p className="font-bold text-lg text-orange-600">₹{finalPrice.toFixed(2)}</p>
                          {discount > 0 && (
                             <p className="text-sm text-stone-500 line-through">₹{originalPrice.toFixed(2)}</p>
                          )}
                        </div>
                         {discount > 0 && (
                             <p className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full inline-block mt-1">
                                 {discount}% OFF
                             </p>
                          )}
                      </div>
                      
                      <div className="flex flex-col items-end justify-between h-28">
                        <div className="flex items-center border border-stone-300 rounded-md">
                          <button onClick={() => updateQuantity(item.id, item.quantityInCart - 1)} className="px-2 py-1 text-stone-600 hover:bg-stone-100">-</button>
                          <input type="text" value={item.quantityInCart} readOnly className="w-10 text-center border-x" />
                          <button onClick={() => updateQuantity(item.id, item.quantityInCart + 1)} className="px-2 py-1 text-stone-600 hover:bg-stone-100">+</button>
                        </div>
                        <button onClick={() => removeFromCart(item.id)} className="text-xs text-red-500 hover:text-red-700 hover:underline">Remove</button>
                      </div>
                    </div>
                  );
              })}
            </div>
          )}
        </div>
        
        {cartItems.length > 0 && (
            <div className="p-5 bg-stone-50 border-t border-stone-200 rounded-b-xl space-y-4">
                {/* ✅ UPDATED: Message is now clearer and more informative */}
                {totalWithoutDiscount >= 1000 && (
                    <div className="bg-green-100 text-green-800 text-center p-3 rounded-lg">
                        <p className="font-bold">🎉 Special Offer Unlocked!</p>
                        <p className="text-sm mt-1">Your order is over ₹1000, so a minimum 18% discount will be applied to all items at checkout.</p>
                    </div>
                )}
                <div className="flex justify-between font-bold text-stone-800 text-xl">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                </div>
               <Link 
                    href="/checkout"
                    onClick={closeModal}
                    className="w-full block text-center bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-md hover:shadow-lg"
                >
                    Proceed to Checkout
                </Link>
            </div>
        )}
      </div>
    </div>
  );
}









