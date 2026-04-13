"use client";
import React, { useState, useRef, useEffect } from 'react';
// 👇 Ensure these point to your actual firebase config file
import { db, storage } from '../../../firebase/config';
import { collection, addDoc, updateDoc, doc, getDocs, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Select from 'react-select'; // --- NEW --- Import react-select

export default function AuthorDetailsPage() {
  // --- List of Authors State ---
  const [authorsList, setAuthorsList] = useState([]);
  const [isEditingAuthorId, setIsEditingAuthorId] = useState(null);

  // --- Main Author Form State ---
  const [authorName, setAuthorName] = useState('');
  const [dob, setDob] = useState('');
  const [dod, setDod] = useState('');
  const [about, setAbout] = useState('');
  
  // --- Author Picture State ---
  const [authorImageFile, setAuthorImageFile] = useState(null);
  const [authorImagePreview, setAuthorImagePreview] = useState('');
  const authorFileInputRef = useRef(null);

  // --- Book Sub-form State (MODIFIED) ---
  const [books, setBooks] = useState([]); // Holds books linked to the author: { id: 'book_doc_id', title: 'Book Name' }
  const [allBooksInventory, setAllBooksInventory] = useState([]); // Holds all books from /book_inventory
  const [selectedBookFromDropdown, setSelectedBookFromDropdown] = useState(null); // Holds the currently selected book in the dropdown

  const [isLoading, setIsLoading] = useState(false);

  // --- HELPER: IMAGE UPLOAD (Corrected Syntax for uploadBytes) ---
  const uploadImage = async (file, folder) => {
    if (!file) return null;
    const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file); 
    return await getDownloadURL(storageRef);
  };

  // --- INITIAL DATA FETCH ---
  useEffect(() => {
    fetchAuthors();
    fetchBookInventory(); 
  }, []);

  const fetchAuthors = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "authors"));
      const authorsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAuthorsList(authorsData);
    } catch (error) {
      console.error("Error fetching authors:", error);
    }
  };

  const fetchBookInventory = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "book_inventory"));
      // Format data for react-select: { value: 'doc_id', label: 'Book Name' }
      const booksData = querySnapshot.docs.map(doc => ({
        value: doc.id,
        label: doc.data().name 
      }));
      setAllBooksInventory(booksData);
    } catch (error) {
      console.error("Error fetching book inventory:", error);
      alert("Could not fetch book inventory.");
    }
  };


  // --- AUTHOR LIST HANDLERS ---
  const handleEditAuthor = (author) => {
    setIsEditingAuthorId(author.id);
    setAuthorName(author.name);
    setDob(author.dob || '');
    setDod(author.dod || '');
    setAbout(author.about || '');
    setAuthorImagePreview(author.authorImageUrl || '');
    setAuthorImageFile(null);

    // Load author's books. Expect 'author.books' to be [{ bookId: '...', title: '...' }]
    const booksWithIds = (author.books || []).map(b => ({
        id: b.bookId,    // Use the stored bookId as the unique ID for our local state list
        title: b.title // Use the stored title
    }));
    setBooks(booksWithIds);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteAuthor = async (id) => {
    if (!window.confirm("Are you sure you want to delete this author?")) return;
    try {
      await deleteDoc(doc(db, "authors", id));
      setAuthorsList(prev => prev.filter(author => author.id !== id));
      alert("Author deleted successfully.");
      if (id === isEditingAuthorId) {
        resetForm(); 
      }
    } catch (error) {
      console.error("Error deleting author:", error);
      alert("Error deleting author.");
    }
  };

  const resetForm = () => {
    setIsEditingAuthorId(null);
    setAuthorName('');
    setDob('');
    setDod('');
    setAbout('');
    setAuthorImageFile(null);
    setAuthorImagePreview('');
    if (authorFileInputRef.current) authorFileInputRef.current.value = "";
    setBooks([]); 
    setSelectedBookFromDropdown(null); 
  };

  // --- AUTHOR IMAGE HANDLERS ---
  const handleAuthorImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAuthorImageFile(file);
      setAuthorImagePreview(URL.createObjectURL(file));
    }
  };

  const handleDeleteAuthorImage = () => {
    if (window.confirm("Remove author picture?")) {
      setAuthorImageFile(null);
      setAuthorImagePreview('');
      if (authorFileInputRef.current) authorFileInputRef.current.value = "";
    }
  };

  // --- BOOK HANDLERS (for Select Dropdown) ---

  const handleSaveBookToList = () => {
    if (!selectedBookFromDropdown) {
      alert("Please select a book from the dropdown.");
      return;
    }

    // Check if this book is already in the list
    if (books.find(book => book.id === selectedBookFromDropdown.value)) {
      alert("This book is already in the author's list.");
      setSelectedBookFromDropdown(null); // Reset dropdown
      return;
    }

    // Add the selected book to the local 'books' state
    const newBook = {
      id: selectedBookFromDropdown.value,    // Firestore Document ID
      title: selectedBookFromDropdown.label  // Book's name
    };
    setBooks([...books, newBook]);
    
    setSelectedBookFromDropdown(null); // Reset the dropdown
  };

  const handleDeleteBook = (id) => {
    if (window.confirm("Remove this book from the author's list?")) {
        setBooks(books.filter(book => book.id !== id));
    }
  };

  // --- MAIN FORM SUBMISSION ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // 1. Upload Author Image if changed
      let finalAuthorImageUrl = authorImagePreview;
      if (authorImageFile) {
        finalAuthorImageUrl = await uploadImage(authorImageFile, 'author_images');
      }

      // 2. Format the book data for saving
      const bookDataForSave = books.map(book => {
        return { 
          bookId: book.id,   
          title: book.title 
        };
      });

      const authorData = {
        name: authorName,
        dob: dob,
        dod: dod,
        about: about,
        authorImageUrl: finalAuthorImageUrl || '', 
        books: bookDataForSave, 
        updatedAt: new Date(),
      };

      if (isEditingAuthorId) {
        // Update existing author
        await updateDoc(doc(db, "authors", isEditingAuthorId), authorData);
        alert("Author updated successfully!");
      } else {
        // Add new author
        authorData.createdAt = new Date();
        await addDoc(collection(db, "authors"), authorData);
        alert("Author saved successfully!");
      }

      resetForm();
      fetchAuthors(); // Refresh list from DB

    } catch (error) {
      console.error("Error saving author:", error);
      alert("Error saving author details: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- RETURN JSX ---
  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col lg:flex-row gap-8">
      
      {/* --- LEFT COLUMN: Author Form --- */}
      <div className="w-full lg:w-2/3">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-stone-800">
            {isEditingAuthorId ? 'Edit Author Details' : 'Add New Author'}
          </h1>
          {isEditingAuthorId && (
            <button onClick={resetForm} className="text-sm text-stone-500 hover:text-stone-700 underline">
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Basic Info */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-stone-200">
            <h2 className="text-lg font-semibold mb-4 text-stone-700 flex items-center">
              <i className="fas fa-user-edit mr-2"></i> Basic Information
            </h2>
            
            <div className="flex flex-col md:flex-row gap-6 mb-6">
              {/* --- Author Picture Section --- */}
              <div className="flex-shrink-0 flex flex-col items-center space-y-3">
                <div className="relative w-32 h-32 bg-stone-100 rounded-full overflow-hidden border-4 border-stone-200 shadow-sm flex items-center justify-center group">
                  {authorImagePreview ? (
                    <>
                      <img 
                        src={authorImagePreview} 
                        alt="Author Preview" 
                        className="w-full h-full object-cover" 
                      />
                      <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>
                    </>
                  ) : (
                    <i className="fas fa-user fa-4x text-stone-300"></i>
                  )}
                </div>
                <div className="flex flex-col space-y-2 w-full max-w-[10rem]">
                  <label className="cursor-pointer bg-stone-700 text-white py-1 px-3 rounded-md text-xs text-center hover:bg-stone-800 transition-colors">
                    <i className="fas fa-camera mr-1"></i> {authorImagePreview ? 'Change Photo' : 'Upload Photo'}
                    <input 
                      type="file" accept="image/*" className="hidden" 
                      ref={authorFileInputRef} onChange={handleAuthorImageSelect}
                    />
                  </label>
                  {authorImagePreview && (
                    <button 
                      type="button" onClick={handleDeleteAuthorImage}
                      className="text-red-600 text-xs hover:text-red-800 flex items-center justify-center"
                    >
                      <i className="fas fa-trash-alt mr-1"></i> Remove
                    </button>
                  )}
                </div>
              </div>
              {/* --- Text Fields Section --- */}
              <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-stone-600 mb-1">Author Name *</label>
                  <input 
                    type="text" required value={authorName} onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full p-2 border border-stone-300 rounded-md focus:ring-orange-500"
                    placeholder="e.g. J.K. Rowling"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-600 mb-1">Date of Birth</label>
                  <input 
                    type="date" value={dob} onChange={(e) => setDob(e.target.value)}
                    className="w-full p-2 border border-stone-300 rounded-md focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-600 mb-1">Date of Death <span className="text-stone-400 font-normal">(Optional)</span></label>
                  <input 
                    type="date" value={dod} onChange={(e) => setDod(e.target.value)}
                    className="w-full p-2 border border-stone-300 rounded-md focus:ring-orange-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-stone-600 mb-1">About the Author</label>
				<textarea 
					rows={4} value={about} onChange={(e) => setAbout(e.target.value)}
			        className="w-full p-2 border border-stone-300 rounded-md focus:ring-orange-500"
				    placeholder="Short biography..."
		           />
                </div>
              </div>
            </div>
          </div>

          {/* Books Management */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-stone-200">
            <h2 className="text-lg font-semibold mb-4 text-stone-700 flex items-center">
              <i className="fas fa-book mr-2"></i> Books Written
            </h2>

            {/* Sub-form replaced with react-select */}
            <div className="bg-stone-50 p-4 rounded-md border border-stone-200 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-10">
                  <label className="block text-xs text-stone-500 mb-1">Select Book from Inventory</label>
                  <Select
                    options={allBooksInventory}
                    value={selectedBookFromDropdown}
                    onChange={setSelectedBookFromDropdown}
                    placeholder="Search and select a book..."
                    isClearable
                    className="w-full text-sm"
                    classNamePrefix="select" 
                  />
                </div>
                <div className="md:col-span-2">
                  <button 
                    type="button" 
                    onClick={handleSaveBookToList}
                    className="bg-stone-700 text-white px-3 py-2 rounded-md hover:bg-stone-800 text-sm w-full"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Books List Table */}
            {books.length > 0 ? (
              <div className="overflow-x-auto border rounded-md border-stone-200">
                <table className="min-w-full divide-y divide-stone-200">
                  <thead className="bg-stone-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-stone-500 uppercase w-full">Title</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-stone-500 uppercase">Actions</th>
                    </tr>
                  </thead>
				<tbody className="divide-y divide-stone-200 bg-white">
				  {books.map((book) => (
					<tr key={book.id}><td className="px-3 py-2 text-sm text-stone-800">{book.title}</td>
					  <td className="px-3 py-2 whitespace-nowrap text-right text-sm font-medium space-x-2">
						<button type="button" onClick={() => handleDeleteBook(book.id)} className="text-red-600 hover:text-red-900"><i className="fas fa-trash-alt"></i></button>
					  </td>
					</tr>
				  ))}
				</tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-stone-500 text-center py-4 bg-stone-50 rounded border-dashed border border-stone-300">No books added yet.</p>
            )}
          </div>

          <button
            type="submit" disabled={isLoading}
            className={`w-full py-3 text-white text-lg font-semibold rounded-md shadow-md transition-colors ${isLoading ? 'bg-stone-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700'}`}
          >
            {isLoading ? <span><i className="fas fa-spinner fa-spin mr-2"></i> Saving...</span> : <span><i className="fas fa-save mr-2"></i> {isEditingAuthorId ? 'Update Author' : 'Save Author'}</span>}
          </button>
          
        </form>
      </div>

      {/* --- RIGHT COLUMN: Author List --- */}
      <div className="w-full lg:w-1/3">
        <div className="bg-white p-4 rounded-lg shadow-md border border-stone-200 sticky top-6">
          <h2 className="text-xl font-bold text-stone-800 mb-4 flex items-center justify-between">
            <span>Existing Authors</span>
            <span className="text-sm font-normal text-stone-500 bg-stone-100 px-2 py-1 rounded-full">{authorsList.length}</span>
          </h2>
          
          <div className="space-y-3 max-h-[80vh] overflow-y-auto pr-2">
            {authorsList.length === 0 ? (
              <p className="text-stone-500 text-center py-4">No authors found.</p>
            ) : (
              authorsList.map(author => (
                <div key={author.id} className={`p-3 rounded-md border transition-colors flex gap-3 ${isEditingAuthorId === author.id ? 'border-orange-500 bg-orange-50' : 'border-stone-200 hover:border-stone-300 bg-stone-50'}`}> {/* Key prop included */}
                  {/* Thumbnail */}
                  <div className="flex-shrink-0 w-12 h-12 bg-stone-200 rounded-full overflow-hidden flex items-center justify-center">
                     {author.authorImageUrl ? (
                        <img src={author.authorImageUrl} alt={author.name} className="w-full h-full object-cover" />
                     ) : (
                        <i className="fas fa-user text-stone-400"></i>
                     )}
                  </div>
                  {/* Details */}
                  <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-start mb-1">
                        <h3 className="font-semibold text-stone-800 truncate mr-2">{author.name}</h3>
                        <div className="flex space-x-1 flex-shrink-0">
                        <button onClick={() => handleEditAuthor(author)} className="text-indigo-600 hover:bg-indigo-100 p-1 rounded" title="Edit"><i className="fas fa-pencil-alt text-sm"></i></button>
                        <button onClick={() => handleDeleteAuthor(author.id)} className="text-red-600 hover:bg-red-100 p-1 rounded" title="Delete"><i className="fas fa-trash text-sm"></i></button>
                        </div>
                    </div>
                    <p className="text-xs text-stone-500 mb-1">
                        {author.dob ? new Date(author.dob).getFullYear() : 'Unknown'} 
                        {author.dod ? ` - ${new Date(author.dod).getFullYear()}` : (author.dob ? ' - Present' : '')}
                    </p>
                    <p className="text-xs text-stone-400"><i className="fas fa-book mr-1"></i> {author.books?.length || 0} books</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}