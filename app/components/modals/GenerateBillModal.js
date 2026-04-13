import { useState, useEffect } from 'react';
import { db, firebase } from '../../../firebase/config';
import { useModal } from '../../context/ModalContext';
import { toast } from 'react-hot-toast';

export default function GenerateBillModal() {
  const { closeModal, modalProps } = useModal();
  const { order, user } = modalProps;

  // State for form inputs
  const [customerInfo, setCustomerInfo] = useState({ phone: '', name: '', address: '' });
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryCharge, setDeliveryCharge] = useState(order.deliveryCharge || 0);
  
  // This is the most important state: it tracks the items and their "to-bill" quantities
  const [itemsToBill, setItemsToBill] = useState([]);

  // Initialize the modal state when the 'order' prop is available
  useEffect(() => {
    if (order && user) {
      setCustomerInfo({
        phone: user.phone || '',
        name: user.name || '',
        address: order.shippingAddress?.fullAddress || user.address || ''
      });
      
      // Map order items to our local state, adding a 'toBillQty' property
      const mappedItems = order.items.map(item => ({
        ...item,
        // Calculate remaining items to be billed
        remainingQty: (item.orderplacedquantity || 0) - (item.invoicedQty || 0),
        // Default 'toBillQty' to 0
        toBillQty: 0 
      }));
      setItemsToBill(mappedItems);
    }
  }, [order, user]);

  // Handler to update the "To Bill Now" quantity for a specific item
  const handleQtyChange = (index, value) => {
    const newQty = parseInt(value, 10) || 0;
    const item = itemsToBill[index];

    // Validation: Don't allow billing more than what's remaining
    if (newQty > item.remainingQty) {
      toast.error(`Cannot bill more than remaining ${item.remainingQty}`);
      return;
    }
    if (newQty < 0) {
      return;
    }

    const newItems = [...itemsToBill];
    newItems[index].toBillQty = newQty;
    setItemsToBill(newItems);
  };

  // Calculate totals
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
      // Use a Firebase batch write to ensure all or nothing
      const batch = db.batch();

      // 1. Create the new Bill document
      const billRef = db.collection('bills').doc(); // Create a new doc reference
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
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // 2. Update the Order document
      const orderRef = db.collection('orders').doc(order.id);
      const updatedOrderItems = order.items.map(orderItem => {
        const itemInBill = itemsBeingBilled.find(billedItem => billedItem.id === orderItem.id);
        if (itemInBill) {
          return {
            ...orderItem,
            invoicedQty: (orderItem.invoicedQty || 0) + itemInBill.toBillQty
          };
        }
        return orderItem;
      });

      // Check if order is now fully billed
      const isFullyBilled = updatedOrderItems.every(
        item => item.invoicedQty === item.orderplacedquantity
      );
      const newStatus = isFullyBilled ? 'Completed' : 'Partially Billed';

      batch.update(orderRef, {
        items: updatedOrderItems,
        status: newStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // Commit the batch
      await batch.commit();
      
      toast.success('Bill saved successfully!', { id: toastId });
      closeModal();
      // You could add an email-sending function here

    } catch (error) {
      console.error("Error saving bill: ", error);
      toast.error(`Failed to save bill: ${error.message}`, { id: toastId });
    }
  };


  return (
    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-4xl">
      <h2 className="text-2xl font-bold mb-4">Generate Bill for Order #{order.orderNumber}</h2>
      
      {/* Customer Info Form */}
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

      {/* Items Table */}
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

      {/* Totals and Delivery */}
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

      {/* Modal Actions */}
      <div className="mt-6 flex justify-end gap-3">
        <button onClick={closeModal} className="py-2 px-4 bg-stone-500 hover:bg-stone-600 text-white rounded">Cancel</button>
        <button onClick={handleSaveBill} className="py-2 px-4 bg-green-500 hover:bg-green-600 text-white rounded">Save Bill</button>
      </div>
    </div>
  );
}