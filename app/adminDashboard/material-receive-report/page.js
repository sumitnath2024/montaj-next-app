// app/admin/material-receive-report/page.js
"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import * as XLSX from 'xlsx'; // For Excel export

// Main component for the Material Receive Report
export default function MaterialReceiveReportPage() {
  // --- State Management ---
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [receipts, setReceipts] = useState([]); // Processed data with resolved names
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [itemNameCache, setItemNameCache] = useState({}); // Cache for item names
  const tableRef = useRef(null); // Ref for the table element for Excel export

  // --- Initial Data Load ---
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

  // --- Helper Function with Caching ---
  const resolveItemName = useCallback(async (itemId) => {
    if (!itemId) return 'N/A';
    if (itemNameCache[itemId]) return itemNameCache[itemId]; // Use cache if available

    const collections = ['book_inventory', 'food_inventory', 'merchandise_inventory', 'nonbillable_items'];
    try {
      for (const coll of collections) {
        const doc = await db.collection(coll).doc(itemId).get();
        if (doc.exists) {
          const name = doc.data().name || 'Unknown Name';
          setItemNameCache(prev => ({ ...prev, [itemId]: name })); // Update cache
          return name;
        }
      }
    } catch (err) {
      console.error(`Error resolving name for itemId ${itemId}:`, err);
    }
    
    setItemNameCache(prev => ({ ...prev, [itemId]: 'Not Found' })); // Cache not found result
    return 'Not Found';
  }, [itemNameCache]);


  // --- Core Data Fetching ---
  const handleLoadReport = useCallback(async () => {
    if (!startDate || !endDate) {
      setError('Please select both a start and end date.');
      return;
    }
    setLoading(true);
    setError('');
    setReceipts([]);

    try {
      const startTs = firebase.firestore.Timestamp.fromDate(new Date(`${startDate}T00:00:00`));
      const endTs = firebase.firestore.Timestamp.fromDate(new Date(`${endDate}T23:59:59`));

      const snap = await db.collection('received_material')
        .where('timestamp', '>=', startTs)
        .where('timestamp', '<=', endTs)
        .orderBy('timestamp', 'desc')
        .get();
      
      let receivedData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Client-side category filter
      if (selectedCategory) {
        receivedData = receivedData.filter(d => d.categoryId === selectedCategory);
      }
      
      // Resolve item names for the filtered data
      const processedReceipts = await Promise.all(
        receivedData.map(async (receipt) => {
          const itemName = await resolveItemName(receipt.itemId);
          return { ...receipt, itemName };
        })
      );
      
      setReceipts(processedReceipts);
    } catch (err) {
      console.error("Error loading received materials:", err);
      setError('Failed to load report data. Check console for details.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, selectedCategory, resolveItemName]);

  // --- Derived State for UI ---
  const filteredReceipts = useMemo(() => {
    if (!searchQuery) return receipts;
    const q = searchQuery.toLowerCase();
    return receipts.filter(r => 
      r.orderNo?.toLowerCase().includes(q) ||
      r.itemName?.toLowerCase().includes(q)
    );
  }, [receipts, searchQuery]);

  const totalQuantity = useMemo(() => {
    return filteredReceipts.reduce((sum, r) => sum + (r.quantityReceived || 0), 0);
  }, [filteredReceipts]);

  // --- Export Functionality ---
  const handleExport = useCallback(() => {
    if (!tableRef.current || filteredReceipts.length === 0) {
      return alert("Please load a report with data before exporting.");
    }
    const selectedOption = categories.find(c => c.id === selectedCategory);
    const categoryName = selectedOption ? selectedOption.name.replace(/\s+/g, '_') : 'All_Categories';
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `material_receive_report_${categoryName}_${startDate}_to_${endDate}_${timestamp}.xlsx`;
    
    const wb = XLSX.utils.table_to_book(tableRef.current, { sheet: 'Material Receipts' });
    XLSX.writeFile(wb, fileName);
  }, [filteredReceipts, categories, selectedCategory, startDate, endDate]);

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">🗂️ Material Receive Report</h1>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="rr_start" className="block text-sm font-medium text-gray-700">Start Date</label>
            <input type="date" id="rr_start" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="rr_end" className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="date" id="rr_end" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="rr_category" className="block text-sm font-medium text-gray-700">Category</label>
            <select id="rr_category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md">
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
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search order no. or item..." className="p-2 border border-gray-300 rounded-md"/>
            <button onClick={handleExport} disabled={filteredReceipts.length === 0} className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400">
                📥 Export to Excel
            </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200" ref={tableRef}>
          <thead className="bg-gray-100">
            <tr>
              {['Order No.', 'Item Name', 'Qty Received', 'UOM', 'Timestamp'].map(h => 
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-4">Loading report...</td></tr>
            ) : filteredReceipts.length > 0 ? (
              filteredReceipts.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{r.orderNo}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{r.itemName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold">{r.quantityReceived}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{r.uom}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{r.timestamp?.toDate().toLocaleString()}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="5" className="text-center py-4 text-gray-500">No data to display. Please load a report.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      
      <div className="text-right font-bold text-xl text-gray-800">
        Total Received Qty: {totalQuantity}
      </div>
    </div>
  );
}