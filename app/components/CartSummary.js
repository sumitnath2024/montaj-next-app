// app/components/CartSummary.js
"use client";

import { useMemo } from 'react';

// This component now receives several props to handle all summary and delivery logic
export default function CartSummary({ 
  items, 
  originalItems, 
  deliveryState, 
  deliveryMode, 
  setDeliveryMode // This prop is now optional
}) {

  // This complex calculation runs whenever cart items or delivery options change
  const { 
    subtotal, 
    deliveryCharge, 
    grandTotal, 
    discountNote, 
    celebrationMessage 
  } = useMemo(() => {
    if (!originalItems || originalItems.length === 0) {
      return { subtotal: 0, deliveryCharge: 0, grandTotal: 0, discountNote: '', celebrationMessage: null };
    }

    const currentSubtotal = items.reduce((sum, item) => {
      const finalPrice = item.sellPrice * (1 - (item.appliedDiscount / 100));
      return sum + (item.quantityInCart * finalPrice);
    }, 0);

    const totalWithoutDiscount = originalItems.reduce((sum, item) => sum + (item.quantityInCart * item.sellPrice), 0);
    
    let charge = 0;
    let note = "Select a state to see delivery charges."; // Default note
    let celebration = null;

    if (totalWithoutDiscount >= 1000) {
      celebration = "🎉 Special Offer! Minimum 18% Discount Unlocked!";
    }

    // ✅ FIXED: Only calculate delivery charge IF a state has been selected
    if (deliveryMode === 'shipping' && deliveryState) {
      const isWestBengal = deliveryState.toLowerCase() === "west bengal";
      if (totalWithoutDiscount < 100) {
        charge = 0;
        note = "🎉 Special Offer! Your order qualifies for free delivery!";
      } else if (isWestBengal) {
        charge = totalWithoutDiscount >= 800 ? 0 : 60;
        note = charge === 0 ? "Free delivery in West Bengal unlocked." : "₹60 charge for orders below ₹800 in WB.";
      } else {
        if (totalWithoutDiscount < 800) charge = 120;
        else if (totalWithoutDiscount < 1500) charge = 60;
        else charge = 0;
        note = "Charges apply for delivery outside WB.";
      }
    } else if (deliveryMode === 'pickup') {
      note = "Self pickup from our store in Konnagar.";
    }

    return { 
      subtotal: currentSubtotal, 
      deliveryCharge: charge, 
      grandTotal: currentSubtotal + charge,
      discountNote: note,
      celebrationMessage: celebration
    };
  }, [items, originalItems, deliveryState, deliveryMode]);

  return (
    // The parent div now wraps both summary and the new help section
    <div>
      <div className="space-y-4">
        <h3 className="font-serif text-xl font-semibold text-stone-800 border-b pb-3">Order Summary</h3>
        
        {celebrationMessage && (
          <div className="bg-green-100 text-green-800 text-center font-bold p-3 rounded-lg animate-pulse">
            {celebrationMessage}
          </div>
        )}

        {setDeliveryMode && (
          <div>
            <h4 className="text-md font-semibold text-stone-700 mb-2">Delivery Options</h4>
            <div className="space-y-2 rounded-lg border border-stone-200 p-3">
              <div className="flex items-center">
                <input id="shipping" name="deliveryMode" type="radio" value="shipping" checked={deliveryMode === 'shipping'} onChange={(e) => setDeliveryMode(e.target.value)} className="h-4 w-4 text-orange-600 border-stone-300"/>
                <label htmlFor="shipping" className="ml-3 block text-sm font-medium text-stone-700">📦 Shipping / Home Delivery</label>
              </div>
              <div className="flex items-center">
                <input id="pickup" name="deliveryMode" type="radio" value="pickup" checked={deliveryMode === 'pickup'} onChange={(e) => setDeliveryMode(e.target.value)} className="h-4 w-4 text-orange-600 border-stone-300"/>
                <label htmlFor="pickup" className="ml-3 block text-sm font-medium text-stone-700">🏪 Self Pickup (Konnagar)</label>
              </div>
            </div>
          </div>
        )}
        
        <div className="space-y-2 pt-4 text-stone-600 border-t">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{subtotal.toFixed(2)}</span>
          </div>
          {deliveryMode ? (
            <>
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                {/* ✅ FIXED: Display charge or a placeholder */}
                <span className={!deliveryState && deliveryMode === 'shipping' ? 'text-stone-400' : ''}>
                  {!deliveryState && deliveryMode === 'shipping' ? '...' : `₹${deliveryCharge.toFixed(2)}`}
                </span>
              </div>
              <p className="text-xs text-stone-500 text-right">{discountNote}</p>
              <div className="flex justify-between font-bold text-stone-800 text-lg border-t pt-2 mt-2">
                <span>Grand Total</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </>
          ) : (
               <div className="flex justify-between font-bold text-stone-800 text-lg border-t pt-2 mt-2">
                  <span>Total</span>
                  <span>₹{subtotal.toFixed(2)}</span>
              </div>
          )}
        </div>
      </div>

      {/* --- ✨ NEW SECTION ADDED BELOW --- */}
      <div className="mt-6 pt-6 border-t border-stone-200">
        <p className="text-sm text-stone-700 leading-relaxed text-center">
          অনলাইনে অর্ডার করতে কোনো সমস্যা হলে, অথবা পেমেন্ট বা অর্ডার সংক্রান্ত যেকোনো তথ্যের জন্য, অনুগ্রহ করে আমাদের সাথে যোগাযোগ করুন:
        </p>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex items-center gap-3 justify-center">
            <i className="fas fa-phone-alt w-4 text-center text-stone-500"></i>
            <a href="tel:+918420080346" className="hover:text-orange-600 font-semibold text-stone-800">
              +91 8420080346
            </a>
            <a href="https://wa.me/918420080346" target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-700" title="Chat on WhatsApp">
              <i className="fab fa-whatsapp text-xl"></i>
            </a>
          </div>
          <div className="flex items-center gap-3 justify-center">
            <i className="fas fa-envelope w-4 text-center text-stone-500"></i>
            <a href="mailto:Montaj.publisher@gmail.com" className="hover:text-orange-600 text-stone-800">
              Montaj.publisher@gmail.com
            </a>
          </div>
        </div>
      </div>
      {/* --- End of New Section --- */}

    </div>
  );
}