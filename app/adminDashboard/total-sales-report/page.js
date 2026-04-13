// app/admin/total-sales-report/page.js
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { db } from '../../../firebase/config';
import React from 'react';
import * as XLSX from 'xlsx'; // For Excel export

// Main component for the Total Sales Report
export default function TotalSalesReportPage() {
  // --- State Management ---
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [bills, setBills] = useState([]); // Processed data ready for rendering
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // --- Initial Data Load ---
  // Fetch categories for the filter dropdown on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const snap = await db.collection('categories').orderBy('name').get();
        const catList = snap.docs.map(doc => ({ id: doc.id, name: doc.data().name }));
        // Add the special 'Manual Items' option
        catList.push({ id: 'manual', name: 'Manual Items' });
        setCategories(catList);
      } catch (err) {
        console.error("Failed to load categories:", err);
        setError("Could not load categories.");
      }
    };
    fetchCategories();
  }, []);

  // --- Core Data Fetching and Processing ---
  const handleLoadReport = useCallback(async () => {
    if (!startDate || !endDate) {
      setError('Please select both a start and end date.');
      return;
    }
    setLoading(true);
    setError('');
    setBills([]);

    try {
      const snap = await db.collection('bills')
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .orderBy('date')
        .get();

      const processedBills = await Promise.all(snap.docs.map(async (doc) => {
        const bill = doc.data();
        bill.id = doc.id;

        // 1. Filter lines based on selected category
        let lines = (bill.lines || []);
        if (selectedCategory) {
          lines = (selectedCategory === 'manual')
            ? lines.filter(l => l.isManual === true)
            : lines.filter(l => l.categoryId === selectedCategory);
        }
        if (lines.length === 0) return null; // Skip bill if no lines match

        // 2. Aggregate sub-items for lookup
        const subItemsToProcess = lines.flatMap(line => line.subItems || []).concat(bill.subItems || []);
        let subItemDetails = [];

        if (subItemsToProcess.length > 0) {
          const lookupPromises = subItemsToProcess.map(item => {
            if (item.category === 'Food' && item.itemId) {
              return db.collection('food_inventory').doc(item.itemId).get();
            } else if (item.category === 'Non Billable Item' && item.itemId) {
              return db.collection('nonbillable_items').doc(item.itemId).get();
            }
            return Promise.resolve(null); // No lookup needed
          });

          const itemDocs = await Promise.all(lookupPromises);
          subItemDetails = itemDocs.map((itemDoc, index) => {
            const originalSubItem = subItemsToProcess[index];
            if (itemDoc && itemDoc.exists) {
              const itemName = itemDoc.data().name || '(Unknown)';
              return `${itemName}: ${originalSubItem.qty || 'N/A'} ${originalSubItem.uom || ''}`;
            }
            return `(Manual/Other): ${originalSubItem.qty || 'N/A'} ${originalSubItem.uom || ''}`;
          });
        }
        
        // 3. Return a structured object for rendering
        return {
          ...bill,
          lines, // filtered lines
          detailsText: lines.map(l => `${l.text} × ${l.quantity}`).join(', '),
          totalAmount: lines.reduce((acc, l) => acc + (l.lineTotal || 0), 0),
          subItemDetails,
        };
      }));
      
      setBills(processedBills.filter(Boolean)); // Filter out null (skipped) bills
    } catch (err) {
      console.error("Error loading sales report:", err);
      setError('Failed to load sales data. Check console for details.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, selectedCategory]);

  // --- Derived State for UI ---
  const filteredBills = useMemo(() => {
    if (!searchQuery) return bills;
    const q = searchQuery.toLowerCase();
    return bills.filter(bill => {
      const billText = [
        bill.billNo,
        bill.customer?.name,
        bill.detailsText,
        ...bill.subItemDetails
      ].join(' ').toLowerCase();
      return billText.includes(q);
    });
  }, [bills, searchQuery]);

  const grandTotal = useMemo(() => {
    return filteredBills.reduce((sum, bill) => sum + bill.totalAmount, 0);
  }, [filteredBills]);

  // --- Export Functionality ---
  const handleExport = useCallback(() => {
    if (filteredBills.length === 0) return alert("No data to export.");

    const reportData = [];
    filteredBills.forEach(bill => {
      const detailsForExcel = bill.lines.map(l => `${l.text} × ${l.quantity}`).join('\n');
      if (bill.subItemDetails.length === 0) {
        reportData.push({
          'Bill No.': bill.billNo || '', 'Date': bill.date || '', 'Customer': bill.customer?.name || '',
          'Details': detailsForExcel, 'Sub-item Qtys': '', 'Amount (₹)': bill.totalAmount
        });
      } else {
        bill.subItemDetails.forEach((subItemText, index) => {
          if (index === 0) {
            reportData.push({
              'Bill No.': bill.billNo || '', 'Date': bill.date || '', 'Customer': bill.customer?.name || '',
              'Details': detailsForExcel, 'Sub-item Qtys': subItemText, 'Amount (₹)': bill.totalAmount
            });
          } else {
            reportData.push({ 'Sub-item Qtys': subItemText }); // Merged-like rows
          }
        });
      }
    });

    const selectedOption = categories.find(c => c.id === selectedCategory);
    const categoryName = selectedOption ? selectedOption.name.replace(/\s+/g, '_') : 'All_Categories';
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `sales_report_${categoryName}_${startDate}_to_${endDate}_${timestamp}.xlsx`;

    const ws = XLSX.utils.json_to_sheet(reportData);
    ws['!cols'] = [ {wch:10}, {wch:12}, {wch:25}, {wch:40}, {wch:40}, {wch:15} ]; // Set column widths
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sales Report');
    XLSX.writeFile(wb, fileName);
  }, [filteredBills, categories, selectedCategory, startDate, endDate]);

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">💰 Total Sales Report</h1>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="ts_start" className="block text-sm font-medium text-gray-700">Start Date</label>
            <input type="date" id="ts_start" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="ts_end" className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="date" id="ts_end" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
          </div>
          <div>
            <label htmlFor="ts_category" className="block text-sm font-medium text-gray-700">Category</label>
            <select id="ts_category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md">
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
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search..." className="p-2 border border-gray-300 rounded-md"/>
            <button onClick={handleExport} disabled={filteredBills.length === 0} className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400">
                📥 Export to Excel
            </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              {['Bill No.', 'Date', 'Customer', 'Details', 'Sub-item Qtys', 'Amount (₹)'].map(h => <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>)}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="6" className="text-center py-4">Loading report...</td></tr>
            ) : filteredBills.length > 0 ? (
              filteredBills.map(bill => {
                const rowCount = Math.max(1, bill.subItemDetails.length);
                return (
                  // Using React.Fragment to group rows logically
                  <React.Fragment key={bill.id}>
                    <tr>
                      <td rowSpan={rowCount} className="px-6 py-4 align-top border-b">{bill.billNo}</td>
                      <td rowSpan={rowCount} className="px-6 py-4 align-top border-b">{bill.date}</td>
                      <td rowSpan={rowCount} className="px-6 py-4 align-top border-b">{bill.customer?.name}</td>
                      <td rowSpan={rowCount} className="px-6 py-4 align-top border-b text-sm text-gray-700 whitespace-pre-wrap">{bill.detailsText}</td>
                      <td className="px-6 py-4 text-sm">{bill.subItemDetails[0] || ''}</td>
                      <td rowSpan={rowCount} className="px-6 py-4 align-top text-right border-b font-semibold">{bill.totalAmount.toFixed(2)}</td>
                    </tr>
                    {/* Render remaining sub-item rows */}
                    {bill.subItemDetails.slice(1).map((subItemText, index) => (
                      <tr key={index}><td className="px-6 py-4 text-sm">{subItemText}</td></tr>
                    ))}
                  </React.Fragment>
                );
              })
            ) : (
              <tr><td colSpan="6" className="text-center py-4 text-gray-500">No data to display. Please load a report.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      
      <div className="text-right font-bold text-xl text-gray-800">
        Total Sales: ₹{grandTotal.toFixed(2)}
      </div>
    </div>
  );
}