// app/components/orders/OrderCard.js
"use client";

import { useState } from 'react';
import Link from 'next/link';
import { db } from '../../../firebase/config';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import OrderItemCard from './OrderItemCard';

export default function OrderCard({ order }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const nonCancellableStatuses = ['Shipped', 'Delivered', 'Cancelled', 'Bill Generated'];
  const isCancellable = !nonCancellableStatuses.includes(order.orderStatus);

  const handleCancelOrder = async () => {
    if (!isCancellable || isCancelling) return;

    if (!confirm('Are you sure you want to cancel this entire order?')) {
      return;
    }

    setIsCancelling(true);
    const toastId = toast.loading('Cancelling order...');
    
    try {
      const orderRef = doc(db, 'orders', order.id);
      await updateDoc(orderRef, {
        orderStatus: 'Cancelled'
      });
      toast.success('Order successfully cancelled.', { id: toastId });
    } catch (error) {
      console.error("Error cancelling order:", error);
      toast.error('Failed to cancel order.', { id: toastId });
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Confirmed': return 'bg-blue-100 text-blue-800';
      case 'Shipped': return 'bg-yellow-100 text-yellow-800';
      case 'Delivered': return 'bg-green-100 text-green-800';
      case 'Bill Generated': return 'bg-green-100 text-green-800';
      case 'Cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-stone-200">
      {/* --- Card Header (Always Visible) --- */}
      <div className="p-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <h2 className="text-xl font-semibold text-stone-800">Order #{order.orderNumber}</h2>
            <p className="text-sm text-stone-500">
              Placed on {order.createdAt?.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex-shrink-0">
            {order.orderStatus === 'Bill Generated' && order.billNumber ? (
              <Link
                // --- NOTE: This link still points to payment-success ---
                // As we discussed, you might want to change this to `/bill/${order.id}`
                href={`/payment-success/${order.id}/print-bill`}
                className={`text-sm font-medium px-3 py-1 rounded-full ${getStatusClass(order.orderStatus)} hover:bg-green-200 hover:text-green-900 transition-colors`}
              >
                Bill No: {order.billNumber}
                <i className="fas fa-external-link-alt ml-1.5 text-xs"></i>
              </Link>
            ) : (
              <span className={`text-sm font-medium px-3 py-1 rounded-full ${getStatusClass(order.orderStatus)}`}>
                {order.orderStatus}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between sm:items-center mt-4 gap-4">
          
          {/* --- MODIFIED SECTION --- */}
          {/* This div now wraps both Paid and Refunded amounts */}
          <div>
            {/* Total Paid */}
            <div>
              <span className="text-sm text-stone-500">Total Paid: </span>
              <span className="text-lg font-bold text-stone-900">₹{order.totalPaid.toFixed(2)}</span>
            </div>
            
            {/* NEW: Show refund amount if it exists and is greater than 0 */}
            {order.refundAmount && order.refundAmount > 0 && (
              <div className="mt-1">
                <span className="text-sm text-stone-500">Total Refunded: </span>
                <span className="text-lg font-bold text-red-600">₹{order.refundAmount.toFixed(2)}</span>
              </div>
            )}
            {/* --- End of new code --- */}
          </div>
          {/* --- END OF MODIFIED SECTION --- */}
          
          <div className="flex items-center gap-3">
            {isCancellable && (
              <button
                onClick={handleCancelOrder}
                disabled={isCancelling}
                className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-md text-sm disabled:bg-gray-400"
              >
                {isCancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold py-2 px-4 rounded-md text-sm"
            >
              {isOpen ? 'Hide Details' : 'View Details'}
              <i className={`fas ${isOpen ? 'fa-chevron-up' : 'fa-chevron-down'} ml-2 text-xs`}></i>
            </button>
          </div>
        </div>
      </div>

      {/* --- Collapsible Section --- */}
      {isOpen && (
        <div className="border-t bg-stone-50 p-4">
          <h3 className="text-md font-semibold text-stone-700 mb-3">Items in this Order</h3>
          <div className="space-y-3">
            {order.items.map((item, index) => (
              <OrderItemCard key={index} item={item} />
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t">
            <div>
              <h3 className="text-md font-semibold text-stone-700 mb-2">Delivery Address</h3>
              <div className="text-sm text-stone-600">
                <p className="font-bold">{order.receiver.name}</p>
                <p>{order.receiver.address}</p>
                <p>{order.receiver.state}, {order.receiver.pincode}</p>
                <p>Phone: {order.receiver.phone}</p>
              </div>
            </div>
            <div>
              <h3 className="text-md font-semibold text-stone-700 mb-2">Payment Details</h3>
              <div className="text-sm text-stone-600">
                <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
                <p><strong>Payment Status:</strong> {order.paymentStatus}</p>
                <p><strong>Delivery Mode:</strong> {order.deliveryMode}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}