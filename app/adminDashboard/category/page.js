// app/adminDashboard/category/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

// --- MAIN CATEGORY MANAGEMENT COMPONENT ---
export default function CategoryPage() {
  // State for main categories
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDesc, setCategoryDesc] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  // State for sub-categories
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [subcategories, setSubcategories] = useState([]);
  const [subcategoryName, setSubcategoryName] = useState('');
  const [editingSubcategoryId, setEditingSubcategoryId] = useState(null);

  // Fetch all main categories on component load
  useEffect(() => {
    const unsubscribe = db.collection('categories').onSnapshot(snapshot => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCategories(cats);
    });
    return () => unsubscribe();
  }, []);

  // Fetch sub-categories whenever a main category is selected
  useEffect(() => {
    if (!selectedCategoryId) {
      setSubcategories([]);
      return;
    }
    const unsubscribe = db.collection('categories').doc(selectedCategoryId).collection('subcategories').onSnapshot(snapshot => {
      const subs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSubcategories(subs);
    });
    return () => unsubscribe();
  }, [selectedCategoryId]);

  // --- Main Category Handlers ---
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    const data = { name: categoryName, desc: categoryDesc };
    if (editingCategoryId) {
      await db.collection('categories').doc(editingCategoryId).set(data, { merge: true });
    } else {
      await db.collection('categories').add(data);
    }
    setCategoryName('');
    setCategoryDesc('');
    setEditingCategoryId(null);
  };

  const editCategory = (cat) => {
    setEditingCategoryId(cat.id);
    setCategoryName(cat.name);
    setCategoryDesc(cat.desc);
  };

  const deleteCategory = async (id) => {
    if (confirm('Delete this category and ALL its sub-categories?')) {
      await db.collection('categories').doc(id).delete();
    }
  };
  
  // --- Sub-Category Handlers ---
  const handleSubcategorySubmit = async (e) => {
    e.preventDefault();
    if (!selectedCategoryId) return;
    const collectionRef = db.collection('categories').doc(selectedCategoryId).collection('subcategories');
    if (editingSubcategoryId) {
      await collectionRef.doc(editingSubcategoryId).set({ name: subcategoryName }, { merge: true });
    } else {
      await collectionRef.add({ name: subcategoryName });
    }
    setSubcategoryName('');
    setEditingSubcategoryId(null);
  };

  const editSubcategory = (sub) => {
    setEditingSubcategoryId(sub.id);
    setSubcategoryName(sub.name);
  };

  const deleteSubcategory = async (id) => {
    if (confirm('Delete this sub-category?')) {
      await db.collection('categories').doc(selectedCategoryId).collection('subcategories').doc(id).delete();
    }
  };

  // 2. FORMAT THE DATA FOR REACT-SELECT
  // The library needs an array of objects with 'value' and 'label' keys.
  const categoryOptions = categories.map(cat => ({
    value: cat.id,
    label: cat.name
  }));

  // --- Define reusable classes for inputs and labels ---
  const labelClass = "block text-sm font-medium text-stone-700 mb-1";
  const inputClass = "p-2 border rounded-md w-full";

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">Manage Categories & Sub-Categories</h1>

      {/* --- Main Category Card (UPDATED WITH LABELS) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Add/Edit Main Category</h2>
        <form onSubmit={handleCategorySubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div>
            <label htmlFor="categoryName" className={labelClass}>Category Name <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              id="categoryName" 
              value={categoryName} 
              onChange={(e) => setCategoryName(e.target.value)} 
              placeholder="Category Name" 
              className={inputClass} 
              required 
            />
          </div>
          
          <div>
            <label htmlFor="categoryDesc" className={labelClass}>Description</label>
            <input 
              type="text" 
              id="categoryDesc"
              value={categoryDesc} 
              onChange={(e) => setCategoryDesc(e.target.value)} 
              placeholder="Description" 
              className={inputClass} 
            />
          </div>

          <div className="md:self-end">
            <button 
              type="submit" 
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md transition-colors w-full md:w-auto"
            >
              {editingCategoryId ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
        
        <table className="w-full mt-6 text-left border-collapse">
          <thead>
            <tr className="bg-stone-100">
              <th className="p-2 border">Name</th><th className="p-2 border">Description</th><th className="p-2 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => (
              <tr key={cat.id} className="hover:bg-stone-50">
                <td className="p-2 border">{cat.name}</td>
                <td className="p-2 border">{cat.desc}</td>
                <td className="p-2 border space-x-2">
                  <button onClick={() => editCategory(cat)} className="text-blue-500 hover:text-blue-700 hover:underline cursor-pointer">Edit</button>
                  <button onClick={() => deleteCategory(cat.id)} className="text-red-500 hover:text-red-700 hover:underline cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- Sub-Category Card (UPDATED WITH LABELS) --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Manage Sub-Categories</h2>
        
        {/* 3. REPLACE THE OLD <select> WITH THE <Select> COMPONENT */}
        <Select
            instanceId="category-select"
            options={categoryOptions}
            isClearable
            isSearchable
            placeholder="-- Select a Category to Manage Sub-Categories --"
            className="w-full mb-4"
            classNamePrefix="react-select"
            value={categoryOptions.find(option => option.value === selectedCategoryId)}
            onChange={(selectedOption) => {
                // The handler now receives an object or null
                setSelectedCategoryId(selectedOption ? selectedOption.value : '');
            }}
        />

        {selectedCategoryId && (
          <div>
            <form onSubmit={handleSubcategorySubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              
              <div className="md:col-span-2">
                <label htmlFor="subcategoryName" className={labelClass}>Sub-Category Name <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  id="subcategoryName"
                  value={subcategoryName} 
                  onChange={(e) => setSubcategoryName(e.target.value)} 
                  placeholder="Sub-Category Name" 
                  className={inputClass} 
                  required 
                />
              </div>

              <div className="md:self-end">
                <button 
                  type="submit" 
                  className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md w-full md:w-auto"
                >
                  {editingSubcategoryId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>

            <ul className="list-group">
              {subcategories.map(sub => (
                <li key={sub.id} className="list-group-item flex justify-between items-center p-2 border-b">
                  <span>{sub.name}</span>
                  <div className="space-x-2">
                    <button onClick={() => editSubcategory(sub)} className="text-blue-500 hover:text-blue-700 hover:underline text-sm cursor-pointer">Edit</button>
                    <button onClick={() => deleteSubcategory(sub.id)} className="text-red-500 hover:text-red-700 hover:underline text-sm cursor-pointer">Delete</button>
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