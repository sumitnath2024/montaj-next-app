// app/orders/page.js
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../../firebase/config';
import IconMenu from '../../components/layout/IconMenu';
import OrderCard from '../../components/orders/OrderCard'; // Import the new OrderCard

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // The onSnapshot listener handles real-time updates automatically.
  useEffect(() => {
    if (user) {
      const unsub = db.collection('orders').where('userId', '==', user.uid)
        .onSnapshot(snap => {
          const fetchedOrders = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          // Sort orders by creation date, newest first.
          fetchedOrders.sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0));
          setOrders(fetchedOrders);
          setLoadingOrders(false);
        });
      // Cleanup the listener when the component unmounts.
      return () => unsub();
    } else if (!loading) {
      // If there's no user and auth is not loading, stop the loader.
      setLoadingOrders(false);
    }
  }, [user, loading]);

  if (loading || loadingOrders) {
    return <div className="text-center p-10">Loading your orders...</div>;
  }
  if (!user) {
    return <div className="text-center p-10">Please log in to view your orders.</div>;
  }

  return (
     <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <IconMenu />
      <h1 className="text-3xl font-bold font-serif mb-6">🛍️ আপনার অর্ডারসমূহ</h1>
      
      {/* --- New Bengali Note --- */}
      <div className="mb-8 p-4 bg-blue-50 text-blue-800 rounded-lg">
        <h3 className="font-semibold">গুরুত্বপূর্ণ তথ্য</h3>
        <p className="text-sm mt-1">
          অর্ডার এডিট করতে বা কোনো আইটেম রিটার্ন করতে, অনুগ্রহ করে আমাদের সাথে যোগাযোগ করুন। শুধু মাত্র বিল জেনারেট হওয়ার আগে পর্যন্ত অনলাইনে অর্ডার বাতিল করা যাবে। 
        </p>
        <p className="text-sm font-semibold mt-2">
          📞 <a href="tel:+918420080346" className="hover:underline">+91 8420080346</a> (Call/WhatsApp)
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center p-10">You have no orders yet.</div>
      ) : (
        <div className="space-y-6">
          {/* --- Updated Loop --- */}
          {orders.map(order => (
            // Render one OrderCard for each order
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}