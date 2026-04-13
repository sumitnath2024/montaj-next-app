// app/adminDashboard/epub-library/page.js
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { db, storage } from '../../../firebase/config';
import firebase from 'firebase/compat/app'; // Required for Timestamp
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

const INITIAL_STATE = {
  name: '',
  ename: '',
  author: '',
  eauthor: '',
  description: '',
  authorBio: '',
  sellPrice: 0,
  discount: 0,
  cgst: 0,
  igst: 0,
  subcategory: '',
  frontPageCategory: '',
  publishingDate: '',
  readingMode: 'paginated',
  accessModel: 'payment',
  coverUrl: null,
  sampleUrl: null,
  fullUrl: null,
};

export default function EpubLibraryPage() {
  const [epubs, setEpubs] = useState([]);
  const [filteredEpubs, setFilteredEpubs] = useState([]);
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(false);

  // File states
  const [coverFile, setCoverFile] = useState(null);
  const [sampleFile, setSampleFile] = useState(null);
  const [fullFile, setFullFile] = useState(null);

  // Data fetching
  useEffect(() => {
    // Fetch EPUBs in real-time
    const unsubEpubs = db.collection('epub_library').orderBy('name').onSnapshot(snap => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEpubs(data);
      setFilteredEpubs(data);
    });

    // Fetch Subcategories for the 'Books' category
    const fetchSubcats = async () => {
      try {
        const catQuery = await db.collection('categories').where('name', '==', 'Books').limit(1).get();
        if (!catQuery.empty) {
          const catId = catQuery.docs[0].id;
          const subcatSnap = await db.collection('categories').doc(catId).collection('subcategories').orderBy('name').get();
          const subcatData = subcatSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setSubcategories(subcatData);
        }
      } catch (error) {
        console.error("Error fetching subcategories:", error);
      }
    };

    fetchSubcats();
    return () => unsubEpubs();
  }, []);

  // Live search functionality
  useEffect(() => {
    const filtered = epubs.filter(epub =>
      (epub.ename?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (epub.eauthor?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );
    setFilteredEpubs(filtered);
  }, [searchTerm, epubs]);

  const handleInputChange = e => {
    const { id, value, type, name } = e.target;
    const key = type === 'radio' ? name : id;
    setFormData({ ...formData, [key]: value });
  };

  const uploadFile = async (file, path) => {
    if (!file) return null;
    const ref = storage.ref(path);
    await ref.put(file);
    return ref.getDownloadURL();
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const isEdit = !!editingId;
    const epubId = isEdit ? editingId : db.collection('epub_library').doc().id;

    try {
      let data = {
        ...formData,
        sellPrice: Number(formData.sellPrice) || 0,
        discount: Number(formData.discount) || 0,
        cgst: Number(formData.cgst) || 0,
        igst: Number(formData.igst) || 0,
        publishingDate: formData.publishingDate ? firebase.firestore.Timestamp.fromDate(new Date(formData.publishingDate)) : null,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      };

      if (!isEdit) {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      }

      const coverUrl = await uploadFile(coverFile, `epub_covers/${epubId}_cover`);
      if (coverUrl) data.coverUrl = coverUrl;

      const sampleUrl = await uploadFile(sampleFile, `epub_files/${epubId}_sample.epub`);
      if (sampleUrl) data.sampleUrl = sampleUrl;

      const fullUrl = await uploadFile(fullFile, `epub_files/${epubId}_full.epub`);
      if (fullUrl) data.fullUrl = fullUrl;

      await db.collection('epub_library').doc(epubId).set(data, { merge: true });
      alert(`✅ EPUB ${isEdit ? 'updated' : 'saved'} successfully!`);
      resetForm();
    } catch (err) {
      console.error("Error saving EPUB:", err);
      alert("❌ An error occurred while saving. Please check the console.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (epub) => {
    setEditingId(epub.id);
    const pubDate = epub.publishingDate?.seconds
      ? new Date(epub.publishingDate.seconds * 1000).toISOString().split('T')[0]
      : '';

    setFormData({ ...INITIAL_STATE, ...epub, publishingDate: pubDate });
    window.scrollTo(0, 0);
  };

  const handleDelete = async (epub) => {
    if (!window.confirm(`Are you sure you want to delete '${epub.name}'? This action cannot be undone.`)) return;
    setLoading(true);
    try {
      const deletePromises = [];
      if (epub.coverUrl) deletePromises.push(storage.refFromURL(epub.coverUrl).delete());
      if (epub.sampleUrl) deletePromises.push(storage.refFromURL(epub.sampleUrl).delete());
      if (epub.fullUrl) deletePromises.push(storage.refFromURL(epub.fullUrl).delete());

      await Promise.allSettled(deletePromises);
      await db.collection('epub_library').doc(epub.id).delete();
      alert('✅ EPUB and associated files deleted successfully.');
    } catch (err) {
      console.error("Error deleting EPUB:", err);
      alert("❌ An error occurred while deleting the EPUB.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_STATE);
    setEditingId(null);
    setCoverFile(null);
    setSampleFile(null);
    setFullFile(null);
    if (document.getElementById('epubForm')) {
      document.getElementById('epubForm').reset();
    }
  };

  const requiresPayment = formData.accessModel === 'payment';

  // 2. FORMAT DATA FOR REACT-SELECT
  const subcategoryOptions = subcategories.map(s => ({
    value: s.id,
    label: s.name
  }));

  return (
    <div className="container mx-auto p-4">
      {loading && <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center"><div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-orange-500"></div></div>}
      <h1 className="text-3xl font-bold mb-6">📚 EPUB Library Management</h1>

      <form id="epubForm" onSubmit={handleFormSubmit} className="bg-white p-6 rounded-lg shadow-md mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* ... other input fields ... */}
        <div className="md:col-span-2"><label htmlFor="name" className="block text-sm font-medium text-gray-700">Book Name</label><input id="name" value={formData.name} onChange={handleInputChange} required className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="ename" className="block text-sm font-medium text-gray-700">English Book Name</label><input id="ename" value={formData.ename} onChange={handleInputChange} required className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="author" className="block text-sm font-medium text-gray-700">Author</label><input id="author" value={formData.author} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="eauthor" className="block text-sm font-medium text-gray-700">English Author Name</label><input id="eauthor" value={formData.eauthor} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="description" className="block text-sm font-medium text-gray-700">About the Book</label><textarea id="description" value={formData.description} onChange={handleInputChange} rows="4" className="mt-1 w-full p-2 border rounded shadow-sm"></textarea></div>
        <div className="md:col-span-2"><label htmlFor="authorBio" className="block text-sm font-medium text-gray-700">About the Author</label><textarea id="authorBio" value={formData.authorBio} onChange={handleInputChange} rows="4" className="mt-1 w-full p-2 border rounded shadow-sm"></textarea></div>
        <div className="col-span-full border-t pt-4 mt-2">
          <label className="font-semibold block text-sm text-gray-700">Access Model</label>
          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-2">
            <label className="inline-flex items-center"><input type="radio" name="accessModel" value="payment" checked={formData.accessModel === 'payment'} onChange={handleInputChange} className="mr-2"/>💰 Payment Required</label>
            <label className="inline-flex items-center"><input type="radio" name="accessModel" value="free" checked={formData.accessModel === 'free'} onChange={handleInputChange} className="mr-2"/>🆓 Free</label>
            <label className="inline-flex items-center"><input type="radio" name="accessModel" value="subscription" checked={formData.accessModel === 'subscription'} onChange={handleInputChange} className="mr-2"/>🔄 Subscription Required</label>
          </div>
        </div>
        <div className="md:col-span-1"><label htmlFor="sellPrice" className="block text-sm font-medium text-gray-700">Sell Price (₹)</label><input id="sellPrice" type="number" step="0.01" value={formData.sellPrice} onChange={handleInputChange} disabled={!requiresPayment} required={requiresPayment} className="mt-1 w-full p-2 border rounded shadow-sm disabled:bg-gray-100"/></div>
        <div className="md:col-span-1"><label htmlFor="discount" className="block text-sm font-medium text-gray-700">Discount (%)</label><input id="discount" type="number" step="0.01" value={formData.discount} onChange={handleInputChange} disabled={!requiresPayment} className="mt-1 w-full p-2 border rounded shadow-sm disabled:bg-gray-100"/></div>
        <div className="md:col-span-1"><label htmlFor="cgst" className="block text-sm font-medium text-gray-700">CGST (%)</label><input id="cgst" type="number" step="0.01" value={formData.cgst} onChange={handleInputChange} disabled={!requiresPayment} className="mt-1 w-full p-2 border rounded shadow-sm disabled:bg-gray-100"/></div>
        <div className="md:col-span-1"><label htmlFor="igst" className="block text-sm font-medium text-gray-700">IGST (%)</label><input id="igst" type="number" step="0.01" value={formData.igst} onChange={handleInputChange} disabled={!requiresPayment} className="mt-1 w-full p-2 border rounded shadow-sm disabled:bg-gray-100"/></div>

        {/* Categories & Date */}
        <div className="md:col-span-1">
          <label htmlFor="subcategory" className="block text-sm font-medium text-gray-700">Sub-Category</label>
          {/* 3. REPLACE THE <select> WITH THE <Select> COMPONENT */}
          <Select
            instanceId="subcategory-select"
            options={subcategoryOptions}
            value={subcategoryOptions.find(o => o.value === formData.subcategory)}
            onChange={option => setFormData({...formData, subcategory: option ? option.value : ''})}
            isClearable
            isSearchable
            placeholder="Select..."
            className="mt-1"
            classNamePrefix="react-select"
            required
          />
        </div>
        <div className="md:col-span-1"><label htmlFor="frontPageCategory" className="block text-sm font-medium text-gray-700">Front Page Category</label><select id="frontPageCategory" value={formData.frontPageCategory} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"><option value="">None</option><option value="chirokalin-sahitya">চিরকালীন সাহিত্য</option><option value="samakalin-sahitya">সমকালীন সাহিত্য</option><option value="montajer-chotoder-golpo">মন্তাজের ছোটোদের গল্প</option></select></div>
        <div className="md:col-span-1"><label htmlFor="publishingDate" className="block text-sm font-medium text-gray-700">Publishing Date</label><input id="publishingDate" type="date" value={formData.publishingDate} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-1"><label htmlFor="readingMode" className="block text-sm font-medium text-gray-700">Reading Mode</label><select id="readingMode" value={formData.readingMode} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"><option value="paginated">Page wise</option><option value="scrolled">Scroll wise</option></select></div>

        {/* ... file inputs and actions ... */}
        <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4 mt-2">
            <div><label className="block text-sm font-medium text-gray-700">{editingId ? 'Upload New Cover' : 'Cover Image'}</label>{editingId && formData.coverUrl && (<div className="my-2 p-2 bg-stone-50 rounded border"><p className="text-xs text-stone-600">Current:</p><img src={formData.coverUrl} alt="Cover" className="w-24 h-32 object-contain" /></div>)}<input type="file" accept="image/*" onChange={e => setCoverFile(e.target.files[0])} className="mt-1 block w-full text-sm"/></div>
            <div><label className="block text-sm font-medium text-gray-700">{editingId ? 'Upload New Sample' : 'Sample EPUB'}</label>{editingId && formData.sampleUrl && (<div className="my-2 p-2 bg-stone-50 rounded border"><p className="text-xs text-stone-600">Current:</p><a href={formData.sampleUrl} target="_blank" rel="noreferrer" className="text-blue-600 text-sm">View Sample</a></div>)}<input type="file" accept=".epub" onChange={e => setSampleFile(e.target.files[0])} className="mt-1 block w-full text-sm"/></div>
            <div><label className="block text-sm font-medium text-gray-700">{editingId ? 'Upload New Full EPUB' : 'Full EPUB'}</label>{editingId && formData.fullUrl && (<div className="my-2 p-2 bg-stone-50 rounded border"><p className="text-xs text-stone-600">Current:</p><a href={formData.fullUrl} target="_blank" rel="noreferrer" className="text-blue-600 text-sm">View Full EPUB</a></div>)}<input type="file" accept=".epub" onChange={e => setFullFile(e.target.files[0])} required={!editingId && !formData.fullUrl} className="mt-1 block w-full text-sm"/></div>
        </div>
        <div className="col-span-full flex justify-end gap-2 mt-4">
          <button type="button" onClick={resetForm} className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded shadow">Clear</button>
          <button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-6 rounded shadow">{editingId ? 'Update EPUB' : 'Save EPUB'}</button>
        </div>
      </form>
      
      {/* EPUB List */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="🔍 Search by Book Name or Author..." className="w-full p-2 border rounded-md mb-4 shadow-sm"/>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredEpubs.length > 0 ? filteredEpubs.map(epub => (
            <div key={epub.id} className="border rounded-lg p-4 flex flex-col shadow hover:shadow-lg transition-shadow">
              <img src={epub.coverUrl || 'https://via.placeholder.com/300x400.png?text=No+Cover'} alt={epub.name} className="h-48 w-full object-contain mb-2 rounded bg-gray-50"/>
              <h4 className="font-bold truncate" title={epub.name}>{epub.name}</h4>
              <p className="text-sm text-gray-600 truncate" title={epub.author}>{epub.author || 'Unknown Author'}</p>
              <div className="mt-auto pt-4 flex justify-between items-center gap-2">
                <Link href={`/adminDashboard/epub-library/${epub.id}`} className="text-cyan-600 hover:text-cyan-800 text-sm font-semibold">Details</Link>
                <div className="flex items-center">
                  <button onClick={() => handleEdit(epub)} className="text-blue-600 hover:text-blue-800 font-semibold text-sm mr-3 cursor-pointer">Edit</button>
                  <button onClick={() => handleDelete(epub)} className="text-red-600 hover:text-red-800 font-semibold text-sm cursor-pointer">Delete</button>
                </div>
              </div>
            </div>
          )) : (
            <p className="col-span-full text-center text-gray-500">No EPUBs found matching your search.</p>
          )}
        </div>
      </div>
    </div>
  );
}