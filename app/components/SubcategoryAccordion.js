// app/components/SubcategoryAccordion.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '@/firebase/config';

export default function SubcategoryAccordion({ onCategorySelect }) {
  const [subcategories, setSubcategories] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchSubcategories = async () => {
      try {
        const categoriesSnap = await db.collection("categories").get();
        const booksCat = categoriesSnap.docs.find(doc => doc.data().name === "Books");
        if (booksCat) {
          const subsSnap = await db.collection("categories").doc(booksCat.id).collection("subcategories").get();
          const subs = subsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setSubcategories(subs);
        }
      } catch (error) {
        console.error("Error fetching subcategories:", error);
      }
    };
    fetchSubcategories();
  }, []);

  return (
    <div className="accordion bg-white rounded-xl shadow-sm" id="subcategoryAccordion">
      <div className="accordion-item border-0">
        <h2 className="accordion-header">
          <button 
            className="accordion-button font-serif text-lg font-semibold text-stone-700 bg-stone-50 rounded-xl focus:ring-0 focus:shadow-none" 
            type="button" 
            onClick={() => setIsOpen(!isOpen)}
          >
            📂 উপবিভাগ অনুসারে বই দেখুন
          </button>
        </h2>
        {isOpen && (
          <div className="accordion-collapse show">
            <div className="accordion-body p-4">
              <div className="flex flex-wrap gap-3">
                <button 
                  onClick={() => onCategorySelect(null)}
                  className="px-4 py-2 text-sm font-semibold text-white bg-orange-500 rounded-full hover:bg-orange-600 transition-colors"
                >
                  সব ধরনের বই
                </button>
                {subcategories.map(sub => (
                  <button 
                    key={sub.id} 
                    onClick={() => onCategorySelect(sub.id)}
                    className="px-4 py-2 text-sm font-semibold text-stone-700 bg-stone-100 rounded-full hover:bg-stone-200 transition-colors"
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}