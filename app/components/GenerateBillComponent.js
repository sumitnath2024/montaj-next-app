"use client";

import { useState, useEffect } from 'react';
import { db } from '../../firebase/config';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore'; // Correct v9 imports
import { toast } from 'react-hot-toast';

// Receives props from the [orderId]/page.js
export default function GenerateBillComponent({ order, user }) {
  
  const [customerInfo, setCustomerInfo] = useState({ phone: '', name: '', address: '' });
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [itemsToBill, setItemsToBill] = useState([]);

  // This useEffect updates the component's state whenever the order prop changes
  useEffect(() => {
    if (order && user) {
      setCustomerInfo({
        phone: user.phone || '',
        name: user.name || '',
        address: order.shippingAddress?.fullAddress || user.address || ''
      });
      setDeliveryCharge(order.deliveryCharge || 0);
      
      const mappedItems = order.items.map(item => ({
        ...item,
        remainingQty: (item.orderplacedquantity || 0) - (item.invoicedQty || 0),
        toBillQty: 0 
      }));
      setItemsToBill(mappedItems);
    }
  }, [order, user]); // Re-runs when the order data updates

  const handleQtyChange = (index, value) => {
    const newQty = parseInt(value, 10) || 0;
    const item = itemsToBill[index];

    if (newQty > item.remainingQty) {
      toast.error(`Cannot bill more than remaining ${item.remainingQty}`);
      return;
    }
    if (newQty < 0) return;

    const newItems = [...itemsToBill];
    newItems[index].toBillQty = newQty;
    setItemsToBill(newItems);
  };

  const subtotal = itemsToBill.reduce((acc, item) => acc + (item.price * item.toBillQty), 0);
  const total = subtotal + parseFloat(deliveryCharge || 0);

  const handleSaveBill = async () => {
    const itemsBeingBilled = itemsToBill.filter(item => item.toBillQty > 0);

    if (itemsBeingBilled.length === 0) {
      toast.error('No items selected to bill.');
      return;
    }

    const toastId = toast.loading('Saving bill...');

    try {
      const batch = writeBatch(db); // Correct v9 batch

      // 1. Create the new Bill document
      const billRef = doc(db, 'bills'); // Correct v9 ref
      batch.set(billRef, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerId: user.id,
        customerInfo,
        billDate: new Date(billDate),
        items: itemsBeingBilled,
        subtotal,
        deliveryCharge: parseFloat(deliveryCharge || 0),
        total,
        createdAt: serverTimestamp() // Correct v9 timestamp
      });

      // 2. Update the Order document
      const orderRef = doc(db, 'orders', order.id); // Correct v9 ref
      const updatedOrderItems = order.items.map(orderItem => {
        const itemInBill = itemsBeingBilled.find(billedItem => billedItem.id === orderItem.id);
        if (itemInBill) {
          return { ...orderItem, invoicedQty: (orderItem.invoicedQty || 0) + itemInBill.toBillQty };
        }
        return orderItem;
      });

      const isFullyBilled = updatedOrderItems.every(item => item.invoicedQty === item.orderplacedquantity);
      const newStatus = isFullyBilled ? 'Completed' : 'Partially Billed';

      // --- THIS LINE IS UPDATED ---
      batch.update(orderRef, {
        items: updatedOrderItems,
        orderSummaryStatus: newStatus, // Changed from 'status'
        updatedAt: serverTimestamp() // Correct v9 timestamp
      });

      await batch.commit();
      toast.success('Bill saved successfully!', { id: toastId });
      // No need to close modal. The page will auto-update.

    } catch (error) {
      console.error("Error saving bill: ", error);
      toast.error(`Failed to save bill: ${error.message}`, { id: toastId });
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md w-full">
      <h2 className="text-2xl font-bold mb-4">Generate Bill</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium">Phone</label>
          <input type="text" value={customerInfo.phone} onChange={e => setCustomerInfo({...customerInfo, phone: e.target.value})} className="w-full p-2 border rounded" />
        </div>
        <div>
          <label className="block text-sm font-medium">Name</label>
          <input type="text" value={customerInfo.name} onChange={e => setCustomerInfo({...customerInfo, name: e.target.value})} className="w-full p-2 border rounded" />
        </div>
        <div>
          <label className="block text-sm font-medium">Address</label>
          <input type="text" value={customerInfo.address} onChange={e => setCustomerInfo({...customerInfo, address: e.target.value})} className="w-full p-2 border rounded" />
        </div>
        <div>
          <label className="block text-sm font-medium">Bill Date</label>
          <input type="date" value={billDate} onChange={e => setBillDate(e.target.value)} className="w-full p-2 border rounded" />
        </div>
      </div>

      <div className="overflow-x-auto mb-4">
        <table className="w-full text-sm">
          <thead className="bg-stone-100">
            <tr>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-left">Ordered</th>
              <th className="p-2 text-left">Billed</th>
              <th className="p-2 text-left">Remaining</th>
              <th className="p-2 text-left" style={{width: '120px'}}>To Bill Now</th>
              <th className="p-2 text-left">Price</th>
              <th className="p-2 text-left">Total</th>
            </tr>
          </thead>
          <tbody>
            {itemsToBill.map((item, index) => (
              <tr key={item.id || index} className="border-b">
                <td className="p-2">{item.name}</td>
                <td className="p-2">{item.orderplacedquantity}</td>
                <td className="p-2">{item.invoicedQty || 0}</td>
                <td className="p-2">{item.remainingQty}</td>
                <td className="p-2">
                  <input 
                    type="number" 
                    min="0"
                    max={item.remainingQty}
                    value={item.toBillQty}
                    onChange={e => handleQtyChange(index, e.target.value)}
                    className="w-full p-1 border rounded"
                    disabled={item.remainingQty === 0}
                  />
                </td>
                <td className="p-2">₹{item.price.toFixed(2)}</td>
                <td className="p-2">₹{(item.price * item.toBillQty).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-start">
        <div>
          <label className="block text-sm font-medium">Delivery Charge</label>
          <input 
            type="number" 
            min="0"
            value={deliveryCharge}
            onChange={e => setDeliveryCharge(e.target.value)}
            className="w-full p-2 border rounded" 
          />
        </div>
        <div className="text-right">
          <h3 className="text-lg">Subtotal: ₹{subtotal.toFixed(2)}</h3>
          <h2 className="text-2xl font-bold">Total: ₹{total.toFixed(2)}</h2>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button onClick={handleSaveBill} className="py-2 px-4 bg-green-500 hover:bg-green-600 text-white rounded">Save Bill</button>
      </div>
    </div>
  );
}