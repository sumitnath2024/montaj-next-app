// app/admin/material-receive/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore'; // Ensure firestore compat is explicitly available
import Select from 'react-select';

export default function MaterialReceivePage() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]); 
  const [feedback, setFeedback] = useState('');

  // Fetch all purchase orders for the dropdown
  useEffect(() => {
    const unsub = db.collection('purchase_orders')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .onSnapshot(snap => {
        setPurchaseOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    return () => unsub();
  }, []);

  // Fetch details for the selected purchase order
  useEffect(() => {
    if (!selectedOrderId) {
      setSelectedOrder(null);
      setOrderItems([]);
      return;
    }

    const fetchOrderDetails = async () => {
      const order = purchaseOrders.find(po => po.id === selectedOrderId);
      if (!order) return;

      setSelectedOrder(order);
      setFeedback('Loading item statuses...');

      try {
        const itemsWithStatus = await Promise.all(order.items.map(async (item) => {
          const receivedSnap = await db.collection('received_material')
            .where('orderNo', '==', order.orderNo)
            .where('itemId', '==', item.id)
            .get();
          
          const alreadyReceived = receivedSnap.docs.reduce((sum, doc) => sum + doc.data().quantityReceived, 0);
          const remaining = (item.quantity || 0) - alreadyReceived;
          
          return { 
            ...item, 
            alreadyReceived, 
            remaining: remaining < 0 ? 0 : remaining, 
            receiveQty: '' 
          };
        }));
        
        setOrderItems(itemsWithStatus);
        setFeedback('');
      } catch (error) {
        console.error("Error fetching order details:", error);
        setFeedback('Error loading items.');
      }
    };

    fetchOrderDetails();
  }, [selectedOrderId, purchaseOrders]);

  const handleQtyChange = (index, value) => {
    const newItems = [...orderItems];
    newItems[index].receiveQty = value;
    setOrderItems(newItems);
  };
  
  const handleReceiveItem = async (index) => {
    const item = orderItems[index];
    const qtyToReceive = parseInt(item.receiveQty, 10);

    if (!qtyToReceive || qtyToReceive <= 0 || qtyToReceive > item.remaining) {
      return alert(`Please enter a valid quantity between 1 and ${item.remaining}.`);
    }

    setFeedback('Processing receipt...');

    try {
      // 1. Log the material receipt
      // Added safety checks: if a field is undefined, it defaults to null or a string to prevent FirebaseError
      await db.collection('received_material').add({
        orderNo: selectedOrder.orderNo || "N/A",
        itemId: item.id || "unknown_id",
        itemName: item.name || item.text || "Unnamed Item",
        categoryId: item.categoryId || null, // FIX: Firestore does not accept undefined
        categoryName: item.categoryName || "Uncategorized",
        uom: item.uom || "units",
        quantityReceived: qtyToReceive,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

      // 2. Update the main inventory stock
      const collectionMapping = {
        'Books': 'book_inventory',
        'Food': 'food_inventory',
        'Merchandise': 'merchandise_inventory',
        'Non_Billable_Item': 'nonbillable_items'
      };

      const collectionName = collectionMapping[item.categoryName];

      if (collectionName && item.id) {
        const itemRef = db.collection(collectionName).doc(item.id);
        await itemRef.update({
          quantity: firebase.firestore.FieldValue.increment(qtyToReceive)
        });
      } else {
        console.warn(`Could not update inventory: Collection (${collectionName}) or Item ID (${item.id}) is missing.`);
      }

      // 3. Update the UI state
      const newItems = [...orderItems];
      newItems[index].alreadyReceived += qtyToReceive;
      newItems[index].remaining -= qtyToReceive;
      newItems[index].receiveQty = '';
      setOrderItems(newItems);
      
      setFeedback(`Successfully received ${qtyToReceive} x ${item.name || item.text}`);

    } catch (error) {
      console.error("Error receiving item:", error);
      setFeedback(`Error: ${error.message}`);
    }
  };

  const purchaseOrderOptions = purchaseOrders.map(po => ({
    value: po.id,
    label: `${po.orderNo} – ${po.supplier || 'No Supplier'} – ${po.date ? new Date(po.date).toLocaleDateString() : 'No Date'}`
  }));

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">📥 Material Receive</h1>
      
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Purchase Order</label>
        <Select
          instanceId="po-select"
          options={purchaseOrderOptions}
          value={purchaseOrderOptions.find(o => o.value === selectedOrderId)}
          onChange={option => setSelectedOrderId(option ? option.value : '')}
          isClearable
          isSearchable
          placeholder="Search by Order No or Supplier..."
          className="w-full"
          classNamePrefix="react-select"
        />
      </div>

      {selectedOrder && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-stone-200">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Order #{selectedOrder.orderNo}</h2>
            <span className="text-sm text-gray-500">{selectedOrder.supplier}</span>
          </div>
          
          {feedback && (
            <div className={`p-3 rounded mb-4 ${feedback.startsWith('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {feedback}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-100">
                  <th className="p-3 border text-sm font-semibold">Item</th>
                  <th className="p-3 border text-sm font-semibold">Ordered</th>
                  <th className="p-3 border text-sm font-semibold">Received</th>
                  <th className="p-3 border text-sm font-semibold">Remaining</th>
                  <th className="p-3 border text-sm font-semibold">Receive Qty</th>
                  <th className="p-3 border text-sm font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {orderItems.map((item, index) => (
                  <tr key={item.id || index} className="hover:bg-gray-50">
                    <td className="p-3 border">{item.name || item.text}</td>
                    <td className="p-3 border">{item.quantity} {item.uom}</td>
                    <td className="p-3 border text-blue-600 font-medium">{item.alreadyReceived}</td>
                    <td className="p-3 border font-bold text-gray-800">{item.remaining}</td>
                    <td className="p-3 border">
                      <input 
                        type="number" 
                        value={item.receiveQty} 
                        onChange={e => handleQtyChange(index, e.target.value)} 
                        min="1" 
                        max={item.remaining} 
                        className="p-1 border rounded w-24 focus:ring-2 focus:ring-blue-500 outline-none" 
                        disabled={item.remaining === 0}
                        placeholder="0"
                      />
                    </td>
                    <td className="p-3 border">
                      <button 
                        onClick={() => handleReceiveItem(index)} 
                        disabled={item.remaining === 0 || !item.receiveQty} 
                        className="w-full bg-green-600 hover:bg-green-700 text-white text-sm py-2 px-4 rounded transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                      >
                        {item.remaining === 0 ? 'Completed' : 'Receive'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}