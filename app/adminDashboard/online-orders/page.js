"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  deleteDoc, 
  updateDoc, 
  serverTimestamp,
  getDoc // Added getDoc
} from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import Link from 'next/link'; // Import the Next.js Link component

// --- Helper function for Item Status Badge ---
const getItemStatusBadge = (item) => {
  let text = item.status || "Pending";
  let badgeClass = 'bg-gray-100 text-gray-800';
  const status = (item.status || "").toLowerCase();

  if (status.includes("refunded")) {
    badgeClass = 'bg-teal-100 text-teal-800';
    text = `Refunded (Qty: ${item.returnedQty ?? 0})`;
  } else if (status.includes("billed")) {
    badgeClass = 'bg-green-100 text-green-800';
    text = `Billed (Qty: ${item.invoicedQty ?? 0})`;
  } else if (status === "return requested") {
    badgeClass = 'bg-yellow-100 text-yellow-800';
    text = `Return Requested (Qty: ${item.returnRequestQty ?? 0})`;
  } else if (status.includes("cancelled")) { // Combined customer/seller cancel
    badgeClass = 'bg-red-100 text-red-800';
    const qty = item.cancelledbycustomerQty || item.cancelledBySellerQty || 0;
    text = `Cancelled (Qty: ${qty})`;
  } else if (status === "order placed") {
    badgeClass = 'bg-blue-100 text-blue-800';
    text = `Placed (Qty: ${item.orderplacedquantity ?? 0})`;
  } else if (status.includes("refund initiated")) {
    badgeClass = 'bg-orange-100 text-orange-800';
    text = item.status;
  }
  
  return <span className={`whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass}`}>{text}</span>;
};

// --- Helper function for Order Summary Status Badge ---
const getOrderSummaryStatusBadge = (order) => {
  if (!order || !order.orderSummaryStatus) {
    return <span className="whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">Unknown</span>;
  }
  
  let text = order.orderSummaryStatus;
  let badgeClass = 'bg-gray-100 text-gray-800';
  const status = order.orderSummaryStatus.toLowerCase();

  if (status.includes("processing")) {
    badgeClass = 'bg-blue-100 text-blue-800';
  } else if (status.includes("shipped")) {
    badgeClass = 'bg-purple-100 text-purple-800';
  } else if (status.includes("delivered")) {
    badgeClass = 'bg-green-100 text-green-800';
  } else if (status.includes("cancelled")) {
    badgeClass = 'bg-red-100 text-red-800';
  }

  return <span className={`whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass}`}>{text}</span>;
};

/**
 * NEW: Internal component to render each item with details
 */
function OrderItemCard({ item, order }) {
  const [coverUrl, setCoverUrl] = useState(null);

  const itemPrice = item.finalPrice 
    ? item.finalPrice.toFixed(2)
    : (item.price * item.orderplacedquantity * (1 - (item.discount || 0) / 100)).toFixed(2);

  useEffect(() => {
    const fetchBookCover = async () => {
      if (item.bookId) {
        try {
          const bookRef = doc(db, "book_inventory", item.bookId);
          const bookSnap = await getDoc(bookRef);
          if (bookSnap.exists()) {
            setCoverUrl(bookSnap.data().coverUrl);
          } else {
            setCoverUrl(null);
          }
        } catch (error) {
          console.error("Error fetching book cover:", error);
          setCoverUrl(null);
        }
      } else {
        setCoverUrl(null);
      }
    };
    fetchBookCover();
  }, [item.bookId]);

  return (
    <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-lg border">
      <div className="flex-shrink-0 w-20 h-24 bg-stone-100 rounded-md overflow-hidden mx-auto sm:mx-0">
        <img
          src={coverUrl || "https://placehold.co/80x96/e5e7eb/a3a3a3?text=No+Img"}
          alt={item.name}
          className="object-cover w-full h-full"
          onError={(e) => { e.currentTarget.src = "https://placehold.co/80x96/e5e7eb/a3a3a3?text=No+Img"; }}
        />
      </div>
      <div className="flex-grow flex flex-col justify-between text-center sm:text-left">
        <div className="flex flex-col sm:flex-row justify-between">
          <div>
            <p className="font-semibold text-stone-800 text-lg">{item.name}</p>
            <p className="text-sm text-stone-500">
              Qty: {item.orderplacedquantity}
              {item.discount > 0 && (
                <span className="ml-2 font-medium text-green-600">({item.discount}% off)</span>
              )}
            </p>
            <p className="text-xs text-stone-500 mt-1">
              <span className="font-medium">CGST:</span> {item.cgst || 0}% | 
              <span className="font-medium ml-2">IGST:</span> {item.igst || 0}%
            </p>
          </div>
          <p className="font-bold text-stone-800 text-xl mt-2 sm:mt-0 sm:ml-4">
            ₹{itemPrice}
          </p>
        </div>
        <div className="mt-3 pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <span className="text-sm font-medium text-stone-600">Bill Status:</span>
            {getItemStatusBadge(item)}
          </div>
          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <span className="text-sm font-medium text-stone-600">Delivery & Payment Status:</span>
            {getOrderSummaryStatusBadge(order)}
          </div>
        </div>
      </div>
    </div>
  );
}


/**
 * Main Page Component (Modified)
 */
export default function OnlineOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState({});

  // Fetch orders and users
  useEffect(() => {
    const ordersRef = collection(db, 'orders');
    const q = query(ordersRef, orderBy('createdAt', 'desc'));
    
    const unsubOrders = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const usersRef = collection(db, 'users');
    const unsubUsers = onSnapshot(usersRef, (snap) => {
      const userMap = {};
      snap.forEach(doc => userMap[doc.id] = doc.data());
      setUsers(userMap);
    });
    
    return () => { unsubOrders(); unsubUsers(); };
  }, []);

  // Live search filtering
  useEffect(() => {
    const filtered = orders.filter(order => {
      const user = users[order.userId] || {};
      const searchText = `${order.orderNumber || ''} ${user.name || ''} ${user.phone || ''}`.toLowerCase();
      return searchText.includes(searchTerm.toLowerCase());
    });
    setFilteredOrders(filtered);
  }, [searchTerm, orders, users]);

  // --- THIS FUNCTION IS CORRECTED ---
  const handleSaveChanges = async (orderId, newStatus) => {
    if (!newStatus) {
      toast.error('Status cannot be empty.');
      return;
    }
    try {
      const orderRef = doc(db, 'orders', orderId);
      // Now updates 'orderStatus' to match the input field
      await updateDoc(orderRef, { orderStatus: newStatus, updatedAt: serverTimestamp() });
      toast.success('Order status updated!');
    } catch (error) {
      console.error("Error updating status: ", error);
      toast.error('Failed to update status.');
    }
  };

  const handleDeleteOrder = async (orderId, orderNumber) => {
    if (window.confirm(`Are you sure you want to delete Order #${orderNumber}? This action cannot be undone.`)) {
      try {
        await deleteDoc(doc(db, 'orders', orderId));
        toast.success(`Order #${orderNumber} deleted successfully.`);
      } catch (error) {
        console.error("Error deleting order: ", error);
        toast.error('Failed to delete order.');
      }
    }
  };
  
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">Online Orders</h1>
      <input 
        type="text" 
        value={searchTerm} 
        onChange={e => setSearchTerm(e.target.value)} 
        placeholder="Search by Order No, Name, or Phone..." 
        className="w-full p-3 border rounded-lg mb-6 shadow-sm"
      />

      <div className="space-y-8">
        {filteredOrders.map(order => {
          const user = users[order.userId] || {};
          // --- ADDED: Condition to check for cancelled status ---
          const isCancelled = (order.orderStatus || '').toLowerCase().includes('cancelled');
          
          return (
            // --- This is the new, styled order card ---
            <div key={order.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* --- Card Header --- */}
              <div className="bg-stone-50 p-4 border-b border-stone-200">
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-blue-600">Order #{order.orderNumber}</h2>
                    <p className="text-sm text-stone-500">{new Date(order.createdAt?.seconds * 1000).toLocaleString()}</p>
                  </div>
                  <div>
                    <strong className="text-stone-700">Customer:</strong>
                    <p>{user.name || 'Anonymous'} ({user.phone || 'No Phone'})</p>
                  </div>
                  <div>
                    <strong className="text-stone-700">Total Paid:</strong>
                    <p className="font-bold text-xl text-green-600">₹{order.totalPaid.toFixed(2)}</p>

                  </div>
                  {/* --- Status Input (Modified) --- */}
                  <div className="flex-shrink-0">
                    <label className="text-sm font-medium text-stone-700 block mb-1">Order Status</label>
                    <input 
                      type="text" 
                      // --- THIS LINE IS UPDATED ---
                      defaultValue={order.orderStatus === 'Confirmed' ? 'Order Placed' : order.orderStatus} 
                      onBlur={e => handleSaveChanges(order.id, e.target.value)} 
                      className="w-full md:w-48 p-2 border rounded-md shadow-sm"
                      disabled={isCancelled} // Also disable the input field
                    />
                  </div>
                </div>
              </div>
              
              {/* --- Card Body (Items List) --- */}
              <div className="p-4 space-y-4">
                <h4 className="font-semibold text-lg text-stone-800 mb-2">Items in this Order</h4>
                {order.items.map((item, index) => (
                  <OrderItemCard key={index} item={item} order={order} />
                ))}
              </div>
              
              {/* --- Card Footer (Actions) --- */}
              <div className="bg-stone-50 p-4 border-t border-stone-200 flex flex-wrap gap-3">
                
                {/* --- UPDATED: Conditionally render button or link --- */}
                {isCancelled ? (
                  <button
                    disabled
                    className="bg-gray-400 text-white font-medium py-2 px-4 rounded-lg cursor-not-allowed"
                    title="Cannot manage a cancelled order"
                  >
                    Manage Order
                  </button>
                ) : (
                  <Link 
                    href={`/adminDashboard/orders/${order.id}`}
                    className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                  >
                    Manage Order
                  </Link>
                )}
                
                <button 
                  onClick={() => handleDeleteOrder(order.id, order.orderNumber)} 
                  className="bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  Delete Order
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}