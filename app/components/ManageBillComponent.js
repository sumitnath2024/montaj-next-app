"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { db } from '../../firebase/config'; 
import { doc, updateDoc, addDoc, collection } from "firebase/firestore";
import { toast } from 'react-hot-toast';
import UpdateRefundComponent from './UpdateRefundComponent'; // --- NEW: Import the refund component

export default function ManageBillComponent({ order, user }) {
  // State to hold the editable list of items for billing
  const [billItems, setBillItems] = useState([]);
  
  // State for editable customer details
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  const [loading, setLoading] = useState(false);

  // Load items when the order prop changes
  useEffect(() => {
    let itemsToLoad = [];
    
    if (order.billGenerated && Array.isArray(order.billedItems)) {
      itemsToLoad = order.billedItems;
    } 
    else if (Array.isArray(order.items)) {
      itemsToLoad = order.items.map(item => ({
        ...item,
        quantity: item.orderplacedquantity || 0 
      }));
    } else {
      console.warn("Order items are missing or not an array.");
    }
    
    setBillItems(itemsToLoad.map(item => ({ ...item })));

  }, [order.id]); // --- This FIX is still here (correct)

  // Effect to load customer details
  useEffect(() => {
    if (order && order.receiver) {
      setCustomerName(order.receiver.name || '');
      setCustomerPhone(order.receiver.phone || '');
    } else if (user) {
      setCustomerName(user.name || '');
      setCustomerPhone(user.phone || '');
    } else {
      setCustomerName('');
      setCustomerPhone('');
    }
  }, [user?.id, order.id]); // --- This FIX is still here (correct)

  // Handles changes to the editable "Billing Qty" input
  const handleQuantityChange = (index, newQuantity) => {
    const quantity = parseInt(newQuantity, 10);
    
    const updatedItems = billItems.map((item, i) => {
      if (i === index) {
        return { ...item, quantity: quantity >= 0 ? quantity : 0 };
      }
      return item;
    });
    
    setBillItems(updatedItems);
  };

  // Calculates the total for a *single line item*
  const getLineTotal = (item) => {
    const quantity = parseInt(item.quantity, 10) || 0;
    const price = parseFloat(item.price) || 0;
    const discountPercent = parseFloat(item.discount) || 0;
    const cgstPercent = parseFloat(item.cgst) || 0;
    const igstPercent = parseFloat(item.igst) || 0;
    
    const discountAmount = price * (discountPercent / 100);
    const taxableAmount = price - discountAmount;
    const cgstAmount = taxableAmount * (cgstPercent / 100);
    const igstAmount = taxableAmount * (igstPercent / 100);
    const finalUnitPrice = taxableAmount + cgstAmount + igstAmount;
    
    return finalUnitPrice * quantity;
  };

  // Calculates all totals for the *entire bill*
  const calculateTotals = () => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalCGST = 0;
    let totalIGST = 0;
    const deliveryCharge = parseFloat(order.deliveryCharge) || 0;

    billItems.forEach(item => {
      const quantity = parseInt(item.quantity, 10) || 0;
      const price = parseFloat(item.price) || 0;
      const discountPercent = parseFloat(item.discount) || 0;
      const cgstPercent = parseFloat(item.cgst) || 0;
      const igstPercent = parseFloat(item.igst) || 0;
      
      const lineSubtotal = price * quantity;
      const lineDiscountAmount = (price * (discountPercent / 100)) * quantity;
      const lineTaxableAmount = lineSubtotal - lineDiscountAmount;
      const lineCGSTAmount = lineTaxableAmount * (cgstPercent / 100);
      const lineIGSTAmount = lineTaxableAmount * (igstPercent / 100);
      
      subtotal += lineSubtotal;
      totalDiscount += lineDiscountAmount;
      totalCGST += lineCGSTAmount;
      totalIGST += lineIGSTAmount;
    });

    const total = subtotal - totalDiscount + totalCGST + totalIGST + deliveryCharge;
    return { subtotal, totalDiscount, totalCGST, totalIGST, deliveryCharge, total };
  };

  // --- handleSaveBill function (This only saves the bill) ---
  const handleSaveBill = async () => {
    setLoading(true);
    
    const { subtotal, totalDiscount, totalCGST, totalIGST, deliveryCharge, total } = calculateTotals();
    const totalPaidOnline = parseFloat(order.totalPaid) || 0;
    const amountDue = total - totalPaidOnline;

    try {
      // 1. Data for the 'online-bills' document
      const billData = {
        orderId: order.id,
        userId: user?.id || null, 
        userName: customerName,
        userPhone: customerPhone,
        items: billItems, 
        subtotal,
        totalDiscount,
        totalCGST,
        totalIGST,
        deliveryCharge,
        total, 
        totalPaid: totalPaidOnline,
        amountDue: amountDue,
      };

      let billId = order.billId;
      let billNumber = order.billNumber; 

      // 2. Create or Update the 'online-bills' document
      if (order.billGenerated && order.billId) {
        billData.updatedAt = new Date();
        billData.billNumber = billNumber; 

        const billRef = doc(db, 'online-bills', order.billId); 
        await updateDoc(billRef, billData); 
        toast.success("Bill updated successfully!");

      } else {
        billNumber = `INV-${order.orderNumber}`; 
        billData.generatedAt = new Date();
        billData.billNumber = billNumber; 

        const billRef = await addDoc(collection(db, 'online-bills'), billData);
        billId = billRef.id; 
        toast.success(`Bill ${billNumber} generated successfully!`);
      }

      // 3. Update the original 'orders' document with bill info
      const orderRef = doc(db, 'orders', order.id);
      await updateDoc(orderRef, { 
        billId: billId,
        billGenerated: true,
        billNumber: billNumber,
        billTotal: total,
        billAmountDue: amountDue,
        orderStatus: "Bill Generated",
        billedItems: billItems, 
        'receiver.name': customerName,
        'receiver.phone': customerPhone,
      });

    } catch (error) {
      console.error("Error saving bill: ", error);
      toast.error("Failed to save bill.");
    } finally {
      setLoading(false);
    }
  };
  
  // Calculate totals for rendering (this was already correct)
  const { subtotal, totalDiscount, totalCGST, totalIGST, deliveryCharge, total } = calculateTotals();
  const totalPaidOnline = parseFloat(order.totalPaid) || 0;
  const amountDue = total - totalPaidOnline;
  
  return (
    <div>
      {/* =================================
        == BILL DETAILS SECTION (EXISTING) ==
        =================================
      */}

      {order.billGenerated && order.billNumber && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="text-lg font-semibold text-blue-800">
            Bill Number: 
            <Link
              href={`/adminDashboard/print-bill/${order.billId}`}             
              className="text-blue-600 hover:text-blue-800 hover:underline ml-2"
            >
              {order.billNumber}
            </Link>
          </h3>
          <p className="text-sm text-blue-700">This bill has already been generated. You can amend the details below and click &quot;Update Bill&quot;.</p>
        </div>
      )}

      {/* Customer Details Input Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label htmlFor="customerName" className="block text-sm font-medium text-gray-700">
            Customer Name
          </label>
          <input
            type="text"
            id="customerName"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            placeholder="Enter customer name"
            disabled={loading}
          />
        </div>
        <div>
          <label htmlFor="customerPhone" className="block text-sm font-medium text-gray-700">
            Customer Phone
          </label>
          <input
            type="text"
            id="customerPhone"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            placeholder="Enter customer phone"
            disabled={loading}
          />
        </div>
      </div>


      {/* Table of Items */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          {/* ... (Your table thead is correct) ... */}
           <thead className="bg-gray-50">
            <tr>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Product</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Unit Price</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Unit Disc. (%)</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Unit CGST (%)</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Unit IGST (%)</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Ord. Qty</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Billing Qty</th>
              <th className="whitespace-nowrap px-4 py-2 text-left font-medium text-gray-900">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {billItems.map((item, index) => (
              <tr key={item.bookId || index}> 
                <td className="whitespace-nowrap px-4 py-2 font-medium text-gray-900">{item.name || 'N/A'}</td>
                <td className="whitespace-nowrap px-4 py-2 text-gray-700">₹{(item.price || 0).toFixed(2)}</td>
                <td className="whitespace-nowrap px-4 py-2 text-gray-700">{(item.discount || 0)}%</td>
                <td className="whitespace-nowrap px-4 py-2 text-gray-700">{(item.cgst || 0)}%</td>
                <td className="whitespace-nowrap px-4 py-2 text-gray-700">{(item.igst || 0)}%</td>
                <td className="whitespace-nowrap px-4 py-2 text-gray-700">{item.orderplacedquantity || 0}</td>
                <td className="whitespace-nowrap px-4 py-2 text-gray-700">
                  <input
                    type="number"
                    min="0"
                    value={item.quantity}
                    onChange={(e) => handleQuantityChange(index, e.target.value)}
                    className="w-20 rounded border border-gray-300 p-1 text-center"
                    disabled={loading}
                  />
                </td>
                <td className="whitespace-nowrap px-4 py-2 font-medium text-gray-900">
                  ₹{getLineTotal(item).toFixed(2)}
                </td>
              </tr>
            ))}
            {/* ... (Your empty row is correct) ... */}
          </tbody>
        </table>
      </div>

      {/* Order Note Section */}
      {order.note && (
        <div className="mt-6 w-full max-w-lg rounded-lg border border-gray-200 bg-gray-50 p-4">
          <h4 className="text-sm font-medium text-gray-900">Order Note:</h4>
          <p className="mt-1 text-sm text-gray-700">{order.note}</p>
        </div>
      )}

      {/* Totals Section */}
      <div className="mt-6 flex justify-end">
        <div className="w-full max-w-sm space-y-2">
          
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal:</span>
            <span className="font-medium">₹{subtotal.toFixed(2)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Total Discount:</span>
            <span className="font-medium text-red-600">- ₹{totalDiscount.toFixed(2)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Total CGST:</span>
            <span className="font-medium text-green-600">+ ₹{totalCGST.toFixed(2)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Total IGST:</span>
            <span className="font-medium text-green-600">+ ₹{totalIGST.toFixed(2)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Delivery Charge:</span>
            <span className="font-medium text-green-600">+ ₹{deliveryCharge.toFixed(2)}</span>
          </div>

          <div className="flex justify-between border-t pt-2 font-semibold">
            <span>Bill Total:</span>
            <span>₹{total.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-green-700">
            <span>Online Paid:</span>
            <span>- ₹{totalPaidOnline.toFixed(2)}</span>
          </div>
          
          <div className="flex justify-between border-t pt-2 text-lg font-bold">
            <span>Amount Due:</span>
            <span>₹{amountDue.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-6 text-right">
        <button
          onClick={handleSaveBill}
          disabled={loading || billItems.length === 0}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg shadow hover:bg-blue-700 transition-colors disabled:bg-gray-400"
        >
          {loading ? "Saving..." : (order.billGenerated ? "Update Bill" : "Generate Bill")}
        </button>
      </div>

      {/* =================================
        == NEW REFUND MANAGEMENT SECTION ==
        =================================
      */}
      <div className="mt-12 p-6 border-t-2 border-gray-200 bg-gray-50 rounded-lg">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Refund Management</h3>
        <p className="text-sm text-gray-600 mb-4">
          Update the total amount refunded for this order. This is a separate action from updating the bill.
        </p>
        
        {/* Render the separate refund component and pass it the props it needs */}
        <UpdateRefundComponent 
          orderId={order.id} 
          currentRefundAmount={order.refundAmount || 0} 
        />
        
        {/* Displaying the amount due from the bill calculation above */}
        {amountDue < 0 && (
          <div className="mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded-lg text-sm text-yellow-800">
            <strong>Note:</strong> Based on the bill, a refund of <strong>₹{(-amountDue).toFixed(2)}</strong> is suggested. 
            Please manually enter this amount above (or the amount you have refunded) and click &quot;Save Refund&quot;.
          </div>
        )}
      </div>

    </div>
  );
}