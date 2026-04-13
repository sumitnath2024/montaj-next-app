// app/admin/assign-books/page.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import firebase from 'firebase/compat/app'; // Import firebase for FieldPath
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

export default function AssignBooksPage() {
  // State for all sections
  const [frontpageCategories, setFrontpageCategories] = useState([]);
  const [allBooks, setAllBooks] = useState([]);
  const [assignedBooks, setAssignedBooks] = useState([]);
  
  // State for the Edit Category form
  const [editingCategory, setEditingCategory] = useState(null); // { id, name, desc }
  
  // State for the Assign Book form
  const [selectedAssignCategory, setSelectedAssignCategory] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');

  // State for the Advertisement form
  const [adMessage, setAdMessage] = useState('');

  // Fetch initial data for categories and all books
  useEffect(() => {
    const unsubCategories = db.collection('frontpage_categories').onSnapshot(snap => {
      setFrontpageCategories(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubBooks = db.collection('book_inventory').orderBy('name').onSnapshot(snap => {
      setAllBooks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const fetchAd = async () => {
      const doc = await db.collection('site_content').doc('scrolling_text').get();
      if (doc.exists) setAdMessage(doc.data().message || '');
    };

    fetchAd();
    return () => { unsubCategories(); unsubBooks(); };
  }, []);

  // Fetch assigned books when a category is selected
  useEffect(() => {
    if (!selectedAssignCategory) {
      setAssignedBooks([]);
      return;
    }
    const unsubAssigned = db.collection('frontpage_categories').doc(selectedAssignCategory)
      .collection('assigned_books').onSnapshot(async (snap) => {
        const bookIds = snap.docs.map(doc => doc.id);
        if (bookIds.length > 0) {
          // Fetch full book details for the assigned books
          const booksSnap = await db.collection('book_inventory').where(firebase.firestore.FieldPath.documentId(), 'in', bookIds).get();
          setAssignedBooks(booksSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } else {
          setAssignedBooks([]);
        }
      });
    return () => unsubAssigned();
  }, [selectedAssignCategory]);

  // --- Handlers ---
  const handleCategoryUpdate = async (e) => {
    e.preventDefault();
    if (!editingCategory) return;
    await db.collection('frontpage_categories').doc(editingCategory.id).update({
      name: editingCategory.name,
      desc: editingCategory.desc,
    });
    setEditingCategory(null); // Hide form
    alert('Category updated!');
  };

  const handleAssignBook = async (e) => {
    e.preventDefault();
    if (!selectedAssignCategory || !selectedBookId) return alert('Please select a category and a book.');
    await db.collection('frontpage_categories').doc(selectedAssignCategory).collection('assigned_books').doc(selectedBookId).set({
      assignedAt: new Date(),
    });
    setSelectedBookId(''); // Clear selection after assigning
    alert('Book assigned successfully!');
  };

  const handleDeleteAssignedBook = async (bookId) => {
    if (confirm('Remove this book from the category?')) {
      await db.collection('frontpage_categories').doc(selectedAssignCategory).collection('assigned_books').doc(bookId).delete();
    }
  };

  const handleAdUpdate = async (e) => {
    e.preventDefault();
    await db.collection('site_content').doc('scrolling_text').set({ message: adMessage });
    alert('Advertisement message updated!');
  };

  // 2. FORMAT DATA FOR REACT-SELECT
  const categoryOptions = frontpageCategories.map(cat => ({ value: cat.id, label: cat.name }));
  const bookOptions = allBooks.map(book => ({ value: book.id, label: book.name }));

  return (
    <div className="container mx-auto space-y-8">
      <h1 className="text-3xl font-bold">Manage Front Page Categories & Assign Books</h1>

      {/* --- Edit Front Page Category Card --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Edit Front Page Category</h2>
        {editingCategory && (
          <form onSubmit={handleCategoryUpdate} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-6 p-4 bg-stone-50 rounded-lg">
            <input type="text" value={editingCategory.name} onChange={(e) => setEditingCategory({...editingCategory, name: e.target.value})} placeholder="Category Name" className="p-2 border rounded" required />
            <input type="text" value={editingCategory.desc} onChange={(e) => setEditingCategory({...editingCategory, desc: e.target.value})} placeholder="Description" className="p-2 border rounded" />
            <div className="flex gap-2"><button type="submit" className="bg-green-500 text-white font-bold py-2 px-4 rounded">Update</button><button type="button" onClick={() => setEditingCategory(null)} className="bg-gray-300 py-2 px-4 rounded">Cancel</button></div>
          </form>
        )}
        <table className="w-full text-left border-collapse">
          <thead><tr className="bg-stone-100"><th className="p-2 border">Name</th><th className="p-2 border">Description</th><th className="p-2 border">Actions</th></tr></thead>
          <tbody>
            {frontpageCategories.map(cat => (
              <tr key={cat.id}>
                <td className="p-2 border">{cat.name}</td>
                <td className="p-2 border">{cat.desc}</td>
                <td className="p-2 border">
                  <button onClick={() => setEditingCategory(cat)} className="text-blue-500 font-semibold hover:underline cursor-pointer">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- Assign Books Card --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Assign Books to Category</h2>
        <form onSubmit={handleAssignBook} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-6">
          
          {/* 3. REPLACE DROPDOWNS WITH REACT-SELECT */}
          <Select
            instanceId="category-assign-select"
            options={categoryOptions}
            value={categoryOptions.find(o => o.value === selectedAssignCategory)}
            onChange={option => setSelectedAssignCategory(option ? option.value : '')}
            isClearable
            isSearchable
            placeholder="Select Category"
          />
          <Select
            instanceId="book-assign-select"
            options={bookOptions}
            value={bookOptions.find(o => o.value === selectedBookId)}
            onChange={option => setSelectedBookId(option ? option.value : '')}
            isClearable
            isSearchable
            placeholder="Select Book"
          />

          <button type="submit" className="bg-blue-500 text-white font-bold py-2 px-4 rounded">Assign Book</button>
        </form>
        <table className="w-full text-left border-collapse">
          <thead><tr className="bg-stone-100"><th className="p-2 border">Book Name</th><th className="p-2 border">Author</th><th className="p-2 border">Actions</th></tr></thead>
          <tbody>
            {assignedBooks.map(book => (
              <tr key={book.id}>
                <td className="p-2 border">{book.name}</td>
                <td className="p-2 border">{book.author}</td>
                <td className="p-2 border">
                  <button onClick={() => handleDeleteAssignedBook(book.id)} className="text-red-500 font-semibold hover:underline cursor-pointer">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- Advertisement Card --- */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">Manage Scrolling Advertisement</h2>
        <form onSubmit={handleAdUpdate}>
          <textarea value={adMessage} onChange={(e) => setAdMessage(e.target.value)} rows="3" className="w-full p-2 border rounded mb-3" required></textarea>
          <button type="submit" className="bg-green-500 text-white font-bold py-2 px-4 rounded">Update Message</button>
        </form>
      </div>
    </div>
  );
}