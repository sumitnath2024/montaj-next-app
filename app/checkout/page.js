// app/checkout/page.js
"use client";

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import CheckoutForm from '../components/CheckoutForm';
import CartSummary from '../components/CartSummary';
import OrderItemsSummary from '../components/OrderItemsSummary';
import IconMenu from '../components/layout/IconMenu';
import { db } from '../../firebase/config';
import { addDoc, collection, updateDoc, doc } from 'firebase/firestore';
import { toast } from 'react-hot-toast';

function generateOrderNumber(orderDocId) {
    const now = new Date();
    const y = String(now.getFullYear()).slice(-2);
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const suffix = orderDocId.slice(-6).toUpperCase();
    return `MO${d}${m}${y}${suffix}`;
}

export default function CheckoutPage() {
  const { cartItems, clearCart, loading: cartLoading } = useCart();
  const { user } = useAuth();
  const { openModal } = useModal();
  const router = useRouter();
  
  const [deliveryDetails, setDeliveryDetails] = useState({});
  const [deliveryMode, setDeliveryMode] = useState('shipping');
  const [specialNote, setSpecialNote] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  
  // States for Guest Checkout
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const processedCartItems = useMemo(() => {
    const totalWithoutDiscount = cartItems.reduce((sum, item) => sum + (item.quantityInCart * item.sellPrice), 0);
    if (totalWithoutDiscount >= 1000) {
      return cartItems.map(item => ({ ...item, appliedDiscount: Math.max(item.discount || 0, 18) }));
    }
    return cartItems.map(item => ({ ...item, appliedDiscount: item.discount || 0 }));
  }, [cartItems]);

  const calculateFinalTotals = () => {
      const subtotal = processedCartItems.reduce((sum, item) => sum + (item.quantityInCart * (item.sellPrice * (1 - item.appliedDiscount / 100))), 0);
      const totalWithoutDiscount = cartItems.reduce((sum, item) => sum + (item.quantityInCart * item.sellPrice), 0);
      let deliveryCharge = 0;
      if (deliveryMode === 'shipping' && deliveryDetails.state) {
        const isWestBengal = deliveryDetails.state.toLowerCase() === "west bengal";
        if (totalWithoutDiscount < 100) deliveryCharge = 0;
        else if (isWestBengal) deliveryCharge = totalWithoutDiscount >= 800 ? 0 : 60;
        else {
            if (totalWithoutDiscount < 800) deliveryCharge = 120;
            else if (totalWithoutDiscount < 1500) deliveryCharge = 60;
            else deliveryCharge = 0;
        }
      }
      return { subtotal, deliveryCharge, grandTotal: subtotal + deliveryCharge };
  };

  const validateOrder = () => {
    if (deliveryMode === 'shipping') {
      if (!deliveryDetails.name || !deliveryDetails.phone || !deliveryDetails.address || !deliveryDetails.pincode || !deliveryDetails.state) {
        const errorMsg = 'Please fill out all required delivery details for shipping.';
        toast.error(errorMsg);
        alert(errorMsg); 
        return false;
      }
    } else { 
      if (!deliveryDetails.name || !deliveryDetails.phone) {
        const errorMsg = 'Please provide a name and phone number for pickup.';
        toast.error(errorMsg);
        alert(errorMsg); 
        return false;
      }
    }
    return true;
  };

  // Wrapper function to handle login check
  const initiateCheckout = (actionType) => {
    if (!validateOrder()) return;

    if (!user) {
      setPendingAction(actionType);
      setShowGuestPrompt(true);
    } else {
      if (actionType === 'online') handlePayOnline(false);
      else handlePayAtCounter(false);
    }
  };

  // Live Handler for Counter Payments
  const handlePayAtCounter = async (isGuest = false) => {
    setIsPlacingOrder(true);
    const toastId = toast.loading('Placing your order...');

    try {
      const { deliveryCharge, grandTotal } = calculateFinalTotals();
      
      const finalOrderItems = processedCartItems.map(item => {
        const discountedPrice = item.sellPrice * (1 - (item.appliedDiscount / 100));
        const finalPriceWithTaxes = item.quantityInCart * discountedPrice * (1 + ((item.cgst || 0) / 100) + ((item.igst || 0) / 100));
        return {
          bookId: item.id, name: item.name, orderplacedquantity: item.quantityInCart,
          price: item.sellPrice, discount: item.appliedDiscount,
          cgst: item.cgst || 0, igst: item.igst || 0,
          finalPrice: finalPriceWithTaxes,
        };
      });

      const orderData = {
        receiver: deliveryDetails, deliveryMode, note: specialNote,
        items: finalOrderItems,
        userId: isGuest ? 'GUEST' : user?.uid, 
        paymentMethod: 'Counter', paymentStatus: 'Pending', orderStatus: 'Confirmed',
        orderSummaryStatus: "Self Pick Up ( Counter Pay )", 
        createdAt: new Date(), deliveryCharge, totalPaid: grandTotal,
      };
      
      const orderDocRef = await addDoc(collection(db, 'orders'), orderData);
      const orderNumber = generateOrderNumber(orderDocRef.id);
      await updateDoc(doc(db, 'orders', orderDocRef.id), { orderNumber, orderId: orderDocRef.id });
      
      router.push(`/order-success?orderNumber=${orderNumber}&status=SUCCESS&clear=true`);

    } catch (error) {
      console.error("Error placing 'Pay at Counter' order:", error);
      toast.error('Failed to place order. Please try again.', { id: toastId });
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // ✨ LIVE HANDLER FOR ONLINE PAYMENTS (INTEGRATED FROM YOUR CODE)
  const handlePayOnline = async (isGuest = false) => {
    setIsPlacingOrder(true);
    const toastId = toast.loading('Initializing secure payment...');

    const { grandTotal } = calculateFinalTotals();
    const transactionId = "TXN" + Date.now();

    try {
        const tokenRes = await fetch("https://us-central1-montaj-89fe5.cloudfunctions.net/api/fetchAuthToken", { method: 'GET' });
        const { accessToken } = await tokenRes.json();

        if (!accessToken) {
            throw new Error("Could not retrieve authentication token.");
        }

        // Match your exact original structure for local storage, but inject the guest status
        const pendingOrder = {
            deliveryDetails, deliveryMode, specialNote,
            cartItems: processedCartItems,
            userId: isGuest ? 'GUEST' : user?.uid, 
            paymentMethod: 'Online'
        };
        localStorage.setItem(`pending_order_${transactionId}`, JSON.stringify(pendingOrder));

        // Call your actual Cloud Function for payment initiation
        const response = await fetch("https://us-central1-montaj-89fe5.cloudfunctions.net/api/initiate-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                amount: grandTotal,
                transactionId,
                authToken: accessToken
            })
        });

        const data = await response.json();
        
        if (data.success && data.redirectUrl) {
            toast.dismiss(toastId);
            toast.success('Redirecting to payment gateway...');
            window.location.href = data.redirectUrl; // Redirect to the payment gateway!
        } else {
            throw new Error(data.message || "Payment initiation failed. Please try again.");
        }
    } catch (error) {
        console.error("Payment Initiation Failed:", error);
        toast.error(error.message || "Could not connect to payment gateway.", { id: toastId });
        setIsPlacingOrder(false);
    }
  };
  
  if (cartLoading) {
    return (
        <div className="flex items-center justify-center min-h-screen bg-stone-50">
          <div className="text-center">
            <i className="fas fa-spinner fa-spin text-4xl text-orange-500"></i>
            <p className="mt-4 text-stone-600">Loading Checkout...</p>
          </div>
        </div>
      );
  }

  if (cartItems.length === 0) {
    return (
      <div className="bg-stone-50 min-h-screen">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <IconMenu />
          <div className="text-center bg-white p-12 rounded-xl shadow-md">
            <i className="fas fa-shopping-cart text-5xl text-stone-400 mb-4"></i>
            <h2 className="text-2xl font-serif font-semibold text-stone-800">
              আপনার কার্ট খালি
            </h2>
            <p className="mt-2 text-stone-600">
              চেক আউট করার জন্য আপনার কার্টে কোনো আইটেম নেই।
            </p>
            <Link href="/" className="mt-6 inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg shadow-lg transition-colors">
              কেনাকাটা করুন
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-stone-50 min-h-screen relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <IconMenu />
                
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 bg-white p-8 rounded-xl shadow-md space-y-8">
            <CheckoutForm setDeliveryDetails={setDeliveryDetails} initialDetails={deliveryDetails} />
            <OrderItemsSummary items={processedCartItems} />
            <div>
              <h3 className="font-serif text-xl font-semibold text-stone-800 mb-2">Special Note</h3>
              <textarea 
                value={specialNote}
                onChange={(e) => setSpecialNote(e.target.value)}
                rows="3" 
                placeholder="Any message or instruction for the seller (optional)"
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm"
              ></textarea>
            </div>
          </div>

          <div className="lg:col-span-1 bg-white p-8 rounded-xl shadow-md sticky top-24">
             <CartSummary 
                items={processedCartItems} 
                originalItems={cartItems} 
                deliveryState={deliveryDetails.state} 
                deliveryMode={deliveryMode}
                setDeliveryMode={setDeliveryMode}
             />
            <div className="mt-8">
                {deliveryMode === 'shipping' ? (
                    <button onClick={() => initiateCheckout('online')} disabled={isPlacingOrder} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg disabled:bg-stone-400 transition-colors shadow-lg">
                        {isPlacingOrder ? 'Processing...' : 'Proceed to Pay Online'}
                    </button>
                ) : (
                    <div className="space-y-3">
                         <button onClick={() => initiateCheckout('online')} disabled={isPlacingOrder} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg disabled:bg-stone-400 transition-colors">
                            {isPlacingOrder ? 'Processing...' : 'Pay Online Now'}
                        </button>
                        <button onClick={() => initiateCheckout('counter')} disabled={isPlacingOrder} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg disabled:bg-stone-400 transition-colors">
                            {isPlacingOrder ? 'Processing...' : 'Place Order (Pay at Counter)'}
                        </button>
                    </div>
                )}
            </div>
          </div>
        </div>
      </div>

      {/* Guest Prompt Modal */}
      {showGuestPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm px-4">
          <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full">
            <h3 className="text-2xl font-serif font-bold text-stone-800 mb-2">Checkout Options</h3>
            <p className="text-stone-600 mb-6">
              You are currently not logged in. How would you like to proceed?
            </p>
            
			<div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-6 rounded-r-md">
              <p className="text-sm text-amber-800 mb-2">
                <i className="fas fa-exclamation-circle mr-2"></i>
                <strong>Important:</strong> If you proceed as a guest, please make sure to write down your <strong>Order ID</strong> after checkout to track your order!
              </p>
              <p className="text-sm text-amber-800 font-medium">
                <i className="fas fa-phone mr-1"></i> / <i className="fab fa-whatsapp mr-1 text-green-600"></i>
                For any inconvenience, please call or WhatsApp us at <a href="tel:+918420080346" className="font-bold hover:underline">+91 8420080346</a>.
              </p>
            </div>

            <div className="flex flex-col space-y-3">
              <button
                onClick={() => {
                  setShowGuestPrompt(false);
                  openModal('login');
                }}
                className="w-full bg-stone-800 hover:bg-stone-900 text-white font-bold py-3 px-4 rounded-lg transition-colors"
              >
                Login & Purchase
              </button>
              
              <button
                onClick={() => {
                  setShowGuestPrompt(false);
                  if (pendingAction === 'online') handlePayOnline(true);
                  else handlePayAtCounter(true);
                }}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-colors"
              >
                Proceed as Guest
              </button>
              
              <button
                onClick={() => setShowGuestPrompt(false)}
                className="mt-2 text-stone-500 hover:text-stone-700 font-semibold py-2 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}