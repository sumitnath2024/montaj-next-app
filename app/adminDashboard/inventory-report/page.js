// app/admin/inventory-report/page.js
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { db } from '../../../firebase/config';
import * as XLSX from 'xlsx'; // For Excel export

// Define table schemas for different categories
const TABLE_SCHEMAS = {
  Books: [
    { label: 'Image',   key: 'coverUrl', type: 'image' },
    { label: 'Name',    key: 'name' },
    { label: 'Author',  key: 'author' },
    { label: 'Publisher', key: 'publisher' },
    { label: 'Min Qty', key: 'minQty' },
    { label: 'Qty',     key: 'quantity' },
    { label: 'UOM',     key: 'uom' }
  ],
  Food: [
    { label: 'Name',    key: 'name' },
    { label: 'Subcategory', key: 'subcategory', type: 'subcategory' },
    { label: 'Min Qty', key: 'minQty' },
    { label: 'Qty',     key: 'quantity' },
    { label: 'UOM',     key: 'uom' },
    { label: 'Expiry',  key: 'expiry' }
  ],
  Merchandise: [
    { label: 'Name',    key: 'name' },
    { label: 'Subcategory', key: 'subcategory', type: 'subcategory' },
    { label: 'Min Qty', key: 'minQty' },
    { label: 'Qty',     key: 'quantity' },
    { label: 'UOM',     key: 'uom' }
  ],
  Non_Billable_Item: [
    { label: 'Name',    key: 'name' },
    { label: 'Min Qty', key: 'minQty' },
    { label: 'Qty',     key: 'quantity' },
    { label: 'UOM',     key: 'uom' },
    { label: 'Remarks', key: 'remarks' }
  ]
};

// Main page component
export default function InventoryReportPage() {
  // State management
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [inventory, setInventory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [subcatCache, setSubcatCache] = useState({});

  // Fetch categories from Firestore on component mount
  useEffect(() => {
    const unsub = db.collection('categories').orderBy('name').onSnapshot(snap => {
      setCategories(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub(); // Unsubscribe on cleanup
  }, []);

  // Fetch inventory items when a category is selected
  useEffect(() => {
    const fetchInventory = async () => {
      if (!selectedCategory) {
        setInventory([]);
        return;
      }
      setLoading(true);
      const catDoc = categories.find(c => c.id === selectedCategory);
      if (!catDoc) {
        setLoading(false);
        return;
      }
      
      const collectionMap = {
        'Books': 'book_inventory', 'Food': 'food_inventory',
        'Merchandise': 'merchandise_inventory', 'Non_Billable_Item': 'nonbillable_items'
      };
      const collectionName = collectionMap[catDoc.name];

      if (collectionName) {
        const snap = await db.collection(collectionName).orderBy('name').get();
        let items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // Fetch subcategory names if needed
        const schema = TABLE_SCHEMAS[catDoc.name];
        if (schema.some(col => col.type === 'subcategory')) {
          items = await Promise.all(items.map(async item => {
            const subcatName = await getSubcategoryName(catDoc.id, item.subcategory);
            return { ...item, subcategoryName: subcatName };
          }));
        }
        setInventory(items);
      }
      setLoading(false);
    };

    fetchInventory();
  }, [selectedCategory, categories]);

  // Memoized function to get subcategory name with caching
  const getSubcategoryName = useCallback(async (catId, subcatId) => {
    if (!catId || !subcatId) return '';
    const cacheKey = `${catId}-${subcatId}`;
    if (subcatCache[cacheKey]) return subcatCache[cacheKey];

    try {
      const doc = await db.collection('categories').doc(catId).collection('subcategories').doc(subcatId).get();
      const name = doc.exists ? doc.data().name : 'N/A';
      setSubcatCache(prev => ({ ...prev, [cacheKey]: name }));
      return name;
    } catch (error) {
      console.error("Failed to fetch subcategory name:", error);
      return 'Error';
    }
  }, [subcatCache]);
  
  // Filter inventory based on search query
  const filteredInventory = useMemo(() => {
    return inventory.filter(item => 
      item.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [inventory, searchQuery]);

  // Determine row color based on stock levels
  const getRowClass = (item) => {
    const { quantity = 0, minQty = 0 } = item;
    if (minQty > 0) {
      if (quantity <= minQty) return 'bg-red-100 hover:bg-red-200';
      if (quantity <= minQty * 1.1) return 'bg-yellow-100 hover:bg-yellow-200';
    }
    return 'bg-green-100 hover:bg-green-200';
  };

  // Handle Excel export
  const handleExport = () => {
    const catDoc = categories.find(c => c.id === selectedCategory);
    const categoryName = catDoc ? catDoc.name : 'All';
    const schema = TABLE_SCHEMAS[categoryName] || [];

    // Create header row
    const headers = schema.map(col => col.label);
    
    // Create data rows
    const data = filteredInventory.map(item => {
      return schema.map(col => {
        if (col.type === 'subcategory') return item.subcategoryName || item[col.key];
        return item[col.key] || '';
      });
    });

    const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory Report');

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    XLSX.writeFile(wb, `inventory_report_${categoryName}_${timestamp}.xlsx`);
  };

  const currentSchema = TABLE_SCHEMAS[categories.find(c => c.id === selectedCategory)?.name] || [];

  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">📊 Inventory Report</h1>

      {/* Controls: Category, Search, and Export */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ir_category" className="block text-sm font-medium text-gray-700">Category</label>
            <select id="ir_category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500">
              <option value="">Select a category...</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ir_search" className="block text-sm font-medium text-gray-700">Search by Name</label>
            <input type="text" id="ir_search" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search items..." className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm"/>
          </div>
          <div className="self-end">
            <button onClick={handleExport} disabled={!selectedCategory || filteredInventory.length === 0} className="w-full font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed">
              📥 Export to Excel
            </button>
          </div>
        </div>
      </div>
      
      {/* Inventory Table */}
      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              {currentSchema.map(col => <th key={col.key} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{col.label}</th>)}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={currentSchema.length} className="text-center py-4">Loading...</td></tr>
            ) : filteredInventory.length > 0 ? (
              filteredInventory.map(item => (
                <tr key={item.id} className={getRowClass(item)}>
                  {currentSchema.map(col => (
                    <td key={col.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {col.type === 'image' ? (
                        <img src={item[col.key] || 'https://placehold.co/50x50?text=N/A'} alt={item.name} className="h-12 w-12 object-cover rounded"/>
                      ) : col.type === 'subcategory' ? (
                        item.subcategoryName || '...'
                      ) : (
                        item[col.key]
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr><td colSpan={currentSchema.length} className="text-center py-4 text-gray-500">
                {selectedCategory ? 'No items found in this category.' : 'Please select a category to view the report.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}