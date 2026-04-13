// app/adminDashboard/inventory/books-inventory/page.js
"use client";

import { useState, useEffect, useCallback } from 'react';
import { db, storage } from '../../../../firebase/config';
import firebase from 'firebase/compat/app';
import { useRouter } from 'next/navigation';
import Select from 'react-select'; // 1. IMPORT THE REACT-SELECT COMPONENT

// --- Helper function to extract storage path from URL for deletion ---
const extractStoragePath = (url) => {
  if (!url) return null;
  try {
    const urlObject = new URL(url);
    const decodedPath = decodeURIComponent(urlObject.pathname);
    const path = decodedPath.split('/o/')[1].split('?')[0];
    return path;
  } catch (error) {
    console.error("Invalid URL for storage path extraction:", url, error);
    return null;
  }
};

// --- Initial state for the form ---
const INITIAL_STATE = {
  name: '', ename: '', author: '', eauthor: '', publisher: '', epublisher: '',
  authorBio: '', description: '', costPrice: '', cpdiscount: '', sellPrice: '',
  discount: '', cgst: '', igst: '', rating: '', quantity: '', minQty: '',
  subcategory: '', store: '', rack: '', uom: 'pcs', publishingDate: '',
};

export default function BooksInventoryPage() {
  const router = useRouter();

  // --- State Management ---
  const [books, setBooks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Dropdown options
  const [subcategories, setSubcategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [racks, setRacks] = useState([]);

  // File and Image URL Management
  const [coverFile, setCoverFile] = useState(null);
  const [sampleFiles, setSampleFiles] = useState([null, null, null]);
  const [imagePreviews, setImagePreviews] = useState({ cover: '', samples: ['', '', ''] });
  const [removedSamples, setRemovedSamples] = useState([]);

  // --- Data Fetching and Subscriptions ---
  useEffect(() => {
    const unsubBooks = db.collection('book_inventory').onSnapshot(snap => {
      const bookData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      bookData.sort((a, b) => (a.ename || a.name).localeCompare(b.ename || b.name, 'en'));
      setBooks(bookData);
    });

    const fetchSubcats = async () => {
      const catSnap = await db.collection('categories').where('name','==','Books').limit(1).get();
      if (!catSnap.empty) {
        const catId = catSnap.docs[0].id;
        db.collection('categories').doc(catId).collection('subcategories').onSnapshot(subSnap => {
          setSubcategories(subSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        });
      }
    };

    const unsubStores = db.collection('stores').onSnapshot(snap => {
      setStores(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    fetchSubcats();
    return () => { unsubBooks(); unsubStores(); };
  }, []);

  useEffect(() => {
    setRacks([]);
    if (formData.store) {
      const unsubRacks = db.collection('stores').doc(formData.store).collection('racks').onSnapshot(snap => {
        setRacks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsubRacks();
    }
  }, [formData.store]);
  
  // All other functions (filteredBooks, handleInputChange, handleSubmit, etc.) remain the same
  const filteredBooks = books.filter(book => (book.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || (book.ename?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || (book.author?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || (book.eauthor?.toLowerCase() || '').includes(searchTerm.toLowerCase()));
  const handleInputChange = e => setFormData({ ...formData, [e.target.id]: e.target.value });
  const handleFileChange = (e, type, index = null) => { const file = e.target.files[0]; if (type === 'cover') { setCoverFile(file); setImagePreviews(p => ({ ...p, cover: file ? URL.createObjectURL(file) : '' })); } else { const newFiles = [...sampleFiles]; const newPreviews = [...imagePreviews.samples]; newFiles[index] = file; newPreviews[index] = file ? URL.createObjectURL(file) : ''; setSampleFiles(newFiles); setImagePreviews(p => ({ ...p, samples: newPreviews })); } };
  const handleRemoveSample = (index, url) => { setRemovedSamples(prev => [...prev, url]); const newPreviews = [...imagePreviews.samples]; newPreviews[index] = ''; setImagePreviews(p => ({ ...p, samples: newPreviews })); };
  const resetForm = () => { setFormData(INITIAL_STATE); setEditingId(null); setCoverFile(null); setSampleFiles([null, null, null]); setImagePreviews({ cover: '', samples: ['', '', ''] }); setRemovedSamples([]); };
  const handleSubmit = async (e) => { e.preventDefault(); setSaving(true); const isEdit = !!editingId; const bookId = isEdit ? editingId : db.collection('book_inventory').doc().id; try { let dataToSave = { ...formData }; let finalCoverUrl = isEdit ? (books.find(b => b.id === editingId)?.coverUrl || '') : ''; let finalSampleUrls = isEdit ? (books.find(b => b.id === editingId)?.sampleUrls || []) : []; if (coverFile) { finalCoverUrl = await uploadImage(coverFile, `book_covers/${bookId}_cover.jpg`); } dataToSave.coverUrl = finalCoverUrl; const updatedSampleUrls = [...finalSampleUrls]; for(let i = 0; i < sampleFiles.length; i++) { if(sampleFiles[i]) { const url = await uploadImage(sampleFiles[i], `book_samples/${bookId}_sample${i+1}.jpg`); updatedSampleUrls[i] = url; } } dataToSave.sampleUrls = updatedSampleUrls.filter(url => url && !removedSamples.includes(url)); for (const urlToDelete of removedSamples) { const path = extractStoragePath(urlToDelete); if (path) await storage.ref(path).delete().catch(console.error); } Object.keys(dataToSave).forEach(key => { if (['costPrice', 'cpdiscount', 'sellPrice', 'discount', 'cgst', 'igst', 'rating'].includes(key)) { dataToSave[key] = parseFloat(dataToSave[key]) || 0; } if (['quantity', 'minQty'].includes(key)) { dataToSave[key] = parseInt(dataToSave[key]) || 0; } }); dataToSave.publishingDate = dataToSave.publishingDate ? firebase.firestore.Timestamp.fromDate(new Date(dataToSave.publishingDate)) : null; const finalData = { ...dataToSave, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }; if (!isEdit) { finalData.createdAt = firebase.firestore.FieldValue.serverTimestamp(); } await db.collection('book_inventory').doc(bookId).set(finalData, { merge: true }); resetForm(); alert(`Book ${isEdit ? 'updated' : 'saved'} successfully!`); } catch (error) { console.error("Error saving book:", error); alert('Failed to save book.'); } finally { setSaving(false); } };
  const uploadImage = async (file, path) => { const ref = storage.ref(path); await ref.put(file); return ref.getDownloadURL(); };
  const handleEdit = (book) => { setEditingId(book.id); const date = book.publishingDate?.seconds ? new Date(book.publishingDate.seconds * 1000).toISOString().slice(0, 16) : ''; setFormData({ ...INITIAL_STATE, ...book, publishingDate: date }); setImagePreviews({ cover: book.coverUrl || '', samples: [ book.sampleUrls?.[0] || '', book.sampleUrls?.[1] || '', book.sampleUrls?.[2] || '', ] }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleDelete = async (book) => { if (window.confirm(`Are you sure you want to delete "${book.name}" and all its images? This cannot be undone.`)) { try { const deletePromises = []; if (book.coverUrl) { const path = extractStoragePath(book.coverUrl); if (path) deletePromises.push(storage.ref(path).delete()); } (book.sampleUrls || []).forEach(url => { const path = extractStoragePath(url); if (path) deletePromises.push(storage.ref(path).delete()); }); await Promise.all(deletePromises).catch(err => console.error("Some images failed to delete, proceeding with document deletion.", err)); await db.collection('book_inventory').doc(book.id).delete(); alert("Book deleted successfully."); } catch (error) { console.error("Error deleting book:", error); alert("Failed to delete book."); } } };
  const handleShowDetails = useCallback((book) => { router.push(`/adminDashboard/inventory/books-inventory/${book.id}`); }, [router]);

  // --- FORMAT DATA FOR REACT-SELECT ---
  const subcategoryOptions = subcategories.map(sub => ({ value: sub.id, label: sub.name }));
  const storeOptions = stores.map(s => ({ value: s.id, label: s.name }));
  const rackOptions = racks.map(r => ({ value: r.id, label: r.name }));

  const labelClass = "block text-sm font-medium text-stone-700 mb-1";
  const inputClass = "p-2 border rounded w-full";

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">📘 Book Inventory</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4 border-b pb-2">{editingId ? 'Edit Book' : 'Add New Book'}</h2>
        
        {/* // --- FORM SECTION UPDATED WITH LABELS ---
        */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
          
          <div className="col-span-2">
            <label htmlFor="name" className={labelClass}>Book Name (BN) <span className="text-red-500">*</span></label>
            <input id="name" value={formData.name} onChange={handleInputChange} placeholder="বইয়ের নাম" required className={inputClass}/>
          </div>
          <div className="col-span-2">
            <label htmlFor="ename" className={labelClass}>Book Name (EN)</label>
            <input id="ename" value={formData.ename} onChange={handleInputChange} placeholder="Book Name" className={inputClass}/>
          </div>
          <div className="col-span-2">
            <label htmlFor="author" className={labelClass}>Author (BN)</label>
            <input id="author" value={formData.author} onChange={handleInputChange} placeholder="লেখকের নাম" className={inputClass}/>
          </div>
          <div className="col-span-2">
            <label htmlFor="eauthor" className={labelClass}>Author (EN)</label>
            <input id="eauthor" value={formData.eauthor} onChange={handleInputChange} placeholder="Author's Name" className={inputClass}/>
          </div>
          <div className="col-span-2">
            <label htmlFor="publisher" className={labelClass}>Publisher (BN)</label>
            <input id="publisher" value={formData.publisher} onChange={handleInputChange} placeholder="প্রকাশকের নাম" className={inputClass}/>
          </div>
          <div className="col-span-2">
            <label htmlFor="epublisher" className={labelClass}>Publisher (EN)</label>
            <input id="epublisher" value={formData.epublisher} onChange={handleInputChange} placeholder="Publisher's Name" className={inputClass}/>
          </div>

          <div className="col-span-full md:col-span-3">
            <label htmlFor="authorBio" className={labelClass}>About the author</label>
            <textarea id="authorBio" value={formData.authorBio} onChange={handleInputChange} placeholder="লেখক পরিচিতি..." className={`${inputClass} h-24`} rows="3"></textarea>
          </div>
          <div className="col-span-full md:col-span-3">
            <label htmlFor="description" className={labelClass}>About the book</label>
            <textarea id="description" value={formData.description} onChange={handleInputChange} placeholder="বইয়ের বিষয়বস্তু..." className={`${inputClass} h-24`} rows="3"></textarea>
          </div>

          <div>
            <label htmlFor="costPrice" className={labelClass}>Cost Price</label>
            <input id="costPrice" type="number" value={formData.costPrice} onChange={handleInputChange} placeholder="0.00" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="cpdiscount" className={labelClass}>CP Disc %</label>
            <input id="cpdiscount" type="number" value={formData.cpdiscount} onChange={handleInputChange} placeholder="0" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="sellPrice" className={labelClass}>Sell Price</label>
            <input id="sellPrice" type="number" value={formData.sellPrice} onChange={handleInputChange} placeholder="0.00" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="discount" className={labelClass}>SP Disc %</label>
            <input id="discount" type="number" value={formData.discount} onChange={handleInputChange} placeholder="0" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="cgst" className={labelClass}>CGST %</label>
            <input id="cgst" type="number" value={formData.cgst} onChange={handleInputChange} placeholder="0" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="igst" className={labelClass}>IGST %</label>
            <input id="igst" type="number" value={formData.igst} onChange={handleInputChange} placeholder="0" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="rating" className={labelClass}>Rating</label>
            <input id="rating" type="number" min="0" max="5" step="0.1" value={formData.rating} onChange={handleInputChange} placeholder="0.0" className={inputClass}/>
          </div>
          <div>
            <label htmlFor="quantity" className={labelClass}>Quantity <span className="text-red-500">*</span></label>
            <input id="quantity" type="number" value={formData.quantity} onChange={handleInputChange} placeholder="0" required className={inputClass}/>
          </div>
          <div>
            <label htmlFor="minQty" className={labelClass}>Min. Qty</label>
            <input id="minQty" type="number" value={formData.minQty} onChange={handleInputChange} placeholder="0" className={inputClass}/>
          </div>

          <div className="col-span-2">
            <label htmlFor="subcategory-select" className={labelClass}>Sub-Category</label>
            <Select
              inputId="subcategory-select" // Use inputId for the actual input's id
              instanceId="subcategory-select"
              options={subcategoryOptions}
              value={subcategoryOptions.find(o => o.value === formData.subcategory)}
              onChange={option => setFormData({...formData, subcategory: option ? option.value : ''})}
              placeholder="Select Sub-Category"
              isClearable
              isSearchable
            />
          </div>
          <div className="col-span-2">
            <label htmlFor="store-select" className={labelClass}>Store</label>
            <Select
              inputId="store-select"
              instanceId="store-select"
              options={storeOptions}
              value={storeOptions.find(o => o.value === formData.store)}
              onChange={option => setFormData({...formData, store: option ? option.value : '', rack: ''})}
              placeholder="Select Store"
              isClearable
              isSearchable
            />
          </div>
          <div className="col-span-2">
            <label htmlFor="rack-select" className={labelClass}>Rack</label>
            <Select
              inputId="rack-select"
              instanceId="rack-select"
              options={rackOptions}
              value={rackOptions.find(o => o.value === formData.rack)}
              onChange={option => setFormData({...formData, rack: option ? option.value : ''})}
              placeholder={formData.store ? "Select Rack" : "Select Store First"}
              isDisabled={!formData.store}
              isClearable
              isSearchable
            />
          </div>

          <div className="col-span-3">
            <label htmlFor="publishingDate" className={labelClass}>Publishing Date</label>
            <input id="publishingDate" type="datetime-local" value={formData.publishingDate} onChange={handleInputChange} className={inputClass}/>
          </div>
          
          <div className="col-span-full"><label className="font-semibold text-lg mt-2 block border-t pt-4">Images</label></div>
          
          <div className="col-span-full md:col-span-3 lg:col-span-2">
            <label htmlFor="cover-file" className={labelClass}>Cover Image</label>
            <input id="cover-file" type="file" onChange={(e) => handleFileChange(e, 'cover')} className={`${inputClass} text-sm`}/>
            {imagePreviews.cover && <img src={imagePreviews.cover} alt="Cover Preview" className="mt-2 h-24 w-auto object-contain border p-1 rounded"/>}
          </div>

          {[0, 1, 2].map(i => (
            <div key={i} className="col-span-full md:col-span-3 lg:col-span-2 relative">
                <label htmlFor={`sample-file-${i}`} className={labelClass}>Sample {i + 1}</label>
                <input id={`sample-file-${i}`} type="file" onChange={(e) => handleFileChange(e, 'sample', i)} className={`${inputClass} text-sm`}/>
                {imagePreviews.samples[i] && (
                    <div className="relative inline-block mt-2">
                        <img src={imagePreviews.samples[i]} alt={`Sample ${i+1} Preview`} className="h-24 w-auto object-contain border p-1 rounded"/>
                        {editingId && <button type="button" onClick={() => handleRemoveSample(i, imagePreviews.samples[i])} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs font-bold">&times;</button>}
                    </div>
                )}
            </div>
          ))}
          
          <div className="col-span-full text-right mt-4 border-t pt-6">
            <button type="button" onClick={resetForm} className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded-md mr-2">Clear</button>
            <button type="submit" disabled={saving} className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-md disabled:bg-green-300">
              {saving ? 'Saving...' : (editingId ? 'Update Book' : 'Save Book')}
            </button>
          </div>
        </form>
      </div>

      {/* // --- REMAINDER OF THE FILE (SEARCH AND BOOK LIST) ---
      */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="🔍 Search books by name or author..." className="w-full max-w-lg p-2 border rounded-md mb-4"/>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredBooks.map(book => (
            <div key={book.id} className="border rounded-lg p-4 flex flex-col shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200">
              <img src={book.coverUrl || '/img/placeholder.jpg'} alt={book.name} onClick={() => handleShowDetails(book)} className="h-52 w-full object-contain mb-4 cursor-pointer"/>
              <div className="flex-grow">
                <h4 className="font-bold truncate text-gray-800" title={book.name}>{book.name}</h4>
                <p className="text-sm text-stone-600 truncate" title={book.author}>{book.author}</p>
                <p className="text-sm">Price: ₹{book.sellPrice}</p>
                <p className={`text-sm font-semibold ${book.quantity <= book.minQty ? 'text-red-500' : 'text-green-600'}`}>Qty: {book.quantity}</p>
              </div>
              <div className="mt-auto pt-4 flex gap-2 justify-end">
                <button onClick={() => handleEdit(book)} className="bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-1 px-3 rounded cursor-pointer">EDIT</button>
                <button onClick={() => handleDelete(book)} className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold py-1 px-3 rounded cursor-pointer">DELETE</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}