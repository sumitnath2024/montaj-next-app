// app/admin/scrap-material/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

// A reusable form component for both Issue and Scrap functionality
const AdjustmentForm = ({ type }) => {
  const [categories, setCategories] = useState([]);
  const [itemsForCategory, setItemsForCategory] = useState([]);
  
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState('');

  // Fetch categories
  useEffect(() => {
    const unsub = db.collection('categories').orderBy('name').onSnapshot(snap => {
      setCategories(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  // Fetch items when category changes
  useEffect(() => {
    const fetchItems = async () => {
      if (!selectedCategory) { setItemsForCategory([]); return; }
      const catDoc = categories.find(c => c.id === selectedCategory);
      if (!catDoc) return;
      
      const catName = catDoc.name;
      const collectionName = {
        'Books': 'book_inventory', 'Food': 'food_inventory',
        'Merchandise': 'merchandise_inventory', 'Non_Billable_Item': 'nonbillable_items'
      }[catName];

      if (collectionName) {
        const itemsSnap = await db.collection(collectionName).orderBy('name').get();
        const items = itemsSnap.docs
          .filter(doc => ['Food', 'Merchandise'].includes(catName) ? doc.data().type === 'non_derived' : true)
          .map(doc => ({ id: doc.id, ...doc.data(), collection: collectionName }));
        setItemsForCategory(items);
      }
    };
    fetchItems();
  }, [selectedCategory, categories]);

  const handleSave = async () => {
    if (!selectedItem || !quantity || quantity <= 0) {
      return setFeedback('Please select an item and a valid quantity.');
    }
    if (quantity > selectedItem.quantity) {
      return setFeedback(`Cannot ${type} more than available stock (${selectedItem.quantity}).`);
    }

    const logCollection = type === 'issue' ? 'direct_issue_material' : 'scrap_material';
    const logData = {
      categoryId: selectedCategory,
      itemId: selectedItem.id,
      itemName: selectedItem.name,
      quantityIssued: type === 'issue' ? parseInt(quantity) : undefined,
      quantityScrapped: type === 'scrap' ? parseInt(quantity) : undefined,
      note,
      uom: selectedItem.uom,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      await db.collection(logCollection).add(logData);
      await db.collection(selectedItem.collection).doc(selectedItem.id).update({
        quantity: firebase.firestore.FieldValue.increment(-parseInt(quantity))
      });
      setFeedback(`Successfully recorded ${type} of ${quantity} x ${selectedItem.name}.`);
      // Reset form
      setSelectedCategory(''); setSelectedItem(null); setQuantity(''); setNote('');
    } catch (error) {
      console.error(`Error saving ${type}:`, error);
      setFeedback(`Error: Could not save ${type}.`);
    }
  };

  // 2. FORMAT DATA FOR REACT-SELECT
  const categoryOptions = categories.map(c => ({ value: c.id, label: c.name }));
  const itemOptions = itemsForCategory.map(i => ({ value: i.id, label: `${i.name} (Stock: ${i.quantity})` }));

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4 border-b pb-2">{type === 'issue' ? '📦 Record Direct Issue' : '🗑️ Record Scrap'}</h2>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        {/* 3. REPLACE DROPDOWNS WITH REACT-SELECT */}
        <div className="md:col-span-2">
            <label>Category</label>
            <Select
                instanceId={`category-select-${type}`}
                options={categoryOptions}
                value={categoryOptions.find(o => o.value === selectedCategory)}
                onChange={option => {
                    setSelectedCategory(option ? option.value : '');
                    setSelectedItem(null); // Reset item when category changes
                }}
                isClearable
                isSearchable
                placeholder="Select..."
            />
        </div>
        <div className="md:col-span-2">
            <label>Item</label>
            <Select
                instanceId={`item-select-${type}`}
                options={itemOptions}
                value={itemOptions.find(o => o.value === selectedItem?.id)}
                onChange={option => {
                    const item = itemsForCategory.find(i => i.id === option?.value) || null;
                    setSelectedItem(item);
                }}
                isDisabled={!selectedCategory}
                isClearable
                isSearchable
                placeholder={selectedCategory ? "Select..." : "Select Category First"}
            />
        </div>
        <div><label>Quantity to {type}</label><input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} min="1" className="w-full p-2 border rounded"/></div>
        <div><label>UOM</label><p className="p-2 font-semibold">{selectedItem?.uom || '-'}</p></div>
        <div className="md:col-span-2"><label>Note</label><textarea value={note} onChange={e => setNote(e.target.value)} rows="2" className="w-full p-2 border rounded"></textarea></div>
      </div>
      <div className="text-right mt-4">
        <button onClick={handleSave} className={`font-bold py-2 px-6 rounded text-white ${type === 'issue' ? 'bg-blue-500 hover:bg-blue-600' : 'bg-red-500 hover:bg-red-600'}`}>
          Save {type.charAt(0).toUpperCase() + type.slice(1)}
        </button>
      </div>
      {feedback && <p className={`mt-4 text-sm ${feedback.startsWith('Error') ? 'text-red-700' : 'text-green-700'}`}>{feedback}</p>}
    </div>
  );
};

export default function ScrapMaterialPage() {
  return (
    <div className="container mx-auto space-y-8">
      <AdjustmentForm type="issue" />
      <AdjustmentForm type="scrap" />
    </div>
  );
}