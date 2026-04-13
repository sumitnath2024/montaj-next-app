// app/admin/purchase-order/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

export default function PurchaseOrderPage() {
  // State for form and lists
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [itemsForCategory, setItemsForCategory] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [grandTotal, setGrandTotal] = useState(0);

  // State for form inputs
  const [orderSupplier, setOrderSupplier] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemUOM, setItemUOM] = useState('');

  // Fetch initial dropdown data
  useEffect(() => {
    const fetchSuppliers = db.collection('suppliers').onSnapshot(snap => setSuppliers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))));
    const fetchCategories = db.collection('categories').onSnapshot(snap => setCategories(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))));
    return () => { fetchSuppliers(); fetchCategories(); };
  }, []);

  // Fetch items when a category is selected
  useEffect(() => {
    const fetchItems = async () => {
      if (!selectedCategory) {
        setItemsForCategory([]);
        return;
      }
      const catDoc = categories.find(c => c.id === selectedCategory);
      if (!catDoc) return;

      const catName = catDoc.name;
      let collectionName = '';
      if (catName === 'Books') collectionName = 'book_inventory';
      else if (catName === 'Food') collectionName = 'food_inventory';
      else if (catName === 'Merchandise') collectionName = 'merchandise_inventory';
      else if (catName === 'Non_Billable_Item') collectionName = 'nonbillable_items';
      else return;

      const itemsSnap = await db.collection(collectionName).get();
      const items = itemsSnap.docs
        .filter(doc => catName === 'Food' || catName === 'Merchandise' ? doc.data().type === 'non_derived' : true)
        .map(doc => ({ id: doc.id, ...doc.data() }));
      
      setItemsForCategory(items);
    };
    fetchItems();
  }, [selectedCategory, categories]);

  // Update UOM when an item is selected
  useEffect(() => {
    const item = itemsForCategory.find(i => i.id === selectedItemId);
    if (item) setItemUOM(item.uom || 'pcs');
  }, [selectedItemId, itemsForCategory]);
  
  // Recalculate total whenever selected items change
  useEffect(() => {
    const total = selectedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    setGrandTotal(total);
  }, [selectedItems]);

  const handleAddItem = () => {
    const item = itemsForCategory.find(i => i.id === selectedItemId);
    if (!item || !itemQty || !itemUOM) return alert('Please select an item, quantity, and UOM.');

    const discountedCost = (item.costPrice || 0) * (1 - (item.cpdiscount || 0) / 100);
    const lineTotal = discountedCost * itemQty * (1 + ((item.ccgst || 0) + (item.cigst || 0)) / 100);

    const newItem = {
      ...item,
      categoryName: categories.find(c => c.id === selectedCategory)?.name || '',
      quantity: itemQty,
      uom: itemUOM,
      costPrice: item.costPrice || 0,
      cpdiscount: item.cpdiscount || 0,
      cgst: item.ccgst || 0,
      igst: item.cigst || 0,
      lineTotal
    };
    setSelectedItems([...selectedItems, newItem]);
    // Reset inputs
    setSelectedItemId(''); setItemQty(1); setItemUOM('');
  };

  const handleUpdateItem = (index, field, value) => {
    const updatedItems = [...selectedItems];
    const item = updatedItems[index];
    item[field] = parseFloat(value) || 0;
    
    // Recalculate line total
    const discountedCost = item.costPrice * (1 - item.cpdiscount / 100);
    item.lineTotal = discountedCost * item.quantity * (1 + (item.cgst + item.igst) / 100);
    
    setSelectedItems(updatedItems);
  };
  
  const handleRemoveItem = (index) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };
  
  const handleSaveOrder = async () => {
    if (!orderSupplier || !orderDate || selectedItems.length === 0) {
      return alert('Please fill supplier, date, and add at least one item.');
    }
    const orderData = {
      orderNo: 'ORD' + Date.now().toString().slice(-6),
      supplier: orderSupplier,
      date: orderDate,
      items: selectedItems,
      grandTotal,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    await db.collection('purchase_orders').add(orderData);
    alert(`Order ${orderData.orderNo} saved!`);
    // Reset form
    setOrderSupplier(''); setSelectedItems([]);
  };

  // 2. FORMAT DATA FOR REACT-SELECT
  const supplierOptions = suppliers.map(s => ({ value: s.name, label: s.name }));
  const categoryOptions = categories.map(c => ({ value: c.id, label: c.name }));
  const itemOptions = itemsForCategory.map(i => ({ value: i.id, label: i.name }));

  return (
    <div className="container mx-auto space-y-8">
      <h1 className="text-3xl font-bold">🛒 Create Purchase Order</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 3. REPLACE SUPPLIER DROPDOWN */}
        <Select
            instanceId="supplier-select"
            options={supplierOptions}
            value={supplierOptions.find(o => o.value === orderSupplier)}
            onChange={opt => setOrderSupplier(opt ? opt.value : '')}
            isClearable
            isSearchable
            placeholder="Select Supplier"
        />
        <input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)} className="w-full p-2 border rounded"/>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Add Item</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          {/* 3. REPLACE CATEGORY AND ITEM DROPDOWNS */}
          <Select
            instanceId="category-select"
            options={categoryOptions}
            value={categoryOptions.find(o => o.value === selectedCategory)}
            onChange={opt => setSelectedCategory(opt ? opt.value : '')}
            isClearable
            isSearchable
            placeholder="Select Category"
          />
          <div className="col-span-2">
            <Select
              instanceId="item-select"
              options={itemOptions}
              value={itemOptions.find(o => o.value === selectedItemId)}
              onChange={opt => setSelectedItemId(opt ? opt.value : '')}
              isDisabled={!selectedCategory}
              isClearable
              isSearchable
              placeholder={selectedCategory ? "Select Item" : "Select Category First"}
            />
          </div>
          <input type="number" value={itemQty} onChange={e => setItemQty(e.target.value)} min="1" placeholder="Qty" className="p-2 border rounded"/>
          <select value={itemUOM} onChange={e => setItemUOM(e.target.value)} className="p-2 border rounded bg-white"><option value="">Select UOM</option><option>pcs</option><option>kg</option><option>gm</option><option>ltr</option><option>ml</option><option>box</option></select>
        </div>
        <button onClick={handleAddItem} className="mt-4 bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded">Add to Order</button>
      </div>
      
      <div className="overflow-x-auto">
        <h2 className="text-xl font-semibold mb-4">🗒️ Order Items</h2>
        <table className="w-full text-left border-collapse">
          <thead><tr className="bg-stone-100"><th className="p-2 border">#</th><th className="p-2 border">Item</th><th className="p-2 border">Qty</th><th className="p-2 border">Cost</th><th className="p-2 border">CP Disc %</th><th className="p-2 border">CGST %</th><th className="p-2 border">IGST %</th><th className="p-2 border">Total</th><th className="p-2 border">Action</th></tr></thead>
          <tbody>
            {selectedItems.map((item, index) => (
              <tr key={index}>
                <td className="p-2 border">{index + 1}</td><td className="p-2 border">{item.name}</td><td className="p-2 border">{item.quantity}</td>
                <td><input type="number" value={item.costPrice} onChange={e => handleUpdateItem(index, 'costPrice', e.target.value)} className="w-24 p-1 border rounded"/></td>
                <td><input type="number" value={item.cpdiscount} onChange={e => handleUpdateItem(index, 'cpdiscount', e.target.value)} className="w-20 p-1 border rounded"/></td>
                <td><input type="number" value={item.cgst} onChange={e => handleUpdateItem(index, 'cgst', e.target.value)} className="w-20 p-1 border rounded"/></td>
                <td><input type="number" value={item.igst} onChange={e => handleUpdateItem(index, 'igst', e.target.value)} className="w-20 p-1 border rounded"/></td>
                <td className="p-2 border">₹{item.lineTotal.toFixed(2)}</td>
                <td className="p-2 border"><button onClick={() => handleRemoveItem(index)} className="text-red-500">Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Grand Total: ₹{grandTotal.toFixed(2)}</h3>
        <button onClick={handleSaveOrder} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg">Save Order</button>
      </div>
    </div>
  );
}