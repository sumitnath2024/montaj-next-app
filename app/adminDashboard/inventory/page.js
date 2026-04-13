// app/admin/inventory/page.js
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '../../../firebase/config';

export default function InventoryPage() {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const router = useRouter();

  // Fetch all main categories on component load
  useEffect(() => {
    const fetchCategories = async () => {
      const snapshot = await db.collection('categories').get();
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCategories(cats);
    };
    fetchCategories();
  }, []);

  // Handle navigation when a category is selected
  const handleSelectionChange = (categoryName) => {
    if (!categoryName) return;
    
    setSelectedCategory(categoryName);

    // This map replicates the logic from your original JavaScript
    const pageMap = {
      'Books': 'books-inventory',
      'Food': 'food-inventory',
      'Merchandise': 'merchandise-inventory',
      'Non_Billable_Item': 'nonbill-inventory'
    };

    // Find the page in the map or create a fallback route
    const page = pageMap[categoryName] || `${categoryName.toLowerCase().replace(/\s+/g, '-')}-inventory`;
    
    // Use Next.js router to navigate to the new page
    router.push(`/adminDashboard/inventory/${page}`);
  };

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">Inventory Management</h1>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="mb-3">
          <label htmlFor="categorySelect" className="block text-lg font-medium text-stone-700 mb-2">
            Select a Category to Manage its Inventory
          </label>
          <select 
            id="categorySelect"
            value={selectedCategory}
            onChange={(e) => handleSelectionChange(e.target.value)}
            className="w-full p-3 border border-stone-300 rounded-md bg-white focus:ring-2 focus:ring-orange-500"
          >
            <option value="">-- Please Select --</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.name}>{cat.name}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}