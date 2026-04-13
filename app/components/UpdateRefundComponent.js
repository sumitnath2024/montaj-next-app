"use client";
import { useState } from 'react';
import { db } from '../../firebase/config'; // <-- Adjust this path if your config is elsewhere
import { doc, updateDoc } from "firebase/firestore";
import { toast } from 'react-hot-toast';

export default function UpdateRefundComponent({ orderId, currentRefundAmount }) {
  // Initialize state with the current amount from the order
  const [amount, setAmount] = useState(currentRefundAmount || 0);
  const [loading, setLoading] = useState(false);

  const handleRefundUpdate = async () => {
    if (loading) return;
    setLoading(true);

    const newAmount = parseFloat(amount);
    if (isNaN(newAmount) || newAmount < 0) {
      toast.error("Please enter a valid, positive number.");
      setLoading(false);
      return;
    }

    const orderRef = doc(db, 'orders', orderId);

    try {
      // Update the 'refundAmount' field on the order document
      // You can change "refundAmount" if your field name is different
      await updateDoc(orderRef, {
        refundAmount: newAmount 
      });
      toast.success("Refund amount updated successfully!");
    } catch (error) {
      console.error("Error updating refund: ", error);
      toast.error("Failed to update refund.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <label htmlFor="refundAmount" className="font-medium text-gray-700">
        Total Refunded Amount ($):
      </label>
      <input
        type="number"
        id="refundAmount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="p-2 border rounded-lg w-32"
        placeholder="0.00"
        disabled={loading}
      />
      <button
        onClick={handleRefundUpdate}
        disabled={loading}
        className="bg-blue-600 text-white px-5 py-2 rounded-lg shadow disabled:bg-gray-400 hover:bg-blue-700 transition-colors"
      >
        {loading ? "Saving..." : "Save Refund"}
      </button>
    </div>
  );
}