// app/components/modals/EditOrderModal.js
"use client";

import { useState, useEffect } from 'react';
import { useModal } from '../../context/ModalContext'; // 1. Import useModal
import { db } from '../../../firebase/config';
import { pinCodeStateMap, indianStates } from '../../utils/pinCodeStateMap';

// Helper function remains the same
function getStateFromPin(pin) {
    const pinNum = parseInt(pin, 10);
    if (isNaN(pinNum) || pin.length !== 6) return null;
    const found = pinCodeStateMap.find(r => pinNum >= r.start && pinNum <= r.end);
    return found ? found.state : null;
}

export default function EditOrderModal() {
    // 2. Get state, props, and functions from the modal context
    const { modalType, closeModal, modalProps } = useModal();
    const { orderId } = modalProps; // Get orderId from modalProps

    const [order, setOrder] = useState(null);
    const [receiver, setReceiver] = useState({ name: '', address: '', landmark: '', phone: '', pincode: '', state: '' });
    const [loading, setLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    useEffect(() => {
        if (modalType === 'editOrder' && orderId) {
            setLoading(true);
            const unsub = db.collection('orders').doc(orderId).onSnapshot(doc => {
                if (doc.exists) {
                    const data = doc.data();
                    setOrder(data);
                    if (data.receiver) {
                        // Ensure all fields are initialized to prevent uncontrolled component warnings
                        setReceiver({
                            name: data.receiver.name || '',
                            address: data.receiver.address || '',
                            landmark: data.receiver.landmark || '',
                            phone: data.receiver.phone || '',
                            pincode: data.receiver.pincode || '',
                            state: data.receiver.state || ''
                        });
                    }
                }
                setLoading(false);
            }, (error) => {
                console.error("Error fetching order:", error);
                setLoading(false);
            });
            return () => unsub();
        }
    }, [modalType, orderId]);

    const handleReceiverChange = (e) => {
        const { id, value } = e.target;
        const newReceiver = { ...receiver, [id]: value };
        if (id === 'pincode' && value.length === 6) {
            const state = getStateFromPin(value);
            if (state) newReceiver.state = state;
        }
        setReceiver(newReceiver);
    };

    const handleUpdateReceiver = async () => {
        setIsUpdating(true);
        try {
            await db.collection('orders').doc(orderId).update({
                receiver,
                receiverinfoupdatedAt: new Date(),
            });
            alert("Receiver details updated successfully!");
        } catch (error) {
            alert("Failed to update receiver details.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleCancelOrder = async () => {
        if (window.confirm("Are you sure you want to cancel this entire order? This action cannot be undone.")) {
            setIsCancelling(true);
            try {
                const orderRef = db.collection('orders').doc(orderId);
                const orderData = (await orderRef.get()).data();

                const newItems = orderData.items.map(item => ({
                    ...item,
                    status: "Cancelled by Customer",
                    cancelledByCustomerQty: item.orderplacedquantity || item.quantity, // Handle both cases
                }));
                
                await orderRef.update({ 
                    status: "Cancelled by Customer", 
                    items: newItems, 
                    cancelledAt: new Date() 
                });

                alert("Order cancelled successfully.");
                closeModal(); // This now comes from the hook
            } catch (error) {
                console.error("Cancellation error:", error);
                alert("Failed to cancel the order.");
            } finally {
                setIsCancelling(false);
            }
        }
    };
    
    // 3. CRITICAL: This check controls the modal's visibility
    if (modalType !== 'editOrder') {
        return null;
    }

    // 4. Wrap the entire UI in the standard modal shell
    return (
        <div 
            onClick={closeModal} 
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
            <div 
                onClick={(e) => e.stopPropagation()} 
                className="bg-white rounded-xl shadow-2xl w-full max-w-3xl"
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between p-5 border-b border-stone-200">
                    <h2 className="font-serif text-2xl font-semibold text-stone-800">
                        Edit Order #{order?.orderNumber}
                    </h2>
                    <button onClick={closeModal} className="text-stone-400 hover:text-stone-800 transition-colors">
                        <i className="fas fa-times text-2xl"></i>
                    </button>
                </div>
                
                {/* Modal Content */}
                <div className="p-6 max-h-[70vh] overflow-y-auto">
                    {loading ? (
                        <div className="text-center p-10">Loading order details...</div>
                    ) : order ? (
                        <div className="space-y-6">
                            {/* Receiver Details Section */}
                            <div className="border rounded-lg p-4 bg-stone-50 space-y-4">
                                <h3 className="font-semibold text-lg text-stone-700">Receiver Details</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <input type="text" id="name" value={receiver.name} onChange={handleReceiverChange} placeholder="Name" className="p-2 border-gray-300 rounded-md w-full shadow-sm"/>
                                    <input type="text" id="phone" value={receiver.phone} onChange={handleReceiverChange} placeholder="Phone" className="p-2 border-gray-300 rounded-md w-full shadow-sm"/>
                                </div>
                                <input type="text" id="address" value={receiver.address} onChange={handleReceiverChange} placeholder="Address" className="p-2 border-gray-300 rounded-md w-full shadow-sm"/>
                                <input type="text" id="landmark" value={receiver.landmark} onChange={handleReceiverChange} placeholder="Landmark" className="p-2 border-gray-300 rounded-md w-full shadow-sm"/>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <input type="text" id="pincode" value={receiver.pincode} onChange={handleReceiverChange} placeholder="Pincode" maxLength="6" className="p-2 border-gray-300 rounded-md w-full shadow-sm"/>
                                    <select id="state" value={receiver.state} onChange={handleReceiverChange} className="p-2 border-gray-300 rounded-md w-full bg-white shadow-sm">
                                        <option value="">-- Select State --</option>
                                        {indianStates.map(state => <option key={state} value={state}>{state}</option>)}
                                    </select>
                                </div>
                                <button onClick={handleUpdateReceiver} disabled={isUpdating} className="bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 w-full disabled:bg-gray-400 transition-colors">
                                    {isUpdating ? 'Updating...' : 'Update Receiver Details'}
                                </button>
                            </div>

                            {/* Order Cancellation Section */}
                            <div className="border rounded-lg p-4 bg-white space-y-3">
                                <h3 className="font-semibold text-lg text-stone-700">Cancel Order</h3>
                                <div className="text-sm"><strong>Total Paid:</strong> ₹{order.totalPaid || 0}</div>
                                <p className="text-xs text-red-600">Note: This will cancel all items in the order and cannot be undone.</p>
                                <button onClick={handleCancelOrder} disabled={isCancelling} className="bg-red-600 text-white py-2 px-4 rounded-lg w-full hover:bg-red-700 disabled:bg-gray-400 transition-colors">
                                    {isCancelling ? 'Cancelling...' : 'Cancel Whole Order'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center p-10 text-red-500">Could not load order details.</div>
                    )}
                </div>
            </div>
        </div>
    );
}