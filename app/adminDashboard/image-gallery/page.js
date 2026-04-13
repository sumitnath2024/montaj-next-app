"use client";
import React, { useState, useRef, useEffect } from 'react';
// 👇 Ensure these point to your actual firebase config file
import { db, storage } from '../../../firebase/config';
import { collection, addDoc, updateDoc, doc, getDocs, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export default function ImageGalleryPage() {
  // --- Gallery State ---
  const [galleryItems, setGalleryItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // --- Form State ---
  const [isEditingId, setIsEditingId] = useState(null);
  const [caption, setCaption] = useState('');
  const [about, setAbout] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  
  const fileInputRef = useRef(null);

  // --- HELPER: IMAGE UPLOAD ---
  const uploadImage = async (file) => {
    if (!file) return null;
    const storageRef = ref(storage, `gallery_images/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  };

  // --- INITIAL DATA FETCH ---
  useEffect(() => {
    fetchGallery();
  }, []);

  const fetchGallery = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "gallery"));
      const items = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort by date/time descending (newest first)
      items.sort((a, b) => {
        const dateA = new Date(`${a.date || '1970-01-01'}T${a.time || '00:00'}`);
        const dateB = new Date(`${b.date || '1970-01-01'}T${b.time || '00:00'}`);
        return dateB - dateA;
      });

      setGalleryItems(items);
      setFilteredItems(items);
    } catch (error) {
      console.error("Error fetching gallery:", error);
      // Optional: set an error state here to show on UI
    }
  };

  // --- SEARCH HANDLER ---
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredItems(galleryItems);
    } else {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = galleryItems.filter(item => 
        item.caption.toLowerCase().includes(lowerSearch) || 
        item.about.toLowerCase().includes(lowerSearch)
      );
      setFilteredItems(filtered);
    }
  }, [searchTerm, galleryItems]);

  // --- FORM HANDLERS ---
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const resetForm = () => {
    setIsEditingId(null);
    setCaption('');
    setAbout('');
    setDate('');
    setTime('');
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleEdit = (item) => {
    setIsEditingId(item.id);
    setCaption(item.caption);
    setAbout(item.about);
    setDate(item.date);
    setTime(item.time);
    setImagePreview(item.imageUrl);
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this image?")) return;
    try {
      await deleteDoc(doc(db, "gallery", id));
      setGalleryItems(prev => prev.filter(item => item.id !== id));
      alert("Image deleted successfully.");
    } catch (error) {
      console.error("Error deleting image:", error);
      alert("Error deleting image.");
    }
  };

  // --- SUBMIT HANDLER ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isEditingId && !imageFile) {
      alert("Please select an image to upload.");
      return;
    }

    setIsLoading(true);

    try {
      let finalImageUrl = imagePreview;

      // Upload new image if selected
      if (imageFile) {
        finalImageUrl = await uploadImage(imageFile);
      }

      const galleryData = {
        caption,
        about,
        date,
        time,
        imageUrl: finalImageUrl,
        updatedAt: new Date(),
      };

      if (isEditingId) {
        // Update existing item
        await updateDoc(doc(db, "gallery", isEditingId), galleryData);
        alert("Image updated successfully!");
      } else {
        // Add new item
        galleryData.createdAt = new Date();
        await addDoc(collection(db, "gallery"), galleryData);
        alert("Image added successfully!");
      }

      resetForm();
      fetchGallery(); // Refresh list

    } catch (error) {
      console.error("Error saving gallery item:", error);
      alert("Error saving image details: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-stone-800 mb-8 flex items-center">
        <i className="fas fa-images mr-3 text-orange-600"></i> Image Gallery Manager
      </h1>

      <div className="flex flex-col lg:flex-row gap-8">

        {/* --- LEFT COLUMN: Upload/Edit Form --- */}
        <div className="w-full lg:w-1/3">
          <div className="bg-white p-6 rounded-xl shadow-lg border border-stone-100 sticky top-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-stone-700">
                {isEditingId ? 'Edit Image Details' : 'Upload New Image'}
              </h2>
              {isEditingId && (
                <button onClick={resetForm} className="text-sm text-stone-500 hover:text-orange-600 transition-colors">
                  <i className="fas fa-times mr-1"></i> Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Image Preview & Upload */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-stone-600">Image File *</label>
                <div className={`relative border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center transition-colors ${imagePreview ? 'border-orange-300 bg-orange-50' : 'border-stone-300 hover:border-orange-400 hover:bg-stone-50'}`}>
                  {imagePreview ? (
                    <div className="relative w-full">
                      <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded-md shadow-sm" />
                      <button 
                        type="button"
                        onClick={() => { setImageFile(null); setImagePreview(''); if(fileInputRef.current) fileInputRef.current.value=''; }}
                        className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full hover:bg-red-700 shadow-sm transition-transform hover:scale-110"
                        title="Remove Image"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <i className="fas fa-cloud-upload-alt text-4xl text-stone-300 mb-3"></i>
                      <p className="text-sm text-stone-500">Click to upload or drag and drop</p>
                      <p className="text-xs text-stone-400 mt-1">PNG, JPG, GIF up to 5MB</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef}
                    onChange={handleImageSelect}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={!!imagePreview} // Disable click if image is present, must remove first
                  />
                </div>
              </div>

              {/* Caption */}
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Caption *</label>
                <input 
                  type="text" value={caption} onChange={(e) => setCaption(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all outline-none"
                  placeholder="e.g. Summer Retreat 2023"
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-600 mb-1">Date</label>
                  <input 
                    type="date" value={date} onChange={(e) => setDate(e.target.value)}
                    className="w-full p-3 border border-stone-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-600 mb-1">Time</label>
                  <input 
                    type="time" value={time} onChange={(e) => setTime(e.target.value)}
                    className="w-full p-3 border border-stone-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
              </div>

              {/* About / Description */}
              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">About / Description</label>
                <textarea 
                  rows={3} value={about} onChange={(e) => setAbout(e.target.value)}
                  className="w-full p-3 border border-stone-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none resize-none"
                  placeholder="Short description of the image..."
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-3 px-4 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center
                  ${isLoading ? 'bg-stone-400 cursor-not-allowed' : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 active:scale-98'}`}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <i className={`fas ${isEditingId ? 'fa-save' : 'fa-plus-circle'} mr-2`}></i>
                    {isEditingId ? 'Update Image' : 'Add to Gallery'}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* --- RIGHT COLUMN: Gallery Grid --- */}
        <div className="w-full lg:w-2/3 space-y-6">
          
          {/* Search Bar */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-stone-100 flex items-center">
            <i className="fas fa-search text-stone-400 ml-2 mr-3"></i>
            <input 
              type="text"
              placeholder="Search gallery by caption or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-grow p-2 outline-none text-stone-700 placeholder-stone-400"
            />
            {searchTerm && (
               <button onClick={() => setSearchTerm('')} className="text-stone-400 hover:text-stone-600 px-2">
                 <i className="fas fa-times-circle"></i>
               </button>
            )}
          </div>

          {/* Gallery Grid */}
          {filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredItems.map((item) => (
                <div key={item.id} className="bg-white rounded-xl shadow-md overflow-hidden border border-stone-100 hover:shadow-xl transition-shadow duration-300 group flex flex-col">
                  {/* Image Container */}
                  <div className="relative h-48 overflow-hidden bg-stone-200">
                    <img 
                      src={item.imageUrl} 
                      alt={item.caption} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                    />
                    {/* Overlay Actions */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100 space-x-3">
                      <button 
                        onClick={() => handleEdit(item)}
                        className="bg-white text-stone-800 p-2 rounded-full hover:bg-orange-500 hover:text-white transition-colors shadow-lg"
                        title="Edit"
                      >
                        <i className="fas fa-pencil-alt w-5 h-5 flex items-center justify-center"></i>
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="bg-white text-red-600 p-2 rounded-full hover:bg-red-600 hover:text-white transition-colors shadow-lg"
                        title="Delete"
                      >
                        <i className="fas fa-trash-alt w-5 h-5 flex items-center justify-center"></i>
                      </button>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5 flex-grow flex flex-col">
                    <div className="flex justify-between items-start mb-2">
                       <h3 className="font-bold text-stone-800 text-lg line-clamp-1" title={item.caption}>{item.caption}</h3>
                    </div>
                    <p className="text-stone-500 text-sm line-clamp-2 mb-4 flex-grow" title={item.about}>{item.about || <em>No description provided.</em>}</p>
                    
                    {/* Footer Info */}
                    <div className="flex items-center justify-between text-xs text-stone-400 pt-3 border-t border-stone-100">
                      <span className="flex items-center">
                        <i className="far fa-calendar-alt mr-1.5"></i>
                        {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
                      </span>
                      <span className="flex items-center">
                        <i className="far fa-clock mr-1.5"></i>
                        {item.time || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Empty State
            <div className="bg-stone-50 rounded-xl border-2 border-dashed border-stone-200 p-12 flex flex-col items-center justify-center text-stone-500">
              <i className="far fa-images text-6xl mb-4 text-stone-300"></i>
              <p className="text-lg font-medium">No images found</p>
              <p className="text-sm">
                {searchTerm ? 'Try adjusting your search term.' : 'Get started by uploading your first image.'}
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}