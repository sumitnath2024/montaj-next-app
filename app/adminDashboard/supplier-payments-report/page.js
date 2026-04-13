// app/admin/supplier-payments-report/page.js
"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { db } from '../../../firebase/config';
import * as XLSX from 'xlsx'; // For Excel export

// Main component for the Supplier Payments Report
export default function SupplierPaymentsReportPage() {
  // --- State Management ---
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [payments, setPayments] = useState([]); // Raw data from Firestore
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const tableRef = useRef(null); // Ref for the table element for Excel export

  // Set default dates to today on initial render
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setStartDate(today);
    setEndDate(today);
  }, []);

  // --- Core Data Fetching ---
  const handleLoadReport = useCallback(async () => {
    if (!startDate || !endDate) {
      setError('Please select both a start and end date.');
      return;
    }
    setLoading(true);
    setError('');
    setPayments([]);

    try {
      const snap = await db.collection('supplier_payments')
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .orderBy('date', 'desc')
        .get();
      
      const paymentData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPayments(paymentData);
    } catch (err) {
      console.error("Error loading supplier payments:", err);
      setError('Failed to load payment data. Check console for details.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  // --- Derived State for Filtering and Calculations ---
  const filteredPayments = useMemo(() => {
    if (!searchQuery) return payments;
    const q = searchQuery.toLowerCase();
    
    return payments.filter(p => 
      p.supplier?.toLowerCase().includes(q) ||
      p.mode?.toLowerCase().includes(q) ||
      p.note?.toLowerCase().includes(q)
    );
  }, [payments, searchQuery]);

  const totalPaid = useMemo(() => {
    return filteredPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
  }, [filteredPayments]);

  // --- Export Functionality ---
  const handleExport = useCallback(() => {
    if (!tableRef.current || filteredPayments.length === 0) {
      return alert("Please load a report with data before exporting.");
    }

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `supplier_payments_report_${startDate}_to_${endDate}_${timestamp}.xlsx`;

    const wb = XLSX.utils.table_to_book(tableRef.current, { sheet: 'Supplier Payments' });
    XLSX.writeFile(wb, fileName);
  }, [filteredPayments, startDate, endDate]);

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">💳 Supplier Payments Report</h1>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="sp_start" className="block text-sm font-medium text-gray-700">Start Date</label>
            <input type="date" id="sp_start" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="sp_end" className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="date" id="sp_end" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div className="md:col-span-2">
            <button onClick={handleLoadReport} disabled={loading} className="font-bold py-2 px-4 rounded text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 w-full">
              {loading ? 'Loading...' : 'Load Report'}
            </button>
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search supplier, mode or note…" className="p-2 border border-gray-300 rounded-md"/>
            <button onClick={handleExport} disabled={filteredPayments.length === 0} className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400">
                📥 Export to Excel
            </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200" ref={tableRef}>
          <thead className="bg-gray-100">
            <tr>
              {['Date', 'Supplier', 'Mode', 'Note', 'Amount (₹)'].map(h => 
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-4">Loading report...</td></tr>
            ) : filteredPayments.length > 0 ? (
              filteredPayments.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{p.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{p.supplier}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{p.mode}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{p.note}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold">{parseFloat(p.amount || 0).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="5" className="text-center py-4 text-gray-500">No data to display. Please load a report.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      
      <div className="text-right font-bold text-xl text-gray-800">
        Total Paid: ₹{totalPaid.toFixed(2)}
      </div>
    </div>
  );
}