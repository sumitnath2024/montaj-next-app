// app/adminDashboard/blog/page.js
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { db, storage } from '../../../firebase/config';
import firebase from 'firebase/compat/app'; // Required for Timestamp
import Select from 'react-select';

const INITIAL_STATE = {
  title: '',
  etitle: '',
  authorName: '',
  eauthorName: '',
  excerpt: '',
  authorBio: '',
  // content: '', // Replaced with contentEpubUrl
  contentEpubUrl: null, // For the EPUB file
  category: '', 
  isFeatured: false, 
  publishingDate: '',
  accessModel: 'free', 
  featuredImageUrl: null,
};

export default function BlogManagementPage() {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  // File states
  const [featuredImageFile, setFeaturedImageFile] = useState(null);
  const [contentEpubFile, setContentEpubFile] = useState(null); // State for the EPUB

  // Data fetching
  useEffect(() => {
    // Fetch Blog Posts in real-time
    const unsubPosts = db.collection('blog_posts').orderBy('title').onSnapshot(snap => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPosts(data);
      setFilteredPosts(data);
    });

// Fetch Blog Categories
    const fetchCategories = async () => {
      try {
        // THIS IS THE ID FOR THE MAIN CATEGORY (e.g., "Books") FROM YOUR SCREENSHOT
        const mainCategoryDocId = "Xajb7juhffajKxt7A0JY"; 

        // Fetch the NESTED subcategories from that specific document
        const subCatSnap = await db.collection('categories')
                                   .doc(mainCategoryDocId)
                                   .collection('subcategories')
                                   .orderBy('name')
                                   .get();
        
        const catData = subCatSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setCategories(catData);
        
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

    fetchCategories();
    return () => unsubPosts();
  }, []);

  // Live search functionality
  useEffect(() => {
    const filtered = posts.filter(post =>
      (post.etitle?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (post.eauthorName?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );
    setFilteredPosts(filtered);
  }, [searchTerm, posts]);

  const handleInputChange = e => {
    const { id, value, type, name, checked } = e.target;

    if (type === 'checkbox') {
      setFormData({ ...formData, [id]: checked });
    } else {
      const key = type === 'radio' ? name : id;
      setFormData({ ...formData, [key]: value });
    }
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
    const postId = isEdit ? editingId : db.collection('blog_posts').doc().id;

    try {
      let data = {
        ...formData,
        publishingDate: formData.publishingDate ? firebase.firestore.Timestamp.fromDate(new Date(formData.publishingDate)) : null,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      };
      // Remove content field if it exists from old state
      delete data.content; 

      if (!isEdit) {
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      }

      // Upload Featured Image
      const imageUrl = await uploadFile(featuredImageFile, `blog_featured_images/${postId}_featured_image`);
      if (imageUrl) data.featuredImageUrl = imageUrl;

      // Upload Content EPUB
      const contentEpubUrl = await uploadFile(contentEpubFile, `blog_content_epubs/${postId}_content.epub`);
      if (contentEpubUrl) data.contentEpubUrl = contentEpubUrl;


      await db.collection('blog_posts').doc(postId).set(data, { merge: true });
      alert(`✅ Blog post ${isEdit ? 'updated' : 'saved'} successfully!`);
      resetForm();
    } catch (err) {
      console.error("Error saving blog post:", err);
      alert("❌ An error occurred while saving. Please check the console.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (post) => {
    setEditingId(post.id);
    const pubDate = post.publishingDate?.seconds
      ? new Date(post.publishingDate.seconds * 1000).toISOString().split('T')[0]
      : '';

    setFormData({ ...INITIAL_STATE, ...post, publishingDate: pubDate });
    window.scrollTo(0, 0);
  };

  const handleDelete = async (post) => {
    if (!window.confirm(`Are you sure you want to delete '${post.title}'? This action cannot be undone.`)) return;
    setLoading(true);
    try {
      const deletePromises = [];
      if (post.featuredImageUrl) deletePromises.push(storage.refFromURL(post.featuredImageUrl).delete());
      if (post.contentEpubUrl) deletePromises.push(storage.refFromURL(post.contentEpubUrl).delete()); // Delete EPUB

      await Promise.allSettled(deletePromises);
      await db.collection('blog_posts').doc(post.id).delete();
      alert('✅ Blog post and associated files deleted successfully.');
    } catch (err) {
      console.error("Error deleting post:", err);
      alert("❌ An error occurred while deleting the post.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_STATE);
    setEditingId(null);
    setFeaturedImageFile(null);
    setContentEpubFile(null); // Reset EPUB file
    if (document.getElementById('blogForm')) {
      document.getElementById('blogForm').reset();
    }
  };

  // Format data for react-select
  const categoryOptions = categories.map(c => ({
    value: c.id,
    label: c.name
  }));

  return (
    <div className="container mx-auto p-4">
      {loading && <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center"><div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-orange-500"></div></div>}
      <h1 className="text-3xl font-bold mb-6">📝 Blog Post Management</h1>

      <form id="blogForm" onSubmit={handleFormSubmit} className="bg-white p-6 rounded-lg shadow-md mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="md:col-span-2"><label htmlFor="title" className="block text-sm font-medium text-gray-700">Post Title</label><input id="title" value={formData.title} onChange={handleInputChange} required className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="etitle" className="block text-sm font-medium text-gray-700">English Title (for search)</label><input id="etitle" value={formData.etitle} onChange={handleInputChange} required className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="authorName" className="block text-sm font-medium text-gray-700">Author Name</label><input id="authorName" value={formData.authorName} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        <div className="md:col-span-2"><label htmlFor="eauthorName" className="block text-sm font-medium text-gray-700">English Author Name (for search)</label><input id="eauthorName" value={formData.eauthorName} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        
        <div className="md:col-span-4"><label htmlFor="excerpt" className="block text-sm font-medium text-gray-700">Excerpt / Short Description</label><textarea id="excerpt" value={formData.excerpt} onChange={handleInputChange} rows="3" className="mt-1 w-full p-2 border rounded shadow-sm"></textarea></div>
        {/* <div className="md:col-span-2"><label htmlFor="authorBio" className="block text-sm font-medium text-gray-700">About the Author</label><textarea id="authorBio" value={formData.authorBio} onChange={handleInputChange} rows="4" className="mt-1 w-full p-2 border rounded shadow-sm"></textarea></div> */}
        {/* Removed Author Bio and Content Textarea to make space */}
        
        <div className="col-span-full border-t pt-4 mt-2">
          <label className="font-semibold block text-sm text-gray-700">Access Model</label>
          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-2">
            <label className="inline-flex items-center"><input type="radio" name="accessModel" value="free" checked={formData.accessModel === 'free'} onChange={handleInputChange} className="mr-2"/>🆓 Free</label>
			<label className="inline-flex items-center"><input type="radio" name="accessModel" value="subscription" checked={formData.accessModel === 'subscription'} onChange={handleInputChange} className="mr-2"/>🔄 Subscription Required</label>
          </div>
        </div>
        
        {/* Categories & Date */}
        <div className="md:col-span-2">
          <label htmlFor="category" className="block text-sm font-medium text-gray-700">Category</label>
          <Select
            instanceId="category-select"
            options={categoryOptions}
            value={categoryOptions.find(o => o.value === formData.category)}
            onChange={option => setFormData({...formData, category: option ? option.value : ''})}
            isClearable
            isSearchable
            placeholder="Select category..."
            className="mt-1"
            classNamePrefix="react-select"
            required
          />
        </div>
        <div className="md:col-span-1"><label htmlFor="publishingDate" className="block text-sm font-medium text-gray-700">Publishing Date</label><input id="publishingDate" type="date" value={formData.publishingDate} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded shadow-sm"/></div>
        
        <div className="md:col-span-1 flex items-end pb-2">
          <label className="inline-flex items-center">
            <input type="checkbox" id="isFeatured" checked={formData.isFeatured} onChange={handleInputChange} className="mr-2 h-5 w-5 rounded"/>
            <span className="text-sm font-medium text-gray-700">⭐ Mark as Featured</span>
          </label>
        </div>

        {/* File Inputs */}
        <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4 mt-2">
            {/* Featured Image Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700">{editingId ? 'Upload New Featured Image' : 'Featured Image'}</label>
              {editingId && formData.featuredImageUrl && (
                <div className="my-2 p-2 bg-stone-50 rounded border">
                  <p className="text-xs text-stone-600">Current:</p>
                  <img src={formData.featuredImageUrl} alt="Featured" className="w-48 h-32 object-contain" />
                </div>
              )}
              <input type="file" accept="image/*" onChange={e => setFeaturedImageFile(e.target.files[0])} required={!editingId && !formData.featuredImageUrl} className="mt-1 block w-full text-sm"/>
            </div>
            
            {/* Content EPUB Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700">{editingId ? 'Upload New Content EPUB' : 'Content EPUB'}</label>
              {editingId && formData.contentEpubUrl && (
                <div className="my-2 p-2 bg-stone-50 rounded border">
                  <p className="text-xs text-stone-600">Current:</p>
                  <a href={formData.contentEpubUrl} target="_blank" rel="noreferrer" className="text-blue-600 text-sm">View Content EPUB</a>
                </div>
              )}
              <input type="file" accept=".epub" onChange={e => setContentEpubFile(e.target.files[0])} required={!editingId && !formData.contentEpubUrl} className="mt-1 block w-full text-sm"/>
            </div>
        </div>

        <div className="col-span-full flex justify-end gap-2 mt-4">
          <button type="button" onClick={resetForm} className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded shadow">Clear</button>
          <button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-6 rounded shadow">{editingId ? 'Update Post' : 'Save Post'}</button>
        </div>
      </form>
      
      {/* Post List */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="🔍 Search by Title or Author..." className="w-full p-2 border rounded-md mb-4 shadow-sm"/>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredPosts.length > 0 ? filteredPosts.map(post => (
            <div key={post.id} className="border rounded-lg p-4 flex flex-col shadow hover:shadow-lg transition-shadow">
              
              {/* --- MODIFIED LINE --- */}
              <img src={post.featuredImageUrl || 'https://via.placeholder.com/400x300.png?text=No+Image'} alt={post.title} className="h-40 w-full object-contain mb-2 rounded bg-gray-50"/>
            
              <h4 className="font-bold truncate" title={post.title}>{post.title}</h4>
              <p className="text-sm text-gray-600 truncate" title={post.authorName}>{post.authorName || 'Unknown Author'}</p>
              <div className="mt-auto pt-4 flex justify-between items-center gap-2">
                <Link href={`/adminDashboard/blog/${post.id}`} className="text-cyan-600 hover:text-cyan-800 text-sm font-semibold">Details</Link>
                <div className="flex items-center">
                  <button onClick={() => handleEdit(post)} className="text-blue-600 hover:text-blue-800 font-semibold text-sm mr-3 cursor-pointer">Edit</button>

                  <button onClick={() => handleDelete(post)} className="text-red-600 hover:text-red-800 font-semibold text-sm cursor-pointer">Delete</button>
                </div>
              </div>
            </div>
          )) : (
            <p className="col-span-full text-center text-gray-500">No blog posts found matching your search.</p>
          )}
        </div>
      </div>
    </div>
  );
}