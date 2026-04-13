// app/admin/customers/page.js
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { db } from '../../../firebase/config';
import * as XLSX from 'xlsx'; // For Excel export

// A small, reusable component for rendering star ratings
const StarRating = ({ rating }) => {
  const numRating = Number(rating) || 0;
  if (numRating < 1) {
    return <span className="text-gray-400">N/A</span>;
  }
  const stars = Array.from({ length: 5 }, (_, i) => (
    <span key={i} className={i < numRating ? 'text-yellow-400' : 'text-gray-300'}>
      ★
    </span>
  ));
  return <div className="text-xl">{stars}</div>;
};


// Main component for the Customers page
export default function CustomersPage() {
  // --- State Management ---
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // --- Real-time Data Fetching ---
  useEffect(() => {
    setLoading(true);
    const unsubscribe = db.collection('customers').orderBy('name')
      .onSnapshot(snapshot => {
        const customerData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setCustomers(customerData);
        setLoading(false);
      }, err => {
        console.error("Error fetching customers:", err);
        setError('Failed to load customer data.');
        setLoading(false);
      });

    // Cleanup subscription on component unmount
    return () => unsubscribe();
  }, []);

  // --- Derived State for Filtering ---
  const filteredCustomers = useMemo(() => {
    if (!searchQuery) return customers;
    const q = searchQuery.toLowerCase();
    
    return customers.filter(c => 
      c.name?.toLowerCase().includes(q) ||
      c.lastName?.toLowerCase().includes(q) ||
      c.phone?.toLowerCase().includes(q) ||
      c.address?.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  // --- Event Handlers ---
  const handleDelete = useCallback(async (customerId, customerName) => {
    if (window.confirm(`Are you sure you want to delete customer "${customerName}"? This action cannot be undone.`)) {
      try {
        await db.collection('customers').doc(customerId).delete();
        // The onSnapshot listener will automatically update the UI
      } catch (err) {
        console.error("Error deleting customer:", err);
        alert("Failed to delete customer. Please try again.");
      }
    }
  }, []);

  const handleExport = useCallback(() => {
    if (customers.length === 0) {
      return alert("There is no customer data to export.");
    }
    
    const exportData = customers.map((cust, index) => ({
      'Sl. No.': index + 1,
      'First Name': cust.name || '',
      'Last Name': cust.lastName || '',
      'Phone': cust.phone || '',
      'Address': cust.address || '',
      'Last Bill Rating': cust.lastBillRating || 'N/A'
    }));
    
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `customer_report_${timestamp}.xlsx`;
      
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Customers');
    XLSX.writeFile(wb, fileName);
  }, [customers]);

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">👥 Customer Report</h1>

      <div className="bg-white p-4 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input 
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, or address…"
            className="p-2 border border-gray-300 rounded-md w-full"
          />
          <button 
            onClick={handleExport}
            disabled={customers.length === 0}
            className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 w-full md:w-auto md:justify-self-end"
          >
            📥 Export to Excel
          </button>
        </div>
      </div>
      
      {error && <p className="text-center text-red-600">{error}</p>}

      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              {['Sl. No.', 'First Name', 'Last Name', 'Phone', 'Address', 'Last Bill Rating', 'Action'].map(h => 
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="7" className="text-center py-4">Loading customers...</td></tr>
            ) : filteredCustomers.length > 0 ? (
              filteredCustomers.map((c, index) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{index + 1}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{c.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{c.lastName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{c.phone}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{c.address}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm"><StarRating rating={c.lastBillRating} /></td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button 
                      onClick={() => handleDelete(c.id, c.name)}
                      className="text-red-600 hover:text-red-900 font-medium"
                    >
                      🗑️ Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="7" className="text-center py-4 text-gray-500">No customers found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}