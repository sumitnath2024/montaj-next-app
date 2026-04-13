import { useState, useEffect } from 'react';
import { db, firebase } from '../../../firebase/config';
import { useModal } from '../../context/ModalContext';
import { toast } from 'react-hot-toast';

export default function GenerateRefundBillModal() {
  const { closeModal, modalProps } = useModal();
  const { order, user } = modalProps;

  const [itemsToRefund, setItemsToRefund] = useState([]);
  const [shippingRefund, setShippingRefund] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (order) {
      // Filter for items that have been returned but not yet refunded
      const mappedItems = order.items
        .filter(item => (item.returnedQty || 0) > (item.refundedQty || 0))
        .map(item => ({
          ...item,
          // Calculate quantity pending refund
          refundPendingQty: (item.returnedQty || 0) - (item.refundedQty || 0),
        }));
      setItemsToRefund(mappedItems);
    }
  }, [order]);

  // Calculate totals
  const subtotal = itemsToRefund.reduce((acc, item) => acc + (item.price * item.refundPendingQty), 0);
  const totalRefund = subtotal + parseFloat(shippingRefund || 0);

  const handleGenerateRefund = async () => {
    if (itemsToRefund.length === 0) {
      toast.error('No items are pending refund.');
      return;
    }

    const toastId = toast.loading('Generating refund bill...');

    try {
      const batch = db.batch();

      // 1. Create the new Refund document
      const refundRef = db.collection('refunds').doc();
      batch.set(refundRef, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerId: user.id,
        customerInfo: {
          name: user.name,
          phone: user.phone
        },
        refundDate: new Date(),
        items: itemsToRefund,
        subtotal,
        shippingRefund: parseFloat(shippingRefund || 0),
        totalRefund,
        note,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // 2. Update the Order document to mark items as refunded
      const orderRef = db.collection('orders').doc(order.id);
      const updatedOrderItems = order.items.map(orderItem => {
        const itemInRefund = itemsToRefund.find(refundedItem => refundedItem.id === orderItem.id);
        if (itemInRefund) {
          return {
            ...orderItem,
            // Set refundedQty to match returnedQty
            refundedQty: orderItem.returnedQty 
          };
        }
        return orderItem;
      });

      batch.update(orderRef, {
        items: updatedOrderItems,
        status: 'Refunded', // Set final status
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // Commit the batch
      await batch.commit();
      
      toast.success('Refund bill generated.', { id: toastId });
      closeModal();

    } catch (error) {
      console.error("Error generating refund: ", error);
      toast.error(`Failed to generate refund: ${error.message}`, { id: toastId });
    }
  };

  if (itemsToRefund.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg">
        <h2 className="text-2xl font-bold mb-4">Generate Refund Bill</h2>
        <p>No items are currently pending refund for this order.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={closeModal} className="py-2 px-4 bg-stone-500 hover:bg-stone-600 text-white rounded">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-3xl">
      <h2 className="text-2xl font-bold mb-4">Generate Refund Bill</h2>
      <p className="mb-4">Confirming refund for returned items.</p>

      {/* Items Table */}
      <div className="overflow-x-auto mb-4">
        <table className="w-full text-sm">
          <thead className="bg-stone-100">
            <tr>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-left">Qty Pending Refund</th>
              <th className="p-2 text-left">Price</th>
              <th className="p-2 text-left">Total</th>
            </tr>
          </thead>
          <tbody>
            {itemsToRefund.map((item, index) => (
              <tr key={item.id || index} className="border-b">
                <td className="p-2">{item.name}</td>
                <td className="p-2">{item.refundPendingQty}</td>
                <td className="p-2">₹{item.price.toFixed(2)}</td>
                <td className="p-2">₹{(item.price * item.refundPendingQty).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-3">
        <label className="block text-sm font-medium">Shipping Charge Refund</label>
        <input 
          type="number" 
          min="0"
          value={shippingRefund}
          onChange={e => setShippingRefund(e.target.value)}
          className="w-full p-2 border rounded" 
        />
      </div>

      <div className="mb-3">
        <label className="block text-sm font-medium">Note (optional)</label>
        <textarea value={note} onChange={e => setNote(e.target.value)} className="w-full p-2 border rounded" rows="3"></textarea>
      </div>

      <div className="text-right my-4">
        <h3 className="text-lg">Item Refund: ₹{subtotal.toFixed(2)}</h3>
        <h2 className="text-2xl font-bold">Total Refund: ₹{totalRefund.toFixed(2)}</h2>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button onClick={closeModal} className="py-2 px-4 bg-stone-500 hover:bg-stone-600 text-white rounded">Cancel</button>
        <button onClick={handleGenerateRefund} className="py-2 px-4 bg-red-500 hover:bg-red-600 text-white rounded">Generate Refund Bill</button>
      </div>
    </div>
  );
}