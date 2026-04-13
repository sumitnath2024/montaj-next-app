"use client";

// 1. Import 'use' from 'react'
import { useState, useEffect, use } from 'react';
import { db } from '../../../../firebase/config';
import { doc, onSnapshot } from "firebase/firestore";
import { toast } from 'react-hot-toast';
import Link from 'next/link';

// Import your component
import ManageBillComponent from '../../../components/ManageBillComponent';
// REMOVED: UpdateRefundComponent import is gone

export default function ManageOrderPage({ params }) {

  // 2. Unwrap the params Promise with React.use()
  const unwrappedParams = use(params);
  // 3. Destructure orderId from the unwrapped object
  const { orderId } = unwrappedParams;

  const [order, setOrder] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch the single order and its user
  useEffect(() => {
    if (!orderId) return;
    setLoading(true);

    const orderRef = doc(db, 'orders', orderId);
    const unsubOrder = onSnapshot(orderRef, (docSnap) => {
      if (docSnap.exists()) {
        const orderData = { id: docSnap.id, ...docSnap.data() };
        setOrder(orderData);
        
        // Now fetch the user, *unless* it's a guest pickup
        if (orderData.userId && orderData.userId !== 'GUEST_PICKUP') {
          const userRef = doc(db, 'users', orderData.userId);
          onSnapshot(userRef, (userDoc) => {
            if (userDoc.exists()) {
              setUser({ id: userDoc.id, ...userDoc.data() });
            } else {
              toast.error('Customer data not found.');
              setUser(null);
            }
            setLoading(false);
          });
        } else {
          // No user to fetch (either guest or no userId)
          setLoading(false);
        }
      } else {
        toast.error('Order not found.');
        setOrder(null);
        setLoading(false);
      }
    });

    return () => unsubOrder(); // Cleanup listener
  }, [orderId]);

  if (loading) {
    return <div className="p-6">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="p-6">
        Order not found. 
        <Link href="/adminDashboard/online-orders" className="text-blue-500 ml-2">
          Go back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Link href="/adminDashboard/online-orders" className="text-blue-500 mb-4 inline-block">
        &larr; Back to all orders
      </Link>
      <h1 className="text-3xl font-bold mb-4">Manage Order #{order.orderNumber}</h1>
      
      {/* --- UPDATED: Customer & Order Details --- */}
      <div className="mb-8 p-4 bg-white rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-3">Order Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          
          {/* --- THIS LOGIC IS NOW UPDATED --- */}
          <p>
            <strong>Customer:</strong> 
            {order.userId === 'GUEST_PICKUP' ? 'Guest_Pickup' : (order.receiver?.name || 'N/A')}
          </p>
          <p>
            <strong>Phone:</strong> 
            {order.userId === 'GUEST_PICKUP' ? 'Nil' : (order.receiver?.phone || 'N/A')}
          </p>
          {/* --- End of Update --- */}

          <p><strong>Status:</strong> <span className="font-semibold">{order.orderSummaryStatus}</span></p>
          <p><strong>Transaction ID:</strong> {order.transactionId || 'N/A'}</p>
          <p>
            <strong>Online Paid Amount:</strong> 
            <span className="font-bold text-green-600 ml-1">
              ₹{(order.totalPaid || 0).toFixed(2)}
            </span>
          </p>
        </div>
      </div>

      {/* --- Generalized Content Area --- */}
      <div className="space-y-10">

        {/* --- Section 1: Bill Management --- */}
        <div className="p-6 bg-white rounded-lg shadow">
          <h2 className="text-2xl font-semibold mb-4">Bill Management</h2>
          <p className="text-gray-600 mb-5">
            Generate, view, or amend the bill for this order.
          </p>
          <ManageBillComponent order={order} user={user} />
        </div>

        {/* --- REMOVED: Section 2 (Refund Management) is gone --- */}

      </div>

    </div>
  );
}