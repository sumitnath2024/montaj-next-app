// app/admin/online-sales-report/page.js
"use client";

import { useState, useMemo, useCallback } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import * as XLSX from 'xlsx'; // For Excel export

// Main page component for the Online Sales Report
export default function OnlineSalesReportPage() {
  // --- State Management ---
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bills, setBills] = useState([]); // Stores the full dataset for the selected date range
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // --- Data Fetching and Processing ---
  const handleLoadBills = useCallback(async () => {
    if (!startDate || !endDate) {
      setError('Please select both a start and end date.');
      return;
    }
    setLoading(true);
    setError('');
    setBills([]);

    try {
      const startTimestamp = firebase.firestore.Timestamp.fromDate(new Date(`${startDate}T00:00:00`));
      const endTimestamp = firebase.firestore.Timestamp.fromDate(new Date(`${endDate}T23:59:59`));

      const snap = await db.collection('online-bills')
        .where('createdAt', '>=', startTimestamp)
        .where('createdAt', '<=', endTimestamp)
        .orderBy('createdAt', 'desc')
        .get();

      // For each bill, fetch its corresponding order number if orderId exists
      const billsWithOrders = await Promise.all(snap.docs.map(async (doc) => {
        const billData = doc.data();
        let orderNumber = 'N/A';

        if (billData.orderId) {
          try {
            const orderDoc = await db.collection('orders').doc(billData.orderId).get();
            if (orderDoc.exists) {
              orderNumber = orderDoc.data().orderNumber || 'N/A';
            }
          } catch (err) {
            console.error(`Error fetching order for bill ${billData.billNo}:`, err);
          }
        }
        return { ...billData, id: doc.id, orderNumber };
      }));
      
      setBills(billsWithOrders);
    } catch (err) {
      console.error("Error loading bills:", err);
      setError('Failed to load sales data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  // --- Derived State for Filtering and Calculations ---
  // Memoized filtering to avoid re-calculating on every render
  const filteredBills = useMemo(() => {
    if (!searchQuery) return bills;
    const q = searchQuery.toLowerCase();
    return bills.filter(bill => {
      const customerName = bill.customer?.name?.toLowerCase() || '';
      const details = (bill.lines || []).map(l => l.name).join(' ').toLowerCase();
      return (
        bill.billNo?.toLowerCase().includes(q) ||
        bill.orderNumber?.toLowerCase().includes(q) ||
        customerName.includes(q) ||
        details.includes(q)
      );
    });
  }, [bills, searchQuery]);

  // Memoized total calculation
  const totalSales = useMemo(() => {
    return filteredBills.reduce((sum, bill) => {
      let amount = bill.grandTotal || 0;
      if (bill.type === 'refund') {
        amount = -Math.abs(amount);
      }
      return sum + amount;
    }, 0);
  }, [filteredBills]);

  // --- Export Functionality ---
  const handleExport = () => {
    if (filteredBills.length === 0) {
      alert("There is no data to export.");
      return;
    }
    
    const exportData = filteredBills.map(d => {
      const amount = d.type === 'refund' ? -Math.abs(d.grandTotal || 0) : (d.grandTotal || 0);
      return {
        'Bill No.': d.billNo || '',
        'Order Number': d.orderNumber,
        'Date': d.createdAt?.toDate().toISOString().slice(0, 10) || '',
        'Customer': d.customer?.name || '',
        'Details': (d.lines || []).map(l => `${l.name} × ${l.quantity}`).join('\n'),
        'Amount (₹)': amount.toFixed(2),
        'Type': d.type === 'refund' ? 'Refund' : 'Sale'
      };
    });

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `online_sales_report_${startDate}_to_${endDate}_${timestamp}.xlsx`;
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Online Sales');
    XLSX.writeFile(wb, fileName);
  };

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">📚 Online Book Sales Report</h1>

      {/* Controls: Date Range, Search, and Export */}
      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="ts_start" className="block text-sm font-medium text-gray-700">Start Date</label>
            <input type="date" id="ts_start" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="ts_end" className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="date" id="ts_end" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <button onClick={handleLoadBills} className="font-bold py-2 px-4 rounded text-white bg-blue-600 hover:bg-blue-700 w-full">
            {loading ? 'Loading...' : 'Load Report'}
          </button>
        </div>
        
        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search bill no, order no, customer, or items…" className="p-2 border border-gray-300 rounded-md"/>
          <button onClick={handleExport} className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400" disabled={filteredBills.length === 0}>
            📥 Export to Excel
          </button>
        </div>
      </div>
      
      {/* Report Table */}
      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              {['Bill No.', 'Order Number', 'Date', 'Customer', 'Details', 'Amount (₹)'].map(header =>
                <th key={header} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{header}</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="6" className="text-center py-4">Loading data...</td></tr>
            ) : filteredBills.length > 0 ? (
              filteredBills.map(bill => {
                const amount = bill.type === 'refund' ? -Math.abs(bill.grandTotal || 0) : (bill.grandTotal || 0);
                return (
                  <tr key={bill.id} className={bill.type === 'refund' ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-gray-50'}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{bill.billNo}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{bill.orderNumber}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{bill.createdAt?.toDate().toISOString().slice(0, 10)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{bill.customer?.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">{(bill.lines || []).map(l => `${l.name} × ${l.quantity}`).join(', ')}</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-semibold ${amount < 0 ? 'text-red-600' : 'text-gray-800'}`}>{amount.toFixed(2)}</td>
                  </tr>
                );
              })
            ) : (
              <tr><td colSpan="6" className="text-center py-4 text-gray-500">No data found for the selected criteria.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      
      {/* Total Display */}
      <div className="text-right font-bold text-xl text-gray-800">
        Total Sales: ₹{totalSales.toFixed(2)}
      </div>
    </div>
  );
}