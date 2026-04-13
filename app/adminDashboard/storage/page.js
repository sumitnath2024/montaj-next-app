// app/adminDashboard/storage/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

export default function StoragePage() {
  // State for stores
  const [stores, setStores] = useState([]);
  const [storeName, setStoreName] = useState('');
  const [storeDesc, setStoreDesc] = useState('');
  const [editingStoreId, setEditingStoreId] = useState(null);

  // State for racks
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [racks, setRacks] = useState([]);
  const [rackName, setRackName] = useState('');
  const [editingRackId, setEditingRackId] = useState(null);

  // Fetch stores
  useEffect(() => {
    const unsubscribe = db.collection('stores').onSnapshot(snapshot => {
      const storeData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStores(storeData);
    });
    return () => unsubscribe();
  }, []);

  // Fetch racks when a store is selected
  useEffect(() => {
    if (!selectedStoreId) {
      setRacks([]);
      return;
    }
    const unsubscribe = db.collection('stores').doc(selectedStoreId).collection('racks').onSnapshot(snapshot => {
      const rackData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRacks(rackData);
    });
    return () => unsubscribe();
  }, [selectedStoreId]);

  // --- Store Handlers ---
  const handleStoreSubmit = async (e) => {
    e.preventDefault();
    const data = { name: storeName, desc: storeDesc };
    if (editingStoreId) {
      await db.collection('stores').doc(editingStoreId).set(data, { merge: true });
    } else {
      await db.collection('stores').add(data);
    }
    setStoreName('');
    setStoreDesc('');
    setEditingStoreId(null);
  };

  const editStore = (store) => {
    setEditingStoreId(store.id);
    setStoreName(store.name);
    setStoreDesc(store.desc);
  };

  const deleteStore = async (id) => {
    if (confirm('Delete this store and all its racks?')) {
      await db.collection('stores').doc(id).delete();
    }
  };

  // --- Rack Handlers ---
  const handleRackSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStoreId) return;
    const collectionRef = db.collection('stores').doc(selectedStoreId).collection('racks');
    if (editingRackId) {
      await collectionRef.doc(editingRackId).set({ name: rackName }, { merge: true });
    } else {
      await collectionRef.add({ name: rackName });
    }
    setRackName('');
    setEditingRackId(null);
  };

  const editRack = (rack) => {
    setEditingRackId(rack.id);
    setRackName(rack.name);
  };

  const deleteRack = async (id) => {
    if (confirm('Delete this rack?')) {
      await db.collection('stores').doc(selectedStoreId).collection('racks').doc(id).delete();
    }
  };

  // FORMAT THE STORES DATA FOR REACT-SELECT
  const storeOptions = stores.map(store => ({
    value: store.id,
    label: store.name
  }));

  // --- Define reusable classes for inputs and labels ---
  const labelClass = "block text-sm font-medium text-stone-700 mb-1";
  const inputClass = "p-2 border rounded-md w-full";

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">🏬 Storage Management</h1>

      {/* --- Stores Card (UPDATED WITH LABELS) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Add / Edit Store</h2>
        <form onSubmit={handleStoreSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          
          <div>
            <label htmlFor="storeName" className={labelClass}>Store Name <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              id="storeName"
              value={storeName} 
              onChange={(e) => setStoreName(e.target.value)} 
              placeholder="Store Name" 
              className={inputClass} 
              required 
            />
          </div>
          
          <div>
            <label htmlFor="storeDesc" className={labelClass}>Description</label>
            <input 
              type="text" 
              id="storeDesc"
              value={storeDesc} 
              onChange={(e) => setStoreDesc(e.target.value)} 
              placeholder="Description" 
              className={inputClass} 
            />
          </div>

          <button type="submit" className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md h-10">
            {editingStoreId ? 'Update Store' : 'Save Store'}
          </button>
        </form>

        <table className="w-full mt-6 text-left border-collapse">
          <thead><tr className="bg-stone-100"><th className="p-2 border">Name</th><th className="p-2 border">Description</th><th className="p-2 border">Actions</th></tr></thead>
          <tbody>
            {stores.map(store => (
              <tr key={store.id} className="hover:bg-stone-50">
                <td className="p-2 border">{store.name}</td>
                <td className="p-2 border">{store.desc}</td>
                <td className="p-2 border space-x-2">
                  <button onClick={() => editStore(store)} className="text-blue-500 hover:text-blue-700 hover:underline cursor-pointer">Edit</button>
                  <button onClick={() => deleteStore(store.id)} className="text-red-500 hover:text-red-700 hover:underline cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- Racks Card (UPDATED WITH LABELS) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Manage Racks for a Store</h2>
        
        <Select
            instanceId="store-select"
            options={storeOptions}
            isClearable
            isSearchable
            placeholder="-- Select a Store --"
            className="w-full mb-4"
            classNamePrefix="react-select"
            value={storeOptions.find(option => option.value === selectedStoreId)}
            onChange={(selectedOption) => {
                setSelectedStoreId(selectedOption ? selectedOption.value : '');
            }}
        />

        {selectedStoreId && (
          <div>
            <form onSubmit={handleRackSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-4">
              
              <div className="md:col-span-2">
                <label htmlFor="rackName" className={labelClass}>Rack Name <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  id="rackName"
                  value={rackName} 
                  onChange={(e) => setRackName(e.target.value)} 
                  placeholder="Rack Name" 
                  className={inputClass} 
                  required 
                />
              </div>

              <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md h-10">
                {editingRackId ? 'Update Rack' : 'Save Rack'}
              </button>
            </form>

            <ul className="list-group">
              {racks.map(rack => (
                <li key={rack.id} className="list-group-item flex justify-between items-center p-2 border-b hover:bg-stone-50">
                  <span>{rack.name}</span>
                  <div className="space-x-2">
                    <button onClick={() => editRack(rack)} className="text-blue-500 hover:text-blue-700 hover:underline text-sm cursor-pointer">Edit</button>
                    <button onClick={() => deleteRack(rack.id)} className="text-red-500 hover:text-red-700 hover:underline text-sm cursor-pointer">Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}