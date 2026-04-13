// app/adminDashboard/suppliers/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

const INITIAL_SUPPLIER_STATE = { name: '', phone: '', email: '', address: '', bank: '', accountNo: '', ifsc: '' };
const INITIAL_PAYMENT_STATE = { supplier: '', amount: '', date: '', mode: 'Cash', note: '' };

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState(INITIAL_SUPPLIER_STATE);
  const [editingId, setEditingId] = useState(null);
  
  const [paymentData, setPaymentData] = useState(INITIAL_PAYMENT_STATE);

  // Fetch suppliers in real-time
  useEffect(() => {
    const unsubscribe = db.collection('suppliers').orderBy('name').onSnapshot(snapshot => {
      setSuppliers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // Filter suppliers based on search term
  const filteredSuppliers = suppliers.filter(sup =>
    Object.values(sup).some(val =>
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );
  
  // --- Supplier CRUD Handlers ---
  const handleSupplierChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSupplierSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await db.collection('suppliers').doc(editingId).set(formData, { merge: true });
    } else {
      await db.collection('suppliers').add(formData);
    }
    setFormData(INITIAL_SUPPLIER_STATE);
    setEditingId(null);
  };

  const handleEditSupplier = (supplier) => {
    setEditingId(supplier.id);
    setFormData({ ...INITIAL_SUPPLIER_STATE, ...supplier });
  };
  
  const handleDeleteSupplier = async (id) => {
    if (confirm('Delete this supplier?')) {
      await db.collection('suppliers').doc(id).delete();
    }
  };

  // --- Payment Handlers ---
  const handlePaymentChange = (e) => setPaymentData({ ...paymentData, [e.target.name]: e.target.value });

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    await db.collection('supplier_payments').add({
      ...paymentData,
      amount: parseFloat(paymentData.amount),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert('Payment saved.');
    setPaymentData(INITIAL_PAYMENT_STATE);
  };

  // 2. FORMAT SUPPLIERS DATA FOR REACT-SELECT
  const supplierOptions = suppliers.map(sup => ({
    value: sup.name, // Using name as value to match existing logic
    label: sup.name
  }));
  
  // --- Define reusable classes for inputs and labels ---
  const labelClass = "block text-sm font-medium text-stone-700 mb-1";
  const inputClass = "p-2 border rounded-md w-full";
  
  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6"> Supplier Management</h1>

      {/* --- Supplier Payments Card (UPDATED WITH LABELS) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2"> Supplier Payments</h2>
        <form onSubmit={handlePaymentSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          
          <div>
            <label htmlFor="supplier-select-input" className={labelClass}>Supplier <span className="text-red-500">*</span></label>
            <Select
              inputId="supplier-select-input"
              instanceId="supplier-select"
              options={supplierOptions}
              isClearable
              isSearchable
              placeholder="Select Supplier"
              className="w-full"
              classNamePrefix="react-select"
              value={supplierOptions.find(option => option.value === paymentData.supplier)}
              onChange={(selectedOption) => {
                setPaymentData({ ...paymentData, supplier: selectedOption ? selectedOption.value : '' });
              }}
              required
            />
          </div>
          
          <div>
            <label htmlFor="amount" className={labelClass}>Amount <span className="text-red-500">*</span></label>
            <input type="number" id="amount" name="amount" value={paymentData.amount} onChange={handlePaymentChange} placeholder="Amount" className={inputClass} required />
          </div>
          
          <div>
            <label htmlFor="date" className={labelClass}>Date <span className="text-red-500">*</span></label>
            <input type="date" id="date" name="date" value={paymentData.date} onChange={handlePaymentChange} className={inputClass} required />
          </div>

          <div>
            <label htmlFor="mode" className={labelClass}>Mode</label>
            <select id="mode" name="mode" value={paymentData.mode} onChange={handlePaymentChange} className={`${inputClass} bg-white`}>
              <option>Cash</option><option>Bank Transfer</option><option>UPI</option><option>Cheque</option>
            </select>
          </div>

          <div className="col-span-1 md:col-span-3">
            <label htmlFor="note" className={labelClass}>Notes</label>
            <input type="text" id="note" name="note" value={paymentData.note} onChange={handlePaymentChange} placeholder="Payment details..." className={inputClass} />
          </div>
          
          <button type="submit" className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md h-10">Save Payment</button>
        </form>
      </div>

      {/* --- Manage Suppliers Card (UPDATED WITH LABELS) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2"> Manage Suppliers</h2>
        <form onSubmit={handleSupplierSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 items-end">
          
          <div>
            <label htmlFor="name" className={labelClass}>Name <span className="text-red-500">*</span></label>
            <input id="name" name="name" value={formData.name} onChange={handleSupplierChange} placeholder="Name" className={inputClass} required/>
          </div>
          
          <div>
            <label htmlFor="phone" className={labelClass}>Phone</label>
            <input id="phone" name="phone" value={formData.phone} onChange={handleSupplierChange} placeholder="Phone" className={inputClass}/>
          </div>
          
          <div className="col-span-1 md:col-span-2">
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" name="email" value={formData.email} onChange={handleSupplierChange} placeholder="Email" className={inputClass}/>
          </div>
          
          <div className="col-span-1 md:col-span-4">
            <label htmlFor="address" className={labelClass}>Address</label>
            <input id="address" name="address" value={formData.address} onChange={handleSupplierChange} placeholder="Address" className={inputClass}/>
          </div>
          
          <div>
            <label htmlFor="bank" className={labelClass}>Bank Name</label>
            <input id="bank" name="bank" value={formData.bank} onChange={handleSupplierChange} placeholder="Bank Name" className={inputClass}/>
          </div>
          
          <div>
            <label htmlFor="accountNo" className={labelClass}>Account No</label>            
            <input id="accountNo" name="accountNo" value={formData.accountNo} onChange={handleSupplierChange} placeholder="Account No" className={inputClass}/>
          </div>

          <div>
            <label htmlFor="ifsc" className={labelClass}>IFSC Code</label>
            <input id="ifsc" name="ifsc" value={formData.ifsc} onChange={handleSupplierChange} placeholder="IFSC Code" className={inputClass}/>
          </div>

          <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md h-10">{editingId ? 'Update Supplier' : 'Save Supplier'}</button>
        </form>
        
        <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder=" Search suppliers..." className="w-full p-2 border rounded-md mb-4"/>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead><tr className="bg-stone-100"><th className="p-2 border">Name</th><th className="p-2 border">Phone</th><th className="p-2 border">Bank</th><th className="p-2 border">Actions</th></tr></thead>
            <tbody>
              {filteredSuppliers.map(sup => (
                <tr key={sup.id} className="hover:bg-stone-50">
                  <td className="p-2 border">{sup.name}</td>
                  <td className="p-2 border">{sup.phone}</td>
                  <td className="p-2 border">{sup.bank}</td>
                  <td className="p-2 border space-x-2">
                    <button onClick={() => handleEditSupplier(sup)} className="text-blue-500 hover:text-blue-700 hover:underline font-semibold cursor-pointer">Edit</button>
                    <button onClick={() => handleDeleteSupplier(sup.id)} className="text-red-500 hover:text-red-700 hover:underline font-semibold cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}