import { useState, useEffect } from 'react';
import { db, firebase } from '../../../firebase/config';
import { useModal } from '../../context/ModalContext';
import { toast } from 'react-hot-toast';

export default function AdjustInventoryModal() {
  const { closeModal, modalProps } = useModal();
  const { order } = modalProps;

  const [itemsToReturn, setItemsToReturn] = useState([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (order) {
      // Filter for items that have been billed and can be returned
      const mappedItems = order.items
        .filter(item => (item.invoicedQty || 0) > 0)
        .map(item => ({
          ...item,
          // Calculate how many can be returned
          returnableQty: (item.invoicedQty || 0) - (item.returnedQty || 0),
          // Default return quantity to 0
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
    if (newQty < 0) {
      return;
    }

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
      const batch = db.batch();

      // 1. Update the Order document
      const orderRef = db.collection('orders').doc(order.id);
      const updatedOrderItems = order.items.map(orderItem => {
        const itemInReturn = itemsBeingReturned.find(returnedItem => returnedItem.id === orderItem.id);
        if (itemInReturn) {
          return {
            ...orderItem,
            returnedQty: (orderItem.returnedQty || 0) + itemInReturn.returnQty
          };
        }
        return orderItem;
      });

      batch.update(orderRef, {
        items: updatedOrderItems,
        status: 'Pending Refund', // Set new status
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // 2. Update inventory (stock) for each returned product
      for (const item of itemsBeingReturned) {
        if (!item.productId) {
          console.warn(`Item ${item.name} has no productId. Cannot update stock.`);
          continue;
        }
        const productRef = db.collection('products').doc(item.productId);
        // Atomically increment the stock count
        batch.update(productRef, {
          stock: firebase.firestore.FieldValue.increment(item.returnQty)
        });
      }

      // Commit the batch
      await batch.commit();
      
      toast.success('Inventory adjusted. Refund initiated.', { id: toastId });
      closeModal();

    } catch (error) {
      console.error("Error processing return: ", error);
      toast.error(`Failed to process return: ${error.message}`, { id: toastId });
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl">
      <h2 className="text-2xl font-bold mb-4">Adjust Inventory & Initiate Refund</h2>
      <p className="mb-4">Select items and quantities being returned to stock.</p>

      {/* Items Table */}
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
        <button onClick={closeModal} className="py-2 px-4 bg-stone-500 hover:bg-stone-600 text-white rounded">Cancel</button>
        <button onClick={handleConfirmReturn} className="py-2 px-4 bg-yellow-500 hover:bg-yellow-600 text-white rounded">Confirm & Initiate Refund</button>
      </div>
    </div>
  );
}