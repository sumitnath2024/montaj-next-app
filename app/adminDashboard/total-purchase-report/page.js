// app/admin/total-purchase-report/page.js
"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { db } from '../../../firebase/config';
import * as XLSX from 'xlsx'; // For Excel export

// Main component for the Total Purchase Report
export default function TotalPurchaseReportPage() {
  // --- State Management ---
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [purchases, setPurchases] = useState([]); // Raw data from Firestore
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const tableRef = useRef(null); // Ref for the table element for Excel export

  // --- Initial Data Load ---
  // Fetch categories for the filter dropdown on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const snap = await db.collection('categories').orderBy('name').get();
        const catList = snap.docs.map(doc => ({ id: doc.id, name: doc.data().name }));
        setCategories(catList);
      } catch (err) {
        console.error("Failed to load categories:", err);
        setError("Could not load categories.");
      }
    };
    fetchCategories();
  }, []);

  // --- Core Data Fetching ---
  const handleLoadReport = useCallback(async () => {
    if (!startDate || !endDate) {
      setError('Please select both a start and end date.');
      return;
    }
    setLoading(true);
    setError('');
    setPurchases([]);

    try {
      const snap = await db.collection('purchase_orders')
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .orderBy('date')
        .get();
      
      const purchaseData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPurchases(purchaseData);
    } catch (err) {
      console.error("Error loading purchase orders:", err);
      setError('Failed to load purchase data. Check console for details.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  // --- Derived State for Filtering and Calculations (Declarative Approach) ---
  const processedAndFilteredPurchases = useMemo(() => {
    // First, process purchases based on the selected category
    const categoryFiltered = purchases.map(po => {
      const items = Array.isArray(po.items) ? po.items : [];
      
      const relevantItems = selectedCategory
        ? items.filter(item => item.categoryId === selectedCategory)
        : items;
      
      if (relevantItems.length === 0) return null; // This PO won't be displayed

      const displayDetails = relevantItems.map(it => `${it.text} × ${it.quantity}`).join(', ');
      const displayAmount = relevantItems.reduce((acc, it) => acc + (it.lineTotal || 0), 0);

      return { ...po, displayDetails, displayAmount };
    }).filter(Boolean); // Remove null entries

    // Second, filter the processed results by the search query
    if (!searchQuery) return categoryFiltered;
    const q = searchQuery.toLowerCase();
    
    return categoryFiltered.filter(po => 
      po.orderNo?.toLowerCase().includes(q) ||
      po.supplier?.toLowerCase().includes(q) ||
      po.displayDetails?.toLowerCase().includes(q)
    );
  }, [purchases, selectedCategory, searchQuery]);

  const grandTotal = useMemo(() => {
    return processedAndFilteredPurchases.reduce((sum, po) => sum + po.displayAmount, 0);
  }, [processedAndFilteredPurchases]);

  // --- Export Functionality ---
  const handleExport = useCallback(() => {
    if (!tableRef.current || processedAndFilteredPurchases.length === 0) {
      return alert("Please load a report with data before exporting.");
    }

    const selectedOption = categories.find(c => c.id === selectedCategory);
    const categoryName = selectedOption ? selectedOption.name.replace(/\s+/g, '_') : 'All_Categories';
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `purchase_report_${categoryName}_${startDate}_to_${endDate}_${timestamp}.xlsx`;

    const wb = XLSX.utils.table_to_book(tableRef.current, { sheet: 'Purchases' });
    XLSX.writeFile(wb, fileName);
  }, [processedAndFilteredPurchases, categories, selectedCategory, startDate, endDate]);

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">📦 Total Purchase Report</h1>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="tp_start" className="block text-sm font-medium text-gray-700">Start Date</label>
            <input type="date" id="tp_start" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="tp_end" className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="date" id="tp_end" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="tp_category" className="block text-sm font-medium text-gray-700">Category</label>
            <select id="tp_category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md">
              <option value="">All Categories</option>
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
          </div>
          <button onClick={handleLoadReport} disabled={loading} className="font-bold py-2 px-4 rounded text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 w-full">
            {loading ? 'Loading...' : 'Load'}
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search order no., supplier or details…" className="p-2 border border-gray-300 rounded-md"/>
            <button onClick={handleExport} disabled={processedAndFilteredPurchases.length === 0} className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400">
                📥 Export to Excel
            </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200" ref={tableRef}>
          <thead className="bg-gray-100">
            <tr>
              {['Order No.', 'Date', 'Supplier', 'Purchase Details', 'Amount (₹)'].map(h => 
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-4">Loading report...</td></tr>
            ) : processedAndFilteredPurchases.length > 0 ? (
              processedAndFilteredPurchases.map(po => (
                <tr key={po.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{po.orderNo}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{po.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{po.supplier}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{po.displayDetails}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold">{po.displayAmount.toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="5" className="text-center py-4 text-gray-500">No data to display. Please load a report.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      
      <div className="text-right font-bold text-xl text-gray-800">
        Total Purchase: ₹{grandTotal.toFixed(2)}
      </div>
    </div>
  );
}