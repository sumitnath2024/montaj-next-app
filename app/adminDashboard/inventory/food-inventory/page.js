// app/admin/food-inventory/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../../firebase/config';
import firebase from 'firebase/compat/app';
import { useModal } from '../../../context/ModalContext';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

const INITIAL_STATE = {
  name: '', subcategory: '', store: '', rack: '', costPrice: 0, sellPrice: 0,
  cgst: 0, igst: 0, discount: 0, cpdiscount: 0, minQty: 0, quantity: 0, uom: '',
  type: 'non_derived', subItems: []
};

export default function FoodInventoryPage() {
  const { openModal } = useModal();
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [subcategories, setSubcategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [racks, setRacks] = useState([]);
  
  const [subItemCategory, setSubItemCategory] = useState({ value: 'Food', label: 'Food' });
  const [subItemSources, setSubItemSources] = useState([]);
  const [selectedSubItemId, setSelectedSubItemId] = useState(null);
  const [subItemQty, setSubItemQty] = useState('');

  // Fetch all necessary data
  useEffect(() => {
    const unsubInventory = db.collection('food_inventory').onSnapshot(snap => setInventory(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))));
    const unsubStores = db.collection('stores').onSnapshot(snap => setStores(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    
    let unsubSubcats = () => {};
    const fetchSubcats = async () => {
      const catSnap = await db.collection('categories').where('name', '==', 'Food').limit(1).get();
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
  useEffect(() => { const fetchSources = async () => { let items = []; if (subItemCategory.value === 'Food') { const snap = await db.collection('food_inventory').where('type', '==', 'non_derived').get(); items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })); } else { const snap = await db.collection('nonbillable_items').get(); items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })); } setSubItemSources(items); }; fetchSources(); }, [subItemCategory]);
  useEffect(() => { const filtered = inventory.filter(item => item.name?.toLowerCase().includes(searchTerm.toLowerCase())); setFilteredInventory(filtered); }, [searchTerm, inventory]);

  // Handler functions (updated where necessary for react-select)
  const handleInputChange = e => setFormData({ ...formData, [e.target.id]: e.target.value });
  const handleAddSubItem = () => {
    const item = subItemSources.find(i => i.id === selectedSubItemId.value);
    if (!item || !subItemQty) return alert('Please select a valid item and quantity.');
    setFormData({ ...formData, subItems: [...formData.subItems, { category: subItemCategory.value, itemId: item.id, itemName: item.name, qty: parseFloat(subItemQty), uom: item.uom }] });
    setSelectedSubItemId(null); setSubItemQty('');
  };
  const handleRemoveSubItem = (index) => setFormData({ ...formData, subItems: formData.subItems.filter((_, i) => i !== index) });
  const handleFormSubmit = async (e) => { e.preventDefault(); const id = editingId || db.collection('food_inventory').doc().id; await db.collection('food_inventory').doc(id).set({ ...formData, createdAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }); setFormData(INITIAL_STATE); setEditingId(null); alert('Item saved!'); };
  const handleEdit = (item) => { setEditingId(item.id); setFormData({ ...INITIAL_STATE, ...item }); window.scrollTo(0, 0); };
  const handleDelete = async (id) => { if (confirm('Delete item?')) await db.collection('food_inventory').doc(id).delete(); };

  const getSubcategoryName = (id) => subcategories.find(s => s.id === id)?.name || id;
  const getStoreName = (id) => stores.find(s => s.id === id)?.name || id;

  // 2. FORMAT DATA FOR REACT-SELECT
  const subcategoryOptions = subcategories.map(s => ({ value: s.id, label: s.name }));
  const storeOptions = stores.map(s => ({ value: s.id, label: s.name }));
  const rackOptions = racks.map(r => ({ value: r.id, label: r.name }));
  const subItemSourceOptions = subItemSources.map(src => ({ value: src.id, label: src.name }));
  const subItemCategoryOptions = [ { value: 'Food', label: 'Food' }, { value: 'NonBillable', label: 'Non-Billable' }];

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">🍛 Food Inventory Management</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">{editingId ? 'Edit Food Item' : 'Add New Food Item'}</h2>
        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="col-span-full"><label>Food Type</label><select id="type" value={formData.type} onChange={handleInputChange} className="w-full p-2 border rounded bg-white"><option value="non_derived">Non-Derived (Stock Item)</option><option value="derived">Derived (Recipe Item)</option></select></div>
          <div className="col-span-full md:col-span-3 lg:col-span-3"><label>Food Name</label><input id="name" value={formData.name} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div>
          
          {/* 3. REPLACE DROPDOWNS WITH REACT-SELECT */}
          <div className="col-span-full md:col-span-3 lg:col-span-3"><label>Sub-Category</label><Select instanceId="subcat-select" options={subcategoryOptions} value={subcategoryOptions.find(o => o.value === formData.subcategory)} onChange={opt => setFormData({...formData, subcategory: opt ? opt.value : ''})} isClearable isSearchable placeholder="Select..."/></div>
          <div className="col-span-full md:col-span-3"><label>Store</label><Select instanceId="store-select" options={storeOptions} value={storeOptions.find(o => o.value === formData.store)} onChange={opt => setFormData({...formData, store: opt ? opt.value : '', rack: ''})} isClearable isSearchable placeholder="Select..."/></div>
          <div className="col-span-full md:col-span-3"><label>Rack</label><Select instanceId="rack-select" options={rackOptions} value={rackOptions.find(o => o.value === formData.rack)} onChange={opt => setFormData({...formData, rack: opt ? opt.value : ''})} isDisabled={!formData.store} isClearable isSearchable placeholder={formData.store ? "Select..." : "Select Store First"}/></div>
          
          {formData.type === 'non_derived' && <><div className="col-span-2 md:col-span-1"><label>Cost Price</label><input id="costPrice" type="number" step="0.01" value={formData.costPrice} onChange={handleInputChange} className="w-full p-2 border rounded"/></div><div className="col-span-2 md:col-span-1"><label>CP Disc %</label><input id="cpdiscount" type="number" step="0.01" value={formData.cpdiscount} onChange={handleInputChange} className="w-full p-2 border rounded"/></div></>}
          <div className="col-span-2 md:col-span-1"><label>Sell Price</label><input id="sellPrice" type="number" step="0.01" value={formData.sellPrice} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div>
          <div className="col-span-2 md:col-span-1"><label>SP Disc %</label><input id="discount" type="number" step="0.01" value={formData.discount} onChange={handleInputChange} className="w-full p-2 border rounded"/></div>
          <div className="col-span-2 md:col-span-1"><label>CGST %</label><input id="cgst" type="number" step="0.01" value={formData.cgst} onChange={handleInputChange} className="w-full p-2 border rounded"/></div>
          <div className="col-span-2 md:col-span-1"><label>IGST %</label><input id="igst" type="number" step="0.01" value={formData.igst} onChange={handleInputChange} className="w-full p-2 border rounded"/></div>
          
          {formData.type === 'non_derived' && <><div className="col-span-2 md:col-span-1"><label>Quantity</label><input id="quantity" type="number" value={formData.quantity} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div><div className="col-span-2 md:col-span-1"><label>Min. Qty</label><input id="minQty" type="number" value={formData.minQty} onChange={handleInputChange} required className="w-full p-2 border rounded"/></div></>}
          <div className="col-span-2 md:col-span-1"><label>UOM</label><select id="uom" value={formData.uom} onChange={handleInputChange} className="w-full p-2 border rounded bg-white" required><option value="">Select...</option><option>pcs</option><option>kg</option><option>gm</option><option>ltr</option><option>ml</option><option>box</option><option>packet</option><option>cup</option><option>plate</option><option>bottles</option></select></div>

          {formData.type === 'derived' && (
            <div className="col-span-full p-4 border rounded-lg bg-stone-50">
              <h3 className="font-semibold mb-2">Recipe Items</h3>
              <div className="mb-4">
                {formData.subItems.map((item, index) => (<div key={index} className="flex items-center gap-2 text-sm p-1 bg-stone-200 rounded mb-1"><span className="font-medium">{item.itemName} - {item.qty} {item.uom}</span><button type="button" onClick={() => handleRemoveSubItem(index)} className="ml-auto text-red-500 text-xs font-bold">REMOVE</button></div>))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
                <Select instanceId="subitem-cat-select" options={subItemCategoryOptions} value={subItemCategory} onChange={setSubItemCategory} />
                <div className="col-span-2"><Select instanceId="subitem-src-select" options={subItemSourceOptions} value={selectedSubItemId} onChange={setSelectedSubItemId} isClearable isSearchable placeholder="Select Item..."/></div>
                <input type="number" step="0.01" value={subItemQty} onChange={e => setSubItemQty(e.target.value)} placeholder="Qty" className="p-2 border rounded"/>
                <button type="button" onClick={handleAddSubItem} className="bg-gray-200 hover:bg-gray-300 text-sm py-2 px-4 rounded-md">Add Item</button>
              </div>
            </div>
          )}

          <div className="col-span-full text-right"><button type="submit" className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-md">{editingId ? 'Update Item' : 'Save Item'}</button></div>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="🔍 Search items..." className="w-full p-2 border rounded-md mb-4"/>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead><tr className="bg-stone-100"><th className="p-2 border">Name</th><th className="p-2 border">Sub-Category</th><th className="p-2 border">Store</th><th className="p-2 border">Qty</th><th className="p-2 border">Price</th><th className="p-2 border">Actions</th></tr></thead>
            <tbody>
              {filteredInventory.map(item => (
                <tr key={item.id} className="hover:bg-stone-50">
                  <td className="p-2 border">{item.name}</td>
                  <td className="p-2 border">{getSubcategoryName(item.subcategory)}</td>
                  <td className="p-2 border">{getStoreName(item.store)}</td>
                  <td className="p-2 border">{item.type === 'derived' ? '-' : item.quantity}</td>
                  <td className="p-2 border">₹{item.sellPrice}</td>
                  <td className="p-2 border space-x-2 whitespace-nowrap">
                    {item.type === 'derived' && <button onClick={() => openModal('viewSubItems', { subItems: item.subItems, itemName: item.name })} className="text-cyan-500 hover:text-cyan-700 text-sm font-semibold hover:underline cursor-pointer">View</button>}
                    <button onClick={() => handleEdit(item)} className="text-blue-500 hover:text-blue-700 font-semibold hover:underline cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(item.id)} className="text-red-500 hover:text-red-700 font-semibold hover:underline cursor-pointer">Delete</button>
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