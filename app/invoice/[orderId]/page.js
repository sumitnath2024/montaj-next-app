// app/invoice/[orderId]/page.js
"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '../../../firebase/config'; // Adjust path if needed
import { doc, getDoc } from 'firebase/firestore';
import Link from 'next/link';

// Helper component for loading/error states
function InvoiceWrapper() {
  const params = useParams(); // Gets { orderId: '...' } from URL
  const router = useRouter();
  const { orderId } = params;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderId) {
      const fetchOrder = async () => {
        try {
          const orderDocRef = doc(db, 'orders', orderId);
          // --- FIX 1 ---
          const docSnap = await getDoc(orderDocRef); // Was 'orderDocCef'

          if (docSnap.exists()) {
            setOrder({ id: docSnap.id, ...docSnap.data() });
          } else {
            console.error("No such order found!");
            // Handle error, maybe redirect
          }
        } catch (error) {
          console.error("Error fetching order:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchOrder();
    }
  }, [orderId]);

  // Function to trigger the browser's print dialog
  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <i className="fas fa-spinner fa-spin text-4xl text-orange-500"></i>
        <p className="ml-4">Loading Invoice...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex items-center justify-center min-h-screen flex-col">
        <p className="text-2xl text-red-600">Order not found.</p>
        <Link href="/" className="mt-4 text-orange-600 hover:underline">
          Go to Homepage
        </Link>
      </div>
    );
  }

  // Calculate totals
  const itemsSubtotal = order.items.reduce((sum, item) => sum + item.finalPrice, 0);

  return (
    <>
      {/* --- This style block is for printing --- */}
      {/* It hides the header, button, and formats the page for A4 */}
      <style jsx global>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          .print-container {
            width: 100%;
            max-width: 100%;
            box-shadow: none;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>
      
      {/* --- Header with Print Button (Hidden on print) --- */}
      <header className="bg-stone-100 p-6 border-b border-stone-300 no-print">
        <div className="container mx-auto max-w-4xl flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-serif font-bold">Order Slip</h1>
            <p className="text-stone-600">Order ID: {order.orderNumber}</p>
          </div>
          <button
            onClick={handlePrint}
            className="bg-blue-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <i className="fas fa-print mr-2"></i>
            Print / Save as PDF
          </button>
        </div>
      </header>
      
      {/* --- Main Invoice Content (Visible on print) --- */}
      <main className="bg-white p-6 sm:p-10">
        <div className="container mx-auto max-w-4xl border border-stone-200 shadow-lg p-8 rounded-lg print-container">
          
          {/* 1. Header Section */}
          <div className="flex justify-between items-start pb-6 border-b">
            <div>
              <h2 className="text-3xl font-serif font-bold text-stone-900">
                Montaj Publishing House
              </h2>
              <p className="text-stone-600">۲۰/۴, এন সি মুখার্জি লেন</p>
              <p className="text-stone-600">কোন্নগর, হুগলী - ৭১২২৩৫</p>
              <p className="text-stone-600">Email: Montaj.publisher@gmail.com</p>
              <p className="text-stone-600">Phone: +91 8420080346</p>
            </div>
            <div className="text-right">
              <h3 className="text-2xl font-serif font-semibold text-stone-800">INVOICE</h3>
              <p className="text-lg">
                <strong>Order No: {order.orderNumber}</strong>
              </p>
              <p className="text-stone-600">
                Date: {new Date(order.createdAt.seconds * 1000).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* 2. Customer Details */}
          <div className="grid grid-cols-2 gap-6 mt-6 pb-6 border-b">
            <div>
              <h4 className="text-sm font-semibold text-stone-500 uppercase mb-2">BILL TO</h4>
              <p className="font-bold text-stone-800">{order.receiver.name}</p>
              <p className="text-stone-600">{order.receiver.phone}</p>
              <p className="text-stone-600">{order.receiver.email}</p>
              <p className="text-stone-600">{order.receiver.address}</p>
              <p className="text-stone-600">{order.receiver.landmark}</p>
              <p className="text-stone-600">{order.receiver.state} - {order.receiver.pincode}</p>
            </div>
            <div className="text-right">
              <h4 className="text-sm font-semibold text-stone-500 uppercase mb-2">Details</h4>
              <p className="text-stone-700">Payment: {order.paymentMethod} ({order.paymentStatus})</p>
              <p className="text-stone-700">Delivery: {order.deliveryMode}</p>
            </div>
          </div>

          {/* 3. Items Table */}
          <div className="mt-8">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-stone-50">
                  <th className="p-3 font-semibold text-sm">Item</th>
                  <th className="p-3 font-semibold text-sm text-center">Qty</th>
                  <th className="p-3 font-semibold text-sm text-right">Unit Price</th>
                  <th className="p-3 font-semibold text-sm text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-3">
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-stone-600">
                        Discount: {item.discount}% | CGST: {item.cgst}% | IGST: {item.igst}%
                      </p>{/* --- ✨ FIX 2 --- Was </a_p_> */}
                    </td>
                    <td className="p-3 text-center">{item.orderplacedquantity}</td>
                    <td className="p-3 text-right">₹{item.price.toFixed(2)}</td>
                    <td className="p-3 text-right font-semibold">₹{item.finalPrice.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 4. Totals Section */}
          <div className="flex justify-end mt-8">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-stone-700">
                <span>Subtotal</span>
                <span>₹{itemsSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-stone-700">
                <span>Delivery Charge</span>
                <span>₹{order.deliveryCharge.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-stone-900 font-bold text-lg border-t pt-2 mt-2">
                <span>Grand Total</span>
                <span>₹{order.totalPaid.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* 5. Footer */}
          <div className="mt-12 pt-6 border-t text-center text-stone-500 text-sm">
            <p>Thank you for your purchase!</p>
            <p>This is a computer-generated invoice.</p>
          </div>
        </div>
      </main>
    </>
  );
}

// Default export wrapping the component
export default function InvoicePage() {
    // You can wrap this with Suspense if needed, but it's not strictly
    // necessary as the component handles its own loading state.
    return <InvoiceWrapper />;
}