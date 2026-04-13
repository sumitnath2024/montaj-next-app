"use client";

import { useState, useEffect } from 'react';
import { db } from '../../firebase/config';
import { doc, writeBatch, serverTimestamp, increment } from 'firebase/firestore'; // Correct v9 imports
import { toast } from 'react-hot-toast';

export default function AdjustInventoryComponent({ order }) {
  const [itemsToReturn, setItemsToReturn] = useState([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (order) {
      const mappedItems = order.items
        .filter(item => (item.invoicedQty || 0) > 0)
        .map(item => ({
          ...item,
          returnableQty: (item.invoicedQty || 0) - (item.returnedQty || 0),
          returnQty: 0
        }));
      setItemsToReturn(mappedItems);
    }
  }, [order]);

  const handleQtyChange = (index, value) => {
    const newQty = parseInt(value, 10) || 0;
    const item = itemsToReturn[index];

    if (newQty > item.returnableQty) {
      toast.error(`Cannot return more than ${item.returnableQty} (billed)`);
      return;
    }
    if (newQty < 0) return;

    const newItems = [...itemsToReturn];
    newItems[index].returnQty = newQty;
    setItemsToReturn(newItems);
  };

  const handleConfirmReturn = async () => {
    const itemsBeingReturned = itemsToReturn.filter(item => item.returnQty > 0);

    if (itemsBeingReturned.length === 0) {
      toast.error('No items selected to return.');
      return;
    }

    const toastId = toast.loading('Processing return...');

    try {
      const batch = writeBatch(db); // Correct v9 batch

      // 1. Update the Order document
      const orderRef = doc(db, 'orders', order.id); // Correct v9 ref
      const updatedOrderItems = order.items.map(orderItem => {
        const itemInReturn = itemsBeingReturned.find(returnedItem => returnedItem.id === orderItem.id);
        if (itemInReturn) {
          return { ...orderItem, returnedQty: (orderItem.returnedQty || 0) + itemInReturn.returnQty };
        }
        return orderItem;
      });

      // --- THIS LINE IS UPDATED ---
      batch.update(orderRef, {
        items: updatedOrderItems,
        orderSummaryStatus: 'Pending Refund', // Changed from 'status'
        updatedAt: serverTimestamp() // Correct v9 timestamp
      });

      // 2. Update inventory (stock) for each returned product
      for (const item of itemsBeingReturned) {
        if (!item.productId) {
          console.warn(`Item ${item.name} has no productId. Cannot update stock.`);
          continue;
        }
        const productRef = doc(db, 'products', item.productId); // Correct v9 ref
        batch.update(productRef, {
          stock: increment(item.returnQty) // Correct v9 increment
        });
      }

      await batch.commit();
      toast.success('Inventory adjusted. Refund initiated.', { id: toastId });

    } catch (error) {
      console.error("Error processing return: ", error);
      toast.error(`Failed to process return: ${error.message}`, { id: toastId });
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md w-full">
      <h2 className="text-2xl font-bold mb-4">Process Returns</h2>
      <p className="mb-4">Select items and quantities being returned to stock.</p>

      <div className="overflow-x-auto mb-4">
        <table className="w-full text-sm">
          <thead className="bg-stone-100">
            <tr>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-left">Billed</th>
              <th className="p-2 text-left">Already Returned</th>
              <th className="p-2 text-left">Returnable</th>
              <th className="p-2 text-left" style={{width: '120px'}}>Return Now</th>
            </tr>
          </thead>
          <tbody>
            {itemsToReturn.map((item, index) => (
              <tr key={item.id || index} className="border-b">
                <td className="p-2">{item.name}</td>
                <td className="p-2">{item.invoicedQty || 0}</td>
                <td className="p-2">{item.returnedQty || 0}</td>
                <td className="p-2">{item.returnableQty}</td>
                <td className="p-2">
                  <input 
                    type="number" 
                    min="0"
                    max={item.returnableQty}
                    value={item.returnQty}
                    onChange={e => handleQtyChange(index, e.target.value)}
                    className="w-full p-1 border rounded"
                    disabled={item.returnableQty === 0}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-3">
        <label htmlFor="refundNote" className="block text-sm font-medium">Note (optional)</label>
        <textarea id="refundNote" value={note} onChange={e => setNote(e.target.value)} className="w-full p-2 border rounded" rows="3"></textarea>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button onClick={handleConfirmReturn} className="py-2 px-4 bg-yellow-500 hover:bg-yellow-600 text-white rounded">Confirm Return</button>
      </div>
    </div>
  );
}