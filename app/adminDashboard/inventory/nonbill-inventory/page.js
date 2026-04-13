// app/admin/nonbill-inventory/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../../firebase/config';
import firebase from 'firebase/compat/app';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

const INITIAL_STATE = {
  name: '', subcategory: '', store: '', rack: '', costPrice: 0,
  cpdiscount: 0, quantity: 0, minQty: 0, uom: ''
};

export default function NonBillableInventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [subcategories, setSubcategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [racks, setRacks] = useState([]);

  // Fetch all necessary data
  useEffect(() => {
    const unsubInventory = db.collection('nonbillable_items').onSnapshot(snap => setInventory(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))));
    const unsubStores = db.collection('stores').onSnapshot(snap => setStores(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    
    let unsubSubcats = () => {};
    const fetchSubcats = async () => {
      const catSnap = await db.collection('categories').where('name', '==', 'Non_Billable_Item').limit(1).get();
      if (!catSnap.empty) {
        unsubSubcats = db.collection('categories').doc(catSnap.docs[0].id).collection('subcategories').onSnapshot(subSnap => {
          setSubcategories(subSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        });
      }
    };

    fetchSubcats();
    return () => { unsubInventory(); unsubStores(); unsubSubcats(); };
  }, []);

  useEffect(() => { setRacks([]); if (formData.store) { const unsub = db.collection('stores').doc(formData.store).collection('racks').onSnapshot(snap => setRacks(snap.docs.map(d => ({ id: d.id, ...d.data() })))); return () => unsub(); }}, [formData.store]);
  useEffect(() => { const filtered = inventory.filter(item => item.name?.toLowerCase().includes(searchTerm.toLowerCase())); setFilteredInventory(filtered); }, [searchTerm, inventory]);

  const handleInputChange = e => setFormData({ ...formData, [e.target.id]: e.target.value });
  const handleFormSubmit = async (e) => { e.preventDefault(); const id = editingId || db.collection('nonbillable_items').doc().id; await db.collection('nonbillable_items').doc(id).set({ ...formData, createdAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }); setFormData(INITIAL_STATE); setEditingId(null); alert('Item saved!'); };
  const handleEdit = (item) => { setEditingId(item.id); setFormData({ ...INITIAL_STATE, ...item }); window.scrollTo(0, 0); };
  const handleDelete = async (id) => { if (confirm('Delete this item?')) await db.collection('nonbillable_items').doc(id).delete(); };

  const getSubcategoryName = (id) => subcategories.find(s => s.id === id)?.name || id;
  const getStoreName = (id) => stores.find(s => s.id === id)?.name || id;

  // 2. FORMAT DATA FOR REACT-SELECT
  const subcategoryOptions = subcategories.map(s => ({ value: s.id, label: s.name }));
  const storeOptions = stores.map(s => ({ value: s.id, label: s.name }));
  const rackOptions = racks.map(r => ({ value: r.id, label: r.name }));

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">📦 Non-Billable Items Management</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">{editingId ? 'Edit Item' : 'Add New Item'}</h2>
        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="col-span-full md:col-span-2"><label>Item Name</label><input id="name" value={formData.name} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div>
          
          {/* 3. REPLACE DROPDOWNS WITH REACT-SELECT */}
          <div className="col-span-full md:col-span-2"><label>Sub-Category</label>
            <Select
              instanceId="subcategory-select"
              options={subcategoryOptions}
              value={subcategoryOptions.find(o => o.value === formData.subcategory)}
              onChange={opt => setFormData({...formData, subcategory: opt ? opt.value : ''})}
              isClearable
              isSearchable
              placeholder="Select..."
            />
          </div>
          <div className="col-span-full md:col-span-2"><label>Store</label>
            <Select
              instanceId="store-select"
              options={storeOptions}
              value={storeOptions.find(o => o.value === formData.store)}
              onChange={opt => setFormData({...formData, store: opt ? opt.value : '', rack: ''})}
              isClearable
              isSearchable
              placeholder="Select..."
            />
          </div>
          <div className="col-span-full md:col-span-2"><label>Rack</label>
            <Select
              instanceId="rack-select"
              options={rackOptions}
              value={rackOptions.find(o => o.value === formData.rack)}
              onChange={opt => setFormData({...formData, rack: opt ? opt.value : ''})}
              isDisabled={!formData.store}
              isClearable
              isSearchable
              placeholder={formData.store ? "Select..." : "Select Store First"}
            />
          </div>
          
          <div><label>Cost Price</label><input id="costPrice" type="number" step="0.01" value={formData.costPrice} onChange={handleInputChange} className="w-full p-2 border rounded"/></div>
          <div><label>CP Disc %</label><input id="cpdiscount" type="number" step="0.01" value={formData.cpdiscount} onChange={handleInputChange} className="w-full p-2 border rounded"/></div>
          <div><label>Quantity</label><input id="quantity" type="number" value={formData.quantity} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div>
          <div><label>Min. Qty</label><input id="minQty" type="number" value={formData.minQty} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div>
          <div className="col-span-full md:col-span-2"><label>UOM</label><select id="uom" value={formData.uom} onChange={handleInputChange} className="w-full p-2 border rounded bg-white" required><option value="">Select...</option><option>pcs</option><option>cup</option><option>kg</option><option>gm</option><option>ltr</option><option>ml</option><option>box</option><option>packet</option><option>plate</option><option>roll</option><option>meter</option><option>set</option><option>bottles</option></select></div>

          <div className="col-span-full text-right"><button type="submit" className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-md">{editingId ? 'Update Item' : 'Save Item'}</button></div>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="🔍 Search items..." className="w-full p-2 border rounded-md mb-4"/>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead><tr className="bg-stone-100"><th className="p-2 border">Name</th><th className="p-2 border">Sub-Category</th><th className="p-2 border">Store</th><th className="p-2 border">Qty</th><th className="p-2 border">UOM</th><th className="p-2 border">Actions</th></tr></thead>
            <tbody>
              {filteredInventory.map(item => (
                <tr key={item.id} className="hover:bg-stone-50">
                  <td className="p-2 border">{item.name}</td>
                  <td className="p-2 border">{getSubcategoryName(item.subcategory)}</td>
                  <td className="p-2 border">{getStoreName(item.store)}</td>
                  <td className="p-2 border">{item.quantity}</td>
                  <td className="p-2 border">{item.uom}</td>
                  <td className="p-2 border space-x-2 whitespace-nowrap">
                    <button onClick={() => handleEdit(item)} className="text-blue-500 font-semibold hover:underline cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(item.id)} className="text-red-500 font-semibold hover:underline cursor-pointer">Delete</button>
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