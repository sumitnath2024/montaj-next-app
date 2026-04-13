// app/components/OrderItemsSummary.js
"use client";

import { useCart } from '../context/CartContext'; // Import useCart to modify quantities

// This component now receives the processed items as a prop
export default function OrderItemsSummary({ items }) {
  const { updateQuantity, removeFromCart } = useCart(); // Get functions from context

  if (!items || items.length === 0) {
    return <p>Your cart is empty.</p>; //
  }

  return (
    <div>
      <h3 className="font-serif text-xl font-semibold text-stone-800 mb-4 border-b pb-3">Review Your Items</h3> {/* */}
      <div className="space-y-4"> {/* */}
        {items.map((item) => {
          // Calculate the total price for the item line *with* the discount
          const finalPriceTotal = (item.sellPrice * (1 - (item.appliedDiscount / 100))) * item.quantityInCart; //
          // Calculate the total price for the item line *without* any discount
          const originalPriceTotal = item.sellPrice * item.quantityInCart; //
          
          return (
            <div key={item.id} className="flex justify-between items-start py-4"> {/* */}
              <div className="flex items-start gap-4"> {/* */}
                <div className="relative h-20 w-16 flex-shrink-0 bg-stone-100 rounded-md"> {/* */}
                   <img
                        src={item.coverUrl || "/img/placeholder.jpg"}
                        alt={item.name}
                        className="h-full w-full object-contain"
                    /> {/* */}
                </div>
                <div>
                  <p className="font-bold text-stone-800">{item.name}</p> {/* */}
                  
                  {/* --- ✨ NEW: Quantity Controls --- */}
                  <div className="flex items-center gap-2 my-2">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantityInCart - 1)}
                      className="flex items-center justify-center h-6 w-6 rounded-full border border-stone-300 text-stone-600 hover:bg-stone-100"
                    >
                      -
                    </button>
                    <span className="font-bold text-stone-800 w-8 text-center" aria-label="Quantity">
                      {item.quantityInCart}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantityInCart + 1)}
                      className="flex items-center justify-center h-6 w-6 rounded-full border border-stone-300 text-stone-600 hover:bg-stone-100"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="ml-2 text-xs font-semibold text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>

                   {/* --- ✨ NEW: Added Tax Display --- */}
                   <div className="text-xs text-stone-600 space-y-1 mt-2">
                    {item.appliedDiscount > 0 && (
                       <p className="font-semibold text-green-600">
                           {item.appliedDiscount}% Discount Applied
                       </p>
                    )} {/* */}
                    <p>CGST: {item.cgst || 0}%</p>
                    <p>IGST: {item.igst || 0}%</p>
                   </div>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <p className="font-semibold text-stone-800 text-lg">₹{finalPriceTotal.toFixed(2)}</p> {/* */}
                {/* Show original price only if a discount was applied */}
                {item.appliedDiscount > 0 && (
                  <p className="text-sm text-stone-500 line-through">₹{originalPriceTotal.toFixed(2)}</p>
                )} {/* */}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}